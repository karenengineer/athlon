import { formatCurrency } from "@angular/common";
import { Product, ProductReviews } from "../api/catalog.models";
import { businessDetails } from "../business-details";
import { Locale } from "../i18n/i18n.service";
import { FACEBOOK_PROFILE_URL, INSTAGRAM_PROFILE_URL } from "../social-links";
import { publicImageUrl, publicPageUrl, PUBLIC_ORIGIN } from "./page-metadata";

export const seoCopy = {
  hy: {
    homeTitle: "Սպորտային սնունդ Հայաստանում | ATHLON",
    homeDescription:
      "Սպորտային սննդի առցանց խանութ Հայաստանում․ օրիգինալ պրոտեին, կրեատին և ամինաթթուներ։ Անվճար առաքում ողջ Հայաստանում։",
    armenia: "Հայաստան",
    delivery: "Անվճար առաքում ողջ Հայաստանում։",
    page: "Էջ",
    unavailableTitle: "Ծառայությունը ժամանակավորապես անհասանելի է",
    productDescription:
      "Ապրանքի տվյալները, գինը և առկայությունը ATHLON սպորտային սննդի առցանց խանութում Հայաստանում։",
  },
  ru: {
    homeTitle: "Спортивное питание в Армении | ATHLON",
    homeDescription:
      "Интернет-магазин спортивного питания в Армении: оригинальный протеин, креатин и аминокислоты. Бесплатная доставка по всей Армении.",
    armenia: "Армения",
    delivery: "Бесплатная доставка по всей Армении.",
    page: "Страница",
    unavailableTitle: "Сервис временно недоступен",
    productDescription:
      "Информация о товаре, цене и наличии в интернет-магазине спортивного питания ATHLON в Армении.",
  },
  en: {
    homeTitle: "Sports nutrition in Armenia | ATHLON",
    homeDescription:
      "Online sports-nutrition shop in Armenia: original protein, creatine and amino acids. Free delivery throughout Armenia.",
    armenia: "Armenia",
    delivery: "Free delivery throughout Armenia.",
    page: "Page",
    unavailableTitle: "Service temporarily unavailable",
    productDescription:
      "Product details, price and availability at ATHLON, an online sports-nutrition shop in Armenia.",
  },
} as const;

/** Search-snippet facts after the product summary, per locale. */
const productSnippet = {
  hy: {
    end: "։",
    price: (price: string, inStock: boolean) =>
      `Գինը՝ ${price}${inStock ? ", առկա է" : ""}։`,
    terms: "Անվճար առաքում ողջ Հայաստանում, առցանց վճարում բանկային քարտով։",
  },
  ru: {
    end: ".",
    price: (price: string, inStock: boolean) =>
      `Цена: ${price}${inStock ? ", в наличии" : ""}.`,
    terms:
      "Бесплатная доставка по всей Армении, онлайн-оплата банковской картой.",
  },
  en: {
    end: ".",
    price: (price: string, inStock: boolean) =>
      `Price: ${price}${inStock ? ", in stock" : ""}.`,
    terms: "Free delivery throughout Armenia, online card payment.",
  },
} as const;

/** Longest product summary kept before the price and delivery facts. */
const SUMMARY_LIMIT = 100;

function shortSummary(text: string, end: string): string {
  let summary = text.replace(/\s+/g, " ").trim();
  if (summary.length > SUMMARY_LIMIT) {
    const cut = summary.slice(0, SUMMARY_LIMIT - 1);
    summary = `${cut.slice(0, cut.lastIndexOf(" ") > 50 ? cut.lastIndexOf(" ") : cut.length).replace(/[\s,;:—–-]+$/, "")}…`;
  }
  return /[.!?։…]$/.test(summary) ? summary : `${summary}${end}`;
}

/**
 * Meta description for a product page: its summary, then the price shown on
 * the page (as the product card formats it), stock when in stock, and the
 * store's delivery and payment terms. Only facts the page itself shows.
 */
