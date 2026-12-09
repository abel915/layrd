import { describe, expect, it } from "vitest";
import { searchItems } from "@/lib/Search/search";
import { getSearchItems } from "@/lib/Search/Searchindex";

const items = getSearchItems();
const find = (q: string) => searchItems(items, q);
const names = (q: string) => find(q).map((i) => i.name);

describe("site search", () => {
  it("finds cakes, not just drinks (the old search only looked at drinks)", () => {
    expect(names("oreo")[0]).toBe("Oreo Cheesecake");
    expect(names("tiramisu")).toContain("Classic Tiramisu");
    expect(names("bundle")).toContain("Classic Bundle");
  });

  it("finds drinks and limited editions", () => {
    expect(names("lemonade").filter((n) => /Lemonade/.test(n)).length).toBe(5);
    const limited = find("limited").filter((i) => i.kind === "product").map((i) => i.name);
    expect(limited).toEqual(expect.arrayContaining(["Strawberry Matcha"]));
  });

  it("ignores capitals and allows small typos", () => {
    expect(names("OREO")[0]).toBe("Oreo Cheesecake");
    expect(names("tiramsu")).toContain("Classic Tiramisu");
    expect(names("lemonaid").some((n) => /Lemonade/.test(n))).toBe(true);
  });

  it("matches flavours and allergens", () => {
    expect(find("hazelnut").map((i) => i.name)).toContain("Kinder Bueno");
    expect(find("cookie").some((i) => i.kind === "product")).toBe(true);
  });

  it("finds pages and FAQ answers too", () => {
    expect(find("event").some((i) => i.kind === "page" && i.name === "Event Ordering")).toBe(true);
    expect(find("wholesale").some((i) => i.kind === "page")).toBe(true);
    expect(find("refund").some((i) => i.kind === "faq")).toBe(true);
    const delivery = find("delivery").find((i) => i.kind === "faq");
    expect(delivery?.answer).toMatch(/DoorDash/);
  });

  it("product results carry what the panel needs: id, image and the 1-can price", () => {
    const oreo = find("oreo")[0];
    expect(oreo).toMatchObject({ kind: "product", productID: 3, price: 8 });
    expect(oreo.imageUrl).toBeTruthy();
  });

  it("returns nothing for nonsense or an empty box", () => {
    expect(find("zzzzqqq")).toEqual([]);
    expect(find("   ")).toEqual([]);
  });
});
