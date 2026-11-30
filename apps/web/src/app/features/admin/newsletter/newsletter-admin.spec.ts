import { provideHttpClient } from "@angular/common/http";
import {
  HttpTestingController,
  provideHttpClientTesting,
} from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { AdminI18nService } from "../shared/admin-i18n.service";
import { Campaign } from "./newsletter-admin.api";
import { NewsletterComposePage } from "./newsletter-compose-page";
import { SubscribersPage } from "./subscribers-page";

const base = "/api/v1/admin/newsletter";

describe("Admin newsletter", () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubscribersPage, NewsletterComposePage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(AdminI18nService).setLocale("en");
  });

  afterEach(() => {
    http.verify();
    vi.useRealTimers();
  });

  describe("SubscribersPage", () => {
    const render = () => {
      const fixture = TestBed.createComponent(SubscribersPage);
      fixture.detectChanges();
      return { fixture, el: fixture.nativeElement as HTMLElement };
    };

    it("shows the counts and the subscriber list", () => {
      const { fixture, el } = render();
      http
        .expectOne(`${base}/stats`)
        .flush({ active: 12, pending: 3, unsubscribed: 2, newThisMonth: 5 });
      http
        .expectOne((request) => request.url === `${base}/subscribers`)
        .flush({
          items: [
            {
              id: "s1",
              email: "buyer@example.test",
              locale: "hy",
              status: "ACTIVE",
              source: "checkout",
              consentAt: "2026-11-01T10:00:00.000Z",
              confirmedAt: "2026-11-01T10:05:00.000Z",
              unsubscribedAt: null,
              createdAt: "2026-11-01T10:00:00.000Z",
            },
          ],
          meta: { page: 1, pageSize: 25, total: 1, totalPages: 1 },
        });
      fixture.detectChanges();
      const stat = (name: string) =>
        el.querySelector(`[data-stat="${name}"]`)?.textContent;
      expect(stat("active")).toBe("12");
      expect(stat("newThisMonth")).toBe("5");
      expect(stat("pending")).toBe("3");
      expect(stat("unsubscribed")).toBe("2");
      const row = el.querySelector('[data-testid="subscriber-row"]')!;
      expect(row.textContent).toContain("buyer@example.test");
      expect(row.textContent).toContain("Active");
      expect(row.textContent).toContain("Checkout");
      expect(row.textContent).toContain("HY");
    });

    it("searches by email and status", () => {
      const { fixture, el } = render();
      http.expectOne(`${base}/stats`).flush({
        active: 0,
        pending: 0,
        unsubscribed: 0,
        newThisMonth: 0,
      });
      http
        .expectOne((request) => request.url === `${base}/subscribers`)
        .flush({
          items: [],
          meta: { page: 1, pageSize: 25, total: 0, totalPages: 0 },
        });
      fixture.detectChanges();
      expect(el.textContent).toContain("No subscribers.");

      const input = el.querySelector<HTMLInputElement>("#subscriber-q")!;
      input.value = "buyer";
      input.dispatchEvent(new Event("input"));
      const select = el.querySelector<HTMLSelectElement>("#subscriber-status")!;
      select.value = "PENDING";
      select.dispatchEvent(new Event("change"));
      el.querySelector<HTMLButtonElement>(
        '[data-testid="subscriber-search"]',
      )!.click();

      const request = http.expectOne(
        (request) => request.url === `${base}/subscribers`,
      );
      expect(request.request.params.get("q")).toBe("buyer");
      expect(request.request.params.get("status")).toBe("PENDING");
      expect(request.request.params.get("page")).toBe("1");
      request.flush({
        items: [],
        meta: { page: 1, pageSize: 25, total: 0, totalPages: 0 },
      });
    });

    it("exports active subscribers as CSV through the admin session", () => {
      const { el } = render();
      http.expectOne(`${base}/stats`).flush({
        active: 1,
        pending: 0,
        unsubscribed: 0,
        newThisMonth: 1,
      });
      http
        .expectOne((request) => request.url === `${base}/subscribers`)
        .flush({
          items: [],
          meta: { page: 1, pageSize: 25, total: 0, totalPages: 0 },
        });
      const createUrl = vi
        .spyOn(URL, "createObjectURL")
        .mockReturnValue("blob:subscribers");
      const click = vi
        .spyOn(HTMLAnchorElement.prototype, "click")
        .mockImplementation(() => undefined);
      el.querySelector<HTMLButtonElement>(
        '[data-testid="subscribers-csv"]',
      )!.click();
      const request = http.expectOne(`${base}/subscribers.csv`);
      expect(request.request.responseType).toBe("blob");
      request.flush(new Blob(["email\n"]));
      expect(createUrl).toHaveBeenCalled();
      expect(click).toHaveBeenCalled();
    });
  });

  describe("NewsletterComposePage", () => {
    const campaign = (overrides: Partial<Campaign> = {}): Campaign => ({
      id: "c1",
      subjectEn: "20% off",
      status: "SENDING",
      total: 3,
      sent: 0,
      failed: 0,
      skipped: 0,
      pending: 3,
      createdByEmail: "admin@athlon.test",
      createdAt: "2026-11-30T10:00:00.000Z",
      finishedAt: null,
      ...overrides,
    });

    const render = () => {
      const fixture = TestBed.createComponent(NewsletterComposePage);
      fixture.detectChanges();
      http.expectOne(`${base}/campaigns`).flush([]);
      const el: HTMLElement = fixture.nativeElement;
      const click = (selector: string) => {
        el.querySelector<HTMLButtonElement>(selector)!.click();
        fixture.detectChanges();
      };
      const write = (language: string, subject: string, body: string) => {
        click(`[data-tab="${language}"]`);
        const subjectInput = el.querySelector<HTMLInputElement>(
          "#newsletter-subject",
        )!;
        subjectInput.value = subject;
        subjectInput.dispatchEvent(new Event("input"));
        const bodyInput =
          el.querySelector<HTMLTextAreaElement>("#newsletter-body")!;
        bodyInput.value = body;
        bodyInput.dispatchEvent(new Event("input"));
        fixture.detectChanges();
      };
      const fillAll = () => {
        write("hy", "Զեղչ", "Տեքստ");
        write("ru", "Скидка", "Текст");
        write("en", "20% off", "Text");
      };
      return { fixture, el, click, write, fillAll };
    };

    it("requires the subject and text in all three languages", () => {
      const { el, click, write } = render();
      write("hy", "Զեղչ", "Տեքստ");
      click('[data-action="send"]');
      expect(
        el.querySelector('[data-testid="newsletter-notice"]')?.textContent,
      ).toContain("all three languages");
      expect(el.querySelector('[data-tab="ru"]')?.textContent).toContain("⚠");
      http.expectNone(() => true);
    });

    it("previews and sends a test to the admin", () => {
      const { el, click, fillAll, fixture } = render();
      fillAll();
      click('[data-action="preview"]');
      const preview = http.expectOne(`${base}/preview`);
      expect(preview.request.body).toEqual({
        hy: { subject: "Զեղչ", body: "Տեքստ" },
        ru: { subject: "Скидка", body: "Текст" },
        en: { subject: "20% off", body: "Text" },
      });
      const html = { subject: "s", html: "<p>Hi</p>" };
      preview.flush({ hy: html, ru: html, en: html });
      fixture.detectChanges();
      const frames = el.querySelectorAll("iframe");
      expect(frames).toHaveLength(3);
      expect(frames[0].getAttribute("sandbox")).toBe("");

      click('[data-action="test"]');
      http
        .expectOne(`${base}/test`)
        .flush({ sent: 3, failed: 0, to: "admin@athlon.test" });
      fixture.detectChanges();
      expect(
        el.querySelector('[data-testid="newsletter-notice"]')?.textContent,
      ).toContain("Test sent to admin@athlon.test");
    });

    it("asks to type SEND, then sends and shows progress until done", () => {
      vi.useFakeTimers();
      const { el, click, fillAll, fixture } = render();
      fillAll();
      click('[data-action="send"]');
      http
        .expectOne(`${base}/stats`)
        .flush({ active: 3, pending: 0, unsubscribed: 0, newThisMonth: 3 });
      fixture.detectChanges();
      const dialog = el.querySelector('[data-testid="newsletter-confirm"]')!;
      expect(dialog.textContent).toContain("3 active subscribers");
      const confirm = el.querySelector<HTMLButtonElement>(
        '[data-action="confirm-send"]',
      )!;
      expect(confirm.disabled).toBe(true);

      const input = el.querySelector<HTMLInputElement>(
        "#newsletter-confirm-text",
      )!;
      input.value = "SEND";
      input.dispatchEvent(new Event("input"));
      fixture.detectChanges();
      expect(confirm.disabled).toBe(false);
      confirm.click();

      const send = http.expectOne(`${base}/campaigns`);
      expect(send.request.method).toBe("POST");
      expect(send.request.body.confirm).toBe("SEND");
      send.flush(campaign());
      fixture.detectChanges();
      expect(el.querySelector('[data-testid="newsletter-confirm"]')).toBeNull();
      const count = (name: string) =>
        el.querySelector(`[data-count="${name}"]`)?.textContent;
      expect(count("sent")).toBe("0");

      vi.advanceTimersByTime(3_000);
      http
        .expectOne(`${base}/campaigns/c1`)
        .flush(campaign({ sent: 2, skipped: 1, pending: 0, status: "DONE" }));
      fixture.detectChanges();
      expect(count("sent")).toBe("2");
      expect(count("skipped")).toBe("1");
      expect(
        el.querySelector('[data-testid="campaign-progress"] h2')?.textContent,
      ).toContain("Finished");
      http.expectOne(`${base}/campaigns`).flush([]);
      vi.advanceTimersByTime(10_000);
      http.expectNone(`${base}/campaigns/c1`);
    });

    it("does not open the confirmation when nobody is subscribed", () => {
      const { el, click, fillAll, fixture } = render();
      fillAll();
      click('[data-action="send"]');
      http
        .expectOne(`${base}/stats`)
        .flush({ active: 0, pending: 1, unsubscribed: 0, newThisMonth: 0 });
      fixture.detectChanges();
      expect(el.querySelector('[data-testid="newsletter-confirm"]')).toBeNull();
      expect(
        el.querySelector('[data-testid="newsletter-notice"]')?.textContent,
      ).toContain("no active subscribers");
    });
  });
});
