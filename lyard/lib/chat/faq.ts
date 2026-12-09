// What the LÄYRD chat assistant knows (FR-25), also searchable in the site search.
// Every answer comes from how the site actually works; the numbers are read from
// the same rules the checkout uses, so they can't drift. Questions about a named
// product are answered from the live catalog in app/api/chat/route.ts.
import { ALLERGY_DISCLAIMER } from "@/lib/catelog/dataAllergens";
import { CANCEL_HOURS as EVENT_CANCEL_HOURS, DEPOSIT_RATE, LEAD_TIERS, MAX_UNITS_PER_DAY as EVENT_DAY_CAP } from "@/lib/event/eventRules";
import { CANCEL_HOURS as BUNDLE_CANCEL_HOURS, MAX_UNITS_PER_DAY as BUNDLE_DAY_CAP, SMALL_ORDER_UNITS } from "@/lib/Bundle/bundleRules";
import { MIN_WHOLESALE_UNITS, TIERS } from "@/lib/wholesale/tiers";
import { MIN_QUOTE_UNITS, QUOTE_VALID_DAYS } from "@/lib/wholesale/quotes";
import { PICKUP_LOCATION } from "@/lib/Intergration/doordashapi";

export interface FaqEntry {
  id: string;
  /** How the question reads in search results */
  question: string;
  /** Words and phrases (and common misspellings) that point here */
  keywords: string[];
  answer: string;
  link?: { href: string; label: string };
  /** Follow-up questions offered as buttons under the answer */
  next?: string[];
}

const pct = (r: number) => `${Math.round(r * 100)}%`;
const leadText = [...LEAD_TIERS]
  .reverse()
  .map((t, i, all) => (i === 0 ? `${t.days} days for under ${all[1]?.minUnits ?? t.minUnits} items` : `${t.days} days for ${t.minUnits}+`))
  .join(", ");
const tierText = [...TIERS].reverse().map((t) => `${pct(t.discount)} off from ${t.minUnits} cans`).join(", ");
const ADDRESS = PICKUP_LOCATION.address;

