import { DatePipe } from "@angular/common";
import { Component, computed, inject, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { RouterLink } from "@angular/router";
import { catchError, of, Subject, switchMap, tap } from "rxjs";
import { AdminI18nService } from "../shared/admin-i18n.service";
import { newsletterAdminCopy } from "./newsletter-admin-copy";
import {
  NewsletterAdminApi,
  NewsletterStats,
  SubscriberList,
  SubscriberStatus,
} from "./newsletter-admin.api";

/** Discount-news subscribers: counts, search and CSV export. */
@Component({
  selector: "app-admin-subscribers",
  imports: [DatePipe, RouterLink],
  templateUrl: "./subscribers-page.html",
  styleUrls: ["../shared/catalog.scss", "./newsletter-admin.scss"],
})
export class SubscribersPage {
  readonly i18n = inject(AdminI18nService);
  private readonly api = inject(NewsletterAdminApi);
  readonly copy = computed(() => newsletterAdminCopy[this.i18n.locale()]);
  readonly exporting = signal(false);
  readonly statuses: readonly SubscriberStatus[] = [
    "ACTIVE",
    "PENDING",
    "UNSUBSCRIBED",
  ];
  readonly stats = signal<NewsletterStats | null>(null);
  readonly list = signal<SubscriberList | null>(null);
  readonly failed = signal(false);
  readonly q = signal("");
  readonly status = signal<SubscriberStatus | "">("");
  readonly page = signal(1);
  private readonly reload = new Subject<void>();

  constructor() {
    this.api.stats().subscribe({
      next: (stats) => this.stats.set(stats),
      error: () => this.failed.set(true),
    });
    this.reload
      .pipe(
        tap(() => this.failed.set(false)),
        switchMap(() =>
          this.api
            .subscribers(this.q().trim(), this.status(), this.page())
            .pipe(catchError(() => of(null))),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((list) => {
        this.failed.set(list === null);
        this.list.set(list);
      });
    this.reload.next();
  }

  statusLabel(status: SubscriberStatus): string {
    const copy = this.copy();
    return status === "ACTIVE"
      ? copy.active
      : status === "PENDING"
        ? copy.pending
        : copy.unsubscribed;
  }

  search(event: Event): void {
    event.preventDefault();
    this.page.set(1);
    this.reload.next();
  }

  /** Downloads ACTIVE subscribers through the admin session. */
  exportCsv(): void {
    this.exporting.set(true);
    this.api.exportCsv().subscribe({
      next: (blob) => {
        this.exporting.set(false);
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `athlon-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 0);
      },
      error: () => {
        this.exporting.set(false);
        this.failed.set(true);
      },
    });
  }

  goTo(page: number): void {
    this.page.set(page);
    this.reload.next();
  }
}
