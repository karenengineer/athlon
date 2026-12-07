import {
  analyticsUrl,
  contactChannel,
  isTrackablePath,
} from "./analytics-privacy";

describe("analytics privacy helpers", () => {
  it("keeps only allow-listed query parameters and drops the hash", () => {
    expect(
      analyticsUrl(
        "https://athlon.am/ru/catalog?q=whey&page=2&name=Ani&phone=1&utm_campaign=dec#checkout",
      ),
    ).toBe("https://athlon.am/ru/catalog?q=whey&page=2&utm_campaign=dec");
  });

  it("replaces order references in payment pages", () => {
    expect(analyticsUrl("https://athlon.am/hy/payment/ATH-ABCDEF?x=1")).toBe(
      "https://athlon.am/hy/payment/:reference",
    );
  });

  it("refuses untracked pages and bad URLs", () => {
    for (const path of [
      "/admin",
      "/admin/orders",
      "/card-payment-test/x",
      "/hy/review/token",
      "/en/newsletter/confirmed",
    ]) {
      expect(isTrackablePath(path)).toBe(false);
      expect(analyticsUrl(`https://athlon.am${path}`)).toBeNull();
    }
    expect(isTrackablePath("/hy/product/whey")).toBe(true);
    expect(analyticsUrl("not a url")).toBeNull();
  });

  it("recognises contact channels", () => {
    expect(contactChannel("tel:+374")).toBe("phone");
    expect(contactChannel("https://api.whatsapp.com/send?phone=1")).toBe(
      "whatsapp",
    );
    expect(contactChannel("https://www.instagram.com/athlon")).toBe(
      "instagram",
    );
    expect(contactChannel("mailto:a@b.c")).toBe("email");
    expect(contactChannel("/hy/catalog")).toBeNull();
  });
});
