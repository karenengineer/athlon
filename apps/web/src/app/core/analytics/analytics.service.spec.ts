import { MetaPixel } from "./meta-pixel";
import { Component, PLATFORM_ID } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import type { Product } from "../api/catalog.models";
import { BasketService } from "../basket/basket.service";
import { I18nService } from "../i18n/i18n.service";
import { CLARITY_META, GA4_META } from "./analytics-config";
import {
  AnalyticsService,
  LEAVE_TIMEOUT_MS,
  PURCHASES_STORAGE_KEY,
} from "./analytics.service";
import { CONSENT_STORAGE_KEY, ConsentService } from "./consent.service";

@Component({ template: "" })
class Blank {}

type TestWindow = Window & {
  dataLayer?: unknown[];
  gtag?: unknown;
  clarity?: unknown;
  [key: string]: unknown;
};

const win = window as unknown as TestWindow;
const GA = "G-TEST12345";

const product = (overrides: Partial<Product> = {}): Product => ({
  id: "p1",
  sku: "ON-WHEY-907",
  slug: "on-whey",
  name: "ON Gold Standard Whey",
  shortDescription: null,
  price: "29000",
  currency: "AMD",
  availability: "IN_STOCK",
  featured: false,
  isNew: false,
  category: { slug: "protein", name: "Protein" },
  brand: { slug: "on", name: "Optimum Nutrition" },
  images: [],
  ...overrides,
});

/** All gtag calls as plain arrays. */
const calls = () =>
  (win.dataLayer ?? []).map((entry) => Array.from(entry as ArrayLike<unknown>));
const events = (name?: string) =>
  calls().filter(
    (call) => call[0] === "event" && (name === undefined || call[1] === name),
  );
const scripts = () =>
  Array.from(document.head.querySelectorAll("script")).map(
    (script) => script.src,
  );

