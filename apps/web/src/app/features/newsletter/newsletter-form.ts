import { HttpClient } from "@angular/common/http";
import { Component, computed, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { API_BASE_URL } from "../../core/api/api-base-url";
import { I18nService } from "../../core/i18n/i18n.service";
import { AnalyticsService } from "../../core/analytics/analytics.service";
import { newsletterCopy } from "./newsletter-copy";

type FormState = "idle" | "sending" | "sent" | "error";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * "Subscribe to our discount news" form. It makes no request until the
 * visitor submits it, so static pages stay free of API calls.
 */
@Component({
  selector: "app-newsletter-form",
  imports: [RouterLink],
  template: `
    <form
      class="newsletter"
      data-testid="newsletter-form"
      novalidate
      (submit)="submit($event)"
    >
      <h2 id="newsletter-heading">{{ copy().heading }}</h2>
      <p class="intro">{{ copy().intro }}</p>
      @if (state() === "sent") {
        <p class="notice" role="status" data-testid="newsletter-sent">
          ✓ {{ copy().success }}
        </p>
      } @else {
        <div class="row">
          <label class="visually-hidden" for="newsletter-email">{{
            copy().emailLabel
          }}</label>
          <input
            id="newsletter-email"
            name="email"
            type="email"
            inputmode="email"
            autocomplete="email"
            maxlength="320"
            [placeholder]="copy().placeholder"
            [value]="email()"
            [disabled]="state() === 'sending'"
            [attr.aria-invalid]="emailError() ? 'true' : null"
            [attr.aria-describedby]="emailError() ? 'newsletter-error' : null"
            (input)="email.set($any($event.target).value)"
          />
          <button
            type="submit"
            data-testid="newsletter-submit"
            [disabled]="state() === 'sending'"
          >
            {{ state() === "sending" ? copy().sending : copy().submit }}
          </button>
        </div>
        <label class="consent" for="newsletter-consent">
          <input
            id="newsletter-consent"
            name="consent"
            type="checkbox"
            data-testid="newsletter-consent"
            [checked]="consent()"
            [disabled]="state() === 'sending'"
            [attr.aria-invalid]="consentError() ? 'true' : null"
            (change)="consent.set($any($event.target).checked)"
          />
          <span
            >{{ copy().consentBefore
            }}<a [routerLink]="['/', i18n.locale(), 'privacy']">{{
              copy().consentLink
            }}</a
            >{{ copy().consentAfter }}</span
          >
        </label>
        @if (message(); as text) {
          <p
            id="newsletter-error"
            class="error"
            role="alert"
            data-testid="newsletter-error"
          >
            {{ text }}
          </p>
        }
      }
    </form>
  `,
  styles: `
    .newsletter {
      width: 100%;
      max-width: 560px;
      display: grid;
      gap: 10px;
    }
    h2 {
      margin: 0;
      color: #fff;
      font-size: 1.15rem;
      font-weight: 900;
    }
    .intro {
      margin: 0;
      color: #a2a2a8;
      font-size: 0.875rem;
    }
    .row {
      display: flex;
      gap: 8px;
    }
    input[type="email"] {
      min-width: 0;
      min-height: 46px;
      flex: 1;
      padding: 10px 14px;
      border: 1px solid #3b3b3f;
      border-radius: 10px;
      color: #fff;
      background: #171719;
      font: inherit;
      /* >= 16px prevents iOS Safari from auto-zooming on focus */
      font-size: 1rem;
    }
    input[type="email"]:focus-visible {
      border-color: #fff;
      outline: 0;
    }
    input[aria-invalid="true"] {
      border-color: #ff6b8b;
    }
    button {
      min-height: 46px;
      padding: 0 18px;
      border: 0;
      border-radius: 10px;
      color: #080809;
      background: #fff;
      font: inherit;
      font-size: 1rem;
      font-weight: 900;
      cursor: pointer;
    }
    button:disabled {
      opacity: 0.7;
      cursor: wait;
    }
    .consent {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      color: #c5c5c8;
      font-size: 0.85rem;
      line-height: 1.45;
      cursor: pointer;
    }
    .consent input {
      flex: 0 0 auto;
      width: 20px;
      height: 20px;
      margin: 1px 0 0;
      accent-color: #fff;
    }
    .consent input[aria-invalid="true"] {
      outline: 2px solid #ff6b8b;
      outline-offset: 2px;
    }
    .consent a {
      margin: 0;
      color: #fff;
      text-decoration: underline;
      text-underline-offset: 2px;
    }
    .notice {
      margin: 0;
      padding: 12px 14px;
      border-radius: 10px;
      color: #d8f5e1;
      background: #173a24;
      font-weight: 700;
    }
    .error {
      margin: 0;
      color: #ff8fa6;
      font-size: 0.875rem;
      font-weight: 700;
    }
    .visually-hidden {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
    }
    @media (max-width: 420px) {
      .row {
        flex-direction: column;
      }
    }
  `,
})
export class NewsletterForm {
  readonly i18n = inject(I18nService);
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly analytics = inject(AnalyticsService);
  readonly copy = computed(() => newsletterCopy[this.i18n.locale()]);
  readonly email = signal("");
  readonly consent = signal(false);
  readonly state = signal<FormState>("idle");
  readonly attempted = signal(false);
  readonly emailError = computed(
    () => this.attempted() && !emailPattern.test(this.email().trim()),
  );
  readonly consentError = computed(() => this.attempted() && !this.consent());
  readonly message = computed(() => {
    if (this.emailError()) return this.copy().invalidEmail;
    if (this.consentError()) return this.copy().consentRequired;
    return this.state() === "error" ? this.copy().error : "";
  });

  submit(event: Event): void {
    event.preventDefault();
    if (this.state() === "sending") return;
    this.attempted.set(true);
    if (this.emailError() || this.consentError()) return;
    this.state.set("sending");
    this.http
      .post(`${this.baseUrl}/public/newsletter/subscribe`, {
        email: this.email().trim(),
        locale: this.i18n.locale(),
        source: "footer",
        consent: true,
      })
      .subscribe({
        next: () => {
          this.state.set("sent");
          this.analytics.signUp("footer");
        },
        error: () => this.state.set("error"),
      });
  }
}
