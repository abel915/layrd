import { beforeEach, describe, expect, it } from "vitest";
import { adminDb } from "@/lib/firebase/admin";
import * as profile from "@/app/api/account/profile/route";
import { GET as me } from "@/app/api/auth/me/route";
import { request, resetEmulators, signedInUser } from "./helpers";

beforeEach(resetEmulators);

const json = async (res: Response) => ({ status: res.status, body: await res.json() });

describe("new customer account settings", () => {
  it("must be signed in", async () => {
    expect((await profile.GET(request("/api/account/profile"))).status).toBe(401);
    expect((await profile.PUT(request("/api/account/profile", { method: "PUT", body: { name: "X" } }))).status).toBe(401);
  });

  it("signs up, saves name/phone/address/notifications/card, and gets them back after a reload", async () => {
    const { uid, cookie } = await signedInUser("fresh@layrd.test", "Fresh Customer");

    // A brand-new account starts from its sign-up details
    const start = await json(await profile.GET(request("/api/account/profile", { cookie })));
    expect(start.status).toBe(200);
    expect(start.body.profile).toMatchObject({ name: "Fresh Customer", email: "fresh@layrd.test", phone: "", paymentMethods: [] });
    expect(start.body.profile.notifications.orderStatus).toBe(true);

    const saved = await json(
      await profile.PUT(
        request("/api/account/profile", {
          method: "PUT",
          cookie,
          body: {
            name: "Fresh C. Customer",
            email: "hacker@evil.test", // the login email can't be changed here
            phone: "403-555-0199",
            address: { street: "1 Layer St NE", city: "Calgary", province: "AB", postal: "t2e 1a1" },
            notifications: { orderStatus: false, wholesaleOffers: true },
            paymentMethods: [
              { id: "c1", brand: "Visa", last4: "4242", expMonth: 8, expYear: 2030, number: "4242424242424242", cvc: "123" },
              { id: "bad", brand: "Visa", last4: "42", expMonth: 13, expYear: 2030 },
            ],
            role: "admin", // ignored
          },
        })
      )
    );
    expect(saved.status).toBe(200);

    // "Refresh": read it again with a new request
    const again = (await json(await profile.GET(request("/api/account/profile", { cookie })))).body.profile;
    expect(again).toMatchObject({
      name: "Fresh C. Customer",
      email: "fresh@layrd.test",
      phone: "403-555-0199",
      address: { street: "1 Layer St NE", city: "Calgary", province: "AB", postal: "T2E 1A1" },
      notifications: { orderStatus: false, wholesaleOffers: true, deliveryReminders: true },
    });
    expect(again.paymentMethods).toEqual([{ id: "c1", brand: "Visa", last4: "4242", expMonth: 8, expYear: 2030 }]);

    // Stored on the account; full card number, security code and role change never saved
    const doc = (await adminDb.collection("users").doc(uid).get()).data()!;
    expect(doc.role).toBe("customer");
    expect(JSON.stringify(doc)).not.toMatch(/4242424242424242|"cvc"|evil/);

    // The new name is what the site shows for this account
    expect(await (await me(request("/api/auth/me", { cookie }))).json()).toMatchObject({ name: "Fresh C. Customer", role: "customer" });
  });

  it("refuses a half-filled address or a bad phone number", async () => {
    const { cookie } = await signedInUser("half@layrd.test", "Half");
    const put = (body: Record<string, unknown>) => profile.PUT(request("/api/account/profile", { method: "PUT", cookie, body }));
    const half = await json(await put({ name: "Half", address: { street: "1 Main St", city: "", province: "", postal: "" } }));
    expect(half.status).toBe(400);
    expect(half.body.error).toMatch(/City is required/);
    expect((await put({ name: "Half", phone: "123" })).status).toBe(400);
    expect((await put({ name: "" })).status).toBe(400);
  });
});