export function localProductDescription(
  product: Product,
  locale: Locale,
): string {
  const copy = productSnippet[locale];
  const summary =
    product.shortDescription?.trim() || product.description?.trim();
  const parts = [
    summary
      ? shortSummary(summary, copy.end)
      : seoCopy[locale].productDescription,
  ];
  const amount = Number(product.price);
  if (
    product.price !== null &&
    product.price !== "" &&
    Number.isFinite(amount)
  ) {
    parts.push(
      copy.price(
        formatCurrency(amount, "en-US", "֏", "AMD", "1.0-0"),
        product.availability === "IN_STOCK",
      ),
    );
  }
  parts.push(copy.terms);
  return parts.join(" ");
}

export function storeSchema(locale: Locale): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "OnlineStore",
    "@id": `${PUBLIC_ORIGIN}/#store`,
    name: "ATHLON",
    url: publicPageUrl(locale),
    logo: `${PUBLIC_ORIGIN}/brand/athlon-logo-round.jpeg`,
    description: seoCopy[locale].homeDescription,
    telephone: "+37441448855",
    email: "athlonsportgoods@gmail.com",
    address: {
      "@type": "PostalAddress",
      streetAddress: businessDetails[locale].street,
      addressLocality: businessDetails[locale].city,
      addressCountry: "AM",
    },
    areaServed: { "@type": "Country", name: "Armenia" },
    sameAs: [INSTAGRAM_PROFILE_URL, FACEBOOK_PROFILE_URL],
  };
}

export function websiteSchema(locale: Locale): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${PUBLIC_ORIGIN}/#website`,
    name: "ATHLON",
    url: publicPageUrl(locale),
    inLanguage: locale,
    publisher: { "@id": `${PUBLIC_ORIGIN}/#store` },
  };
}

export function breadcrumbSchema(
  items: readonly { name: string; url: string }[],
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/** Most recent approved reviews included in Product structured data. */
const SCHEMA_REVIEW_LIMIT = 5;

export function productSchema(
  product: Product,
  locale: Locale,
  reviews?: ProductReviews | null,
): Record<string, unknown> {
  // Only approved reviews reach the storefront, so the rating reflects
  // exactly what visitors can read on the page.
  const rating =
    reviews && reviews.summary.count > 0 && reviews.summary.average !== null
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: reviews.summary.average,
            reviewCount: reviews.summary.count,
            bestRating: 5,
            worstRating: 1,
          },
          review: reviews.items.slice(0, SCHEMA_REVIEW_LIMIT).map((item) => ({
            "@type": "Review",
            author: { "@type": "Person", name: item.authorName },
            datePublished: item.createdAt.slice(0, 10),
            reviewBody: item.body,
            inLanguage: item.locale,
            reviewRating: {
              "@type": "Rating",
              ratingValue: item.rating,
              bestRating: 5,
              worstRating: 1,
            },
          })),
        }
      : {};
  const url = publicPageUrl(locale, ["product", product.slug]);
  const images = product.images
    .map((image) => publicImageUrl(image.detailUrl))
    .filter((image): image is string => !!image);
  const availability =
    product.availability === "IN_STOCK"
      ? "InStock"
      : product.availability === "OUT_OF_STOCK"
        ? "OutOfStock"
        : product.availability === "PREORDER"
          ? "PreOrder"
          : undefined;
  const price = product.price?.trim();
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    url,
    description: localProductDescription(product, locale),
    ...(product.sku ? { sku: product.sku } : {}),
    ...(product.brand?.name
      ? { brand: { "@type": "Brand", name: product.brand.name } }
      : {}),
    ...(images.length ? { image: images } : {}),
    ...(availability &&
    product.currency === "AMD" &&
    price &&
    /^\d+(?:\.\d+)?$/.test(price) &&
    Number.isFinite(Number(price))
      ? {
          offers: {
            "@type": "Offer",
            url,
            price,
            priceCurrency: "AMD",
            availability: `https://schema.org/${availability}`,
            shippingDetails: {
              "@type": "OfferShippingDetails",
              shippingRate: {
                "@type": "MonetaryAmount",
                value: 0,
                currency: "AMD",
              },
              shippingDestination: {
                "@type": "DefinedRegion",
                addressCountry: "AM",
              },
            },
          },
        }
      : {}),
    ...rating,
  };
}
