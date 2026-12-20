import { analyticsMetaTags } from "./analytics-config";
import { pixelUrl } from "./meta-pixel";

describe("Meta Pixel", () => {
  it("accepts only numeric IDs from the server", () => {
    expect(analyticsMetaTags({ META_PIXEL_ID: "123456789012345" })).toContain(
      "athlon:meta-pixel",
    );
    expect(analyticsMetaTags({ META_PIXEL_ID: '"><script>' })).toBe("");
  });
  it("uses catalog SKUs and AMD without checkout references", () => {
    const url = pixelUrl(
      "123456789012345",
      "Purchase",
      "https://athlon.am/hy/payment/secret?token=secret",
      [{ item_id: "TRCOL", item_name: "Collagen", price: 16500, quantity: 2 }],
    );
    expect(url?.href).not.toContain("secret");
    expect(url?.searchParams.get("cd[content_ids]")).toBe('["TRCOL"]');
    expect(url?.searchParams.get("cd[currency]")).toBe("AMD");
    expect(url?.searchParams.get("cd[value]")).toBe("33000");
    expect(
      pixelUrl("123456789012345", "PageView", "https://athlon.am/admin", []),
    ).toBeNull();
  });
});
