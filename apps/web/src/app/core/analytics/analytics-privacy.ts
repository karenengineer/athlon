/** Query parameters analytics may see; everything else is dropped. */
const allowedParams = new Set([
  "q",
  "page",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
]);

/**
 * Pages never sent to analytics: admin, one-time token links (reviews,
 * newsletter confirm/unsubscribe landing pages) and the payment test pages.
 */
const untracked = [
  /^\/admin(\/|$)/,
  /^\/card-payment-test(\/|$)/,
  /^\/[a-z]{2}\/review(\/|$)/,
  /^\/[a-z]{2}\/newsletter(\/|$)/,
];

export function isTrackablePath(path: string): boolean {
  return !untracked.some((pattern) => pattern.test(path));
}

/**
 * The URL as analytics sees it: same origin and path, order references
 * replaced by a placeholder, only allow-listed query parameters, no hash.
 * Returns null for pages that are never tracked.
 */
export function analyticsUrl(href: string): string | null {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  if (!isTrackablePath(url.pathname)) return null;
  const path = url.pathname.replace(
    /^(\/[a-z]{2}\/payment\/)[^/]+/,
    "$1:reference",
  );
  const params = new URLSearchParams();
  url.searchParams.forEach((value, key) => {
    if (allowedParams.has(key)) params.append(key, value);
  });
  const query = params.toString();
  return `${url.origin}${path}${query ? `?${query}` : ""}`;
}

/** Which messaging channel a link opens, for the "contact" event. */
export function contactChannel(href: string): string | null {
  const value = href.trim().toLowerCase();
  if (value.startsWith("tel:")) return "phone";
  if (value.startsWith("viber:")) return "viber";
  if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(value)) return "whatsapp";
  if (/^https:\/\/(t\.me|telegram\.me)\//.test(value)) return "telegram";
  if (/^https:\/\/(www\.)?(instagram\.com|ig\.me)\//.test(value))
    return "instagram";
  if (value.startsWith("mailto:")) return "email";
  return null;
}
