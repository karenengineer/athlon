import {
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  viewChild,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { AnalyticsService } from "../../core/analytics/analytics.service";
import { ConsentService } from "../../core/analytics/consent.service";
import { I18nService } from "../../core/i18n/i18n.service";
import { consentCopy } from "./consent-copy";

/**
 * Analytics cookie banner. Shown only when an analytics ID is configured and
 * the visitor has not chosen yet (or reopened it from the footer). While it
 * is open, <body> gets `consent-open` and `--consent-banner-height`, so the
 * floating buttons move up and the page bottom stays reachable.
 */
@Component({
  selector: "app-consent-banner",
  imports: [RouterLink],
  template: `
    @if (visible()) {
      <section
        #panel
        class="consent"
        role="region"
        data-testid="consent-banner"
        [attr.aria-label]="copy().label"
      >
        <p>
          {{ copy().text }}
          <a [routerLink]="['/', i18n.locale(), 'privacy']">{{
            copy().privacy
          }}</a>
        </p>
        <div class="actions">
          <button
            type="button"
            class="decline"
            data-testid="consent-decline"
            (click)="consent.set('denied')"
          >
            {{ copy().decline }}
          </button>
          <button
            type="button"
            class="accept"
            data-testid="consent-accept"
            (click)="consent.set('granted')"
          >
            {{ copy().accept }}
          </button>
        </div>
      </section>
    }
  `,
  styles: `
    .consent {
      position: fixed;
      z-index: 120;
      right: max(12px, env(safe-area-inset-right));
      bottom: max(12px, env(safe-area-inset-bottom));
      left: max(12px, env(safe-area-inset-left));
      max-width: 620px;
      margin-inline: auto;
      display: flex;
      align-items: center;
      gap: 12px 18px;
      padding: 14px 16px;
      border: 1px solid rgb(255 255 255 / 12%);
      border-radius: 16px;
      color: #e9e9ec;
      background: #171719;
      box-shadow: 0 14px 36px rgb(0 0 0 / 30%);
      font-size: 0.9rem;
      line-height: 1.45;
    }
    p {
      flex: 1;
      margin: 0;
    }
    a {
      margin-left: 4px;
      color: #fff;
      text-decoration: underline;
      text-underline-offset: 2px;
      white-space: nowrap;
    }
    .actions {
      display: flex;
      flex: 0 0 auto;
      gap: 8px;
    }
    button {
      min-height: 44px;
      padding: 0 16px;
      border-radius: 10px;
      font: inherit;
      font-weight: 800;
      cursor: pointer;
    }
    .decline {
      border: 1px solid #4a4a50;
      color: #fff;
      background: transparent;
    }
    .accept {
      border: 0;
      color: #080809;
      background: #fff;
    }
    button:focus-visible,
    a:focus-visible {
      outline: 2px solid #fff;
      outline-offset: 2px;
    }
    @media (max-width: 560px) {
      .consent {
        flex-direction: column;
        align-items: stretch;
      }
      .actions button {
        flex: 1;
      }
    }
  `,
})
export class ConsentBanner {
  readonly i18n = inject(I18nService);
  readonly consent = inject(ConsentService);
  private readonly analytics = inject(AnalyticsService);
  private readonly document = inject(DOCUMENT);
  readonly copy = computed(() => consentCopy[this.i18n.locale()]);
  readonly visible = computed(
    () =>
      this.analytics.configured() &&
      (this.consent.choice() === null || this.consent.reopened()),
  );
  private readonly panel = viewChild<ElementRef<HTMLElement>>("panel");

  constructor() {
    let observer: ResizeObserver | undefined;
    const body = this.document.body;
    const root = this.document.documentElement;
    const clear = () => {
      observer?.disconnect();
      observer = undefined;
      body.classList.remove("consent-open");
      root.style.removeProperty("--consent-banner-height");
    };
    effect(() => {
      const panel = this.panel()?.nativeElement;
      clear();
      if (!panel) return;
      const update = () =>
        root.style.setProperty(
          "--consent-banner-height",
          `${Math.ceil(panel.getBoundingClientRect().height) + 12}px`,
        );
      update();
      body.classList.add("consent-open");
      if (typeof ResizeObserver !== "undefined") {
        observer = new ResizeObserver(update);
        observer.observe(panel);
      }
    });
    inject(DestroyRef).onDestroy(clear);
  }
}
