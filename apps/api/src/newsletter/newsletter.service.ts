import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../database/prisma.service";
import { Locale } from "../generated/prisma/enums";
import { NewsletterLocale } from "./newsletter-copy";
import {
  NewsletterEmailService,
  renderConfirmation,
} from "./newsletter-email.service";
import {
  CONFIRM_RESEND_INTERVAL_MS,
  CONFIRM_TOKEN_TTL_MS,
  NEWSLETTER_TOKEN_PATTERN,
  hashNewsletterToken,
  newNewsletterToken,
} from "./newsletter-token";

export type LinkResult = "ok" | "invalid" | "expired";

export interface SubscribeInput {
  email: string;
  locale: NewsletterLocale;
  source: "footer" | "checkout";
}

const toLocale = (locale: NewsletterLocale): Locale =>
  locale.toUpperCase() as Locale;

/**
 * Double opt-in subscriptions to ATHLON discount news. Callers get the same
 * answer whatever the address's state, so nobody can learn who is subscribed.
 */
@Injectable()
export class NewsletterService {
  private readonly logger = new Logger(NewsletterService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly email: NewsletterEmailService,
  ) {}

  /**
   * Records the request and, when needed, sends a confirmation email. The
   * email goes out in the background so the response time does not reveal
   * whether one was sent.
   */
  async subscribe(input: SubscribeInput): Promise<void> {
    const work = this.subscribeAndSend(input).catch(() =>
      this.logger.warn("Newsletter subscription could not be processed"),
    );
    void work;
    return Promise.resolve();
  }

  /** Exposed for tests: the full subscribe flow, awaited. */
  async subscribeAndSend(
    input: SubscribeInput,
    now = new Date(),
  ): Promise<void> {
    const email = input.email.trim().toLowerCase();
    const existing = await this.prisma.newsletterSubscriber.findUnique({
      where: { email },
      select: { id: true, status: true, confirmSentAt: true },
    });
    if (existing?.status === "ACTIVE") return;
    if (
      existing?.confirmSentAt &&
      now.getTime() - existing.confirmSentAt.getTime() <
        CONFIRM_RESEND_INTERVAL_MS
    ) {
      return;
    }
    const confirm = newNewsletterToken();
    const unsubscribe = newNewsletterToken();
    const data = {
      locale: toLocale(input.locale),
      status: "PENDING" as const,
      source:
        input.source === "checkout"
          ? ("CHECKOUT" as const)
          : ("FOOTER" as const),
      confirmTokenHash: confirm.tokenHash,
      confirmTokenExpiresAt: new Date(now.getTime() + CONFIRM_TOKEN_TTL_MS),
      confirmSentAt: now,
      unsubscribeTokenHash: unsubscribe.tokenHash,
      consentAt: now,
      unsubscribedAt: null,
    };
    if (existing) {
      await this.prisma.newsletterSubscriber.update({
        where: { id: existing.id },
        data,
      });
    } else {
      await this.prisma.newsletterSubscriber.create({
        data: { email, ...data },
      });
    }
    const unsubscribeUrl = this.email.unsubscribeUrl(
      input.locale,
      unsubscribe.token,
    );
    await this.email.send(
      email,
      renderConfirmation(
        input.locale,
        this.email.confirmUrl(input.locale, confirm.token),
        unsubscribeUrl,
      ),
      unsubscribeUrl,
      `newsletter-confirm-${confirm.tokenHash.slice(0, 40)}`,
    );
  }

  async confirm(token: string, now = new Date()): Promise<LinkResult> {
    if (!NEWSLETTER_TOKEN_PATTERN.test(token)) return "invalid";
    const subscriber = await this.prisma.newsletterSubscriber.findUnique({
      where: { confirmTokenHash: hashNewsletterToken(token) },
      select: { id: true, status: true, confirmTokenExpiresAt: true },
    });
    if (!subscriber || subscriber.status !== "PENDING") return "invalid";
    if (
      !subscriber.confirmTokenExpiresAt ||
      subscriber.confirmTokenExpiresAt.getTime() <= now.getTime()
    ) {
      return "expired";
    }
    // Single use: the hash is cleared in the same conditional update.
    const updated = await this.prisma.newsletterSubscriber.updateMany({
      where: {
        id: subscriber.id,
        status: "PENDING",
        confirmTokenHash: hashNewsletterToken(token),
      },
      data: {
        status: "ACTIVE",
        confirmedAt: now,
        confirmTokenHash: null,
        confirmTokenExpiresAt: null,
      },
    });
    return updated.count === 1 ? "ok" : "invalid";
  }

  /** One click, no login. Accepts the subscriber's or a campaign email's token. */
  async unsubscribe(token: string, now = new Date()): Promise<LinkResult> {
    if (!NEWSLETTER_TOKEN_PATTERN.test(token)) return "invalid";
    const tokenHash = hashNewsletterToken(token);
    const subscriber =
      (await this.prisma.newsletterSubscriber.findUnique({
        where: { unsubscribeTokenHash: tokenHash },
        select: { id: true, status: true },
      })) ??
      (
        await this.prisma.newsletterDelivery.findUnique({
          where: { unsubscribeTokenHash: tokenHash },
          select: { subscriber: { select: { id: true, status: true } } },
        })
      )?.subscriber;
    if (!subscriber) return "invalid";
    if (subscriber.status !== "UNSUBSCRIBED") {
      await this.prisma.newsletterSubscriber.update({
        where: { id: subscriber.id },
        data: {
          status: "UNSUBSCRIBED",
          unsubscribedAt: now,
          confirmTokenHash: null,
          confirmTokenExpiresAt: null,
        },
      });
    }
    return "ok";
  }
}