describe("AnalyticsService", () => {
  const setMeta = (name: string, content: string) => {
    const meta = document.createElement("meta");
    meta.name = name;
    meta.content = content;
    document.head.appendChild(meta);
  };

  const setup = async (
    options: { ga?: string; clarity?: string; consent?: string } = {},
  ) => {
    if (options.ga !== "") setMeta(GA4_META, options.ga ?? GA);
    if (options.clarity) setMeta(CLARITY_META, options.clarity);
    if (options.consent)
      localStorage.setItem(
        CONSENT_STORAGE_KEY,
        JSON.stringify({ choice: options.consent }),
      );
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: "**", component: Blank }])],
    });
    const router = TestBed.inject(Router);
    await router.navigateByUrl("/en");
    const analytics = TestBed.inject(AnalyticsService);
    analytics.start();
    TestBed.tick();
    return {
      analytics,
      router,
      consent: TestBed.inject(ConsentService),
      go: async (url: string) => {
        await router.navigateByUrl(url);
        TestBed.tick();
      },
    };
  };

  it("delivers only the current view on consent, once per navigation, then stops", async () => {
    setMeta("athlon:meta-pixel", "1234567890");
    const send = vi
      .spyOn(MetaPixel.prototype, "send")
      .mockImplementation(() => {});
    const stop = vi.spyOn(MetaPixel.prototype, "stop");
    try {
      const { go, consent, analytics } = await setup({ ga: "" });
      await go("/en/product/on-whey");
      analytics.viewItem(product());
      expect(send).not.toHaveBeenCalled();
      consent.set("granted", "granted");
      TestBed.tick();
      expect(send.mock.calls.map((c) => c[1])).toEqual([
        "PageView",
        "ViewContent",
      ]);
      analytics.viewItem(product());
      expect(send.mock.calls.map((c) => c[1])).toEqual([
        "PageView",
        "ViewContent",
      ]);
      await go("/en/catalog");
      consent.set("denied");
      TestBed.tick();
      expect(stop).toHaveBeenCalled();
      await go("/en");
      expect(send).toHaveBeenCalledTimes(3);
      consent.set("granted", "granted");
      TestBed.tick();
      expect(send.mock.calls.map((c) => c[1])).toEqual([
        "PageView",
        "ViewContent",
        "PageView",
        "PageView",
      ]);
    } finally {
      send.mockRestore();
      stop.mockRestore();
      document.querySelector('meta[name="athlon:meta-pixel"]')?.remove();
    }
  });

  beforeEach(() => {
    localStorage.clear();
    delete win.dataLayer;
    delete win.gtag;
    delete win.clarity;
  });

  afterEach(() => {
    document.head
      .querySelectorAll(
        `meta[name="${GA4_META}"], meta[name="${CLARITY_META}"], script`,
      )
      .forEach((node) => node.remove());
    document.cookie
      .split(";")
      .forEach(
        (cookie) =>
          (document.cookie = `${cookie.split("=")[0]?.trim()}=; Max-Age=0; path=/`),
      );
    vi.useRealTimers();
  });

  it("does nothing at all without an ID", async () => {
    const { analytics } = await setup({ ga: "", consent: "granted" });
    analytics.viewItem(product());
    expect(analytics.configured()).toBe(false);
    expect(win.dataLayer).toBeUndefined();
    expect(scripts()).toEqual([]);
  });

  it("sets Consent Mode defaults but loads and sends nothing before Accept", async () => {
    const { analytics } = await setup();
    expect(analytics.configured()).toBe(true);
    expect(calls()).toEqual([
      [
        "consent",
        "default",
        {
          analytics_storage: "denied",
          ad_storage: "denied",
          ad_user_data: "denied",
          ad_personalization: "denied",
        },
      ],
    ]);
    analytics.viewItem(product());
    analytics.addToCart(product(), 1);
    expect(events()).toEqual([]);
    expect(scripts()).toEqual([]);
  });

  it("on Accept grants analytics only, loads gtag.js once and sends a page view", async () => {
    const { consent } = await setup();
    consent.set("granted");
    TestBed.tick();
    expect(calls()).toContainEqual([
      "consent",
      "update",
      { analytics_storage: "granted" },
    ]);
    expect(calls()).toContainEqual(["config", GA, { send_page_view: false }]);
    expect(scripts()).toEqual([
      `https://www.googletagmanager.com/gtag/js?id=${GA}`,
    ]);
    expect(events("page_view")).toEqual([
      [
        "event",
        "page_view",
        expect.objectContaining({
          page_location: "http://localhost:3000/en",
        }),
      ],
    ]);
  });

  it("strips private query parameters and order references from page views", async () => {
    const { go } = await setup({ consent: "granted" });
    await go("/en/catalog?q=whey&page=2&email=a@b.test&utm_source=ig");
    await go("/en/payment/ATH-0123456789ABCDEF0123456789ABCDEF?token=x");
    const locations = events("page_view").map(
      (call) => (call[2] as { page_location: string }).page_location,
    );
    expect(locations).toContain(
      "http://localhost:3000/en/catalog?q=whey&page=2&utm_source=ig",
    );
    expect(locations).toContain("http://localhost:3000/en/payment/:reference");
    expect(JSON.stringify(calls())).not.toContain("a@b.test");
    expect(JSON.stringify(calls())).not.toContain("ATH-0123");
  });

  it("never tracks admin, review or newsletter token pages", async () => {
    const { go, analytics } = await setup({ consent: "granted" });
    const before = events().length;
    await go("/admin/orders");
    analytics.viewItem(product());
    await go("/hy/review/secret-token");
    await go("/en/newsletter/unsubscribed");
    expect(events().length).toBe(before);
  });

  it("sends a search event for catalog searches, once per term", async () => {
    const { go } = await setup({ consent: "granted" });
    await go("/en/catalog?q=creatine");
    await go("/en/catalog?q=creatine&page=2");
    expect(events("search")).toEqual([
      ["event", "search", { search_term: "creatine" }],
    ]);
  });

  it("maps products to GA4 items with no personal data", async () => {
    const { analytics } = await setup({ consent: "granted" });
    analytics.viewItem(product());
    analytics.viewItemList("catalog", [product(), product({ sku: "B" })]);
    analytics.selectItem("home", product());
    expect(events("view_item")[0]?.[2]).toEqual({
      currency: "USD",
      value: 29000,
      items: [
        {
          item_id: "ON-WHEY-907",
          item_name: "ON Gold Standard Whey",
          item_brand: "Optimum Nutrition",
          item_category: "Protein",
          price: 29000,
          quantity: 1,
        },
      ],
    });
    const list = events("view_item_list")[0]?.[2] as {
      item_list_name: string;
      items: Array<{ index: number; item_list_name: string }>;
    };
    expect(list.item_list_name).toBe("catalog");
    expect(list.items.map((item) => item.index)).toEqual([0, 1]);
    expect(events("select_item")[0]?.[2]).toMatchObject({
      item_list_name: "home",
    });
  });

  it("tracks basket changes from every source through BasketService", async () => {
    await setup({ consent: "granted" });
    const basket = TestBed.inject(BasketService);
    basket.add(product(), 2);
    basket.update("p1", 3);
    basket.update("p1", 1);
    basket.remove("p1");
    expect(
      events()
        .filter((call) => /_to_cart|_from_cart/.test(String(call[1])))
        .map((call) => [
          call[1],
          (call[2] as { items: Array<{ quantity: number }> }).items[0]
            ?.quantity,
          (call[2] as { value: number }).value,
        ]),
    ).toEqual([
      ["add_to_cart", 2, 58000],
      ["add_to_cart", 1, 29000],
      ["remove_from_cart", 2, 58000],
      ["remove_from_cart", 1, 29000],
    ]);
  });

  it("sends a purchase once per order, even after a reload", async () => {
    const { analytics } = await setup({ consent: "granted" });
    const items = [
      { sku: "A", name: "A", price: "1000", quantity: 2 },
      { sku: "B", name: "B", price: "500", quantity: 1 },
    ];
    analytics.purchase("ATH-REF1", items);
    analytics.purchase("ATH-REF1", items);
    expect(events("purchase")).toEqual([
      [
        "event",
        "purchase",
        expect.objectContaining({
          transaction_id: "ATH-REF1",
          currency: "USD",
          value: 2500,
        }),
      ],
    ]);
    expect(
      JSON.parse(localStorage.getItem(PURCHASES_STORAGE_KEY) ?? "[]"),
    ).toEqual(["ATH-REF1"]);
  });

  it("redirects to the bank at once when analytics is off", async () => {
    const { analytics } = await setup();
    const leave = vi.fn();
    analytics.addPaymentInfo(
      [{ sku: "A", name: "A", price: "1", quantity: 1 }],
      leave,
    );
    expect(leave).toHaveBeenCalledTimes(1);
  });

  it("waits for the payment hit before the bank redirect, at most briefly", async () => {
    const { analytics } = await setup({ consent: "granted" });
    vi.useFakeTimers();
    const leave = vi.fn();
    analytics.addPaymentInfo(
      [{ sku: "A", name: "A", price: "1", quantity: 1 }],
      leave,
    );
    const params = events("add_payment_info")[0]?.[2] as {
      event_callback: () => void;
      transport_type: string;
    };
    expect(params.transport_type).toBe("beacon");
    expect(leave).not.toHaveBeenCalled();
    params.event_callback();
    expect(leave).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(LEAVE_TIMEOUT_MS);
    expect(leave).toHaveBeenCalledTimes(1);

    const late = vi.fn();
    analytics.addPaymentInfo(
      [{ sku: "A", name: "A", price: "1", quantity: 1 }],
      late,
    );
    vi.advanceTimersByTime(LEAVE_TIMEOUT_MS);
    expect(late).toHaveBeenCalledTimes(1);
  });

  it("reports contact clicks by channel", async () => {
    await setup({ consent: "granted" });
    const link = document.createElement("a");
    document.body.appendChild(link);
    for (const href of [
      "tel:+37441448855",
      "https://wa.me/37441448855",
      "viber://chat?number=%2B37441448855",
      "https://t.me/athlonarmenia",
      "https://ig.me/m/athlon",
      "https://example.com",
    ]) {
      link.setAttribute("href", href);
      link.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    }
    link.remove();
    expect(events("contact").map((call) => call[2])).toEqual([
      { method: "phone" },
      { method: "whatsapp" },
      { method: "viber" },
      { method: "telegram" },
      { method: "instagram" },
    ]);
  });

  it("stops and removes its cookies when the visitor declines later", async () => {
    const { consent, analytics } = await setup({ consent: "granted" });
    document.cookie = "_ga=GA1.1.123; path=/";
    consent.set("denied");
    TestBed.tick();
    expect(calls()).toContainEqual([
      "consent",
      "update",
      { analytics_storage: "denied" },
    ]);
    expect(win[`ga-disable-${GA}`]).toBe(true);
    expect(document.cookie).not.toContain("_ga=");
    const before = events().length;
    analytics.viewItem(product());
    expect(events().length).toBe(before);
  });

  it("loads Clarity only after Accept", async () => {
    const { consent } = await setup({ ga: "", clarity: "abc123def" });
    expect(scripts()).toEqual([]);
    consent.set("granted");
    TestBed.tick();
    expect(scripts()).toEqual(["https://www.clarity.ms/tag/abc123def"]);
  });

  it("does nothing during server rendering", () => {
    setMeta(GA4_META, GA);
    localStorage.setItem(
      CONSENT_STORAGE_KEY,
      JSON.stringify({ choice: "granted" }),
    );
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: PLATFORM_ID, useValue: "server" },
      ],
    });
    const analytics = TestBed.inject(AnalyticsService);
    analytics.start();
    TestBed.tick();
    expect(analytics.configured()).toBe(false);
    expect(win.dataLayer).toBeUndefined();
    expect(scripts()).toEqual([]);
  });

  it("uses the current language for page views", async () => {
    const { consent } = await setup();
    TestBed.inject(I18nService).setLocale("hy");
    consent.set("granted");
    TestBed.tick();
    expect(events("page_view")[0]?.[2]).toMatchObject({ language: "hy" });
  });
});