export const FAQ: FaqEntry[] = [
  /* ---------------- Menu & products ---------------- */
  {
    id: "cake-prices",
    question: "How much are the cakes?",
    keywords: ["how much", "price", "prices", "cost", "costs", "pricing", "expensive", "cheap", "cake price", "how much are", "dollars"],
    answer:
      "A single can is $8 (Oreo, Lotus, Biscoff, Classic Tiramisu) or $9 (Fruit Salad, Kinder Bueno, Pumpkin Spice). Bigger sizes save money: $8 cakes are $30 Medium (4 cans) and $44 Large (6 cans); $9 cakes are $31 and $45. Drinks are $6, Strawberry Matcha $9. Prices are in Canadian dollars plus 5% GST.",
    link: { href: "/products", label: "Shop cakes" },
    next: ["What sizes are there?", "Do you charge tax?"],
  },
  {
    id: "packs",
    question: "What sizes are there?",
    keywords: ["pack", "packs", "4 pack", "6 pack", "4-pack", "6-pack", "four pack", "six pack", "single", "size", "sizes", "small", "medium", "large", "how many cans", "multiple", "save", "deal", "deals"],
    answer:
      "Every cake comes in three sizes of the same flavour: Small is 1 can, Medium is 4 cans and Large is 6 cans, and bigger sizes cost less per can: Medium saves $2 and Large $4 on $8 cakes ($5 and $9 on $9 cakes). Choose the size in the product popup, then how many you want. Want different flavours together? Build a bundle.",
    link: { href: "/products", label: "Choose a pack" },
    next: ["Can I mix flavours?", "What's in the Classic Bundle?"],
  },
  {
    id: "drinks",
    question: "What drinks do you have?",
    keywords: ["drink", "drinks", "lemonade", "lemonades", "matcha", "beverage", "beverages", "juice", "espresso", "coffee", "latte", "ml", "150ml", "size of drink"],
    answer:
      "Strawberry Matcha ($9, limited) and five lemonades for $6 each: Blue Raspberry, Red Raspberry, Strawberry, Mango and Peach. Every drink is one 150 ml size.",
    link: { href: "/Drinks", label: "See drinks" },
  },
  {
    id: "classic-bundle",
    question: "What's in the Classic Bundle?",
    keywords: ["classic bundle", "curated", "sampler", "variety", "assorted", "try all", "best sellers", "gift box", "gift"],
    answer:
      "The Classic Bundle is a curated 4-Pack for $30: Tiramisu, Lotus, Oreo and Fruit Salad cheesecakes. It's a fixed set, so you just pick how many. To choose your own flavours, use Build a Bundle.",
    link: { href: "/products", label: "See the Classic Bundle" },
    next: ["Can I mix flavours?"],
  },
  {
    id: "limited",
    question: "Do you have limited editions?",
    keywords: ["limited", "seasonal", "seasonal flavour", "seasonal flavor", "special", "new flavour", "new flavor", "pumpkin", "limited edition", "this week", "new"],
    answer:
      "Yes. Right now Pumpkin Spice Cheesecake ($9 a can) and Strawberry Matcha ($9) are limited editions, available while supplies last. New drops are announced in the banner on the home page.",
    link: { href: "/products", label: "Shop limited flavours" },
  },
  {
    id: "about",
    question: "Who is LÄYRD?",
    keywords: ["who", "about", "story", "company", "layrd", "laird", "layerd", "handmade", "homemade", "owner", "brand", "what is layrd"],
    answer:
      "LÄYRD makes cake-in-a-can desserts and drinks, layered fresh by hand from simple ingredients and packed in our signature cans and jars. We sell online for pickup and delivery in Calgary, and to businesses through our wholesale program.",
    link: { href: "/info#about", label: "About LÄYRD" },
  },

  {
    id: "menu",
    question: "What do you sell?",
    keywords: ["menu", "what do you sell", "what do you have", "products", "all flavours", "all flavors", "items", "selection", "offer", "sell", "what can i buy"],
    answer:
      "Two things: Cake-in-a-Can desserts (Oreo, Lotus and Biscoff cheesecakes, Classic Tiramisu, Fruit Salad, Kinder Bueno and the limited Pumpkin Spice) and drinks (Strawberry Matcha plus Blue Raspberry, Red Raspberry, Strawberry, Mango and Peach lemonades). There's also the Classic Bundle and a build-your-own bundle.",
    link: { href: "/products", label: "See Cake-in-a-Can" },
    next: ["How much are the cakes?", "What drinks do you have?", "What sizes are there?"],
  },
  /* ---------------- Ingredients, allergens, storage ---------------- */
  {
    id: "allergens",
    question: "What allergens are in your products?",
    keywords: ["allergen", "allergens", "allergy", "allergies", "alergy", "allergic", "ingredients", "ingredient", "contains", "dietary", "intolerance"],
    answer: `Every product popup lists its allergens. Most cakes contain milk, wheat/gluten and soy; Classic Tiramisu also has eggs; Kinder Bueno has hazelnut; Fruit Salad and Strawberry Matcha contain milk. ${ALLERGY_DISCLAIMER}`,
    link: { href: "/products", label: "Check a product" },
    next: ["Is anything gluten free?", "Do you use nuts?"],
  },
  {
    id: "gluten",
    question: "Is anything gluten free?",
    keywords: ["gluten", "gluten free", "gluten-free", "celiac", "coeliac", "wheat", "flour", "gf"],
    answer:
      "None of our products are gluten-free. Fruit Salad and the drinks are made without gluten ingredients, but everything is prepared in a kitchen that handles wheat, so cross-contact can happen.",
    link: { href: "/products", label: "See allergens" },
  },
  {
    id: "nuts",
    question: "Do you use nuts?",
    keywords: ["nut", "nuts", "peanut", "peanuts", "hazelnut", "tree nut", "almond", "nut free", "nut-free"],
    answer:
      "Kinder Bueno contains hazelnut (a tree nut). The other products don't list nuts, but we can't promise they're nut-free because of cross-contact in our kitchen. Please talk to us before ordering if you have a nut allergy.",
    link: { href: "/contact", label: "Ask the team" },
  },
  {
    id: "dairy",
    question: "Do you have dairy-free or vegan options?",
    keywords: ["dairy", "dairy free", "milk", "lactose", "vegan", "vegan option", "plant based", "plant-based", "cheese", "cream"],
    answer:
      "Not at the moment: every cake and Strawberry Matcha contains milk/dairy. Each product popup lists its allergens.",
    link: { href: "/products", label: "See allergens" },
  },
  {
    id: "eggs-soy",
    question: "Do the cakes have eggs or soy?",
    keywords: ["egg", "eggs", "soy", "soya", "soybean"],
    answer: "Classic Tiramisu (and the Classic Bundle) contain eggs. Oreo, Lotus, Kinder Bueno, Biscoff and Pumpkin Spice contain soy. Each product popup has the full list.",
    link: { href: "/products", label: "See allergens" },
  },
  {
    id: "shelf",
    question: "How long do the cakes keep?",
    keywords: ["keep", "fridge", "refrigerate", "refrigerator", "shelf life", "shelf", "expire", "expiry", "how long", "last", "fresh", "storage", "store", "freeze", "freezer", "warm"],
    answer: "Our cakes-in-a-can are made fresh. Keep them refrigerated and enjoy within a few days.",
  },

  /* ---------------- Ordering, account, cart ---------------- */
  {
    id: "how-order",
    question: "How do I place an order?",
    keywords: ["how to order", "how do i order", "place an order", "order online", "buy", "purchase", "checkout", "check out", "steps", "how ordering works"],
    answer:
      "Open a cake or drink, choose the pack and how many, and press Add to bag. In your bag, add a promo code if you have one and go to checkout. Log in (or sign up), choose pickup or DoorDash delivery, pay, and you'll get an order number you can track.",
    link: { href: "/products", label: "Start shopping" },
    next: ["How can I pay?", "Do you deliver?", "Do I need an account?"],
  },
  {
    id: "account",
    question: "Do I need an account to order?",
    keywords: ["account", "guest", "without account", "sign up", "signup", "register", "registration", "create account", "join", "need an account", "browse"],
    answer:
      "You can browse as a guest. To place an order, create a free account (name, email and password, or Continue with Google) so we can send you order updates. We email a link to verify your address first.",
    link: { href: "/Signup", label: "Create an account" },
    next: ["I didn't get the verification email", "I forgot my password"],
  },
  {
    id: "verify",
    question: "I didn't get the verification email",
    keywords: ["verify", "verification", "verified", "confirm email", "confirmation email", "didnt get email", "no email", "activation", "activate", "link expired", "resend"],
    answer:
      "After signing up you land on the verify page. Open the link we emailed (check spam too), then press \"I've verified — continue\". If it didn't arrive, use Resend email on that page.",
    link: { href: "/varifcationpage", label: "Verify page" },
  },
  {
    id: "login",
    question: "I can't log in",
    keywords: ["log in", "login", "sign in", "signin", "cant log in", "cannot login", "locked out", "wrong password", "google login", "continue with google", "google"],
    answer:
      "Log in with your email and password, or Continue with Google if you signed up that way. Your email needs to be verified first. If you forgot your password, use Forgot password on the login page.",
    link: { href: "/login", label: "Log in" },
    next: ["I forgot my password"],
  },
  {
    id: "forgot-password",
    question: "I forgot my password",
    keywords: ["forgot password", "forgot my password", "reset password", "reset", "password reset", "lost password", "new password", "forgotten"],
    answer: "Use Forgot password on the login page. We'll email you a link to choose a new one.",
    link: { href: "/forgot-password", label: "Reset password" },
  },
  {
    id: "account-settings",
    question: "How do I change my details or password?",
    keywords: ["change password", "update password", "change my details", "update address", "change address", "phone number", "edit profile", "profile", "account settings", "settings", "save my info", "save address", "saved card", "notifications"],
    answer:
      "Open Account (the person icon). Profile saves your name, phone, delivery address and notification choices to your account, and checkout fills them in for you. Payment method keeps a card's brand, last four digits and expiry (never the full number). Security lets you change your password.",
    link: { href: "/Setting", label: "Account settings" },
  },
  {
    id: "cart",
    question: "How does the bag work?",
    keywords: ["cart", "bag", "basket", "remove item", "change quantity", "edit order", "my bag", "shopping bag"],
    answer: "The bag icon shows your items. There you can change quantities, remove items, add a promo code and go to checkout. Your bag stays in this browser until you check out.",
    link: { href: "/Cart", label: "Open your bag" },
  },
  {
    id: "promo",
    question: "How do I use a promo code?",
    keywords: ["promo", "promo code", "coupon", "discount", "code", "voucher", "sale", "offer", "percent off", "deal code"],
    answer: "Enter the code in your bag or at checkout and press Apply. Some codes have a minimum order or an end date. Current offers, when there are any, show in the banner on the home page.",
    link: { href: "/Cart", label: "Your bag" },
  },

  /* ---------------- Payment & tax ---------------- */
  {
    id: "payment",
    question: "How can I pay?",
    keywords: ["pay", "payment", "payments", "card", "credit", "debit", "visa", "mastercard", "amex", "paypal", "apple pay", "google pay", "e-transfer", "etransfer", "interac", "cash", "methods"],
    answer:
      "Online by credit or debit card, Apple Pay or Google Pay (through Square) or PayPal, where they're available at checkout. You can also pay by Interac e-Transfer, or pay at pickup by card or cash for pickup orders.",
    next: ["Is my card information safe?", "Do you charge tax?"],
  },
  {
    id: "card-safety",
    question: "Is my card information safe?",
    keywords: ["safe", "secure", "security", "card details", "card info", "card safe", "store my card", "fraud"],
    answer: "Yes. Card details go straight to our payment provider (Square or PayPal); we never see or store the full card number.",
    link: { href: "/info#privacy", label: "Privacy policy" },
  },
  {
    id: "etransfer",
    question: "How does paying by e-Transfer work?",
    keywords: ["e-transfer", "etransfer", "interac", "email money", "bank transfer"],
    answer: "Choose Interac e-Transfer at checkout. Your confirmation shows where to send it; we start your order once the money arrives.",
  },
  {
    id: "pay-pickup",
    question: "Can I pay when I pick up?",
    keywords: ["pay at pickup", "pay later", "pay in store", "pay on pickup", "pay when", "cash"],
    answer: "Yes, for pickup orders: choose Pay at pickup at checkout and bring your order number. You can pay by card or cash.",
  },
  {
    id: "tax",
    question: "Do you charge tax?",
    keywords: ["tax", "taxes", "gst", "hst", "pst", "currency", "canadian", "cad", "usd", "dollars"],
    answer: "Prices are in Canadian dollars and 5% GST is added at checkout. Approved wholesale customers with a tax exemption certificate don't pay GST.",
  },

  /* ---------------- Pickup, delivery, tracking ---------------- */
  {
    id: "pickup",
    question: "Where do I pick up my order?",
    keywords: ["pickup", "pick up", "collect", "collection", "where", "location", "address", "where are you", "store", "shop location", "come get"],
    answer: `Pickup is free at ${ADDRESS}. Choose Pickup at checkout and bring your order number.`,
    link: { href: "/info#shipping", label: "Shipping & pickup" },
    next: ["What are your hours?", "Do you deliver?"],
  },
  {
    id: "hours",
    question: "What are your hours?",
    keywords: ["hours", "open", "opening", "close", "closing", "what time", "when are you open", "today", "weekend", "sunday", "saturday"],
    answer:
      "Opening hours aren't listed on the site. Event order pickups are booked between 9:00 AM and 5:00 PM. For anything else, send us a message and we'll let you know.",
    link: { href: "/contact", label: "Contact us" },
  },
  {
    id: "delivery",
    question: "Do you deliver?",
    keywords: ["deliver", "delivery", "doordash", "door dash", "ship", "shipping", "courier", "send", "calgary", "area", "my house", "outside calgary"],
    answer: "Yes, in Calgary through DoorDash. Enter your address at checkout to see the delivery fee, and follow the courier from your confirmation page.",
    link: { href: "/info#shipping", label: "Shipping & pickup" },
    next: ["How much is delivery?", "How do I track my order?"],
  },
  {
    id: "delivery-fee",
    question: "How much is delivery?",
    keywords: ["delivery fee", "delivery cost", "shipping cost", "how much is delivery", "free delivery", "free shipping"],
    answer: "The DoorDash delivery fee depends on your address; it appears at checkout as soon as you enter it. Pickup is always free.",
  },
  {
    id: "track",
    question: "How do I track my order?",
    keywords: ["track", "tracking", "status", "where is my order", "order status", "when will", "late", "hasnt arrived", "eta"],
    answer:
      "Open Track My Orders (log in first). It updates live: Order placed → Being made → Ready → Picked up, or → Out for delivery → Delivered for DoorDash orders. Event and bundle preorders show Requested → Confirmed → In production → Ready → Picked up.",
    link: { href: "/orders", label: "Track My Orders" },
  },
  {
    id: "receipt",
    question: "Will I get a receipt?",
    keywords: ["receipt", "invoice copy", "proof", "confirmation", "order number", "print"],
    answer: "Your order confirmation page is your receipt: use Print / Save receipt to keep a copy or save it as a PDF. Your orders are also listed on Track My Orders.",
    link: { href: "/orders", label: "My orders" },
  },

  /* ---------------- Changes, cancellations, refunds ---------------- */
  {
    id: "cancel",
    question: "Can I cancel or change my order?",
    keywords: ["cancel", "cancel order", "cancellation", "change my order", "modify", "edit my order", "wrong item", "mistake", "change date"],
    answer: `Event orders can be changed or cancelled until ${EVENT_CANCEL_HOURS} hours before pickup, and bundle preorders until ${BUNDLE_CANCEL_HOURS} hours before. For a regular order, send us a message as soon as possible, or request a refund within 14 days.`,
    link: { href: "/contact", label: "Contact us" },
  },
  {
    id: "refund",
    question: "How do I get a refund?",
    keywords: ["refund", "return", "money back", "damaged", "broken", "complaint", "not happy", "bad", "spoiled", "missing"],
    answer: "Within 14 days of your order, request a refund: pick the order, tell us what went wrong, and we'll review it and email you.",
    link: { href: "/refund", label: "Request a refund" },
  },

  /* ---------------- Bundles & events ---------------- */
  {
    id: "bundle",
    question: "Can I build my own bundle?",
    keywords: ["bundle", "build", "mix", "match", "mix and match", "different flavours", "different flavors", "custom bundle", "own bundle", "box", "slots"],
    answer: `Yes. Build a Bundle has 6 slots: pick a flavour for each (fill at least 3), then check out for pickup or DoorDash delivery. Orders up to ${SMALL_ORDER_UNITS} items need 1 day's notice, bigger ones 2 days; we make up to ${BUNDLE_DAY_CAP} per day, and you can change or cancel until ${BUNDLE_CANCEL_HOURS} hours before.`,
    link: { href: "/Bundle", label: "Build a bundle" },
  },
  {
    id: "event",
    question: "Do you take event orders?",
    keywords: ["event", "events", "party", "wedding", "birthday", "catering", "corporate", "office", "large order", "big order", "graduation", "shower", "celebration"],
    answer: `Yes. On Event Ordering, add the drinks and cakes you'd like, the quantity, date and type of event, and upload custom labels if you want them. You pay a ${pct(DEPOSIT_RATE)} deposit at checkout and the rest at pickup (5% GST included), and pick a pickup time between 9:00 AM and 5:00 PM.`,
    link: { href: "/Eventorder", label: "Event ordering" },
    next: ["How much notice do you need for an event?", "Can I put custom labels on the cans?"],
  },
  {
    id: "event-lead",
    question: "How much notice do you need for an event?",
    keywords: ["notice", "lead time", "in advance", "far in advance", "how early", "how far ahead", "advance", "last minute", "rush", "how soon", "days notice"],
    answer: `It depends on the size of the order: ${leadText}. We can make up to ${EVENT_DAY_CAP} items for events per day, so popular dates can fill up. Changes and cancellations are allowed until ${EVENT_CANCEL_HOURS} hours before pickup.`,
    link: { href: "/Eventorder", label: "Pick a date" },
  },
  {
    id: "labels",
    question: "Can I put custom labels on the cans?",
    keywords: ["label", "labels", "custom label", "logo", "personalised", "personalized", "branding", "name on", "sticker"],
    answer: "Yes, for event orders: use Upload custom labels on the Event Ordering page and add any notes in the question box.",
    link: { href: "/Eventorder", label: "Event ordering" },
  },

  /* ---------------- Wholesale ---------------- */
  {
    id: "wholesale",
    question: "Do you sell wholesale?",
    keywords: ["wholesale", "business", "cafe", "café", "coffee shop", "restaurant", "resell", "reseller", "stock", "partner", "retail", "store owner", "bulk"],
    answer: `Yes. Apply for a wholesale account with your business details; we review it and email you, and the wholesale portal opens once you're approved. Orders start at ${MIN_WHOLESALE_UNITS} cans with tiered pricing (${tierText}), can repeat every 1, 2 or 4 weeks, and are paid by invoice.`,
    link: { href: "/apply-wholesale", label: "Apply for wholesale" },
    next: ["What are the wholesale discounts?", "Can I get a custom quote?", "Do you accept tax exemption?"],
  },
  {
    id: "wholesale-tiers",
    question: "What are the wholesale discounts?",
    keywords: ["tier", "tiers", "volume discount", "wholesale price", "wholesale discount", "minimum order", "minimum", "moq", "how many cans"],
    answer: `Wholesale orders need at least ${MIN_WHOLESALE_UNITS} cans. The discount applies to the whole order: ${tierText}. The order page shows how many more cans reach the next tier.`,
    link: { href: "/apply-wholesale", label: "Apply for wholesale" },
  },
  {
    id: "recurring",
    question: "Can I set up a recurring order?",
    keywords: ["recurring", "repeat", "subscription", "every week", "weekly", "biweekly", "monthly", "standing order", "regular order", "automatic"],
    answer: "Yes, wholesale orders can repeat every week, every 2 weeks or every 4 weeks; choose it when you place the bulk order in the wholesale portal.",
    link: { href: "/wholesale", label: "Wholesale portal" },
  },
  {
    id: "quote",
    question: "Can I get a custom quote?",
    keywords: ["quote", "quotes", "custom quote", "custom price", "negotiate", "special price", "large volume", "price request"],
    answer: `Yes. Wholesale customers can request a custom quote in the portal for ${MIN_QUOTE_UNITS}+ units. We reply with a price, and you have ${QUOTE_VALID_DAYS} days to accept it.`,
    link: { href: "/wholesale", label: "Wholesale portal" },
  },
  {
    id: "tax-exempt",
    question: "Do you accept tax exemption?",
    keywords: ["tax exempt", "tax exemption", "exemption", "certificate", "exempt", "first nations", "status card", "no gst"],
    answer: "Yes, for wholesale accounts. Upload your tax exemption document (PDF, JPG or PNG, up to 700 KB) in the wholesale portal. Once we approve it, GST is removed from your orders.",
    link: { href: "/wholesale", label: "Wholesale portal" },
  },
  {
    id: "invoice",
    question: "How do wholesale invoices work?",
    keywords: ["invoice", "invoices", "invoicing", "invoiced", "net 30", "billing", "pay by invoice", "terms"],
    answer: "Wholesale orders are paid by invoice: when you place a bulk order we send the invoice by email.",
    link: { href: "/wholesale", label: "Wholesale portal" },
  },

  /* ---------------- Site features & contact ---------------- */
  {
    id: "reviews",
    question: "Can I leave a review?",
    keywords: ["review", "reviews", "rating", "ratings", "rate", "stars", "feedback", "testimonial"],
    answer: "Yes. Log in and open a product: you can rate it and leave a comment (one review per product; saving again edits it). Reviews from people who ordered the product show a Verified purchase badge.",
    link: { href: "/products", label: "Pick a product" },
  },
  {
    id: "dark-mode",
    question: "Is there a dark mode?",
    keywords: ["dark mode", "dark", "light mode", "theme", "night mode", "too bright"],
    answer: "Yes. Press the sun/moon button at the top of the page (or in the ☰ menu). The site starts from your device's setting and remembers your choice.",
  },
  {
    id: "search",
    question: "How do I find a product?",
    keywords: ["search", "find", "looking for", "where can i find", "find a product"],
    answer: "Press the magnifier at the top of any page and start typing: it searches every product, page and help answer without leaving the page.",
  },
  {
    id: "newsletter",
    question: "Do you have a newsletter?",
    keywords: ["newsletter", "mailing list", "subscribe", "updates", "emails", "unsubscribe"],
    answer: "Yes. Enter your email under Our Newsletter at the bottom of any page for announcements and offers.",
  },
  {
    id: "social",
    question: "Are you on Instagram?",
    keywords: ["instagram", "insta", "tiktok", "social", "social media", "follow", "tag"],
    answer: "Yes, share your LÄYRD moments and tag us @l.a.y.r.d on Instagram.",
    link: { href: "/info#community", label: "Community" },
  },
  {
    id: "privacy",
    question: "What do you do with my information?",
    keywords: ["privacy", "personal data", "my data", "delete my data", "information", "gdpr", "pipeda", "cookies"],
    answer: "We collect only what we need to run your orders (name, email, phone and, for delivery, your address), use your email for order updates, and don't sell your information. To see or delete what we hold, contact us.",
    link: { href: "/info#privacy", label: "Privacy policy" },
  },
  {
    id: "terms",
    question: "What are your terms?",
    keywords: ["terms", "terms of service", "conditions", "policy", "policies", "rules"],
    answer: "Prices and availability can change, and the total shown at checkout is the one you pay. Orders are confirmed once payment is received. Refunds are available within 14 days, and limited flavours last while supplies do.",
    link: { href: "/info#terms", label: "Terms of service" },
  },
  {
    id: "contact",
    question: "How do I contact you?",
    keywords: ["contact", "email", "phone", "call", "human", "person", "real person", "talk", "speak", "help", "support", "agent", "someone", "message"],
    answer: "Send us a message on the Contact page and the team will get back to you by email.",
    link: { href: "/contact", label: "Contact us" },
  },
];

