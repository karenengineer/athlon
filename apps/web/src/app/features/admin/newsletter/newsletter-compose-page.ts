import { DatePipe } from "@angular/common";
import { HttpErrorResponse } from "@angular/common/http";
import { Component, computed, DestroyRef, inject, signal } from "@angular/core";
import { DomSanitizer, SafeHtml } from "@angular/platform-browser";
import { RouterLink } from "@angular/router";
import { AdminI18nService } from "../shared/admin-i18n.service";
import { newsletterAdminCopy } from "./newsletter-admin-copy";
import {
  Campaign,
  NewsletterAdminApi,
  NewsletterContent,
  NewsletterLanguage,
} from "./newsletter-admin.api";

const POLL_MS = 3_000;

/** Write a discount newsletter in hy/ru/en, preview, test, then send to all. */
@Component({
  selector: "app-admin-newsletter-compose",
  imports: [DatePipe, RouterLink],
  templateUrl: "./newsletter-compose-page.html",
  styleUrls: ["../shared/catalog.scss", "./newsletter-admin.scss"],
})
export class NewsletterComposePage {
  readonly i18n = inject(AdminI18nService);
  private readonly api = inject(NewsletterAdminApi);
  private readonly sanitizer = inject(DomSanitizer);
  readonly copy = computed(() => newsletterAdminCopy[this.i18n.locale()]);
  readonly languages: readonly NewsletterLanguage[] = ["hy", "ru", "en"];
  readonly tab = signal<NewsletterLanguage>("hy");
  readonly content = signal<NewsletterContent>({
    hy: { subject: "", body: "" },
    ru: { subject: "", body: "" },
    en: { subject: "", body: "" },
  });
  readonly complete = computed(() =>
    this.languages.every((language) => {
      const part = this.content()[language];
      return part.subject.trim() !== "" && part.body.trim() !== "";
    }),
  );
  readonly attempted = signal(false);
  readonly busy = signal(false);
  readonly notice = signal<{ text: string; warn: boolean } | null>(null);
  readonly previews = signal<
    { language: NewsletterLanguage; subject: string; html: SafeHtml }[]
  >([]);
  readonly activeCount = signal<number | null>(null);
  readonly confirming = signal(false);
  readonly confirmText = signal("");
  readonly campaign = signal<Campaign | null>(null);
  readonly recent = signal<Campaign[]>([]);
  private pollTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.pollTimer));
    this.api.campaigns().subscribe({
      next: (campaigns) => {
        this.recent.set(campaigns);
        const sending = campaigns.find((item) => item.status === "SENDING");
        if (sending) this.track(sending);
      },
      error: () => undefined,
    });
  }

  update(field: "subject" | "body", value: string): void {
    const language = this.tab();
    this.content.update((content) => ({
      ...content,
      [language]: { ...content[language], [field]: value },
    }));
  }

  missing(language: NewsletterLanguage): boolean {
    const part = this.content()[language];
    return this.attempted() && (!part.subject.trim() || !part.body.trim());
  }

  preview(): void {
    if (!this.ready()) return;
    this.busy.set(true);
    this.api.preview(this.content()).subscribe({
      next: (result) => {
        this.busy.set(false);
        this.previews.set(
          this.languages.map((language) => ({
            language,
            subject: result[language].subject,
            // Rendered by our API from escaped text; shown in a sandboxed frame.
            html: this.sanitizer.bypassSecurityTrustHtml(result[language].html),
          })),
        );
      },
      error: () => this.fail(this.copy().error),
    });
  }

  sendTest(): void {
    if (!this.ready()) return;
    this.busy.set(true);
    this.api.sendTest(this.content()).subscribe({
      next: (result) => {
        this.busy.set(false);
        this.notice.set(
          result.sent > 0
            ? { text: `${this.copy().testSent} ${result.to}`, warn: false }
            : { text: this.copy().testFailed, warn: true },
        );
      },
      error: () => this.fail(this.copy().testFailed),
    });
  }

  /** First step: show how many people will get it and ask to type SEND. */
  askToSend(): void {
    if (!this.ready()) return;
    this.busy.set(true);
    this.api.stats().subscribe({
      next: (stats) => {
        this.busy.set(false);
        this.activeCount.set(stats.active);
        if (stats.active === 0) {
          this.notice.set({ text: this.copy().noSubscribers, warn: true });
          return;
        }
        this.confirmText.set("");
        this.confirming.set(true);
      },
      error: () => this.fail(this.copy().error),
    });
  }

  confirmMessage(): string {
    return this.copy().confirmText.replace(
      "{count}",
      String(this.activeCount() ?? 0),
    );
  }

  cancel(): void {
    this.confirming.set(false);
    this.confirmText.set("");
  }

  send(): void {
    if (this.confirmText() !== "SEND" || this.busy()) return;
    this.busy.set(true);
    this.api.send(this.content()).subscribe({
      next: (campaign) => {
        this.busy.set(false);
        this.confirming.set(false);
        this.track(campaign);
      },
      error: (error: unknown) => {
        const conflict =
          error instanceof HttpErrorResponse && error.status === 409;
        this.confirming.set(false);
        this.fail(conflict ? this.copy().busy : this.copy().error);
      },
    });
  }

  percent(campaign: Campaign): number {
    const done = campaign.sent + campaign.failed + campaign.skipped;
    return campaign.total ? Math.round((done / campaign.total) * 100) : 100;
  }

  private ready(): boolean {
    this.attempted.set(true);
    this.notice.set(null);
    if (this.busy()) return false;
    if (!this.complete()) {
      this.notice.set({ text: this.copy().required, warn: true });
      return false;
    }
    return true;
  }

  private track(campaign: Campaign): void {
    this.campaign.set(campaign);
    clearTimeout(this.pollTimer);
    if (campaign.status !== "SENDING") {
      this.api.campaigns().subscribe({
        next: (campaigns) => this.recent.set(campaigns),
        error: () => undefined,
      });
      return;
    }
    this.pollTimer = setTimeout(() => {
      this.api.campaign(campaign.id).subscribe({
        next: (next) => this.track(next),
        error: () => this.track(campaign),
      });
    }, POLL_MS);
  }

  private fail(text: string): void {
    this.busy.set(false);
    this.notice.set({ text, warn: true });
  }
}
