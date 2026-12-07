import { withAnalyticsMeta } from "./analytics-meta";

describe("withAnalyticsMeta", () => {
  const page = (type = "text/html; charset=utf-8") =>
    new Response("<html><head><title>x</title></head><body></body></html>", {
      status: 200,
      headers: { "content-type": type, "content-length": "60" },
    });

  it("leaves pages untouched when no ID is set", async () => {
    const original = page();
    expect(await withAnalyticsMeta({})(original)).toBe(original);
  });

  it("adds valid IDs as meta tags", async () => {
    const response = await withAnalyticsMeta({
      GA4_MEASUREMENT_ID: " G-ABC123XYZ ",
      CLARITY_PROJECT_ID: "abc123def",
    })(page());
    const html = await response.text();
    expect(html).toContain(
      '<meta name="athlon:ga4" content="G-ABC123XYZ"><meta name="athlon:clarity" content="abc123def"></head>',
    );
    expect(response.headers.get("content-length")).toBeNull();
    expect(response.status).toBe(200);
  });

  it("ignores invalid IDs, so nothing can be injected", async () => {
    const original = page();
    const result = await withAnalyticsMeta({
      GA4_MEASUREMENT_ID: '"><script>alert(1)</script>',
      CLARITY_PROJECT_ID: "<b>",
    })(original);
    expect(result).toBe(original);
  });

  it("does not touch non-HTML responses", async () => {
    const original = page("application/json");
    expect(
      await withAnalyticsMeta({ GA4_MEASUREMENT_ID: "G-ABC123XYZ" })(original),
    ).toBe(original);
  });
});
