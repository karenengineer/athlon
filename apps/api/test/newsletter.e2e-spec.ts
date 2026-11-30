import { INestApplication } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { configureApplication } from "../src/bootstrap";
import { PrismaService } from "../src/database/prisma.service";
import { NewsletterSenderService } from "../src/newsletter/newsletter-sender.service";
import { NewsletterService } from "../src/newsletter/newsletter.service";
import { hashNewsletterToken } from "../src/newsletter/newsletter-token";
import { startOfYerevanMonth } from "../src/newsletter/admin-newsletter.service";

const subscriberId = "4b1d1c1e-5f37-4d55-9f0e-7f8a0c2b9e01";
const campaignId = "5c2e2d2f-6a48-4e66-8a1f-8a9b1d3c0f12";
const token = "T".repeat(43);
const flush = () => new Promise((resolve) => setImmediate(resolve));

describe("Discount newsletter", () => {
  let app: INestApplication;
  let accessToken: string;
  let ip = 0;
  const csrf = "known-csrf-token";
  const cookies = () => [`athlon_access=${accessToken}`, `athlon_csrf=${csrf}`];
  const fetchSpy = jest.spyOn(global, "fetch");
  const prisma = {
    newsletterSubscriber: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      count: jest.fn(),
      groupBy: jest.fn(),
    },
    newsletterDelivery: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      createMany: jest.fn(),
      groupBy: jest.fn(),
    },
    newsletterCampaign: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn(),
    siteSetting: { findMany: jest.fn().mockResolvedValue([]) },
  };
  const server = () => app.getHttpServer();
  // Each test gets its own client IP so the per-IP limit is tested on its own.
  const subscribe = (body: object) =>
    request(server())
      .post("/api/v1/public/newsletter/subscribe")
      .set("X-Forwarded-For", `203.0.113.${++ip}`)
      .send(body);
  const sentEmails = () =>
    fetchSpy.mock.calls.map((call) => JSON.parse(call[1]!.body as string));
  const valid = {
    email: "  Buyer@Example.TEST ",
    locale: "ru",
    source: "footer",
    consent: true,
  };

  beforeAll(async () => {
    process.env.RESEND_API_KEY = "test-resend-key";
    accessToken = await new JwtService().signAsync(
      {
        sub: "55c20c13-3b51-44fb-a6ff-33fe765d29bb",
        email: "admin@athlon.test",
        role: "ADMIN",
        type: "access",
      },
      {
        secret: "test-access-secret-with-at-least-32-characters",
        expiresIn: 900,
      },
    );
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();
    app = configureApplication(moduleRef.createNestApplication());
    await app.init();
  });

  afterAll(async () => {
    delete process.env.RESEND_API_KEY;
    fetchSpy.mockRestore();
    await app?.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    fetchSpy.mockReset();
    fetchSpy.mockResolvedValue(new Response("{}", { status: 200 }));
    prisma.newsletterSubscriber.findUnique.mockResolvedValue(null);
    prisma.newsletterDelivery.findUnique.mockResolvedValue(null);
  });

  describe("subscribe", () => {
    it("requires consent and a valid email", async () => {
      await subscribe({ ...valid, consent: false }).expect(400);
      await subscribe({ ...valid, consent: undefined }).expect(400);
      await subscribe({ ...valid, email: "not-an-email" }).expect(400);
      await subscribe({ ...valid, locale: "de" }).expect(400);
      await subscribe({ ...valid, source: "import" }).expect(400);
      await flush();
      expect(prisma.newsletterSubscriber.create).not.toHaveBeenCalled();
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("stores a PENDING subscriber with hashed tokens and emails a confirm link", async () => {
      const response = await subscribe(valid).expect(202);
      expect(response.body).toEqual({ ok: true });
      await flush();
      await flush();

      const data = prisma.newsletterSubscriber.create.mock.calls[0][0].data;
      expect(data).toMatchObject({
        email: "buyer@example.test",
        locale: "RU",
        status: "PENDING",
        source: "FOOTER",
      });
      expect(data.consentAt).toBeInstanceOf(Date);
      expect(data.confirmTokenHash).toMatch(/^[a-f0-9]{64}$/);
      expect(data.unsubscribeTokenHash).toMatch(/^[a-f0-9]{64}$/);

      const [email] = sentEmails();
      expect(email.to).toEqual(["buyer@example.test"]);
      expect(email.subject).toContain("скидках");
      expect(email.headers["List-Unsubscribe"]).toContain(
        "/unsubscribe?token=",
      );
      const link =
        /\/api\/v1\/public\/newsletter\/confirm\?token=([A-Za-z0-9_-]{43})&locale=ru/.exec(
          email.text,
        );
      expect(link).not.toBeNull();
      // The link carries the token; only its hash is stored.
      expect(hashNewsletterToken(link![1]!)).toBe(data.confirmTokenHash);
      expect(JSON.stringify(data)).not.toContain(link![1]);
    });

    it("answers the same for an active address and sends nothing", async () => {
      const fresh = await subscribe(valid).expect(202);
      await flush();
      prisma.newsletterSubscriber.findUnique.mockResolvedValue({
        id: subscriberId,
        status: "ACTIVE",
        confirmSentAt: null,
      });
      fetchSpy.mockClear();
      const active = await subscribe(valid).expect(202);
      await flush();
      expect(active.body).toEqual(fresh.body);
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(prisma.newsletterSubscriber.update).not.toHaveBeenCalled();
    });

    it("re-subscribes an unsubscribed address as PENDING with a new confirmation", async () => {
      prisma.newsletterSubscriber.findUnique.mockResolvedValue({
        id: subscriberId,
        status: "UNSUBSCRIBED",
        confirmSentAt: new Date("2026-01-01T00:00:00Z"),
      });
      await subscribe({ ...valid, locale: "en" }).expect(202);
      await flush();
      await flush();
      const update = prisma.newsletterSubscriber.update.mock.calls[0][0];
      expect(update.data).toMatchObject({
        status: "PENDING",
        locale: "EN",
        unsubscribedAt: null,
      });
      expect(sentEmails()[0].subject).toBe(
        "Confirm your subscription to ATHLON discount news",
      );
    });

    it("limits confirmation emails per address (one per 10 minutes)", async () => {
      prisma.newsletterSubscriber.findUnique.mockResolvedValue({
        id: subscriberId,
        status: "PENDING",
        confirmSentAt: new Date(Date.now() - 60_000),
      });
      await subscribe(valid).expect(202);
      await flush();
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("still answers 202 when the email provider fails", async () => {
      fetchSpy.mockResolvedValue(new Response("{}", { status: 500 }));
      await subscribe(valid).expect(202);
    });

    it("rate-limits per IP", async () => {
      const sameIp = () =>
        request(server())
          .post("/api/v1/public/newsletter/subscribe")
          .set("X-Forwarded-For", "198.51.100.7")
          .send(valid);
      for (let attempt = 0; attempt < 5; attempt += 1) {
        await sameIp().expect(202);
      }
      await sameIp().expect(429);
    });
  });

  describe("confirm", () => {
    const pending = (expiresInMs: number) => ({
      id: subscriberId,
      status: "PENDING",
      confirmTokenExpiresAt: new Date(Date.now() + expiresInMs),
    });

    it("activates once and redirects to the confirmed page", async () => {
      prisma.newsletterSubscriber.findUnique.mockResolvedValue(pending(60_000));
      prisma.newsletterSubscriber.updateMany.mockResolvedValue({ count: 1 });
      const response = await request(server())
        .get(`/api/v1/public/newsletter/confirm?token=${token}&locale=en`)
        .expect(303);
      expect(response.headers.location).toBe("/en/newsletter/confirmed");
      expect(response.headers["referrer-policy"]).toBe("no-referrer");
      expect(
        prisma.newsletterSubscriber.findUnique.mock.calls[0][0].where,
      ).toEqual({ confirmTokenHash: hashNewsletterToken(token) });
      const update = prisma.newsletterSubscriber.updateMany.mock.calls[0][0];
      expect(update.data).toMatchObject({
        status: "ACTIVE",
        confirmTokenHash: null,
      });
    });

    it("rejects a reused, expired or malformed token", async () => {
      // Reused: the hash was cleared on first use, so nothing matches.
      const reused = await request(server())
        .get(`/api/v1/public/newsletter/confirm?token=${token}&locale=hy`)
        .expect(303);
      expect(reused.headers.location).toBe(
        "/hy/newsletter/confirmed?status=invalid",
      );

      prisma.newsletterSubscriber.findUnique.mockResolvedValue(pending(-1));
      const expired = await request(server())
        .get(`/api/v1/public/newsletter/confirm?token=${token}&locale=ru`)
        .expect(303);
      expect(expired.headers.location).toBe(
        "/ru/newsletter/confirmed?status=expired",
      );

      const malformed = await request(server())
        .get("/api/v1/public/newsletter/confirm?token=short&locale=evil.com")
        .expect(303);
      expect(malformed.headers.location).toBe(
        "/hy/newsletter/confirmed?status=invalid",
      );
      expect(prisma.newsletterSubscriber.updateMany).not.toHaveBeenCalled();
    });

    it("does not confirm when another request used the token first", async () => {
      prisma.newsletterSubscriber.findUnique.mockResolvedValue(pending(60_000));
      prisma.newsletterSubscriber.updateMany.mockResolvedValue({ count: 0 });
      const response = await request(server())
        .get(`/api/v1/public/newsletter/confirm?token=${token}&locale=en`)
        .expect(303);
      expect(response.headers.location).toContain("status=invalid");
    });
  });

  describe("unsubscribe", () => {
    it("unsubscribes in one click with the subscriber's token", async () => {
      prisma.newsletterSubscriber.findUnique.mockResolvedValue({
        id: subscriberId,
        status: "ACTIVE",
      });
      const response = await request(server())
        .get(`/api/v1/public/newsletter/unsubscribe?token=${token}&locale=hy`)
        .expect(303);
      expect(response.headers.location).toBe("/hy/newsletter/unsubscribed");
      expect(prisma.newsletterSubscriber.update.mock.calls[0][0]).toMatchObject(
        { where: { id: subscriberId }, data: { status: "UNSUBSCRIBED" } },
      );
    });

    it("accepts the token from a campaign email (and the mail-app POST)", async () => {
      prisma.newsletterDelivery.findUnique.mockResolvedValue({
        subscriber: { id: subscriberId, status: "ACTIVE" },
      });
      const response = await request(server())
        .post(`/api/v1/public/newsletter/unsubscribe?token=${token}`)
        .type("form")
        .send("List-Unsubscribe=One-Click")
        .expect(200);
      expect(response.body).toEqual({ ok: true });
      expect(
        prisma.newsletterDelivery.findUnique.mock.calls[0][0].where,
      ).toEqual({ unsubscribeTokenHash: hashNewsletterToken(token) });
      expect(prisma.newsletterSubscriber.update).toHaveBeenCalled();
    });

    it("shows the invalid state for an unknown token", async () => {
      const response = await request(server())
        .get(`/api/v1/public/newsletter/unsubscribe?token=${token}&locale=en`)
        .expect(303);
      expect(response.headers.location).toBe(
        "/en/newsletter/unsubscribed?status=invalid",
      );
      expect(prisma.newsletterSubscriber.update).not.toHaveBeenCalled();
    });
  });

  describe("admin", () => {
    const content = {
      hy: {
        subject: "Զեղչ 20%",
        body: "Բոլոր սպիտակուցներին\nhttps://athlon.am/hy/catalog",
      },
      ru: { subject: "Скидка 20%", body: "На все протеины" },
      en: { subject: "20% off", body: "On all <b>proteins</b>" },
    };

    it("requires admin auth and CSRF", async () => {
      await request(server()).get("/api/v1/admin/newsletter/stats").expect(401);
      await request(server())
        .post("/api/v1/admin/newsletter/campaigns")
        .set("Cookie", cookies())
        .send({ ...content, confirm: "SEND" })
        .expect(403);
      expect(prisma.newsletterCampaign.create).not.toHaveBeenCalled();
    });

    it("counts subscribers by status and new this month", async () => {
      prisma.newsletterSubscriber.groupBy.mockResolvedValue([
        { status: "ACTIVE", _count: { _all: 7 } },
        { status: "PENDING", _count: { _all: 2 } },
      ]);
      prisma.newsletterSubscriber.count.mockResolvedValue(3);
      const response = await request(server())
        .get("/api/v1/admin/newsletter/stats")
        .set("Cookie", cookies())
        .expect(200);
      expect(response.body).toEqual({
        active: 7,
        pending: 2,
        unsubscribed: 0,
        newThisMonth: 3,
      });
    });

    it("starts the month in Yerevan time", () => {
      expect(
        startOfYerevanMonth(new Date("2026-11-30T21:00:00Z")).toISOString(),
      ).toBe("2026-11-30T20:00:00.000Z");
      expect(
        startOfYerevanMonth(new Date("2026-11-15T10:00:00Z")).toISOString(),
      ).toBe("2026-10-31T20:00:00.000Z");
    });

    it("searches the list and exports only ACTIVE subscribers as CSV", async () => {
      prisma.newsletterSubscriber.findMany.mockResolvedValueOnce([]);
      prisma.newsletterSubscriber.count.mockResolvedValue(0);
      await request(server())
        .get("/api/v1/admin/newsletter/subscribers?q=Buyer&status=ACTIVE")
        .set("Cookie", cookies())
        .expect(200);
      expect(
        prisma.newsletterSubscriber.findMany.mock.calls[0][0].where,
      ).toEqual({ status: "ACTIVE", email: { contains: "buyer" } });

      prisma.newsletterSubscriber.findMany.mockResolvedValueOnce([
        {
          email: "=cmd@example.test",
          locale: "HY",
          source: "FOOTER",
          confirmedAt: new Date("2026-11-01T00:00:00Z"),
        },
      ]);
      const csv = await request(server())
        .get("/api/v1/admin/newsletter/subscribers.csv")
        .set("Cookie", cookies())
        .expect(200);
      expect(csv.headers["content-type"]).toContain("text/csv");
      expect(
        prisma.newsletterSubscriber.findMany.mock.calls[1][0].where,
      ).toEqual({ status: "ACTIVE" });
      // Formula-looking cells are neutralised.
      expect(csv.text).toContain("'=cmd@example.test,hy,footer");
    });

    it("previews escaped HTML and sends the test only to the admin", async () => {
      const preview = await request(server())
        .post("/api/v1/admin/newsletter/preview")
        .set("Cookie", cookies())
        .set("x-csrf-token", csrf)
        .send(content)
        .expect(200);
      expect(preview.body.en.html).toContain("&lt;b&gt;proteins&lt;/b&gt;");
      expect(preview.body.hy.html).toContain(
        '<a href="https://athlon.am/hy/catalog"',
      );

      const test = await request(server())
        .post("/api/v1/admin/newsletter/test")
        .set("Cookie", cookies())
        .set("x-csrf-token", csrf)
        .send(content)
        .expect(200);
      expect(test.body).toEqual({
        sent: 3,
        failed: 0,
        to: "admin@athlon.test",
      });
      expect(sentEmails().map((email) => email.to[0])).toEqual([
        "admin@athlon.test",
        "admin@athlon.test",
        "admin@athlon.test",
      ]);
      expect(sentEmails()[0].subject).toBe("[ՓՈՐՁ] Զեղչ 20%");
    });

    it("requires every language and the SEND confirmation", async () => {
      const post = (body: object) =>
        request(server())
          .post("/api/v1/admin/newsletter/campaigns")
          .set("Cookie", cookies())
          .set("x-csrf-token", csrf)
          .send(body);
      await post({ ...content }).expect(400);
      await post({ ...content, confirm: "yes" }).expect(400);
      await post({
        ...content,
        ru: { subject: " ", body: "x" },
        confirm: "SEND",
      }).expect(400);
      expect(prisma.newsletterCampaign.create).not.toHaveBeenCalled();
    });

    it("queues a delivery per ACTIVE subscriber", async () => {
      prisma.newsletterCampaign.findFirst.mockResolvedValue(null);
      prisma.newsletterSubscriber.findMany.mockResolvedValue([
        { id: "s1" },
        { id: "s2" },
      ]);
      prisma.$transaction.mockImplementation(
        (work: (tx: typeof prisma) => unknown) => work(prisma),
      );
      prisma.newsletterCampaign.create.mockResolvedValue({ id: campaignId });
      prisma.newsletterCampaign.findUnique.mockResolvedValue({
        id: campaignId,
        status: "SENDING",
        total: 2,
      });
      prisma.newsletterDelivery.groupBy.mockResolvedValue([
        { status: "PENDING", _count: { _all: 2 } },
      ]);
      const response = await request(server())
        .post("/api/v1/admin/newsletter/campaigns")
        .set("Cookie", cookies())
        .set("x-csrf-token", csrf)
        .send({ ...content, confirm: "SEND" })
        .expect(202);
      expect(response.body).toMatchObject({ total: 2, pending: 2, sent: 0 });
      expect(
        prisma.newsletterSubscriber.findMany.mock.calls[0][0].where,
      ).toEqual({ status: "ACTIVE" });
      expect(
        prisma.newsletterDelivery.createMany.mock.calls[0][0].data,
      ).toEqual([
        { campaignId, subscriberId: "s1" },
        { campaignId, subscriberId: "s2" },
      ]);
      expect(
        prisma.newsletterCampaign.create.mock.calls[0][0].data,
      ).toMatchObject({
        createdByEmail: "admin@athlon.test",
        subjectRu: "Скидка 20%",
      });
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("refuses a second newsletter while one is sending", async () => {
      prisma.newsletterCampaign.findFirst.mockResolvedValue({ id: campaignId });
      await request(server())
        .post("/api/v1/admin/newsletter/campaigns")
        .set("Cookie", cookies())
        .set("x-csrf-token", csrf)
        .send({ ...content, confirm: "SEND" })
        .expect(409);
    });
  });

  describe("batch sender", () => {
    const campaign = {
      id: campaignId,
      status: "SENDING",
      subjectHy: "Զեղչ",
      subjectRu: "Скидка",
      subjectEn: "Sale",
      bodyHy: "hy body",
      bodyRu: "ru body",
      bodyEn: "en body",
    };
    const delivery = (
      id: string,
      locale: string,
      status = "ACTIVE",
      attempts = 0,
    ) => ({
      id,
      attempts,
      subscriber: { email: `${id}@example.test`, locale, status },
    });

    it("sends each subscriber their language, skips unsubscribed, and records results", async () => {
      const sender = app.get(NewsletterSenderService);
      sender.pause = () => Promise.resolve();
      prisma.newsletterCampaign.findFirst.mockResolvedValue(campaign);
      prisma.newsletterDelivery.findMany.mockResolvedValue([
        delivery("d1", "HY"),
        delivery("d2", "RU", "UNSUBSCRIBED"),
        delivery("d3", "EN"),
      ]);
      fetchSpy
        .mockResolvedValueOnce(new Response("{}", { status: 200 }))
        .mockResolvedValueOnce(new Response("{}", { status: 500 }));

      expect(await sender.tick()).toBe(3);
      const emails = sentEmails();
      expect(emails.map((email) => [email.to[0], email.subject])).toEqual([
        ["d1@example.test", "Զեղչ"],
        ["d3@example.test", "Sale"],
      ]);
      expect(emails[0].text).toContain("hy body");
      expect(emails[0].headers["List-Unsubscribe-Post"]).toBe(
        "List-Unsubscribe=One-Click",
      );
      const link = /unsubscribe\?token=([A-Za-z0-9_-]{43})&locale=hy/.exec(
        emails[0].text,
      );
      const updates = prisma.newsletterDelivery.update.mock.calls.map(
        (call) => call[0],
      );
      expect(updates).toContainEqual({
        where: { id: "d1" },
        data: { unsubscribeTokenHash: hashNewsletterToken(link![1]!) },
      });
      expect(updates).toContainEqual({
        where: { id: "d2" },
        data: { status: "SKIPPED" },
      });
      expect(updates).toContainEqual(
        expect.objectContaining({
          where: { id: "d1" },
          data: expect.objectContaining({ status: "SENT" }),
        }),
      );
      // A failed email stays queued for a retry.
      expect(updates).toContainEqual({
        where: { id: "d3" },
        data: { attempts: 1 },
      });
    });

    it("marks an email FAILED after the last attempt and finishes the campaign", async () => {
      const sender = app.get(NewsletterSenderService);
      sender.pause = () => Promise.resolve();
      prisma.newsletterCampaign.findFirst.mockResolvedValue(campaign);
      prisma.newsletterDelivery.findMany.mockResolvedValueOnce([
        delivery("d3", "EN", "ACTIVE", 2),
      ]);
      fetchSpy.mockResolvedValue(new Response("{}", { status: 500 }));
      await sender.tick();
      expect(prisma.newsletterDelivery.update).toHaveBeenLastCalledWith({
        where: { id: "d3" },
        data: { attempts: 3, status: "FAILED" },
      });

      prisma.newsletterDelivery.findMany.mockResolvedValueOnce([]);
      await sender.tick();
      expect(prisma.newsletterCampaign.update.mock.calls[0][0]).toMatchObject({
        where: { id: campaignId },
        data: { status: "DONE" },
      });
    });

    it("sends batches of at most 10", async () => {
      const sender = app.get(NewsletterSenderService);
      prisma.newsletterCampaign.findFirst.mockResolvedValue(campaign);
      prisma.newsletterDelivery.findMany.mockResolvedValue([]);
      await sender.tick();
      expect(prisma.newsletterDelivery.findMany.mock.calls[0][0]).toMatchObject(
        { where: { campaignId, status: "PENDING" }, take: 10 },
      );
    });
  });

  it("checkout opt-in goes through the same double opt-in", async () => {
    const newsletter = app.get(NewsletterService);
    await newsletter.subscribeAndSend({
      email: "Shopper@Example.test",
      locale: "hy",
      source: "checkout",
    });
    expect(
      prisma.newsletterSubscriber.create.mock.calls[0][0].data,
    ).toMatchObject({
      email: "shopper@example.test",
      source: "CHECKOUT",
      status: "PENDING",
    });
    expect(sentEmails()[0].subject).toContain("ATHLON");
  });
});
