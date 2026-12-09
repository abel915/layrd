import type { Product, Size } from '@/app/types/models';

// Priced sizes. Cake-in-a-Can comes in three sizes: Small (1 can), Medium (4 cans)
// and Large (6 cans), at the menu's bundle prices: $8 cakes are 8 / 30 / 44,
// $9 cakes 9 / 31 / 45. Products that aren't
// listed here have one size and use their own price: the drinks (150 ml) and the
// Classic Bundle (a fixed 4-pack), so the shop shows no size picker for them.
// Checkout and the server both price lines from this file.
const packs = (one: number): Size[] => [
  { label: 'Small', price: one },
  { label: 'Medium', price: one + 22 },
  { label: 'Large', price: one + 36 },
];

const SizeByProduct: Record<number, Size[]> = {
  3: packs(8), // Oreo Cheesecake
  4: packs(9), // Fruit Salad
  5: packs(8), // Lotus Cheesecake
  6: packs(9), // Kinder Bueno
  7: packs(8), // Classic Tiramisu
  10: packs(8), // Biscoff Cheesecake
  11: packs(9), // Pumpkin Spice Cheesecake (limited edition)
};

/** The cake sizes, in order, for filters and pickers. */
export const PACK_SIZES = ['Small', 'Medium', 'Large'] as const;

/** How many cans each size holds. */
export const CANS: Record<string, number> = { Small: 1, Medium: 4, Large: 6, '4-Pack': 4 };

// Earlier labels for the same three sizes, so bags saved before the rename still work.
const OLD_LABELS: Record<string, string> = {
  Single: 'Small', '1 can': 'Small', '4-Pack': 'Medium', '4 cans': 'Medium', '6-Pack': 'Large', '6 cans': 'Large',
};

export function getSizes(productID: number): Size[] | undefined {
  return SizeByProduct[productID];
}

/** The current label for a size, also for a line saved under an old one. */
export function normalizeSize(productID: number, label?: string): string | undefined {
  if (!label || !SizeByProduct[productID]) return label;
  return OLD_LABELS[label] ?? label;
}

/** The priced size for a product, accepting old labels too. */
export function findSize(productID: number, label?: string): Size | undefined {
  const wanted = normalizeSize(productID, label);
  return getSizes(productID)?.find((s) => s.label === wanted);
}

/** "Medium (4 cans)" for cake sizes, otherwise the label as it is. */
export function sizeText(label?: string): string {
  if (!label) return '';
  const current = OLD_LABELS[label] ?? label;
  const cans = current === 'Small' ? 1 : current === 'Medium' ? 4 : current === 'Large' ? 6 : 0;
  return cans ? `${current} (${cans === 1 ? '1 can' : `${cans} cans`})` : label;
}

export function getPrice(product: Product, sizeLabel?: string): number {
  const size = findSize(product.productID, sizeLabel);
  return size ? size.price : product.price;
}

export default SizeByProduct;
