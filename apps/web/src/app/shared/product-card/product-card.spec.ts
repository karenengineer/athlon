import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { Product } from "../../core/api/catalog.models";
import { ProductCard } from "./product-card";
import { BasketService } from "../../core/basket/basket.service";
import { I18nService } from "../../core/i18n/i18n.service";
import { BasketDrawerService } from "../../core/basket/basket-drawer.service";

const product: Product = {
  id: "product-1",
  sku: "SKU1",
  slug: "test-product",
  name: "Test Product",
  shortDescription: "Short",
  price: "15000",
  currency: "AMD",
  availability: "IN_STOCK",
  featured: false,
  isNew: true,
  category: { slug: "protein", name: "Protein" },
  brand: { slug: "trec", name: "Trec" },
  images: [],
};

describe("ProductCard basket controls", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it("shows a compact cart button before adding and quantity controls after adding", async () => {
    await TestBed.configureTestingModule({
      imports: [ProductCard],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(ProductCard);
    fixture.componentRef.setInput("product", product);
    fixture.detectChanges();

    const compactButton = fixture.nativeElement.querySelector(
      "[data-testid='product-card-add-basket']",
    ) as HTMLButtonElement;
    expect(compactButton).not.toBeNull();
    expect(
      compactButton.querySelector("[data-testid='product-card-cart-icon']"),
    ).not.toBeNull();

    compactButton.click();
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        "[data-testid='product-card-quantity']",
      ),
    ).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector(
        "[data-testid='product-card-quantity-value']",
      ).textContent,
    ).toContain("1");
    expect(
      fixture.nativeElement.querySelector(
        "[data-testid='product-card-add-basket']",
      ),
    ).toBeNull();
  });

  it("keeps long product names accessible while the card layout can clamp them", async () => {
    await TestBed.configureTestingModule({
      imports: [ProductCard],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(ProductCard);
    fixture.componentRef.setInput("product", {
      ...product,
      name: "Very long product name that should be visually clamped with ellipsis inside the card",
    });
    fixture.detectChanges();

    const cardCopy = fixture.nativeElement.querySelector(".card-copy");
    const titleLink = fixture.nativeElement.querySelector("h3 a");

    expect(getComputedStyle(cardCopy).display).toBe("flex");
    expect(titleLink.getAttribute("title")).toBe(
      "Very long product name that should be visually clamped with ellipsis inside the card",
    );
  });

  it("renders the whey flavor separately so the shared product prefix cannot hide it", async () => {
    await TestBed.configureTestingModule({
      imports: [ProductCard],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(ProductCard);
    fixture.componentRef.setInput("product", {
      ...product,
      name: "Trec Whey 100 New Formula — Կրկնակի շոկոլադ",
    });
    fixture.detectChanges();

    const title = fixture.nativeElement.querySelector("h3 a");
    expect(title.querySelector(".product-base")?.textContent).toBe(
      "Trec Whey 100 New Formula",
    );
    expect(title.querySelector(".product-variant")?.textContent).toBe(
      "Կրկնակի շոկոլադ",
    );
    expect(title.getAttribute("title")).toBe(
      "Trec Whey 100 New Formula — Կրկնակի շոկոլադ",
    );
  });

  it("prevents an out-of-stock product from being added to the basket", async () => {
    await TestBed.configureTestingModule({
      imports: [ProductCard],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(ProductCard);
    fixture.componentRef.setInput("product", {
      ...product,
      availability: "OUT_OF_STOCK",
    });
    fixture.detectChanges();

    const addButton = fixture.nativeElement.querySelector(
      "[data-testid='product-card-add-basket']",
    );
    expect(addButton).toBeNull();
    fixture.componentInstance.addToBasket();
    expect(TestBed.inject(BasketService).items()).toHaveLength(0);
  });

  it.each(["OUT_OF_STOCK", "PREORDER", "ON_REQUEST"] as const)(
    "hides add and increment for %s while allowing removal",
    async (availability) => {
      await TestBed.configureTestingModule({
        imports: [ProductCard],
        providers: [provideRouter([])],
      }).compileComponents();
      const fixture = TestBed.createComponent(ProductCard);
      const basket = TestBed.inject(BasketService);
      fixture.componentRef.setInput("product", { ...product, availability });
      fixture.detectChanges();

      const add = fixture.nativeElement.querySelector(
        "[data-testid='product-card-add-basket']",
      );
      expect(add).toBeNull();
      expect(
        fixture.nativeElement.querySelector(".detail-link"),
      ).not.toBeNull();
      expect(
        fixture.nativeElement.querySelector(".card-bottom strong").textContent,
      ).toContain("15,000");
      fixture.componentInstance.addToBasket();
      expect(basket.items()).toEqual([]);

      basket.add(product);
      fixture.detectChanges();
      const increment = fixture.nativeElement.querySelector(
        "[data-testid='product-card-increment']",
      );
      expect(increment).toBeNull();
      expect(
        fixture.nativeElement.querySelector(
          "[data-testid='product-card-quantity-value']",
        ).textContent,
      ).toContain("1");
      fixture.componentInstance.incrementBasket();
      expect(basket.totalQuantity()).toBe(1);
      const decrement = fixture.nativeElement.querySelector(
        "[data-testid='product-card-decrement']",
      ) as HTMLButtonElement;
      expect(decrement.disabled).toBe(false);
      decrement.click();
      expect(basket.items()).toEqual([]);
      fixture.detectChanges();
      expect(
        fixture.nativeElement.querySelector(
          "[data-testid='product-card-add-basket']",
        ),
      ).toBeNull();
      expect(
        fixture.nativeElement.querySelector(
          "[data-testid='product-card-increment']",
        ),
      ).toBeNull();
    },
  );

  it("keeps an in-stock resistance band visible without basket actions", async () => {
    await TestBed.configureTestingModule({
      imports: [ProductCard],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(ProductCard);
    fixture.componentRef.setInput("product", {
      ...product,
      category: { slug: "resistance-bands", name: "Resistance bands" },
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector(".detail-link")).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector(
        "[data-testid='product-card-add-basket']",
      ),
    ).toBeNull();
    fixture.componentInstance.addToBasket();
    expect(TestBed.inject(BasketService).items()).toHaveLength(0);
  });

  it("increments an in-stock product using the enabled plus control", async () => {
    await TestBed.configureTestingModule({
      imports: [ProductCard],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(ProductCard);
    const basket = TestBed.inject(BasketService);
    basket.add(product);
    fixture.componentRef.setInput("product", product);
    fixture.detectChanges();
    const increment = fixture.nativeElement.querySelector(
      "[data-testid='product-card-increment']",
    ) as HTMLButtonElement;
    expect(increment.disabled).toBe(false);
    increment.click();
    expect(basket.totalQuantity()).toBe(2);
  });
});

describe("ProductCard recommendation badge", () => {
  it.each([
    ["hy", "ATHLON-ի ընտրություն"],
    ["ru", "Выбор ATHLON"],
    ["en", "ATHLON’s choice"],
  ] as const)(
    "labels featured products in %s without hiding the recommendation from assistive technology",
    async (locale, label) => {
      await TestBed.configureTestingModule({
        imports: [ProductCard],
        providers: [provideRouter([])],
      }).compileComponents();
      const fixture = TestBed.createComponent(ProductCard);
      TestBed.inject(I18nService).setLocale(locale);
      fixture.componentRef.setInput("product", { ...product, featured: true });
      fixture.detectChanges();

      const badge = fixture.nativeElement.querySelector(
        ".badge--choice",
      ) as HTMLElement;
      expect(badge).not.toBeNull();
      expect(badge.textContent).toContain(label);
      expect(badge.closest('[aria-hidden="true"]')).toBeNull();
      expect(
        fixture.nativeElement.querySelector(".image-region--recommended"),
      ).not.toBeNull();
      expect(
        fixture.nativeElement.querySelector(".image-region--two-badges"),
      ).not.toBeNull();
      expect(
        fixture.nativeElement.querySelector(".badge--new")?.textContent,
      ).toContain("NEW");
    },
  );

  it("reserves one badge row when a recommended product is not new", async () => {
    await TestBed.configureTestingModule({
      imports: [ProductCard],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(ProductCard);
    fixture.componentRef.setInput("product", {
      ...product,
      featured: true,
      isNew: false,
    });
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector(".image-region--recommended"),
    ).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector(".image-region--two-badges"),
    ).toBeNull();
    expect(fixture.nativeElement.querySelector(".badge--new")).toBeNull();
  });

  it("does not recommend products that are not featured", async () => {
    await TestBed.configureTestingModule({
      imports: [ProductCard],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(ProductCard);
    fixture.componentRef.setInput("product", product);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector(".badge--choice")).toBeNull();
    expect(
      fixture.nativeElement.querySelector(".image-region--recommended"),
    ).toBeNull();
  });
});

describe("ProductCard rating", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ProductCard],
      providers: [provideRouter([])],
    });
    TestBed.inject(I18nService).setLocale("en");
  });

  function render(value: Product) {
    const fixture = TestBed.createComponent(ProductCard);
    fixture.componentRef.setInput("product", value);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it("shows the average and review count with an accessible label", () => {
    const rating = render({
      ...product,
      rating: { average: 4.7, count: 23 },
    }).querySelector("[data-testid=product-card-rating]")!;
    expect(rating.textContent?.replace(/\s+/g, "")).toBe("★4.7(23)");
    expect(rating.getAttribute("aria-label")).toBe(
      "Rated 4.7 out of 5, 23 reviews",
    );
  });

  it("shows whole averages with one decimal", () => {
    expect(
      render({ ...product, rating: { average: 5, count: 1 } }).querySelector(
        "[data-testid=product-card-rating] b",
      )?.textContent,
    ).toBe("5.0");
  });

  it("shows nothing when there are no approved reviews", () => {
    expect(
      render({ ...product, rating: null }).querySelector(
        "[data-testid=product-card-rating]",
      ),
    ).toBeNull();
    expect(
      render(product).querySelector("[data-testid=product-card-rating]"),
    ).toBeNull();
  });
});

describe("ProductCard slide-out basket", () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [ProductCard],
      providers: [provideRouter([])],
    });
  });
  afterEach(() => localStorage.clear());

  it("opens the slide-out basket after Add to basket, not on + / −", () => {
    const drawer = TestBed.inject(BasketDrawerService);
    const fixture = TestBed.createComponent(ProductCard);
    fixture.componentRef.setInput("product", product);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    (
      el.querySelector("[data-testid='product-card-add-basket']") as HTMLElement
    ).click();
    expect(drawer.isOpen()).toBe(true);
    expect(drawer.justAdded()).toBe(product.id);

    drawer.close();
    fixture.detectChanges();
    (
      el.querySelector("[data-testid='product-card-increment']") as HTMLElement
    ).click();
    expect(drawer.isOpen()).toBe(false);
  });
});
