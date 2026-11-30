import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "../database/prisma.service";
import { NewsletterLocale } from "./newsletter-copy";
import {
  NewsletterEmailService,
  renderNewsletter,
} from "./newsletter-email.service";
import { newNewsletterToken } from "./newsletter-token";

export const SEND_INTERVAL_MS = 15_000;
/** Emails per batch; batches repeat until the campaign is done. */
export const BATCH_SIZE = 10;
/** Keeps under the email provider's request rate limit. */
export const PAUSE_BETWEEN_EMAILS_MS = 600;
export const MAX_ATTEMPTS = 3;

/**
 * Sends queued newsletters in small batches in the background. Progress lives
 * in the database, so a restart continues where it stopped, and each email has
 * a stable idempotency key so it is never delivered twice.
 */
@Injectable()
export class NewsletterSenderService
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(NewsletterSenderService.name);
  private timer: NodeJS.Timeout | undefined;
  private running = false;
  pause = (ms: number) =>
    new Promise<void>((resolve) => setTimeout(resolve, ms));

  constructor(
    private readonly prisma: PrismaService,
    private readonly email: NewsletterEmailService,
    private readonly config: ConfigService,
  ) {}

  onApplicationBootstrap(): void {
    if (this.config.get<string>("NODE_ENV") === "test") return;
    this.timer = setInterval(() => this.kick(), SEND_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
  }

  /** Starts a batch now unless one is already running. */
  kick(): void {
    if (this.config.get<string>("NODE_ENV") === "test") return;
    void this.tick();
  }

  /** Sends one batch. Returns how many deliveries it handled. */
  async tick(): Promise<number> {
    if (this.running) return 0;
    this.running = true;
    try {
      return await this.sendBatch();
    } catch {
      this.logger.warn("Newsletter batch failed");
      return 0;
    } finally {
      this.running = false;
    }
  }

  private async sendBatch(): Promise<number> {
    const campaign = await this.prisma.newsletterCampaign.findFirst({
      where: { status: "SENDING" },
      orderBy: { createdAt: "asc" },
    });
    if (!campaign) return 0;
    const deliveries = await this.prisma.newsletterDelivery.findMany({
      where: { campaignId: campaign.id, status: "PENDING" },
      orderBy: { createdAt: "asc" },
      take: BATCH_SIZE,
      select: {
        id: true,
        attempts: true,
        subscriber: { select: { email: true, locale: true, status: true } },
      },
    });
    if (deliveries.length === 0) {
      await this.prisma.newsletterCampaign.update({
        where: { id: campaign.id },
        data: { status: "DONE", finishedAt: new Date() },
      });
      return 0;
    }
    const content = {
      hy: { subject: campaign.subjectHy, body: campaign.bodyHy },
      ru: { subject: campaign.subjectRu, body: campaign.bodyRu },
      en: { subject: campaign.subjectEn, body: campaign.bodyEn },
    };
    for (const [index, delivery] of deliveries.entries()) {
      if (delivery.subscriber.status !== "ACTIVE") {
        await this.prisma.newsletterDelivery.update({
          where: { id: delivery.id },
          data: { status: "SKIPPED" },
        });
        continue;
      }
      if (index > 0) await this.pause(PAUSE_BETWEEN_EMAILS_MS);
      const locale =
        delivery.subscriber.locale.toLowerCase() as NewsletterLocale;
      const { token, tokenHash } = newNewsletterToken();
      await this.prisma.newsletterDelivery.update({
        where: { id: delivery.id },
        data: { unsubscribeTokenHash: tokenHash },
      });
      const unsubscribeUrl = this.email.unsubscribeUrl(locale, token);
      try {
        await this.email.send(
          delivery.subscriber.email,
          renderNewsletter(
            locale,
            content[locale].subject,
            content[locale].body,
            unsubscribeUrl,
          ),
          unsubscribeUrl,
          `newsletter-${delivery.id}-${delivery.attempts}`,
        );
        await this.prisma.newsletterDelivery.update({
          where: { id: delivery.id },
          data: {
            status: "SENT",
            sentAt: new Date(),
            attempts: { increment: 1 },
          },
        });
      } catch {
        const attempts = delivery.attempts + 1;
        await this.prisma.newsletterDelivery.update({
          where: { id: delivery.id },
          data: {
            attempts,
            ...(attempts >= MAX_ATTEMPTS ? { status: "FAILED" as const } : {}),
          },
        });
      }
    }
    return deliveries.length;
  }
}
