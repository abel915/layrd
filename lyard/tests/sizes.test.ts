import { describe, expect, it } from "vitest";
import { findSize, getPrice, getSizes, PACK_SIZES, sizeText } from "@/lib/catelog/dataSize";
import { products } from "@/lib/catelog/data";
import { mergeCatalog } from "@/lib/catelog/useCatalog";

const byId = (id: number) => products.find((p) => p.productID === id)!;

describe("sizes and prices", () => {
  it("every Cake-in-a-Can flavour comes in 1, 4 or 6 cans at the menu prices", () => {
    for (const p of products.filter((p) => p.section === "cake-in-a-can" && !p.categories.includes("Bundles"))) {
      const sizes = getSizes(p.productID)!;
      expect(sizes.map((s) => s.label)).toEqual([...PACK_SIZES]);
      expect(p.sizes).toEqual([...PACK_SIZES]);
      // "Single" is the product's own price; packs follow the menu (8/30/44 or 9/31/45)
      expect(sizes.map((s) => s.price)).toEqual([p.price, p.price + 22, p.price + 36]);
    }
    expect(getSizes(4)!.map((s) => s.price)).toEqual([9, 31, 45]);
    expect(getSizes(3)!.map((s) => s.price)).toEqual([8, 30, 44]);
  });

  it("drinks and the Classic Bundle have one size and no size picker", () => {
    for (const p of products.filter((p) => p.section === "drinks")) {
      expect(getSizes(p.productID)).toBeUndefined();
      expect(p.sizes).toEqual(["150ml"]);
    }
    expect(getSizes(9)).toBeUndefined();
    expect(byId(9).sizes).toEqual(["4-Pack"]);
    expect(getPrice(byId(9), "4-Pack")).toBe(30);
    expect(getPrice(byId(1), "150ml")).toBe(9);
  });

  it("cake sizes are Small / Medium / Large, with no old pack labels left", () => {
    const labels = products.flatMap((p) => [...p.sizes, ...(getSizes(p.productID) ?? []).map((s) => s.label)]);
    expect(labels.filter((l) => /single|6-pack|cans?/i.test(l))).toEqual([]);
  });

  it("old database records with retired size labels show the current sizes", () => {
    const merged = mergeCatalog([{ productID: 4, name: "fruit salad", price: 9, sizes: ["4 cans", "Medium"] as never }]);
    expect(merged[0].sizes).toEqual([...PACK_SIZES]);
  });

  it("old labels still price correctly, and lines read like \"Medium (4 cans)\"", () => {
    expect(findSize(3, "4-Pack")?.price).toBe(30);
    expect(findSize(3, "6 cans")?.label).toBe("Large");
    expect(findSize(3, "Single")?.price).toBe(8);
    expect(sizeText("Medium")).toBe("Medium (4 cans)");
    expect(sizeText("Small")).toBe("Small (1 can)");
    expect(sizeText("150ml")).toBe("150ml");
    expect(getPrice(products.find((p) => p.productID === 9)!, "4-Pack")).toBe(30);
  });
});
