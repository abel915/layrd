import { products as builtInProducts, type CatalogProduct } from "@/lib/catelog/data";
import { getAllergenInfo } from "@/lib/catelog/dataAllergens";
import { getSizes } from "@/lib/catelog/dataSize";
import { FAQ } from "@/lib/chat/faq";
import { ROUTES } from "@/lib/Routes/Routes";
import type { SearchItem } from "./search";

/**
 * Everything the site search can find: every product (drinks, Cake-in-a-Can,
 * bundles, limited editions), the site's pages and sections, and the FAQ the chat
 * assistant answers from. The header search panel and the /Search page both use it.
 */

const SECTION_LABEL: Record<string, string> = { drinks: "Drinks", "cake-in-a-can": "Cake-in-a-Can" };

function productItems(list: CatalogProduct[]): SearchItem[] {
  return list.map((p) => {
    const sizes = getSizes(p.productID);
    const allergens = getAllergenInfo(p.productID);
    return {
      id: `product-${p.productID}`,
      kind: "product" as const,
      productID: p.productID,
      name: p.name,
      description: p.description ?? "",
      category: p.categories.includes("Bundles") ? "Bundles" : (SECTION_LABEL[p.section] ?? "Shop"),
      href: p.section === "drinks" ? ROUTES.drinks : ROUTES.cakeInACan,
      price: sizes?.[0]?.price ?? p.price,
      imageUrl: p.imageUrl,
      tag: p.tag || undefined,
      keywords: [
        ...p.categories,
        ...p.flavors,
        ...p.sizes,
        ...allergens.allergens.flatMap((a) => a.split(/[/()]/)),
        p.section === "drinks" ? "drink drinks lemonade beverage" : "cake cakes dessert cheesecake can",
        p.categories.includes("Limited") ? "limited edition seasonal special" : "",
      ].filter(Boolean),
    };
  });
}

const PAGES: SearchItem[] = [
  { name: "Drinks", href: ROUTES.drinks, description: "Strawberry Matcha and lemonades, 150 ml.", keywords: ["lemonade", "matcha", "beverage", "menu"] },
  { name: "Cake-in-a-Can", href: ROUTES.cakeInACan, description: "Every cake flavour in Small (1 can), Medium (4) or Large (6).", keywords: ["cakes", "pack", "4-pack", "6-pack", "cheesecake", "dessert", "menu", "shop", "products"] },
  { name: "Build a Bundle (Mix & Match)", href: ROUTES.bundles, description: "Pick a flavour for each slot and check out your own bundle.", keywords: ["bundle", "mix", "match", "gift", "box", "custom"] },
  { name: "Event Ordering", href: ROUTES.eventOrder, description: "Large orders for weddings, parties and offices, with custom labels and a pickup date.", keywords: ["event", "party", "wedding", "catering", "corporate", "labels", "bulk"] },
  { name: "Wholesale", href: ROUTES.applyWholesale, description: "Apply for a business account with tiered pricing and recurring orders.", keywords: ["wholesale", "business", "cafe", "restaurant", "bulk", "apply"] },
  { name: "Track My Orders", href: ROUTES.orders, description: "See every order and where it is.", keywords: ["track", "tracking", "status", "my orders", "order history"] },
  { name: "Your Bag", href: ROUTES.cart, description: "Your cart and promo codes.", keywords: ["cart", "bag", "basket", "promo", "coupon", "checkout"] },
  { name: "Shipping & Pickup", href: `${ROUTES.info}#shipping`, description: "Free pickup or DoorDash delivery in Calgary.", keywords: ["delivery", "deliver", "pickup", "doordash", "shipping"] },
  { name: "FAQ", href: `${ROUTES.info}#faq`, description: "Answers to common questions.", keywords: ["questions", "help", "faq"] },
  { name: "Request a Refund", href: ROUTES.refund, description: "Ask for a refund on one of your orders.", keywords: ["refund", "return", "money back", "damaged"] },
  { name: "Contact Us", href: ROUTES.contact, description: "Send the LÄYRD team a message.", keywords: ["contact", "email", "message", "help", "support"] },
  { name: "About LÄYRD", href: `${ROUTES.info}#about`, description: "Who we are and how our desserts are made.", keywords: ["about", "story", "who"] },
  { name: "Privacy Policy", href: `${ROUTES.info}#privacy`, description: "How we handle your information.", keywords: ["privacy", "data"] },
  { name: "Terms of Service", href: `${ROUTES.info}#terms`, description: "The terms for using the site and ordering.", keywords: ["terms", "conditions"] },
  { name: "Account settings", href: ROUTES.settings, description: "Your name, phone, address, saved cards and password.", keywords: ["account", "profile", "settings", "password", "address"] },
  { name: "Log in", href: ROUTES.login, description: "Log in to order.", keywords: ["login", "sign in"] },
  { name: "Sign up", href: ROUTES.signup, description: "Create a free account.", keywords: ["register", "signup", "create account"] },
].map((p) => ({ ...p, id: `page-${p.href}`, kind: "page" as const, category: "Page" }));

function faqItems(): SearchItem[] {
  return FAQ.map((f) => ({
    id: `faq-${f.id}`,
    kind: "faq" as const,
    name: f.question,
    description: f.answer,
    answer: f.answer,
    category: "FAQ",
    href: f.link?.href ?? `${ROUTES.info}#faq`,
    keywords: f.keywords,
  }));
}

/** All searchable items. Pass the live catalog (useCatalog) so admin changes show up. */
export function getSearchItems(catalog: CatalogProduct[] = builtInProducts): SearchItem[] {
  return [...productItems(catalog), ...PAGES, ...faqItems()];
}
