import { DOCUMENT, isPlatformBrowser, ViewportScroller } from "@angular/common";
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  PLATFORM_ID,
  viewChild,
} from "@angular/core";
import { takeUntilDestroyed, toSignal } from "@angular/core/rxjs-interop";
import {
  ActivatedRoute,
  NavigationEnd,
  Router,
  RouterOutlet,
} from "@angular/router";
import { BasketService } from "../../core/basket/basket.service";
import { BasketBumpDirective } from "../../shared/basket-bump/basket-bump.directive";
import { I18nService } from "../../core/i18n/i18n.service";
import { PwaBanners } from "../../shared/pwa-banners/pwa-banners";
import { ConsentBanner } from "../../shared/consent-banner/consent-banner";
import { BasketDrawer } from "../../features/basket/basket-drawer";
import { BasketDrawerService } from "../../core/basket/basket-drawer.service";
import { filter, map } from "rxjs";
import { Footer } from "../footer/footer";
import { Header } from "../header/header";
import { INSTAGRAM_DM_URL } from "../../core/social-links";
import { AnalyticsService } from "../../core/analytics/analytics.service";
import { ConsentService } from "../../core/analytics/consent.service";

@Component({
  selector: "app-public-shell",
  imports: [
    Header,
    Footer,
    RouterOutlet,
    BasketBumpDirective,
    PwaBanners,
    BasketDrawer,
    ConsentBanner,
  ],
  template: `
    <div class="dark-shell" data-testid="header-spacer">
      <app-header #siteHeader data-testid="fixed-header" />
    </div>
    <app-pwa-banners part="offline" />
    <main><router-outlet /></main>
    <div class="footer-shell"><app-footer /></div>
    <app-pwa-banners [quiet]="checkoutFlow()" [held]="consentOpen()" />
    <app-consent-banner />
    @if (!checkoutFlow()) {
      <app-basket-drawer />
    }
    <a
      class="floating-instagram"
      data-testid="floating-instagram-link"
      [href]="instagramDmUrl"
      target="_blank"
      rel="noopener"
      [attr.aria-label]="i18n.t('instagramDmLabel')"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.8" class="dot" />
      </svg>
      <span>{{ i18n.t("instagramDm") }}</span>
    </a>
    <a
      class="floating-basket"
      data-testid="floating-basket-link"
      [attr.href]="'/' + i18n.locale() + '/basket'"
      [class.is-hidden]="basketPage()"
      [attr.aria-label]="i18n.t('basket')"
      [appBasketBump]="basket.totalQuantity()"
      basketBumpBadge="span"
      aria-haspopup="dialog"
      (click)="openBasket($event)"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path
          d="M3 4h2.2l2.1 10.2a2 2 0 0 0 2 1.6h7.5a2 2 0 0 0 1.9-1.4l1.4-5.4H6.2"
        />
        <circle cx="9.2" cy="20" r="1.3" />
        <circle cx="17.2" cy="20" r="1.3" />
      </svg>
      <span data-testid="floating-basket-count">{{
        basket.totalQuantity()
      }}</span>
    </a>
  `,
  styles: `
    :host {
      display: block;
      min-height: 100dvh;
      background: #080809;
    }
    .dark-shell,
    .footer-shell {
      background: #080809;
    }
    /* The header stays on screen: a full-width black bar fixed to the top,
       with its content centred. The shell keeps its height free below it. */
    .dark-shell {
      height: var(--header-height);
    }
    app-header {
      position: fixed;
      z-index: 11;
      top: 0;
      right: 0;
      left: 0;
      background: #080809;
      box-shadow: 0 1px 0 rgb(255 255 255 / 8%);
    }
    main {
      min-height: 60vh;
      background: #f0f0f2;
    }
    .floating-instagram {
      position: fixed;
      z-index: 100;
      left: max(16px, env(safe-area-inset-left));
      bottom: max(18px, env(safe-area-inset-bottom));
      height: 48px;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 0 18px 0 14px;
      border-radius: 999px;
      color: #fff;
      background: #e1306c;
      box-shadow: 0 10px 28px rgb(0 0 0 / 24%);
      font-size: 0.95rem;
      font-weight: 700;
      text-decoration: none;
    }
    /* Above the open bottom card (cookie banner, install card or update
       bar), never on top of it (see shared/bottom-card). */
    :host-context(body.bottom-card-open) .floating-instagram,
    :host-context(body.bottom-card-open) .floating-basket {
      bottom: calc(
        max(18px, env(safe-area-inset-bottom)) + var(--bottom-card-height, 0px)
      );
    }
    .floating-instagram:active {
      transform: scale(0.96);
    }
    .floating-instagram:focus-visible {
      outline: 2px solid #fff;
      outline-offset: 3px;
    }
    .floating-instagram svg {
      width: 20px;
      height: 20px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
    }
    .floating-instagram .dot {
      fill: currentColor;
      stroke: none;
    }
    .floating-basket {
      position: fixed;
      z-index: 100;
      right: max(18px, env(safe-area-inset-right));
      bottom: max(18px, env(safe-area-inset-bottom));
      width: 62px;
      height: 62px;
      display: grid;
      place-items: center;
      border: 1px solid #2d2d31;
      border-radius: 50%;
      color: black;
      background: white;
      box-shadow: 0 18px 48px rgb(0 0 0 / 28%);
      text-decoration: none;
    }
    .floating-basket.is-hidden {
      display: none;
    }
    .floating-basket svg {
      width: 28px;
      height: 28px;
      fill: none;
      stroke: currentColor;
      stroke-linecap: round;
      stroke-linejoin: round;
      stroke-width: 1.8;
    }
    .floating-basket span {
      position: absolute;
      top: -5px;
      right: -5px;
      min-width: 25px;
      height: 25px;
      display: grid;
      place-items: center;
      border: 2px solid #f0f0f2;
      border-radius: 999px;
      color: #111113;
      background: #fff;
      font-size: 0.78rem;
      font-weight: 900;
    }
  `,
})
export class PublicShell {
  private readonly analytics = inject(AnalyticsService);
  private readonly consent = inject(ConsentService);
  private readonly route = inject(ActivatedRoute);
  private readonly document = inject(DOCUMENT);
  readonly basket = inject(BasketService);
  readonly instagramDmUrl = INSTAGRAM_DM_URL;
  private readonly basketDrawer = inject(BasketDrawerService);

