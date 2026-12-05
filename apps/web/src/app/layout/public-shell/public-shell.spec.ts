import { of } from "rxjs";
import { TestBed } from "@angular/core/testing";
import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
} from "@angular/router";
import { PublicShell } from "./public-shell";
import { BasketService } from "../../core/basket/basket.service";

describe("PublicShell floating basket", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it("keeps a fixed basket action visible with the current item count", async () => {
    await TestBed.configureTestingModule({
      imports: [PublicShell],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ locale: "hy" })) },
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(PublicShell);
    const basket = TestBed.inject(BasketService);
    basket.add({
      id: "p1",
      sku: "SKU",
      slug: "test-product",
      name: "Test Product",
      shortDescription: null,
      price: "1000",
      currency: "AMD",
      availability: "IN_STOCK",
      featured: false,
      isNew: false,
      category: { slug: "protein", name: "Protein" },
      brand: null,
      images: [],
    });
    basket.add({
      id: "p2",
      sku: "SKU2",
      slug: "test-product-2",
      name: "Test Product 2",
      shortDescription: null,
      price: "1000",
      currency: "AMD",
      availability: "IN_STOCK",
      featured: false,
      isNew: false,
      category: { slug: "protein", name: "Protein" },
      brand: null,
      images: [],
    });
    fixture.detectChanges();

    const floatingBasket = fixture.nativeElement.querySelector(
      "[data-testid='floating-basket-link']",
    ) as HTMLAnchorElement;
    const badge = fixture.nativeElement.querySelector(
      "[data-testid='floating-basket-count']",
    ) as HTMLElement;

    expect(floatingBasket).not.toBeNull();
    expect(getComputedStyle(floatingBasket).position).toBe("fixed");
    expect(floatingBasket.getAttribute("href")).toBe("/hy/basket");
    expect(badge.textContent?.trim()).toBe("2");
  });
});

describe("PublicShell floating Instagram button", () => {
  it("keeps a fixed Instagram direct-message link visible", async () => {
    await TestBed.configureTestingModule({
      imports: [PublicShell],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ locale: "hy" })) },
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(PublicShell);
    fixture.detectChanges();

    const link = fixture.nativeElement.querySelector(
      "[data-testid='floating-instagram-link']",
    ) as HTMLAnchorElement;

    expect(link).not.toBeNull();
    expect(getComputedStyle(link).position).toBe("fixed");
    expect(link.getAttribute("href")).toBe(
      "https://ig.me/m/athlon.sports.nutrition",
    );
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
    expect(link.getAttribute("aria-label")).toBe("Գրել մեզ Instagram-ով");
    expect(link.textContent?.trim()).toBe("Գրել մեզ");
  });
});
