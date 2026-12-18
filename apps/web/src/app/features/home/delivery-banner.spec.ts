import { TestBed } from "@angular/core/testing";
import { I18nService } from "../../core/i18n/i18n.service";
import { DeliveryBanner } from "./delivery-banner";

describe("DeliveryBanner", () => {
  it.each([
    ["hy", "Անվճար առաքում ողջ Հայաստանում", "1–2 աշխատանքային օր"],
    ["ru", "Бесплатная доставка по всей Армении", "1–2 рабочих дня"],
    ["en", "Free delivery across Armenia", "1–2 working days"],
  ] as const)("shows the delivery promise in %s", (locale, title, regions) => {
    TestBed.inject(I18nService).setLocale(locale);
    const fixture = TestBed.createComponent(DeliveryBanner);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector("h2")?.textContent?.trim()).toBe(title);
    expect(el.textContent).toContain("HayPost");
    const routes = el.querySelectorAll("li");
    expect(routes).toHaveLength(2);
    expect(routes[1].textContent?.replace(/\s+/g, " ")).toContain(regions);
    // The arrow is decorative; screen readers get a plain dash.
    expect(el.querySelector(".route [aria-hidden=true]")?.textContent).toBe(
      "→",
    );
  });
});