/** Shown as buttons when the chat opens, and after an answer it couldn't find. */
export const QUICK_QUESTIONS = ["What do you sell?", "How much are the cakes?", "Do you deliver?", "Allergens", "Event orders", "Wholesale", "Track my order"];

/* ---------------- Matching ---------------- */

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Rough English stemming so "deliveries", "delivering" and "delivery" meet. */
const stem = (w: string) =>
  w.length > 5 && w.endsWith("ing") ? w.slice(0, -3) : w.length > 4 && w.endsWith("ies") ? `${w.slice(0, -3)}y` : w.length > 4 && w.endsWith("ed") ? w.slice(0, -2) : w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w;

const STOP = new Set(["a", "an", "the", "i", "my", "me", "you", "your", "do", "does", "is", "are", "can", "to", "of", "for", "in", "on", "it", "and", "or", "be", "we", "what", "how", "any", "have", "has", "with", "there"]);

/** Same word, or one typo apart (for words of 5+ letters): "delivry", "alergy". */
function close(a: string, b: string) {
  if (a === b) return true;
  if (a.length < 5 || b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return prev[b.length] <= 1;
}

// Little words are dropped from questions and phrases alike, so "order without an
// account" still matches the phrase "without account".
const tokenize = (s: string) => normalize(s).split(" ").filter((w) => w && !STOP.has(w)).map(stem);
const PREPARED = FAQ.map((entry) => {
  const keys = new Map<string, string[]>();
  for (const k of entry.keywords.map(tokenize)) if (k.length > 0) keys.set(k.join(" "), k);
  return { entry, keys: [...keys.values()] };
});

// Words used by many topics ("order", "price") count for less than distinctive ones ("refund").
const TOPICS_WITH = new Map<string, number>();
for (const { keys } of PREPARED) for (const w of new Set(keys.flat())) TOPICS_WITH.set(w, (TOPICS_WITH.get(w) ?? 0) + 1);
const weight = (w: string) => ((TOPICS_WITH.get(w) ?? 1) >= 3 ? 1 : 2);

function scoreEntry(words: string[], keys: string[][]) {
  let score = 0;
  for (const key of keys) {
    if (key.length > 1) {
      // a phrase counts when its words appear in order
      for (let i = 0; i + key.length <= words.length; i++) {
        if (key.every((k, j) => close(words[i + j], k))) {
          score += 2 + key.length * 2;
          break;
        }
      }
    } else {
      if (words.includes(key[0])) score += weight(key[0]);
      else if (words.some((w) => close(w, key[0]))) score += weight(key[0]) / 2;
    }
  }
  return score;
}

/** The best FAQ entry for a question, or null if nothing matches well. */
export function matchFaq(question: string): FaqEntry | null {
  const words = tokenize(question);
  if (words.length === 0) return null;
  let best: FaqEntry | null = null;
  let bestScore = 0;
  for (const { entry, keys } of PREPARED) {
    const score = scoreEntry(words, keys);
    if (score > bestScore) {
      best = entry;
      bestScore = score;
    }
  }
  return bestScore >= 1 ? best : null;
}
