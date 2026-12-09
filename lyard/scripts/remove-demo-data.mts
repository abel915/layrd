// remove-demo-data.bat  (or: npx tsx --env-file=.env.local scripts/remove-demo-data.mts)
// Deletes only what seed-demo-data added (documents with demo: true) and puts back
// the product stock / ingredient-cost numbers it changed. Real data is left alone.
import { db, projectId } from "./real-firebase.mjs";
import { removeDemoData } from "../lib/demo/demoData";

const counts = await removeDemoData(db);
console.log(`Demo data removed from ${projectId}:`);
for (const [col, n] of Object.entries(counts)) console.log(`  ${col}: ${n}`);
if (Object.keys(counts).length === 0) console.log("  (nothing to remove)");
