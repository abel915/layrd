// /api/account/profile - the signed-in customer's own account settings.
//   GET -> { profile }   name, email, phone, address, notification choices, saved cards
//   PUT { name, phone, address, notifications, paymentMethods } -> { profile }
// Saved on the customer's Firestore "users" document, so it follows them to any
// device. The sign-in email and the role can't be changed here.
import { NextResponse, type NextRequest } from "next/server";
import { adminDb, COLLECTIONS } from "@/lib/firebase/admin";
import { readJson } from "@/lib/server/forms";
import { getSessionUser } from "@/lib/server/session";
import {
  buildProfile,
  NOTIFICATION_OPTIONS,
  validateProfile,
  type CardBrand,
  type CustomerProfile,
  type SavedCard,
} from "@/lib/Account/profile";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const BRANDS: CardBrand[] = ["Visa", "Mastercard", "Amex", "Card"];

/** Only a card's brand, last four digits and expiry are ever kept. */
function cards(value: unknown): SavedCard[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 5).flatMap((c) => {
    const card = (c ?? {}) as Record<string, unknown>;
    const last4 = text(card.last4, 4);
    const expMonth = Number(card.expMonth);
    const expYear = Number(card.expYear);
    if (!/^\d{4}$/.test(last4) || !(expMonth >= 1 && expMonth <= 12) || !(expYear >= 2000 && expYear <= 2100)) return [];
    const brand = BRANDS.includes(card.brand as CardBrand) ? (card.brand as CardBrand) : "Card";
    return [{ id: text(card.id, 40) || `card-${last4}-${expMonth}-${expYear}`, brand, last4, expMonth, expYear }];
  });
}

function fromDoc(user: { name: string; email: string }, data: Record<string, unknown>): CustomerProfile {
  return buildProfile(user, {
    name: typeof data.name === "string" ? data.name : undefined,
    phone: typeof data.phone === "string" ? data.phone : undefined,
    address: (data.address as CustomerProfile["address"]) ?? undefined,
    notifications: (data.notifications as CustomerProfile["notifications"]) ?? undefined,
    paymentMethods: Array.isArray(data.paymentMethods) ? (data.paymentMethods as SavedCard[]) : undefined,
  });
}

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: "Log in to see your account settings." }, { status: 401 });
  const data = (await adminDb.collection(COLLECTIONS.users).doc(user.id).get()).data() ?? {};
  return NextResponse.json({ profile: { ...fromDoc(user, data), email: user.email } });
}

export async function PUT(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) return NextResponse.json({ error: "Log in to save your account settings." }, { status: 401 });

  const body = ((await readJson(req)) ?? {}) as Record<string, unknown>;
  const address = (body.address ?? {}) as Record<string, unknown>;
  const notes = (body.notifications ?? {}) as Record<string, unknown>;
  const profile: CustomerProfile = {
    name: text(body.name, 80),
    email: user.email,
    phone: text(body.phone, 30),
    address: {
      street: text(address.street, 120),
      city: text(address.city, 60),
      province: text(address.province, 40),
      postal: text(address.postal, 12).toUpperCase(),
    },
    notifications: Object.fromEntries(
      NOTIFICATION_OPTIONS.map((o) => [o.key, typeof notes[o.key] === "boolean" ? notes[o.key] : o.defaultOn])
    ) as CustomerProfile["notifications"],
    paymentMethods: cards(body.paymentMethods),
  };

  const errors = validateProfile(profile);
  const first = Object.values(errors)[0];
  if (first) return NextResponse.json({ error: first, errors }, { status: 400 });

  await adminDb.collection(COLLECTIONS.users).doc(user.id).set(
    {
      name: profile.name,
      phone: profile.phone,
      address: profile.address,
      notifications: profile.notifications,
      paymentMethods: profile.paymentMethods,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
  return NextResponse.json({ profile });
}
