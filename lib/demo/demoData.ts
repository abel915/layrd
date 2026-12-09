// Demo data for the capstone showcase: orders, customers, wholesale cafés, quotes,
// event orders, reviews, promotions and drops, so the admin pages look alive.
//
// Everything it adds has `demo: true` (ids start with "demo_", or read LYD-DEMO-...,
// Q-DEMO..., EV-DEMO... where they show on screen, and the coupons are DEMO10 and
// DEMOFALL), so removeDemoData() takes it all out again. It never creates sign-in accounts and never touches real users or orders.
// Products only get stock / ingredient-cost numbers that weren't set, and the old
// values are remembered so removal puts them back.
//
// Run with scripts/seed-demo-data.mts / scripts/remove-demo-data.mts.
import type { Firestore, WriteBatch } from "firebase-admin/firestore";
import { products } from "@/lib/catelog/data";
import { getSizes } from "@/lib/catelog/dataSize";
import { calculateTotals } from "@/lib/check-out/CheckoutPricing";
import type { OrderLine } from "@/lib/check-out/checkoutStore";
import { wholesaleTotals } from "@/lib/wholesale/tiers";
import { priceOrder, PICKUP_LOCATION as EVENT_PICKUP } from "@/lib/event/eventRules";

const DAY = 864e5;
const COLLECTIONS = [
  "users", "orders", "eventPreorders", "bundlePreorders", "refundRequests", "reviews",
  "coupons", "releases", "quoteRequests", "taxDocuments", "newsletter",
] as const;

