import { analyticsMetaTags } from "./analytics-config";
import { MetaPixel, pixelData } from "./meta-pixel";

describe("Meta Pixel", () => {
  it("accepts only numeric IDs from the server", () => {
    expect(analyticsMetaTags({ META_PIXEL_ID: "123456789012345" })).toContain(
      "athlon:meta-pixel",
    );
    expect(analyticsMetaTags({ META_PIXEL_ID: '"><script>' })).toBe("");
  });
  it("maps exact catalog SKUs and AMD without customer fields", () => {
    expect(
      pixelData([
        { item_id: "TRCOL", item_name: "secret", price: 16500, quantity: 2 },
      ]),
    ).toEqual({
      content_type: "product",
      content_ids: ["TRCOL"],
      contents: [{ id: "TRCOL", quantity: 2 }],
      currency: "AMD",
      value: 33000,
    });
  });
  it("uses one isolated frame and removes it on withdrawal", () => {
    const pixel = new MetaPixel(document);
    pixel.send("123456789", "PageView", []);
    pixel.send("123456789", "PageView", []);
    const frames = document.querySelectorAll("iframe");
    expect(frames).toHaveLength(1);
    expect(frames[0].getAttribute("sandbox")).toBe("allow-scripts");
    expect(frames[0].referrerPolicy).toBe("no-referrer");
    pixel.stop();
    expect(document.querySelector("iframe")).toBeNull();
  });
});
