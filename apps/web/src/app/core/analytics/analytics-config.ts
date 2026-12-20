/**
 * Analytics IDs come from the web server's environment (GA4_MEASUREMENT_ID,
 * CLARITY_PROJECT_ID) and reach the browser as <meta> tags added by
 * src/server.ts, so they work on client-rendered pages too (e.g. the payment
 * result page) and need no extra request. Empty or invalid → that tool is off.
 */
export interface AnalyticsConfig {
  ga4Id: string;
  clarityId: string;
  pixelId?: string;
}

export const GA4_META = "athlon:ga4";
export const CLARITY_META = "athlon:clarity";

const PIXEL_META = "athlon:meta-pixel";
function validPixelId(value: string | undefined | null): string {
  return value && /^[0-9]{5,20}$/.test(value) ? value : "";
}

const ga4Pattern = /^G-[A-Z0-9]{4,20}$/;
const clarityPattern = /^[a-z0-9]{6,20}$/;

export function validGa4Id(value: unknown): string {
  const id = typeof value === "string" ? value.trim() : "";
  return ga4Pattern.test(id) ? id : "";
}

export function validClarityId(value: unknown): string {
  const id = typeof value === "string" ? value.trim() : "";
  return clarityPattern.test(id) ? id : "";
}

/** The <meta> tags the server adds to every HTML page ("" when both are off). */
export function analyticsMetaTags(env: Record<string, string | undefined>) {
  const ga4Id = validGa4Id(env["GA4_MEASUREMENT_ID"]);
  const clarityId = validClarityId(env["CLARITY_PROJECT_ID"]);
  const pixelId = validPixelId(env["META_PIXEL_ID"]);
  return [
    pixelId ? `<meta name="${PIXEL_META}" content="${pixelId}">` : "",
    ga4Id ? `<meta name="${GA4_META}" content="${ga4Id}">` : "",
    clarityId ? `<meta name="${CLARITY_META}" content="${clarityId}">` : "",
  ].join("");
}

export function readAnalyticsConfig(document: Document): AnalyticsConfig {
  const meta = (name: string) =>
    document.querySelector(`meta[name="${name}"]`)?.getAttribute("content");
  return {
    pixelId: validPixelId(meta(PIXEL_META)),
    ga4Id: validGa4Id(meta(GA4_META)),
    clarityId: validClarityId(meta(CLARITY_META)),
  };
}