  /** The floating basket opens the slide-out basket; modified clicks still navigate. */
  openBasket(event: MouseEvent): void {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    this.basketDrawer.open();
  }

  readonly i18n = inject(I18nService);
  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  /** The floating basket is hidden on the basket page itself. */
  readonly basketPage = computed(() =>
    /^\/[a-z]{2}\/basket(\?|#|$)/.test(this.url()),
  );
  /** The analytics cookie banner is waiting for an answer. */
  readonly consentOpen = computed(
    () =>
      this.analytics.configured() &&
      (this.consent.choice() === null || this.consent.reopened()),
  );
  /** Basket, bank return and review pages: no install suggestion there. */
  readonly checkoutFlow = computed(() =>
    /^\/[a-z]{2}\/(basket|payment|review)(\/|\?|$)/.test(this.url()),
  );
  private readonly siteHeader = viewChild.required("siteHeader", {
    read: ElementRef<HTMLElement>,
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    const browser = isPlatformBrowser(inject(PLATFORM_ID));
    // Jumps to #anchors (e.g. Checkout → #checkout) land below the fixed header.
    inject(ViewportScroller).setOffset(() => [
      0,
      Math.ceil(
        this.siteHeader().nativeElement.getBoundingClientRect().height,
      ) + 12,
    ]);
    // CSS gives a close default; measuring keeps the spacer, sticky panels
    // and anchor scrolling exact when the header wraps or fonts load.
    afterNextRender(() => {
      const view = this.document.defaultView;
      if (!browser || !view || !("ResizeObserver" in view)) return;
      const root = this.document.documentElement;
      const header = this.siteHeader().nativeElement;
      const observer = new view.ResizeObserver(() => {
        const height = Math.ceil(header.getBoundingClientRect().height);
        if (height > 0)
          root.style.setProperty("--header-height", `${height}px`);
      });
      observer.observe(header);
      destroyRef.onDestroy(() => {
        observer.disconnect();
        root.style.removeProperty("--header-height");
      });
    });

    this.route.paramMap
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe((params) => {
        this.i18n.setLocale(params.get("locale"));
        this.document.documentElement.lang = this.i18n.locale();
      });
  }
}
