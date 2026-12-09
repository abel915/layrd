// POST /api/chat { message } -> { reply, link?, suggestions? }
// The chat assistant (FR-25). It answers from the FAQ in lib/chat/faq.ts and
// from the live catalog in Firestore (price, packs, description and allergens of a
// product the customer names). Anything it can't answer goes to the contact page.
import { NextResponse, type NextRequest } from "next/server";
import { adminDb, COLLECTIONS } from "@/lib/firebase/admin";
import { readJson, text } from "@/lib/server/forms";
import { matchFaq, QUICK_QUESTIONS } from "@/lib/chat/faq";
import { products as builtIn } from "@/lib/catelog/data";
import { getSizes } from "@/lib/catelog/dataSize";
import { getAllergenInfo } from "@/lib/catelog/dataAllergens";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ");

async function catalogProducts(): Promise<Record<string, unknown>[]> {
  try {
    const snap = await adminDb.collection(COLLECTIONS.products).get();
    if (!snap.empty) return snap.docs.map((d) => d.data());
  } catch {
    /* Firestore unreachable: answer from the built-in menu */
  }
  return builtIn as unknown as Record<string, unknown>[];
}

// Words too common in product names to identify one on their own
const GENERIC = ["cheesecake", "lemonade", "classic"];

async function productAnswer(message: string) {
  const q = ` ${norm(message)} `;
  const products = (await catalogProducts()).filter((p) => p.hidden !== true && typeof p.name === "string");
  // Longest name first, so "Oreo Cheesecake" wins over a shorter match.
  const hit = products
    .sort((a, b) => String(b.name).length - String(a.name).length)
    .find((p) => {
      const name = norm(String(p.name)).trim();
      const main = name.split(" ").filter((w) => w.length > 3 && !GENERIC.includes(w));
      return q.includes(` ${name} `) || (main.length > 0 && main.every((w) => q.includes(` ${w} `)));
    });
  if (!hit) return null;

  const id = Number(hit.productID);
  const packs = getSizes(id);
  const parts = packs
    ? [`${hit.name} is $${packs[0].price.toFixed(2)} Small (1 can), $${packs[1].price} Medium (4 cans) or $${packs[2].price} Large (6 cans).`]
    : [`${hit.name} is $${Number(hit.price).toFixed(2)}${hit.section === "drinks" ? " (150 ml)" : ""}.`];
  if (hit.description) parts.push(String(hit.description));
  const allergens = Array.isArray(hit.allergens) && hit.allergens.length ? (hit.allergens as string[]) : getAllergenInfo(id).allergens;
  if (allergens.length) parts.push(`Contains: ${allergens.join(", ")}.`);
  if (hit.shelf) parts.push(`${hit.shelf}.`);
  if (typeof hit.stock === "number" && hit.trackStock !== false && hit.stock <= 0) parts.push("It's sold out right now.");
  const page = hit.section === "drinks" ? "/Drinks" : "/products";
  return {
    reply: parts.join(" "),
    link: { href: page, label: `See ${hit.name}` },
    suggestions: ["What allergens are in your products?", "Do you deliver?"],
  };
}

// When a question names a product, its own answer wins for these product questions
// (price, packs, allergens...); anything else ("refund my Oreo order") stays general.
const PRODUCT_TOPICS = ["menu", "cake-prices", "packs", "drinks", "limited", "allergens", "gluten", "nuts", "dairy", "eggs-soy", "shelf"];

export async function POST(req: NextRequest) {
  const message = text((await readJson(req))?.message, 500);
  if (!message) {
    return NextResponse.json({ reply: "Ask me anything about LÄYRD: pickup, delivery, allergens, orders or our products.", suggestions: QUICK_QUESTIONS });
  }

  try {
    if (/^(hi|hey|hello|yo|good (morning|afternoon|evening))\b/i.test(message.trim())) {
      return NextResponse.json({
        reply: "Hi! I can help with our menu and prices, allergens, ordering, pickup and delivery, tracking, bundles, event orders and wholesale. What would you like to know?",
        suggestions: QUICK_QUESTIONS,
      });
    }
    if (/^(thanks|thank you|thx|ty|cheers)\b/i.test(message.trim())) {
      return NextResponse.json({ reply: "You're welcome! Anything else I can help with?" });
    }
    const product = await productAnswer(message).catch(() => null);
    const faq = matchFaq(message);
    if (product && (!faq || PRODUCT_TOPICS.includes(faq.id))) return NextResponse.json(product);
    if (faq) return NextResponse.json({ reply: faq.answer, link: faq.link, suggestions: faq.next ?? [] });
    return NextResponse.json({
      reply:
        "I'm not sure about that one. I can help with our menu and prices, allergens, ordering and payment, pickup and delivery, tracking and refunds, bundles, event orders and wholesale. Or send the team a message and they'll reply by email.",
      link: { href: "/contact", label: "Contact us" },
      suggestions: QUICK_QUESTIONS,
    });
  } catch (err) {
    console.error("chat failed:", err);
    return NextResponse.json({ reply: "Sorry, I couldn't answer just now. Please try again or contact us.", link: { href: "/contact", label: "Contact us" } });
  }
}
