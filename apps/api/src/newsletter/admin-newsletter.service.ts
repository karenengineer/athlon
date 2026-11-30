import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../database/prisma.service";
import { Prisma } from "../generated/prisma/client";
import { NewsletterLocale, newsletterEmailCopy } from "./newsletter-copy";
import {
  NewsletterEmailService,
  renderNewsletter,
} from "./newsletter-email.service";
import {
  NewsletterContentDto,
  NewsletterSubscriberQueryDto,
} from "./dto/newsletter-admin.dto";
import { NewsletterSenderService } from "./newsletter-sender.service";

const LOCALES: NewsletterLocale[] = ["hy", "ru", "en"];
/** Armenia is UTC+4 all year. */
const YEREVAN_OFFSET_MS = 4 * 60 * 60 * 1000;

export function startOfYerevanMonth(now: Date): Date {
  const local = new Date(now.getTime() + YEREVAN_OFFSET_MS);
  return new Date(
    Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) -
      YEREVAN_OFFSET_MS,
  );
}

const subscriberSelect = {
  id: true,
  email: true,
  locale: true,
  status: true,
  source: true,
  consentAt: true,
  confirmedAt: true,
  unsubscribedAt: true,
  createdAt: true,
} satisfies Prisma.NewsletterSubscriberSelect;

@Injectable()
export class AdminNewsletterService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly email: NewsletterEmailService,
    private readonly sender: NewsletterSenderService,
  ) {}

  async stats(now = new Date()) {
    const [groups, newThisMonth] = await Promise.all([
      this.prisma.newsletterSubscriber.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
      this.prisma.newsletterSubscriber.count({
        where: {
          status: "ACTIVE",
          confirmedAt: { gte: startOfYerevanMonth(now) },
        },
      }),
    ]);
    const count = (status: string) =>
      groups.find((group) => group.status === status)?._count._all ?? 0;
    return {
      active: count("ACTIVE"),
      pending: count("PENDING"),
      unsubscribed: count("UNSUBSCRIBED"),
      newThisMonth,
    };
  }

  async list(query: NewsletterSubscriberQueryDto) {
    const where: Prisma.NewsletterSubscriberWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.q ? { email: { contains: query.q.toLowerCase() } } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.newsletterSubscriber.findMany({
        where,
        select: subscriberSelect,
        orderBy: { createdAt: "desc" },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.newsletterSubscriber.count({ where }),
    ]);
    return {
      items: items.map((item) => ({
        ...item,
        locale: item.locale.toLowerCase(),
        source: item.source.toLowerCase(),
      })),
      meta: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages: Math.ceil(total / query.pageSize),
      },
    };
  }

  activeForExport() {
    return this.prisma.newsletterSubscriber.findMany({
      where: { status: "ACTIVE" },
      select: { email: true, locale: true, source: true, confirmedAt: true },
      orderBy: { confirmedAt: "asc" },
    });
  }

  preview(content: NewsletterContentDto) {
    const url = `${this.email.origin()}/api/v1/public/newsletter/unsubscribe`;
    return Object.fromEntries(
      LOCALES.map((locale) => {
        const rendered = renderNewsletter(
          locale,
          content[locale].subject,
          content[locale].body,
          url,
        );
        return [locale, { subject: rendered.subject, html: rendered.html }];
      }),
    );
  }

  /** Sends each language version to the admin; never to subscribers. */
  async sendTest(content: NewsletterContentDto, to: string) {
    const url = `${this.email.origin()}/api/v1/public/newsletter/unsubscribe`;
    let sent = 0;
    for (const locale of LOCALES) {
      const rendered = renderNewsletter(
        locale,
        `${newsletterEmailCopy[locale].testPrefix} ${content[locale].subject}`,
        content[locale].body,
        url,
      );
      try {
        await this.email.send(
          to,
          rendered,
          url,
          `newsletter-test-${crypto.randomUUID()}`,
        );
        sent += 1;
      } catch {
        // Reported as a count below.
      }
    }
    return { sent, failed: LOCALES.length - sent, to };
  }

  /** Queues the newsletter for every ACTIVE subscriber. */
  async createCampaign(content: NewsletterContentDto, adminEmail: string) {
    const busy = await this.prisma.newsletterCampaign.findFirst({
      where: { status: "SENDING" },
      select: { id: true },
    });
    if (busy) throw new ConflictException("A newsletter is already being sent");
    const subscribers = await this.prisma.newsletterSubscriber.findMany({
      where: { status: "ACTIVE" },
      select: { id: true },
    });
    if (subscribers.length === 0) {
      throw new ConflictException("There are no active subscribers");
    }
    const campaign = await this.prisma.$transaction(async (tx) => {
      const created = await tx.newsletterCampaign.create({
        data: {
          subjectHy: content.hy.subject,
          subjectRu: content.ru.subject,
          subjectEn: content.en.subject,
          bodyHy: content.hy.body,
          bodyRu: content.ru.body,
          bodyEn: content.en.body,
          total: subscribers.length,
          createdByEmail: adminEmail,
        },
        select: { id: true },
      });
      await tx.newsletterDelivery.createMany({
        data: subscribers.map((subscriber) => ({
          campaignId: created.id,
          subscriberId: subscriber.id,
        })),
      });
      return created;
    });
    this.sender.kick();
    return this.campaign(campaign.id);
  }

  async campaigns() {
    const items = await this.prisma.newsletterCampaign.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { id: true },
    });
    return Promise.all(items.map((item) => this.campaign(item.id)));
  }

  async campaign(id: string) {
    const campaign = await this.prisma.newsletterCampaign.findUnique({
      where: { id },
      select: {
        id: true,
        subjectEn: true,
        status: true,
        total: true,
        createdByEmail: true,
        createdAt: true,
        finishedAt: true,
      },
    });
    if (!campaign) throw new NotFoundException("Newsletter not found");
    const groups = await this.prisma.newsletterDelivery.groupBy({
      by: ["status"],
      where: { campaignId: id },
      _count: { _all: true },
    });
    const count = (status: string) =>
      groups.find((group) => group.status === status)?._count._all ?? 0;
    return {
      ...campaign,
      sent: count("SENT"),
      failed: count("FAILED"),
      skipped: count("SKIPPED"),
      pending: count("PENDING"),
    };
  }
}
