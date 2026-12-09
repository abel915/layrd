import { beforeEach, describe, expect, it } from "vitest";
import { adminDb } from "@/lib/firebase/admin";
import { removeDemoData, seedDemoData } from "@/lib/demo/demoData";
import { products } from "@/lib/catelog/data";
import * as adminOrders from "@/app/api/admin/orders/route";
import * as adminUsers from "@/app/api/admin/users/route";
import * as reports from "@/app/api/admin/reports/route";
import * as releases from "@/app/api/admin/releases/route";
import * as quotes from "@/app/api/wholesale/quotes/route";
import { request, resetEmulators, signedInUser } from "./helpers";

beforeEach(resetEmulators);

async function asAdmin() {
  const admin = await signedInUser("boss@layrd.test", "Boss");
  await adminDb.collection("users").doc(admin.uid).update({ role: "admin" });
  return admin;
}

async function seedProducts() {
  const batch = adminDb.batch();
  for (const p of products) batch.set(adminDb.collection("products").doc(String(p.productID)), { productID: p.productID, name: p.name, price: p.price, section: p.section });
  await batch.commit();
}

describe("demo data", () => {
  it("fills the admin pages, and removal takes out only the demo data", async () => {
    await seedProducts();
    const { cookie, uid } = await asAdmin();
    await adminDb.collection("orders").doc("LYD-REAL-1").set({ orderNumber: "LYD-REAL-1", status: "placed" });

    const counts = await seedDemoData(adminDb);
    expect(counts.orders).toBeGreaterThanOrEqual(80);
    expect(counts.users).toBe(26);
    expect(counts.reviews).toBeGreaterThanOrEqual(20);

    const o = await (await adminOrders.GET(request("/api/admin/orders", { cookie }))).json();
    expect(o.orders.length).toBeGreaterThanOrEqual(81);
    expect(o.eventPreorders).toHaveLength(3);
    expect(o.refunds.length).toBeGreaterThan(0);
    // Totals use the site's pricing: subtotal - discount + delivery + 5% GST
    for (const order of o.orders.filter((x: { type?: string; totals?: unknown }) => x.type !== "wholesale" && x.totals)) {
      const t = order.totals;
      expect(Math.abs(t.subtotal - t.discount + (t.shipping ?? 0) + t.tax - t.total)).toBeLessThan(0.011);
    }

    const users = await (await adminUsers.GET(request("/api/admin/users", { cookie }))).json();
    expect(users.users.some((u: { role: string }) => u.role === "wholesale")).toBe(true);
    expect(users.newsletterSubscribers).toBeGreaterThanOrEqual(9);

    const summary = await reports.GET(request("/api/admin/reports?type=summary", { cookie }));
    expect(summary.status).toBe(200);
    expect(((await (await releases.GET(request("/api/admin/releases", { cookie }))).json()).releases)).toHaveLength(3);
    const q = await (await quotes.GET(request("/api/wholesale/quotes?all=1", { cookie }))).json();
    expect(q.quotes.map((x: { status: string }) => x.status).sort()).toEqual(["quoted", "requested"]);

    // Two products show as low stock, and ingredient costs are set
    const oreo = (await adminDb.collection("products").doc("11").get()).data()!;
    expect(oreo.stock).toBe(3);
    expect(oreo.ingredientCost).toBeGreaterThan(0);

    // Seeding twice doesn't double anything
    await seedDemoData(adminDb);
    expect((await adminDb.collection("orders").where("demo", "==", true).get()).size).toBe(counts.orders);

    const removed = await removeDemoData(adminDb);
    expect(removed.orders).toBe(counts.orders);
    expect((await adminDb.collection("orders").get()).docs.map((d) => d.id)).toEqual(["LYD-REAL-1"]);
    expect((await adminDb.collection("users").doc(uid).get()).data()?.role).toBe("admin");
    const back = (await adminDb.collection("products").doc("11").get()).data()!;
    expect(back.stock).toBeUndefined();
    expect(back.ingredientCost).toBeUndefined();
    expect(back.demoPrev).toBeUndefined();
  });
});
