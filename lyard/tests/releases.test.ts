import { beforeEach, describe, expect, it } from "vitest";
import { adminDb } from "@/lib/firebase/admin";
import * as releases from "@/app/api/admin/releases/route";
import { request, resetEmulators, signedInUser } from "./helpers";

beforeEach(resetEmulators);

async function asAdmin() {
  const admin = await signedInUser("boss@layrd.test", "Boss");
  await adminDb.collection("users").doc(admin.uid).update({ role: "admin" });
  return admin;
}

const json = async (res: Response) => ({ status: res.status, body: await res.json() });

describe("admin releases (+ NEW DROP)", () => {
  it("only admins can see or add drops", async () => {
    const customer = await signedInUser("cust@layrd.test");
    for (const cookie of [undefined, customer.cookie]) {
      const want = cookie ? 403 : 401;
      expect((await releases.GET(request("/api/admin/releases", { cookie }))).status).toBe(want);
      expect((await releases.POST(request("/api/admin/releases", { method: "POST", cookie, body: { name: "Mango", date: "2027-01-10" } }))).status).toBe(want);
    }
  });

  it("adds, lists (soonest first), updates and removes drops, and they stay saved", async () => {
    const { cookie } = await asAdmin();
    const add = (body: Record<string, unknown>) => releases.POST(request("/api/admin/releases", { method: "POST", cookie, body }));

    const late = await json(await add({ name: "Ube Coconut", date: "2027-03-01", note: "Made on demand", distribution: ["Wholesale", "Nope"] }));
    expect(late.status).toBe(201);
    expect(late.body.release).toMatchObject({ name: "Ube Coconut", date: "2027-03-01", note: "Made on demand", distribution: ["Wholesale"], marketing: [] });
    const early = await json(await add({ name: "Mango Sticky Rice", date: "2027-01-10" }));
    expect(early.body.release.distribution).toEqual(["Online Store"]);

    // Bad input is refused, not saved
    expect((await add({ name: "x", date: "2027-01-10" })).status).toBe(400);
    expect((await add({ name: "No Date" })).status).toBe(400);
    expect((await add({ name: "Odd Image", date: "2027-01-10", imageUrl: "javascript:alert(1)" })).status).toBe(201);
    const odd = (await adminDb.collection("releases").where("name", "==", "Odd Image").get()).docs[0].data();
    expect(odd.imageUrl).toBe("");

    const listed = (await json(await releases.GET(request("/api/admin/releases", { cookie })))).body.releases;
    expect(listed.map((r: { name: string }) => r.name)).toEqual(["Mango Sticky Rice", "Odd Image", "Ube Coconut"]);

    const id = early.body.release.id;
    const patched = await json(await releases.PATCH(request("/api/admin/releases", { method: "PATCH", cookie, body: { id, marketing: ["Instagram", "Newsletter"] } })));
    expect(patched.status).toBe(200);
    expect((await adminDb.collection("releases").doc(id).get()).data()).toMatchObject({ name: "Mango Sticky Rice", marketing: ["Instagram", "Newsletter"] });
    expect((await releases.PATCH(request("/api/admin/releases", { method: "PATCH", cookie, body: { id: "missing", note: "x" } }))).status).toBe(404);

    expect((await releases.DELETE(request(`/api/admin/releases?id=${id}`, { method: "DELETE", cookie }))).status).toBe(200);
    expect((await adminDb.collection("releases").doc(id).get()).exists).toBe(false);
  });
});
