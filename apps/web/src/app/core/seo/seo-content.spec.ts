import { Product, ProductReviews } from "../api/catalog.models";
import { localProductDescription, productSchema } from "./seo-content";

const product = {
  id: "p1",
  sku: "ON-WHEY",
  slug: "on-whey",
  name: "ON Whey",
  shortDescription: "Whey protein",
  description: null,
  price: "29000",
  currency: "AMD",
  availability: "IN_STOCK",
  featured: false,
  isNew: false,
  characteristics: {},
  category: { slug: "protein", name: "Protein" },
  brand: { slug: "on", name: "Optimum Nutrition" },
  previewVideo: null,
  images: [],
} as unknown as Product;

const reviews: ProductReviews = {
  summary: { count: 7, average: 4.6 },
  items: Array.from({ length: 7 }, (_, index) => ({
    id: `r${index}`,
    authorName: `Buyer ${index}`,
    rating: 5,
    body: "Great",
    locale: "hy" as const,
    verified: true,
    createdAt: "2026-11-20T10:00:00.000Z",
  })),
};

describe("productSchema ratings", () => {
  it("adds AggregateRating and at most five reviews from approved reviews", () => {
    const schema = productSchema(product, "hy", reviews);
    expect(schema["aggregateRating"]).toEqual({
      "@type": "AggregateRating",
      ratingValue: 4.6,
      reviewCount: 7,
      bestRating: 5,
      worstRating: 1,
    });
    const items = schema["review"] as Record<string, unknown>[];
    expect(items).toHaveLength(5);
    expect(items[0]).toMatchObject({
      "@type": "Review",
      author: { "@type": "Person", name: "Buyer 0" },
      datePublished: "2026-11-20",
      reviewRating: { ratingValue: 5 },
    });
  });

  it("omits ratings when there are no approved reviews", () => {
    for (const value of [
      undefined,
      null,
      { summary: { count: 0, average: null }, items: [] },
    ]) {
      const schema = productSchema(product, "hy", value);
      expect(schema["aggregateRating"]).toBeUndefined();
      expect(schema["review"]).toBeUndefined();
    }
  });
});

describe("localProductDescription", () => {
  it("adds the shown price, stock and delivery terms in each locale", () => {
    expect(localProductDescription(product, "hy")).toBe(
      "Whey protein։ Գինը՝ ֏29,000, առկա է։ Անվճար առաքում ողջ Հայաստանում, առցանց վճարում բանկային քարտով։",
    );
    expect(localProductDescription(product, "ru")).toBe(
      "Whey protein. Цена: ֏29,000, в наличии. Бесплатная доставка по всей Армении, онлайн-оплата банковской картой.",
    );
    expect(localProductDescription(product, "en")).toBe(
      "Whey protein. Price: ֏29,000, in stock. Free delivery throughout Armenia, online card payment.",
    );
  });

  it("states only what is true for products that are not in stock", () => {
    const preorder = { ...product, availability: "PREORDER" } as Product;
    expect(localProductDescription(preorder, "en")).toBe(
      "Whey protein. Price: ֏29,000. Free delivery throughout Armenia, online card payment.",
    );
    const noPrice = { ...product, price: null } as unknown as Product;
    expect(localProductDescription(noPrice, "en")).toBe(
      "Whey protein. Free delivery throughout Armenia, online card payment.",
    );
  });

  it("ends the summary as a sentence and keeps long summaries short", () => {
    expect(
      localProductDescription(
        {
          ...product,
          shortDescription: "  Whey protein with 24 g  ",
        } as Product,
        "en",
      ),
    ).toMatch(/^Whey protein with 24 g\. Price:/);
    const long = "Micronized creatine monohydrate for strength. ".repeat(6);
    const description = localProductDescription(
      { ...product, shortDescription: long } as Product,
      "en",
    );
    expect(description.split(" Price:")[0]!.length).toBeLessThanOrEqual(101);
    expect(description).toMatch(/…/);
  });

  it("falls back to the generic text when the product has no summary", () => {
    const bare = {
      ...product,
      shortDescription: null,
      description: null,
    } as Product;
    expect(localProductDescription(bare, "en")).toBe(
      "Product details, price and availability at ATHLON, an online sports-nutrition shop in Armenia. Price: ֏29,000, in stock. Free delivery throughout Armenia, online card payment.",
    );
  });
});
