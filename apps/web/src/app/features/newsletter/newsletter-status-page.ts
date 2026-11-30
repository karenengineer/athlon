import { Component, computed, DestroyRef, inject, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { combineLatest } from "rxjs";
import { I18nService } from "../../core/i18n/i18n.service";
import { createPageMetadata } from "../../core/seo/page-metadata";
import { newsletterCopy } from "./newsletter-copy";

type Kind = "confirmed" | "unsubscribed";
type Status = "ok" | "invalid" | "expired";

/** Where the confirm and unsubscribe links in newsletter emails land. */
@Component({
  selector: "app-newsletter-status-page",
  imports: [RouterLink],
  template: `
    <section class="status" [class.ok]="status() === 'ok'">
      <span class="icon" aria-hidden="true">{{
        status() === "ok" ? "✓" : "!"
      }}</span>
      <h1 data-testid="newsletter-status-title">{{ text().title }}</h1>
      <p>{{ text().body }}</p>
      <a class="button" [routerLink]="['/', i18n.locale(), 'catalog']">{{
        copy().toCatalog
      }}</a>
    </section>
  `,
  styles: `
    :host {
      display: block;
      padding: 48px 16px 72px;
      background: #f0f0f2;
    }
    .status {
      max-width: 560px;
      margin: 0 auto;
      padding: 32px 24px;
      border-radius: 18px;
      background: #fff;
      text-align: center;
    }
    .icon {
      width: 56px;
      height: 56px;
      display: inline-grid;
      place-items: center;
      border-radius: 50%;
      color: #fff;
      background: #b0124f;
      font-size: 1.6rem;
      font-weight: 900;
    }
    .ok .icon {
      background: #1f7a3f;
    }
    h1 {
      margin: 16px 0 8px;
      color: #171719;
      font-size: 1.6rem;
      font-weight: 900;
    }
    p {
      margin: 0 0 24px;
      color: #4d4d55;
      line-height: 1.5;
    }
    .button {
      min-height: 48px;
      display: inline-flex;
      align-items: center;
      padding: 0 22px;
      border-radius: 12px;
      color: #fff;
      background: #171719;
      font-weight: 900;
      text-decoration: none;
    }
  `,
})
export class NewsletterStatusPage {
  readonly i18n = inject(I18nService);
  private readonly route = inject(ActivatedRoute);
  private readonly metadata = createPageMetadata();
  readonly copy = computed(() => newsletterCopy[this.i18n.locale()]);
  readonly kind = signal<Kind>("confirmed");
  readonly status = signal<Status>("ok");
  readonly text = computed(() => {
    const copy = this.copy();
    if (this.kind() === "unsubscribed") {
      return this.status() === "ok"
        ? { title: copy.unsubscribedTitle, body: copy.unsubscribedText }
        : {
            title: copy.unsubscribeInvalidTitle,
            body: copy.unsubscribeInvalidText,
          };
    }
    if (this.status() === "expired")
      return { title: copy.expiredTitle, body: copy.expiredText };
    if (this.status() === "invalid")
      return { title: copy.invalidTitle, body: copy.invalidText };
    return { title: copy.confirmedTitle, body: copy.confirmedText };
  });

  constructor() {
    combineLatest([
      this.route.data,
      this.route.queryParamMap,
      this.route.parent!.paramMap,
    ])
      .pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe(([data, query, parent]) => {
        this.i18n.setLocale(parent.get("locale"));
        this.kind.set(
          data["newsletter"] === "unsubscribed" ? "unsubscribed" : "confirmed",
        );
        const status = query.get("status");
        this.status.set(
          status === "invalid" || status === "expired" ? status : "ok",
        );
        this.metadata.set({
          title: `${this.text().title} | ATHLON`,
          description: this.text().body,
          noindex: true,
        });
      });
  }
}
