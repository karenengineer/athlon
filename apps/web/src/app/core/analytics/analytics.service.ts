import { DOCUMENT } from "@angular/common";
import {
  computed,
  DestroyRef,
  effect,
  inject,
  Injectable,
  PLATFORM_ID,
  signal,
  untracked,
} from "@angular/core";
import { isPlatformBrowser } from "@angular/common";
import { NavigationEnd, Router } from "@angular/router";
import { filter } from "rxjs";
import type { Product } from "../api/catalog.models";
import type { BasketItem } from "../basket/basket.service";
import { I18nService } from "../i18n/i18n.service";
import { AnalyticsConfig, readAnalyticsConfig } from "./analytics-config";
import {
  analyticsUrl,
  contactChannel,
  isTrackablePath,
} from "./analytics-privacy";
import { MetaPixel, type PixelEvent } from "./meta-pixel";
import { ConsentService } from "./consent.service";

/** GA4 e-commerce item. Product data only: never anything about the shopper. */
export interface AnalyticsItem {
  item_id: string;
  item_name: string;
  item_brand?: string;
  item_category?: string;
  item_list_name?: string;
  index?: number;
  price?: number;
  quantity: number;
}

type ItemSource = Pick<Product, "sku" | "name" | "price"> &
  Partial<Pick<Product, "brand" | "category">>;
type BasketLike = Pick<BasketItem, "sku" | "name" | "price" | "quantity"> &
  Partial<Pick<BasketItem, "brand" | "category">>;

type Gtag = (...args: unknown[]) => void;
type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: Gtag;
  clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
  [key: `ga-disable-${string}`]: boolean;
};

export const PURCHASES_STORAGE_KEY = "athlon_analytics_purchases_v1";
/** Longest we hold a bank redirect so the add_payment_info hit can leave. */
export const LEAVE_TIMEOUT_MS = 800;
/**
 * Google Analytics cannot report in Armenian dram (AMD is not a supported
 * currency, so revenue sent as AMD would be dropped). Values are the exact
 * AMD amounts, labelled USD to match the property's reporting currency:
 * in GA4 reports, read "$29,000" as ֏29,000.
 */
const CURRENCY = "USD";

function price(value: string | null | undefined): number | undefined {
  const number = Number(value);
  return value !== null && value !== undefined && Number.isFinite(number)
    ? number
    : undefined;
}

export function toAnalyticsItem(
  source: ItemSource | BasketLike,
  quantity = "quantity" in source ? source.quantity : 1,
): AnalyticsItem {
  const item: AnalyticsItem = {
    item_id: source.sku,
    item_name: source.name,
    quantity,
  };
  const brand = source.brand?.name;
  const category = source.category?.name;
  const amount = price(source.price);
  if (brand) item.item_brand = brand;
  if (category) item.item_category = category;
  if (amount !== undefined) item.price = amount;
  return item;
}

function value(items: AnalyticsItem[]): number {
  return items.reduce(
    (sum, item) => sum + (item.price ?? 0) * item.quantity,
    0,
  );
}

/**
 * Google Analytics 4 (and optionally Microsoft Clarity) for the storefront.
 *
 * - Nothing loads during SSR, on admin or token pages, or before the visitor
 *   accepts analytics cookies (Google Consent Mode v2; ads always denied).
 * - Components call the typed methods below, never gtag directly. Every
 *   method is a no-op while analytics is off or not consented.
 * - Only product data is sent: never names, emails, phones, addresses or
 *   payment details, and URLs are reduced by analyticsUrl().
 */
@Injectable({ providedIn: "root" })
export class AnalyticsService {
  private readonly document = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly consent = inject(ConsentService);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly config = signal<AnalyticsConfig>({
    ga4Id: "",
    clarityId: "",
  });
  readonly marketingConfigured = computed(() => !!this.config().pixelId);
  readonly marketingActive = computed(
    () => this.marketingConfigured() && this.consent.marketing() === "granted",
  );
  private readonly meta = new MetaPixel(this.document);
  private lastMetaPage = -1;
  private lastMetaView = -1;
  private currentProduct?: { slug: string; item: AnalyticsItem };
  private started = false;
  private gaLoaded = false;
  private clarityLoaded = false;
  private lastSearch = "";
  private wasActive = false;

  /** At least one tool has an ID: the consent banner is needed. */
  readonly configured = computed(
    () =>
      !!(
        this.config().ga4Id ||
        this.config().clarityId ||
        this.marketingConfigured()
      ),
  );
  /** Events are sent only when configured and accepted. */
  readonly active = computed(
    () => this.configured() && this.consent.choice() === "granted",
  );

  constructor() {
    effect(() => {
      const active = this.active();
      untracked(() => {
        if (active) this.enable();
        else if (this.wasActive) this.disable();
      });
    });
    effect(() => {
      if (this.marketingActive()) untracked(() => this.metaPage());
      else this.meta.stop();
    });
    inject(DestroyRef).onDestroy(() => this.meta.stop());
    inject(DestroyRef).onDestroy(() =>
      this.document.removeEventListener("click", this.onClick, true),
    );
  }

