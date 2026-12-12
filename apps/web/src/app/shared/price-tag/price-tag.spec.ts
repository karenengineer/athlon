import { TestBed } from "@angular/core/testing";
import { I18nService } from "../../core/i18n/i18n.service";
import { PriceTag } from "./price-tag";

describe("PriceTag", () => {
  const render = (price: string, oldPrice: string | null) => {
    TestBed.inject(I18nService).setLocale("en");
    const fixture = TestBed.createComponent(PriceTag);
    fixture.componentRef.setInput("price", price);
    fixture.componentRef.setInput("oldPrice", oldPrice);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it("shows the old price crossed out and the new price in red", () => {
    const el = render("25000", "29000");
    const old = el.querySelector("[data-testid=old-price] s");
    expect(old?.textContent?.replace(/\s/g, "")).toBe("֏29,000");
    const now = el.querySelector("[data-testid=sale-price]")!;
    expect(now.classList.contains("sale")).toBe(true);
    expect(now.textContent).toContain("25,000");
    // Screen readers hear which price is which.
    expect(el.textContent).toContain("Old price:");
    expect(el.textContent).toContain("New price:");
  });

  it.each([[null], ["25000"], ["20000"]])(
    "shows only the price without a real discount (old %s)",
    (oldPrice) => {
      const el = render("25000", oldPrice);
      expect(el.querySelector("[data-testid=old-price]")).toBeNull();
      expect(el.querySelector(".sale")).toBeNull();
      expect(el.textContent).toContain("25,000");
    },
  );
});
