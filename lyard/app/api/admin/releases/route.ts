// /api/admin/releases - upcoming flavour drops on Admin › Releases.
// Firestore "releases", one document per drop.
//   GET                                         every drop, soonest first
//   POST  { name, date, note?, imageUrl?, sizes?, distribution?, marketing? }  add a drop
//   PATCH { id, distribution?, marketing?, ... }   change a drop
//   DELETE ?id=abc                              remove a drop
import { NextResponse, type NextRequest } from "next/server";
import { adminDb, COLLECTIONS } from "@/lib/firebase/admin";
import { readJson } from "@/lib/server/forms";
import { AdminError, adminFail, date, defined, num, requireAdmin, str, strList } from "@/lib/server/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DISTRIBUTION = ["Online Store", "Wholesale", "Store Branch"];
const MARKETING = ["Newsletter", "Text SMS", "Instagram"];

export type ReleaseDoc = {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  note: string;
  imageUrl: string;
  sizes: { size: string; units: number }[];
  distribution: string[];
  marketing: string[];
  createdAt: string;
  updatedAt: string;
};

const only = (list: string[] | undefined, allowed: string[]) => list?.filter((v) => allowed.includes(v));

function sizes(value: unknown): ReleaseDoc["sizes"] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value
    .slice(0, 10)
    .map((s) => ({ size: str((s as { size?: unknown })?.size, 20) ?? "", units: Math.floor(num((s as { units?: unknown })?.units, 0, 1_000_000) ?? 0) }))
    .filter((s) => s.size);
}

// Only site images or https links, so a drop can't point the admin page somewhere odd.
function image(value: unknown): string | undefined {
  const url = str(value, 500);
  if (url === undefined) return undefined;
  return url === "" || url.startsWith("/") || url.startsWith("https://") ? url : undefined;
}

export async function GET(req: NextRequest) {
  try {
    await requireAdmin(req);
    const snap = await adminDb.collection(COLLECTIONS.releases).get();
    const releases = snap.docs.map((d) => d.data() as ReleaseDoc).sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
    return NextResponse.json({ releases });
  } catch (err) {
    return adminFail(err, "load the releases");
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin(req);
    const body = (await readJson(req)) ?? {};
    const name = str(body.name, 80) ?? "";
    if (name.length < 2) throw new AdminError("Give the drop a flavour name.");
    const day = date(body.date);
    if (!day) throw new AdminError("Pick a drop date.");

    const ref = adminDb.collection(COLLECTIONS.releases).doc();
    const now = new Date().toISOString();
    const release: ReleaseDoc = {
      id: ref.id,
      name,
      date: day,
      note: str(body.note, 200) ?? "",
      imageUrl: image(body.imageUrl) ?? "",
      sizes: sizes(body.sizes) ?? [],
      distribution: only(strList(body.distribution), DISTRIBUTION) ?? ["Online Store"],
      marketing: only(strList(body.marketing), MARKETING) ?? [],
      createdAt: now,
      updatedAt: now,
    };
    await ref.set(release);
    return NextResponse.json({ release }, { status: 201 });
  } catch (err) {
    return adminFail(err, "save the drop");
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireAdmin(req);
    const body = (await readJson(req)) ?? {};
    const id = str(body.id, 60) ?? "";
    if (!id) throw new AdminError("Which drop?");
    const ref = adminDb.collection(COLLECTIONS.releases).doc(id);
    if (!(await ref.get()).exists) throw new AdminError("That drop no longer exists.", 404);

    const name = str(body.name, 80);
    if (name !== undefined && name.length < 2) throw new AdminError("Give the drop a flavour name.");
    const day = date(body.date);
    if (body.date !== undefined && !day) throw new AdminError("Pick a drop date.");

    const changes = defined({
      name,
      date: day || undefined,
      note: str(body.note, 200),
      imageUrl: image(body.imageUrl),
      sizes: sizes(body.sizes),
      distribution: only(strList(body.distribution), DISTRIBUTION),
      marketing: only(strList(body.marketing), MARKETING),
    });
    await ref.update({ ...changes, updatedAt: new Date().toISOString() });
    return NextResponse.json({ release: (await ref.get()).data() });
  } catch (err) {
    return adminFail(err, "update the drop");
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await requireAdmin(req);
    const id = req.nextUrl.searchParams.get("id") ?? "";
    if (!id) throw new AdminError("Which drop?");
    await adminDb.collection(COLLECTIONS.releases).doc(id).delete();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return adminFail(err, "remove the drop");
  }
}
