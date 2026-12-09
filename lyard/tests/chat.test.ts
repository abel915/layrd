import { describe, expect, it } from "vitest";
import { FAQ, matchFaq } from "@/lib/chat/faq";

// How real customers, event planners and cafés phrase things, typos included.
const SAMPLES: [question: string, topic: string][] = [
  ["what do you guys sell?", "menu"],
  ["whats on the menu", "menu"],
  ["how much is a can of cake", "cake-prices"],
  ["prices?", "cake-prices"],
  ["what is a 6 pack", "packs"],
  ["do you have different sizes", "packs"],
  ["what drinks do you have", "drinks"],
  ["do you sell lemonade", "drinks"],
  ["whats in the classic bundle", "classic-bundle"],
  ["any seasonal flavours?", "limited"],
  ["does it have allergens", "allergens"],
  ["i have an alergy", "allergens"],
  ["is anything gluten free", "gluten"],
  ["im celiac", "gluten"],
  ["are there peanuts", "nuts"],
  ["do you have vegan options", "dairy"],
  ["is there egg in it", "eggs-soy"],
  ["how long can i keep it in the fridge", "shelf"],
  ["how do i place an order", "how-order"],
  ["can i order without an account", "account"],
  ["i didnt get the verification email", "verify"],
  ["can i sign in with google", "login"],
  ["i forgot my password", "forgot-password"],
  ["how do i change my address", "account-settings"],
  ["how do i remove something from my cart", "cart"],
  ["where do i put my coupon code", "promo"],
  ["can i pay with apple pay", "payment"],
  ["do you take paypal", "payment"],
  ["is my card info safe", "card-safety"],
  ["can i pay when i pick it up", "pay-pickup"],
  ["do you charge gst", "tax"],
  ["where do i pick up", "pickup"],
  ["what time are you open", "hours"],
  ["do you delivr to my house", "delivery"],
  ["how much is the delivery fee", "delivery-fee"],
  ["where is my order", "track"],
  ["can i get a receipt", "receipt"],
  ["can i cancel my order", "cancel"],
  ["my cake arrived damaged i want my money back", "refund"],
  ["can i mix and match flavours", "bundle"],
  ["do you cater weddings", "event"],
  ["how far in advance do i need to order for a party of 200", "event-lead"],
  ["can you put our logo on the cans", "labels"],
  ["i own a cafe, do you do wholesale", "wholesale"],
  ["what is the minimum order for wholesale", "wholesale-tiers"],
  ["can we get a weekly standing order", "recurring"],
  ["can i get a custom quote for 500 cans", "quote"],
  ["we are tax exempt", "tax-exempt"],
  ["how does invoicing work", "invoice"],
  ["can i leave a review", "reviews"],
  ["is there a dark mode", "dark-mode"],
  ["are you on instagram", "social"],
  ["how do you use my data", "privacy"],
  ["i want to talk to a real person", "contact"],
  ["who is layrd", "about"],
];

describe("chat assistant FAQ", () => {
  it.each(SAMPLES)("%s → %s", (question, topic) => {
    expect(matchFaq(question)?.id).toBe(topic);
  });

  it("covers every topic at least once in the samples", () => {
    const tested = new Set(SAMPLES.map(([, t]) => t));
    const untested = FAQ.map((f) => f.id).filter((id) => !tested.has(id) && !["search", "newsletter", "terms", "etransfer"].includes(id));
    expect(untested).toEqual([]);
  });

  it("answers use the real rules", () => {
    const get = (id: string) => FAQ.find((f) => f.id === id)!.answer;
    expect(get("event")).toMatch(/30% deposit/);
    expect(get("event-lead")).toMatch(/2 days for under 25 items, 4 days for 25\+, 7 days for 100\+, 14 days for 250\+/);
    expect(get("event-lead")).toMatch(/300 items/);
    expect(get("wholesale-tiers")).toMatch(/at least 50 cans.*5% off from 50 cans, 12% off from 150 cans, 18% off from 300 cans/);
    expect(get("pickup")).toMatch(/123 St\. NE, Calgary, AB/);
    expect(get("bundle")).toMatch(/6 slots.*at least 3/);
    expect(get("cancel")).toMatch(/72 hours/);
    expect(get("quote")).toMatch(/50\+ units.*14 days/);
  });

  it("doesn't guess at nonsense", () => {
    expect(matchFaq("purple elephant spaceship")).toBeNull();
    expect(matchFaq("")).toBeNull();
  });
});

describe("chat assistant answers about products", async () => {
  const chat = await import("@/app/api/chat/route");
  const { request, resetEmulators } = await import("./helpers");
  const ask = async (message: string) => (await chat.POST(request("/api/chat", { method: "POST", body: { message } }))).json();

  it("gives pack prices and allergens for a named cake (from the menu when the database is empty)", async () => {
    await resetEmulators();
    const a = await ask("how much is a 4 pack of oreo?");
    expect(a.reply).toMatch(/Oreo Cheesecake is \$8\.00 Small \(1 can\), \$30 Medium \(4 cans\) or \$44 Large \(6 cans\)/);
    expect(a.link.href).toBe("/products");
    expect((await ask("does kinder bueno have nuts")).reply).toMatch(/hazelnut/i);
    expect((await ask("peach lemonade price")).reply).toMatch(/Peach Lemonade is \$6\.00 \(150 ml\)/);
  });

  it("keeps general questions general even when they name a product", async () => {
    expect((await ask("I want a refund for my oreo order")).link.href).toBe("/refund");
  });

  it("offers suggestion buttons, and topics when it doesn't know", async () => {
    expect((await ask("do you do weddings")).suggestions.length).toBeGreaterThan(0);
    const unknown = await ask("what's the meaning of life");
    expect(unknown.link.href).toBe("/contact");
    expect(unknown.suggestions).toContain("Do you deliver?");
  });
});
