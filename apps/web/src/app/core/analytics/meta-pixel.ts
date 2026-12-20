import type { AnalyticsItem } from "./analytics.service";
import { analyticsUrl } from "./analytics-privacy";

export type PixelEvent =
  | "PageView"
  | "ViewContent"
  | "AddToCart"
  | "InitiateCheckout"
  | "Purchase";

// Use the image beacon so third-party scripts cannot read the unsanitized
// checkout URL, form fields or other DOM content.
export function pixelUrl(
  id: string,
  event: PixelEvent,
  href: string,
  items: AnalyticsItem[],
): URL | null {
  const safe = analyticsUrl(href);
  if (!safe || (event !== "PageView" && !items.length)) return null;
  const page = new URL(safe);
  const url = new URL("https://www.facebook.com/tr/");
  const params = url.searchParams;
  params.set("id", id);
  params.set("ev", event);
  params.set("dl", page.origin + page.pathname);
  params.set("noscript", "1");
  if (items.length) {
    params.set("cd[content_type]", "product");
    params.set(
      "cd[content_ids]",
      JSON.stringify(items.map((item) => item.item_id)),
    );
    params.set(
      "cd[contents]",
      JSON.stringify(
        items.map((item) => ({ id: item.item_id, quantity: item.quantity })),
      ),
    );
    params.set("cd[currency]", "AMD");
    params.set(
      "cd[value]",
      String(
        items.reduce((sum, item) => sum + (item.price ?? 0) * item.quantity, 0),
      ),
    );
  }
  return url;
}
