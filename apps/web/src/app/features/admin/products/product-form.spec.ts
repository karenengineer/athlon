import { productForm, productPayload } from "./product-form";

describe("product form old price (discount)", () => {
  const form = () => {
    const value = productForm();
    value.patchValue({ sku: "SKU-1", slug: "whey", categoryId: "c1" });
    return value;
  };

  it("accepts an old price above the price and sends it", () => {
    const value = form();
    value.patchValue({ price: 25000, compareAtPrice: 29000 });
    expect(value.hasError("compareAtPrice")).toBe(false);
    expect(productPayload(value).compareAtPrice).toBe(29000);
  });

  it("allows no discount", () => {
    const value = form();
    value.patchValue({ price: 25000, compareAtPrice: null });
    expect(value.hasError("compareAtPrice")).toBe(false);
    expect(productPayload(value).compareAtPrice).toBeNull();
  });

  it.each([
    [29000, 29000],
    [29000, 25000],
    [null, 25000],
  ])("rejects price %s with old price %s", (price, compareAtPrice) => {
    const value = form();
    value.patchValue({ price, compareAtPrice });
    expect(value.hasError("compareAtPrice")).toBe(true);
    expect(value.invalid).toBe(true);
  });
});
