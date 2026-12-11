import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { GA4_META } from "../../core/analytics/analytics-config";
import { AnalyticsService } from "../../core/analytics/analytics.service";
import {
  CONSENT_STORAGE_KEY,
  ConsentService,
} from "../../core/analytics/consent.service";
import { I18nService } from "../../core/i18n/i18n.service";
import { Footer } from "../../layout/footer/footer";
import { ConsentBanner } from "./consent-banner";

describe("ConsentBanner", () => {
  const configure = (withId: boolean) => {
    if (withId) {
      const meta = document.createElement("meta");
      meta.name = GA4_META;
      meta.content = "G-TEST12345";
      document.head.appendChild(meta);
    }
    TestBed.configureTestingModule({
      imports: [ConsentBanner, Footer],
      providers: [provideRouter([])],
    });
    TestBed.inject(I18nService).setLocale("en");
    TestBed.inject(AnalyticsService).start();
  };
  const render = () => {
    const fixture = TestBed.createComponent(ConsentBanner);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    localStorage.clear();
    delete (window as { dataLayer?: unknown }).dataLayer;
    delete (window as { gtag?: unknown }).gtag;
  });

  afterEach(() => {
    document.head
      .querySelectorAll(`meta[name="${GA4_META}"], script`)
      .forEach((node) => node.remove());
    document.body.classList.remove("bottom-card-open");
  });

  it("stays hidden when analytics is not configured", () => {
    configure(false);
    const fixture = render();
    expect(fixture.nativeElement.textContent.trim()).toBe("");
  });

  it("shows on the first visit and remembers Accept", () => {
    configure(true);
    const fixture = render();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain(
      "We use cookies to understand how the site is used.",
    );
    expect(el.querySelector("a")?.getAttribute("href")).toBe("/en/privacy");
    expect(document.body.classList.contains("bottom-card-open")).toBe(true);

    el.querySelector<HTMLButtonElement>(
      '[data-testid="consent-accept"]',
    )!.click();
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="consent-banner"]')).toBeNull();
    expect(document.body.classList.contains("bottom-card-open")).toBe(false);
    expect(JSON.parse(localStorage.getItem(CONSENT_STORAGE_KEY)!).choice).toBe(
      "granted",
    );
  });

  it("remembers Decline and loads nothing", () => {
    configure(true);
    const fixture = render();
    fixture.nativeElement
      .querySelector('[data-testid="consent-decline"]')
      .click();
    fixture.detectChanges();
    expect(TestBed.inject(ConsentService).choice()).toBe("denied");
    expect(document.head.querySelector("script")).toBeNull();
  });

  it("stays closed on later visits and reopens from the footer", () => {
    localStorage.setItem(
      CONSENT_STORAGE_KEY,
      JSON.stringify({ choice: "denied" }),
    );
    configure(true);
    const fixture = render();
    expect(
      fixture.nativeElement.querySelector('[data-testid="consent-banner"]'),
    ).toBeNull();

    const footer = TestBed.createComponent(Footer);
    footer.detectChanges();
    const settings = footer.nativeElement.querySelector(
      '[data-testid="cookie-settings"]',
    ) as HTMLButtonElement;
    expect(settings.textContent).toContain("Cookie settings");
    settings.click();
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('[data-testid="consent-banner"]'),
    ).not.toBeNull();
  });

  it("has no Cookie settings link when analytics is off", () => {
    configure(false);
    const footer = TestBed.createComponent(Footer);
    footer.detectChanges();
    expect(
      footer.nativeElement.querySelector('[data-testid="cookie-settings"]'),
    ).toBeNull();
  });
});
