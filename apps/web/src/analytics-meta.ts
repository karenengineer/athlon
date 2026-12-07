import { analyticsMetaTags } from "./app/core/analytics/analytics-config";

/**
 * Adds the analytics IDs (from GA4_MEASUREMENT_ID / CLARITY_PROJECT_ID) to
 * every rendered HTML page as <meta> tags. Pages are untouched when neither
 * ID is set, so analytics stays fully off by default.
 */
export function withAnalyticsMeta(
  env: Record<string, string | undefined> = process.env,
): (response: Response) => Promise<Response> {
  const tags = analyticsMetaTags(env);
  return async (response) => {
    if (!tags) return response;
    const type = response.headers.get("content-type") ?? "";
    if (!type.includes("text/html")) return response;
    const html = await response.text();
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    return new Response(html.replace("</head>", `${tags}</head>`), {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  };
}