/** Small seeded random generator, so every run makes the same demo data. */
function rng(seed = 20261126) {
  let s = seed;
  const next = () => ((s = (s * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
  return {
    next,
    int: (min: number, max: number) => Math.floor(next() * (max - min + 1)) + min,
    pick: <T,>(list: readonly T[]) => list[Math.floor(next() * list.length)],
    chance: (p: number) => next() < p,
  };
}

const iso = (ms: number) => new Date(ms).toISOString();
const ymd = (ms: number) => iso(ms).slice(0, 10);
const round = (n: number) => Math.round(n * 100) / 100;

const FIRST = ["Maya", "Liam", "Priya", "Noah", "Sofia", "Ethan", "Aisha", "Lucas", "Hana", "Owen", "Zara", "Mateo", "Chloe", "Ryan", "Amara", "Daniel", "Yuki", "Grace", "Omar", "Lily", "Kai", "Nora"];
const LAST = ["Chen", "Patel", "Nguyen", "Smith", "Garcia", "Kowalski", "Haile", "Brown", "Singh", "Martin", "Ali", "Tremblay", "Kim", "Lopez", "Okafor", "Wilson", "Tanaka", "Roy", "Hassan", "Reid", "Morgan", "Bekele"];
const STREETS = ["17 Ave SW", "Edmonton Trail NE", "Kensington Rd NW", "4 St SW", "Centre St N", "Macleod Trail SE", "32 Ave NE", "Bow Trail SW"];
const CAFES = [
  { id: "demo_ws_1", business: "Bow River Coffee Co.", contact: "Jordan Lee", approved: true },
  { id: "demo_ws_2", business: "Kensington Bean Bar", contact: "Ava Martin", approved: true },
  { id: "demo_ws_3", business: "Inglewood Espresso House", contact: "Sam Okafor", approved: true },
  { id: "demo_ws_4", business: "Mission Market Café", contact: "Riley Chen", approved: false },
];
const REVIEW_TEXT: Record<number, string[]> = {
  5: ["Honestly the best dessert in Calgary. The layers are perfect.", "Ordered a Large for a party and they were gone in minutes!", "So fresh and not too sweet. Will be back every week.", "The packaging is gorgeous and it tastes even better."],
  4: ["Really good, a little rich for me but my kids loved it.", "Great flavour, pickup was quick and easy.", "Lovely texture. Wish there were more seasonal flavours."],
  3: ["Good but I preferred the Oreo one.", "Nice, though a bit pricey for a single can."],
  2: ["Arrived a bit warm on a hot day, still tasted okay."],
};

type Product = (typeof products)[number];
const cakes = products.filter((p) => p.section === "cake-in-a-can" && getSizes(p.productID));
const drinks = products.filter((p) => p.section === "drinks");
const bundle = products.find((p) => p.productID === 9)!;

function lineFor(r: ReturnType<typeof rng>, p: Product, n: number): OrderLine {
  const packs = getSizes(p.productID);
  if (packs) {
    const pack = r.next() < 0.5 ? packs[0] : r.next() < 0.7 ? packs[1] : packs[2];
    const quantity = pack.label === "Small" ? r.int(1, 4) : r.int(1, 2);
    return { id: `bag:${p.productID}|${pack.label}|${n}`, source: "bag", productId: p.productID, name: p.name, image: p.imageUrl, size: pack.label, quantity, unitPrice: pack.price };
  }
  const size = p.sizes[0] ?? "";
  return { id: `bag:${p.productID}|${size}|${n}`, source: "bag", productId: p.productID, name: p.name, image: p.imageUrl, size, quantity: r.int(1, 4), unitPrice: p.price };
}

/** Adds the demo data. Returns how many documents went into each collection. */
export async function seedDemoData(db: Firestore, now = Date.now()) {
  const r = rng();
  const counts: Record<string, number> = {};
  const writes: { col: string; id: string; data: Record<string, unknown> }[] = [];
  const add = (col: string, id: string, data: Record<string, unknown>) => {
    writes.push({ col, id, data: { ...data, demo: true } });
    counts[col] = (counts[col] ?? 0) + 1;
  };

  /* ---- customers (profile documents only: no sign-in accounts) ---- */
  const customers = FIRST.map((first, i) => {
    const name = `${first} ${LAST[i]}`;
    const email = `${first}.${LAST[i]}@example.com`.toLowerCase();
    const id = `demo_user_${String(i + 1).padStart(2, "0")}`;
    add("users", id, {
      email, name, role: "customer",
      phone: `403-555-${String(1000 + i * 37).slice(-4)}`,
      address: { street: `${r.int(100, 2999)} ${r.pick(STREETS)}`, city: "Calgary", province: "AB", postal: `T2${String.fromCharCode(65 + (i % 20))} ${r.int(1, 9)}A${r.int(1, 9)}` },
      createdAt: iso(now - (i < 4 ? r.int(0, 6) : r.int(10, 160)) * DAY), // a few new this week
    });
    return { id, name, email };
  });
  customers.slice(0, 9).forEach((c) => add("newsletter", `demo_${c.email}`, { email: c.email, subscribedAt: iso(now - r.int(1, 90) * DAY), source: "footer" }));

  /* ---- shop orders over the last 90 days ---- */
  const orderIds: { id: string; customer: (typeof customers)[number]; placed: number; status: string; total: number; productIds: number[] }[] = [];
  for (let n = 0; n < 78; n++) {
    // more orders recently, as a growing shop would have
    const daysAgo = Math.floor(90 * Math.pow(r.next(), 1.25));
    // during opening-style hours (10 AM to 7 PM, busiest around lunch and after work)
    const day = new Date(now - daysAgo * DAY);
    day.setHours(r.pick([10, 11, 12, 12, 13, 15, 16, 17, 17, 18]), r.int(0, 59), 0, 0);
    const placed = Math.min(day.getTime(), now - 10 * 60e3);
    const customer = r.pick(customers);
    const picks = [r.pick(cakes), ...(r.chance(0.55) ? [r.pick(r.chance(0.5) ? drinks : cakes)] : []), ...(r.chance(0.12) ? [bundle] : [])];
    const lines = [...new Map(picks.map((p) => [p.productID, p])).values()].map((p, i) => lineFor(r, p, i));
    const ship = r.chance(0.4);
    const promo = r.chance(0.15) ? { code: "DEMO10", label: "10% off", type: "percent" as const, value: 10 } : null;
    const totals = calculateTotals(lines, ship ? 7.99 : 0, promo);
    const method = ship ? r.pick(["card", "apple", "google", "paypal"] as const) : r.pick(["card", "apple", "paypal", "etransfer", "in_store"] as const);
    const status =
      daysAgo <= 0 ? r.pick(["placed", "processing"]) :
      daysAgo <= 2 ? r.pick(["processing", "ready", ship ? "out_for_delivery" : "ready"]) :
      r.chance(0.05) ? "cancelled" : ship ? "delivered" : "picked_up";
    const steps = ship ? ["placed", "processing", "out_for_delivery", "delivered"] : ["placed", "processing", "ready", "picked_up"];
    const reached = status === "cancelled" ? ["placed", "cancelled"] : steps.slice(0, steps.indexOf(status) + 1);
    const id = `LYD-DEMO-${1001 + n}`;
    add("orders", id, {
      orderNumber: id,
      placedAt: iso(placed),
      savedAt: iso(placed),
      userId: customer.id,
      customer: { email: customer.email, phone: "403-555-0100", fullName: customer.name },
      delivery: ship
        ? { method: "ship", address: { street: `${r.int(100, 2999)} ${r.pick(STREETS)}`, city: "Calgary", province: "AB", postal: "T2E 1A1" }, carrier: "DoorDash", etaMinutes: r.int(30, 55) }
        : { method: "pickup", pickupLocation: "123 St. NE, Calgary, AB" },
      lines,
      events: [],
      promoCode: promo?.code ?? null,
      totals,
      payment: {
        method,
        provider: method === "paypal" ? "paypal" : method === "etransfer" ? "etransfer" : method === "in_store" ? "in_store" : "square",
        status: method === "etransfer" ? "awaiting_etransfer" : method === "in_store" ? "pay_at_pickup" : "paid",
        amount: totals.total,
        currency: "CAD",
      },
      status,
      statusHistory: reached.map((s, i) => ({ status: s, at: iso(placed + i * 2 * 3600e3) })),
    });
    orderIds.push({ id, customer, placed, status, total: totals.total, productIds: lines.map((l) => Number(l.productId)) });
  }

  /* ---- refund requests on two recent orders ---- */
  const refundable = orderIds.filter((o) => o.status !== "cancelled" && now - o.placed < 10 * DAY).slice(0, 2);
  refundable.forEach((o, i) =>
    add("refundRequests", o.id, {
      orderNumber: o.id, userId: o.customer.id, email: o.customer.email, amount: o.total,
      reason: i === 0 ? "One of the cans was dented and the cake had leaked a little." : "I was charged twice for the same order.",
      status: i === 0 ? "pending" : "approved",
      createdAt: iso(o.placed + 26 * 3600e3),
    })
  );

  /* ---- wholesale cafés, their orders, quotes and a tax exemption ---- */
  for (const cafe of CAFES) {
    const email = `orders@${cafe.business.toLowerCase().replace(/[^a-z]+/g, "")}.example.com`;
    add("users", cafe.id, {
      email, name: cafe.contact, role: cafe.approved ? "wholesale" : "customer", createdAt: iso(now - r.int(30, 120) * DAY),
      wholesaleApplication: {
        status: cafe.approved ? "approved" : "pending", businessName: cafe.business, contactName: cafe.contact,
        phone: "403-555-0177", message: "We'd love to stock LÄYRD cakes at our counter.", appliedAt: iso(now - r.int(5, 100) * DAY),
        ...(cafe.approved ? { decidedAt: iso(now - r.int(2, 30) * DAY) } : {}),
      },
      ...(cafe.id === "demo_ws_3"
        ? { taxExemption: { status: "pending", fileName: "tax-exemption-certificate.pdf", contentType: "application/pdf", bytes: 48213, certificateNumber: "EX-204-5521", expiresOn: ymd(now + 300 * DAY), uploadedAt: iso(now - 2 * DAY), note: "" } }
        : {}),
    });
  }
  add("taxDocuments", "demo_ws_3", { userId: "demo_ws_3", fileName: "tax-exemption-certificate.pdf", contentType: "application/pdf", data: "", uploadedAt: iso(now - 2 * DAY) });

  CAFES.filter((c) => c.approved).forEach((cafe, i) => {
    for (let k = 0; k < 3; k++) {
      const placed = now - (9 + k * 23 + i * 5) * DAY - 3 * 3600e3;
      const lines = [cakes[(i + k) % cakes.length], cakes[(i + k + 2) % cakes.length]].map((p, j) => ({ productId: p.productID, name: p.name, quantity: [30, 36, 42, 48][(i + j + k) % 4], unitPrice: p.price }));
      const t = wholesaleTotals(lines);
      const recurring = i === 0 && k === 0;
      const id = `LYD-DEMO-W${i + 1}${k + 1}`;
      add("orders", id, {
        orderNumber: id, type: "wholesale", userId: cafe.id,
        customer: { email: `orders@${cafe.business.toLowerCase().replace(/[^a-z]+/g, "")}.example.com`, fullName: cafe.contact },
        lines,
        totals: { itemCount: t.units, originalSubtotal: t.subtotal, subtotal: t.subtotal, discount: t.discount, shipping: 0, tax: t.tax, total: t.total },
        discountRate: t.discountRate, taxExempt: false,
        delivery: { method: k % 2 ? "ship" : "pickup", address: k % 2 ? "Café counter, Calgary AB" : "" },
        notes: recurring ? "Same order every 2 weeks, please." : "",
        recurring: recurring ? { everyWeeks: 2, nextDate: ymd(now + 4 * DAY), active: true } : null,
        payment: { method: "invoice", status: k === 0 ? "unpaid" : "paid" },
        status: k === 0 ? "processing" : "delivered",
        placedAt: iso(placed), savedAt: iso(placed),
        statusHistory: [{ status: "placed", at: iso(placed) }],
      });
    }
  });

  const quoteLines = (ids: number[], qty: number[]) =>
    ids.map((id, j) => { const p = products.find((x) => x.productID === id)!; return { productId: id, name: p.name, quantity: qty[j], listPrice: p.price }; });
  add("quoteRequests", "Q-DEMO1", {
    id: "Q-DEMO1", userId: "demo_ws_1", customer: { email: "orders@bowrivercoffeeco.example.com", fullName: "Jordan Lee" }, businessName: "Bow River Coffee Co.",
    lines: quoteLines([3, 7], [300, 200]).map((l) => ({ ...l, quotedPrice: round(l.listPrice * 0.8) })),
    neededBy: ymd(now + 18 * DAY), targetBudget: 3200, message: "Holiday menu: can you do a better price on 500 cans?",
    status: "quoted", createdAt: iso(now - 4 * DAY), quotedAt: iso(now - 2 * DAY), validUntil: ymd(now + 12 * DAY), adminMessage: "20% off list for this volume.", quotedBy: "admin",
  });
  add("quoteRequests", "Q-DEMO2", {
    id: "Q-DEMO2", userId: "demo_ws_2", customer: { email: "orders@kensingtonbeanbar.example.com", fullName: "Ava Martin" }, businessName: "Kensington Bean Bar",
    lines: quoteLines([10, 11, 5], [120, 80, 100]), neededBy: ymd(now + 25 * DAY), targetBudget: null,
    message: "Weekly supply for our two locations. Pumpkin Spice while it lasts!", status: "requested", createdAt: iso(now - 1 * DAY),
  });

  /* ---- event orders (deposit paid, upcoming) ---- */
  const events = [
    { ref: "EV-DEMO1", type: "Wedding", headcount: "150", days: 16, items: [[7, 80], [5, 70], [16, 60]], status: "confirmed", name: "Priya Patel" },
    { ref: "EV-DEMO2", type: "Corporate", headcount: "60", days: 6, items: [[3, 40], [12, 30]], status: "requested", name: "Ethan Kowalski" },
    { ref: "EV-DEMO3", type: "Birthday", headcount: "25", days: 3, items: [[6, 20], [14, 12]], status: "in_production", name: "Sofia Garcia" },
  ];
  for (const e of events) {
    const lines = e.items.map(([id, qty], j) => { const p = products.find((x) => x.productID === id)!; return { id: `${j}-${id}`, productId: id, name: p.name, image: p.imageUrl, size: p.section === "drinks" ? "150ml" : "Small", flavor: "", quantity: qty, unitPrice: getSizes(id)?.[0].price ?? p.price }; });
    const units = lines.reduce((s, l) => s + l.quantity, 0);
    const money = priceOrder(lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0));
    const email = `${e.name.toLowerCase().replace(" ", ".")}@example.com`;
    add("eventPreorders", e.ref, {
      reference: e.ref, status: e.status, createdAt: iso(now - r.int(2, 8) * DAY), pickupDate: ymd(now + e.days * DAY), pickupTime: "14:00",
      customer: { name: e.name, email, phone: "403-555-0142" }, pickupPerson: e.name,
      details: { pickupDate: ymd(now + e.days * DAY), eventType: e.type, headcount: e.headcount, comment: "Custom labels with our names, please.", fileName: e.type === "Wedding" ? "wedding-labels.png" : null },
      lines, units, ...money, paymentMethod: "card", policyAcceptedAt: iso(now - 3 * DAY), userId: customers.find((c) => c.name === e.name)?.id ?? "demo_user_01",
      payment: { method: "card", provider: "square", status: "paid", amountDueNow: money.deposit, total: money.total, currency: "CAD" },
      pickupLocation: EVENT_PICKUP,
    });
  }

  /* ---- reviews ---- */
  const reviewed = new Set<string>();
  for (let n = 0; n < 40 && (counts.reviews ?? 0) < 26; n++) {
    const o = r.pick(orderIds.filter((x) => x.status !== "cancelled"));
    const productId = r.pick(o.productIds);
    const key = `${productId}_${o.customer.id}`;
    if (reviewed.has(key)) continue;
    reviewed.add(key);
    const rating = r.pick([5, 5, 5, 4, 4, 4, 3, 2]);
    add("reviews", `demo_${key}`, {
      id: `demo_${key}`, productId, userId: o.customer.id, name: `${o.customer.name.split(" ")[0]} ${o.customer.name.split(" ")[1][0]}.`,
      rating, comment: r.pick(REVIEW_TEXT[rating]), verified: true, createdAt: iso(Math.min(o.placed + r.int(2, 6) * DAY, now - 3600e3)),
    });
  }

  /* ---- promotions and drops ---- */
  add("coupons", "DEMO10", { code: "DEMO10", kind: "coupon", title: "10% off (demo)", type: "percent", value: 10, active: true, minOrder: 0, usageLimit: 0, uses: orderIds.length ? 11 : 0, startsAt: "", expiresAt: "", createdAt: iso(now - 60 * DAY) });
  add("coupons", "DEMOFALL", { code: "DEMOFALL", kind: "event", title: "Fall Flavours Weekend", type: "amount", value: 5, active: true, minOrder: 30, usageLimit: 100, uses: 7, startsAt: ymd(now - 1 * DAY), expiresAt: ymd(now + 6 * DAY), createdAt: iso(now - 3 * DAY) });
  const drops = [
    { id: "demo_rel_1", name: "Mango Sticky Rice Cheesecake", days: 12, note: "Summer special, limited run" },
    { id: "demo_rel_2", name: "Maple Pecan Cheesecake", days: 34, note: "Made on demand" },
    { id: "demo_rel_3", name: "Matcha White Chocolate", days: 55, note: "" },
  ];
  drops.forEach((d) => add("releases", d.id, {
    id: d.id, name: d.name, date: ymd(now + d.days * DAY), note: d.note, imageUrl: "", sizes: [{ size: "Small", units: 300 }, { size: "Medium", units: 120 }],
    distribution: ["Online Store", "Wholesale"], marketing: ["Newsletter", "Instagram"], createdAt: iso(now - 5 * DAY), updatedAt: iso(now - 5 * DAY),
  }));

  /* ---- write in batches ---- */
  for (let i = 0; i < writes.length; i += 400) {
    const batch: WriteBatch = db.batch();
    for (const w of writes.slice(i, i + 400)) batch.set(db.collection(w.col).doc(w.id), w.data);
    await batch.commit();
  }

  /* ---- products: stock levels (two low) and ingredient costs, only where unset ---- */
  const LOW: Record<number, number> = { 6: 6, 11: 3 };
  let touched = 0;
  for (const p of products) {
    const ref = db.collection("products").doc(String(p.productID));
    const snap = await ref.get();
    if (!snap.exists) continue;
    const cur = snap.data() ?? {};
    if (cur.demoPrev) continue; // already seeded
    const changes: Record<string, unknown> = {};
    const prev: Record<string, unknown> = {};
    const want: Record<string, unknown> = {
      stock: LOW[p.productID] ?? r.int(40, 160),
      lowStockAt: 10,
      trackStock: true,
      ingredientCost: round(p.price * (p.section === "drinks" ? 0.28 : 0.35)),
    };
    for (const [k, v] of Object.entries(want)) {
      if (cur[k] === undefined || k === "stock" && p.productID in LOW) {
        prev[k] = cur[k] ?? null;
        changes[k] = v;
      }
    }
    if (Object.keys(changes).length) {
      await ref.set({ ...changes, demoPrev: prev }, { merge: true });
      touched++;
    }
  }
  counts["products (stock/costs)"] = touched;
  return counts;
}

/** Removes everything seedDemoData added and puts product numbers back. */
export async function removeDemoData(db: Firestore) {
  const counts: Record<string, number> = {};
  for (const col of COLLECTIONS) {
    const snap = await db.collection(col).where("demo", "==", true).get();
    for (let i = 0; i < snap.docs.length; i += 400) {
      const batch = db.batch();
      snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
    if (snap.size) counts[col] = snap.size;
  }
  const { FieldValue } = await import("firebase-admin/firestore");
  const prods = await db.collection("products").get();
  let restored = 0;
  for (const d of prods.docs) {
    const prev = d.data().demoPrev as Record<string, unknown> | undefined;
    if (!prev) continue;
    const back: Record<string, unknown> = { demoPrev: FieldValue.delete() };
    for (const [k, v] of Object.entries(prev)) back[k] = v === null ? FieldValue.delete() : v;
    await d.ref.update(back);
    restored++;
  }
  if (restored) counts["products restored"] = restored;
  return counts;
}
