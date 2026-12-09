// seed-demo-data.bat  (or: npx tsx --env-file=.env.local scripts/seed-demo-data.mts)
// Fills the REAL Firebase project in .env.local with demo data for the showcase:
// ~80 shop orders over the last 90 days, 22 customers, 4 wholesale cafés with
// orders, quotes and a tax exemption, 3 event orders, reviews, promotions and drops.
// Everything is tagged demo: true; remove it with remove-demo-data.bat.
// No sign-in accounts are created and real users/orders are not touched.
import { db, projectId } from "./real-firebase.mjs";
import { seedDemoData } from "../lib/demo/demoData";

const counts = await seedDemoData(db);
console.log(`Demo data added to ${projectId}:`);
for (const [col, n] of Object.entries(counts)) console.log(`  ${col}: ${n}`);
console.log("Remove it any time with remove-demo-data.bat");
