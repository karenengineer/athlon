import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { Product } from "../../core/api/catalog.models";
import { BasketDrawerService } from "../../core/basket/basket-drawer.service";
import { BasketService } from "../../core/basket/basket.service";
import { I18nService } from "../../core/i18n/i18n.service";
import { BasketDrawer } from "./basket-drawer";

const product = (id: string, price: string | null = "24000"): Product => ({
  id,
  sku: id.toUpperCase(),
  slug: `product-${id}`,
  name: `Product ${id}`,
  shortDescription: null,
  price,
  currency: "AMD",
  availability: "IN_STOCK",
  featured: false,
  isNew: false,
  category: { slug: "protein", name: "Protein" },
  brand: null,
  images: [],
});

@Component({ template: "" })
class Blank {}

describe("BasketDrawer", () => {
  let basket: BasketService;
  let drawer: BasketDrawerService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [BasketDrawer],
      providers: [
        provideRouter([{ path: "**", component: Blank }]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    TestBed.inject(I18nService).setLocale("en");
    basket = TestBed.inject(BasketService);
    drawer = TestBed.inject(BasketDrawerService);
  });

  afterEach(() => {
    localStorage.clear();
    document.body.classList.remove("basket-drawer-open");
  });

  function render() {
    const fixture = TestBed.createComponent(BasketDrawer);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const q = <T extends HTMLElement>(id: string) =>
      el.querySelector<T>(`[data-testid=${id}]`);
    const all = (id: string) =>
      Array.from(el.querySelectorAll<HTMLElement>(`[data-testid=${id}]`));
    return { fixture, el, q, all };
  }

  it("stays closed until something opens it", () => {
    const { q } = render();
    expect(q("basket-drawer")).toBeNull();
  });

  it("opens after adding, highlights the item and locks page scroll", () => {
    basket.add(product("a"));
    basket.add(product("b", "14000"), 2);
    const { fixture, q, all } = render();
    drawer.openAfterAdd("a");
    fixture.detectChanges();

    const dialog = q("basket-drawer")!;
    expect(dialog.getAttribute("role")).toBe("dialog");
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(q("basket-drawer-added")?.textContent).toContain("Added to basket");
    expect(q("basket-drawer-count")?.textContent).toContain("(3)");
    expect(all("basket-drawer-item")).toHaveLength(2);
    expect(all("basket-drawer-item")[0].classList.contains("is-new")).toBe(
      true,
    );
    expect(q("basket-drawer-total")?.textContent?.replace(/\s/g, "")).toBe(
      "֏52,000",
    );
    expect(document.body.classList.contains("basket-drawer-open")).toBe(true);
    expect(dialog.textContent).toContain("Free delivery throughout Armenia");
  });

  it("changes quantity within 1–99 and removes items", () => {
    basket.add(product("a"));
    const { fixture, q } = render();
    drawer.open();
    fixture.detectChanges();
    expect(q("basket-drawer-added")).toBeNull();
    expect(q<HTMLButtonElement>("basket-drawer-decrement")!.disabled).toBe(
      false,
    );
    expect(q("basket-drawer-decrement")!.getAttribute("aria-label")).toBe(
      "Remove",
    );

    q("basket-drawer-increment")!.click();
    fixture.detectChanges();
    expect(basket.items()[0]!.quantity).toBe(2);
    expect(q("basket-drawer-quantity")?.textContent).toBe("2");

    q("basket-drawer-decrement")!.click();
    fixture.detectChanges();
    expect(basket.items()[0]!.quantity).toBe(1);

    q("basket-drawer-decrement")!.click();
    fixture.detectChanges();
    expect(basket.items()).toHaveLength(0);
    expect(q("basket-drawer-empty")?.textContent).toContain("Basket is empty");
  });

  it("removes an item with the Remove link", () => {
    basket.add(product("a"));
    const { fixture, q } = render();
    drawer.open();
    fixture.detectChanges();
    q("basket-drawer-remove")!.click();
    fixture.detectChanges();
    expect(basket.items()).toHaveLength(0);
  });

  it("links Checkout to the basket order form", () => {
    basket.add(product("a"));
    const { fixture, q } = render();
    drawer.open();
    fixture.detectChanges();
    expect(q("basket-drawer-checkout")?.getAttribute("href")).toBe(
      "/en/basket#checkout",
    );
    // Checkout already opens the basket page; no duplicate "View basket".
    const footerLinks =
      fixture.nativeElement.querySelectorAll(".drawer-foot a");
    expect(footerLinks).toHaveLength(1);
  });

  it("closes with ×, Escape, the backdrop, Continue shopping or navigation", async () => {
    basket.add(product("a"));
    const { fixture, q } = render();
    const reopen = () => {
      drawer.open();
      fixture.detectChanges();
    };
    const expectClosed = () => {
      fixture.detectChanges();
      expect(drawer.isOpen()).toBe(false);
    };

    reopen();
    q("basket-drawer-close")!.click();
    expectClosed();
    expect(document.body.classList.contains("basket-drawer-open")).toBe(false);

    reopen();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expectClosed();

    reopen();
    q("basket-drawer-backdrop")!.click();
    expectClosed();

    reopen();
    q("basket-drawer-continue")!.click();
    expectClosed();

    reopen();
    await TestBed.inject(Router).navigateByUrl("/en/catalog");
    expectClosed();
  });

  it("moves focus into the panel and back to the opener", async () => {
    basket.add(product("a"));
    const opener = document.createElement("button");
    document.body.appendChild(opener);
    opener.focus();
    const { fixture, q } = render();
    drawer.open();
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));
    expect(document.activeElement).toBe(q("basket-drawer-close"));

    drawer.close();
    fixture.detectChanges();
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });

  it("keeps Tab inside the panel", async () => {
    basket.add(product("a"));
    const { fixture, q } = render();
    drawer.open();
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));
    // Shift+Tab from the first control wraps to the last one.
    q("basket-drawer-close")!.focus();
    const event = new KeyboardEvent("keydown", {
      key: "Tab",
      shiftKey: true,
      cancelable: true,
    });
    document.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(q("basket-drawer")!.contains(document.activeElement)).toBe(true);
    expect(document.activeElement).not.toBe(q("basket-drawer-close"));
  });
});