  /** Called once in the browser after the first render (see App). */
  start(): void {
    if (!this.browser || this.started) return;
    this.started = true;
    this.config.set(readAnalyticsConfig(this.document));
    if (!this.configured()) return;
    const window = this.window();
    window.dataLayer = window.dataLayer ?? [];
    window.gtag =
      window.gtag ??
      function gtag() {
        // gtag.js reads the arguments object itself.
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer!.push(arguments);
      };
    window.gtag("consent", "default", {
      analytics_storage: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => {
        this.pageView();
        this.metaPage();
      });
    this.document.addEventListener("click", this.onClick, true);
  }

  // ---- Shopping funnel -------------------------------------------------

  viewItemList(listName: string, products: readonly Product[]): void {
    if (!products.length) return;
    this.event("view_item_list", {
      item_list_name: listName,
      items: products.map((product, index) => ({
        ...toAnalyticsItem(product, 1),
        item_list_name: listName,
        index,
      })),
    });
  }

  selectItem(listName: string, product: Product, index?: number): void {
    this.event("select_item", {
      item_list_name: listName,
      items: [
        {
          ...toAnalyticsItem(product, 1),
          item_list_name: listName,
          ...(index === undefined ? {} : { index }),
        },
      ],
    });
  }

  viewItem(product: Product): void {
    const item = toAnalyticsItem(product, 1);
    this.currentProduct = { slug: product.slug, item };
    this.metaPage();
    this.event("view_item", {
      currency: CURRENCY,
      value: item.price ?? 0,
      items: [item],
    });
  }

  addToCart(source: ItemSource | BasketLike, quantity: number): void {
    if (quantity > 0)
      this.pixel("AddToCart", [toAnalyticsItem(source, quantity)]);
    this.cartEvent("add_to_cart", source, quantity);
  }

  removeFromCart(source: ItemSource | BasketLike, quantity: number): void {
    this.cartEvent("remove_from_cart", source, quantity);
  }

  viewCart(items: readonly BasketLike[]): void {
    this.basketEvent("view_cart", items);
  }

  beginCheckout(items: readonly BasketLike[]): void {
    this.pixel(
      "InitiateCheckout",
      items.map((item) => toAnalyticsItem(item)),
    );
    this.basketEvent("begin_checkout", items);
  }

  addShippingInfo(items: readonly BasketLike[]): void {
    this.basketEvent("add_shipping_info", items);
  }

  /**
   * Card payment started; then leave for the bank. When analytics is active
   * the redirect waits for the hit (at most LEAVE_TIMEOUT_MS); otherwise it
   * happens at once.
   */
  addPaymentInfo(items: readonly BasketLike[], leave: () => void): void {
    if (!this.active() || !this.config().ga4Id || !this.trackableNow()) {
      leave();
      return;
    }
    let left = false;
    const go = () => {
      if (left) return;
      left = true;
      leave();
    };
    const timer = setTimeout(go, LEAVE_TIMEOUT_MS);
    this.basketEvent("add_payment_info", items, {
      payment_type: "card",
      transport_type: "beacon",
      event_callback: () => {
        clearTimeout(timer);
        go();
      },
    });
  }

  /** Bank-verified payment only. Sent once per order, also across reloads. */
  purchase(reference: string, items: readonly BasketLike[]): void {
    if ((!this.active() && !this.marketingActive()) || !reference) return;
    const sent = this.readPurchases();
    if (sent.includes(reference)) return;
    const mapped = items.map((item) => toAnalyticsItem(item));
    this.pixel("Purchase", mapped);
    this.event("purchase", {
      transaction_id: reference,
      currency: CURRENCY,
      value: value(mapped),
      items: mapped,
    });
    this.writePurchases([...sent, reference].slice(-20));
  }

  // ---- Other events ----------------------------------------------------

  search(term: string): void {
    const searchTerm = term.trim().slice(0, 100);
    if (searchTerm) this.event("search", { search_term: searchTerm });
  }

  signUp(method: "footer" | "checkout"): void {
    this.event("sign_up", { method });
  }

  contact(method: string): void {
    this.event("contact", { method });
  }

  // ---- Internals -------------------------------------------------------

  private cartEvent(
    name: string,
    source: ItemSource | BasketLike,
    quantity: number,
  ): void {
    if (quantity <= 0) return;
    const item = toAnalyticsItem(source, quantity);
    this.event(name, {
      currency: CURRENCY,
      value: (item.price ?? 0) * quantity,
      items: [item],
    });
  }

  private basketEvent(
    name: string,
    items: readonly BasketLike[],
    extra: Record<string, unknown> = {},
  ): void {
    if (!items.length) return;
    const mapped = items.map((item) => toAnalyticsItem(item));
    this.event(name, {
      currency: CURRENCY,
      value: value(mapped),
      items: mapped,
      ...extra,
    });
  }

  private metaPage(): void {
    if (!this.browser || !this.router.navigated) return;
    const nav = this.router.lastSuccessfulNavigation()?.id;
    if (nav === undefined) return;
    const current = this.currentProduct;
    if (
      current &&
      !this.currentUrl().pathname.endsWith(
        "/product/" + encodeURIComponent(current.slug),
      )
    )
      this.currentProduct = undefined;
    if (!this.marketingActive() || !this.trackableNow()) return;
    if (nav !== this.lastMetaPage) {
      this.lastMetaPage = nav;
      this.pixel("PageView");
    }
    if (this.currentProduct && nav !== this.lastMetaView) {
      this.lastMetaView = nav;
      this.pixel("ViewContent", [this.currentProduct.item]);
    }
  }

  private pixel(event: PixelEvent, items: AnalyticsItem[] = []): void {
    const id = this.config().pixelId;
    if (!id || !this.marketingActive() || !this.browser || !this.trackableNow())
      return;
    if (event !== "PageView" && !items.length) return;
    this.meta.send(id, event, items);
  }

  private event(name: string, params: Record<string, unknown>): void {
    if (!this.active() || !this.config().ga4Id || !this.trackableNow()) return;
    this.window().gtag?.("event", name, params);
  }

  private pageView(): void {
    if (!this.active()) return;
    const location = analyticsUrl(this.currentUrl().href);
    if (!location) return;
    if (this.config().ga4Id) {
      this.window().gtag?.("event", "page_view", {
        page_location: location,
        page_title: this.document.title,
        language: this.i18n.locale(),
      });
    }
    const url = this.currentUrl();
    if (/^\/[a-z]{2}\/catalog\/?$/.test(url.pathname)) {
      const term = url.searchParams.get("q")?.trim() ?? "";
      if (term && term !== this.lastSearch) this.search(term);
      this.lastSearch = term;
    }
  }

  private readonly onClick = (event: Event): void => {
    const link = (event.target as Element | null)?.closest?.("a[href]");
    const channel = link && contactChannel(link.getAttribute("href") ?? "");
    if (channel) this.contact(channel);
  };

  private enable(): void {
    if (!this.started || !this.browser) return;
    this.wasActive = true;
    const window = this.window();
    const { ga4Id, clarityId } = this.config();
    if (ga4Id) {
      window[`ga-disable-${ga4Id}`] = false;
      window.gtag?.("consent", "update", { analytics_storage: "granted" });
      if (!this.gaLoaded) {
        this.gaLoaded = true;
        window.gtag?.("js", new Date());
        // Page views are sent on each navigation (single-page app).
        window.gtag?.("config", ga4Id, { send_page_view: false });
        this.addScript(
          `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4Id)}`,
        );
      }
    }
    if (clarityId && !this.clarityLoaded && this.trackableNow()) {
      this.clarityLoaded = true;
      const clarity = ((...args: unknown[]) => {
        (clarity.q = clarity.q ?? []).push(args);
      }) as NonNullable<AnalyticsWindow["clarity"]>;
      window.clarity = window.clarity ?? clarity;
      this.addScript(
        `https://www.clarity.ms/tag/${encodeURIComponent(clarityId)}`,
      );
    }
    window.clarity?.("consent");
    // Before the router's first navigation ends, its NavigationEnd sends it.
    if (this.router.navigated) this.pageView();
  }

  private disable(): void {
    if (!this.started || !this.browser) return;
    this.wasActive = false;
    const window = this.window();
    const { ga4Id } = this.config();
    if (ga4Id) {
      window.gtag?.("consent", "update", { analytics_storage: "denied" });
      window[`ga-disable-${ga4Id}`] = true;
    }
    window.clarity?.("consent", false);
    this.removeAnalyticsCookies();
  }

  private trackableNow(): boolean {
    return isTrackablePath(this.currentUrl().pathname);
  }

  /**
   * The current page: the router's URL once its first navigation has
   * finished, the browser's address before that.
   */
  private currentUrl(): URL {
    const location = this.document.location;
    return this.router.navigated
      ? new URL(this.router.url, location.origin)
      : new URL(location.href);
  }

  private addScript(src: string): void {
    const script = this.document.createElement("script");
    script.async = true;
    script.src = src;
    this.document.head.appendChild(script);
  }

  private removeAnalyticsCookies(): void {
    const host = this.document.location.hostname;
    const domains = ["", host, `.${host.replace(/^www\./, "")}`];
    for (const entry of this.document.cookie.split(";")) {
      const name = entry.split("=")[0]?.trim() ?? "";
      if (!/^(_ga|_gid|_clck|_clsk|CLID)/.test(name)) continue;
      for (const domain of domains) {
        this.document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ""}`;
      }
    }
  }

  private readPurchases(): string[] {
    try {
      const parsed: unknown = JSON.parse(
        localStorage.getItem(PURCHASES_STORAGE_KEY) ?? "[]",
      );
      return Array.isArray(parsed)
        ? parsed.filter((entry): entry is string => typeof entry === "string")
        : [];
    } catch {
      return [];
    }
  }

  private writePurchases(references: string[]): void {
    try {
      localStorage.setItem(PURCHASES_STORAGE_KEY, JSON.stringify(references));
    } catch {
      // Without storage a reload could repeat the event; GA4 also
      // de-duplicates purchases by transaction_id.
    }
  }

  private window(): AnalyticsWindow {
    return this.document.defaultView as unknown as AnalyticsWindow;
  }
}
