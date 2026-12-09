// Firebase Admin SDK for API routes (server only).
//
// Emulators (npm run dev:firebase, npm test): FIRESTORE_EMULATOR_HOST and
// FIREBASE_AUTH_EMULATOR_HOST are set, so no credentials are needed.
// Real project, credentials from the first of these that is set:
//   FIREBASE_SERVICE_ACCOUNT       the whole service-account JSON as one value
//                                  (what to use on Vercel)
//   FIREBASE_CLIENT_EMAIL +        the two fields of that JSON on their own;
//   FIREBASE_PRIVATE_KEY           "\n" in the key is turned into real line breaks
//   FIREBASE_SERVICE_ACCOUNT_FILE  path to the JSON file (local .env.local)
import { readFileSync } from "node:fs";
import path from "node:path";
import { cert, getApps, initializeApp, type AppOptions } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

const projectId =
  process.env.GCLOUD_PROJECT ?? process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "demo-layrd";

const usingEmulators = Boolean(process.env.FIRESTORE_EMULATOR_HOST);

type ServiceAccountJson = { project_id?: string; client_email?: string; private_key?: string };

/** Service-account key from the environment, or null to run without one. */
export function serviceAccountFromEnv(env: NodeJS.ProcessEnv = process.env): ServiceAccountJson | null {
  const json = env.FIREBASE_SERVICE_ACCOUNT?.trim();
  if (json) {
    try {
      return JSON.parse(json) as ServiceAccountJson;
    } catch {
      // Pasted on one line with the key's line breaks turned into real ones
      return JSON.parse(json.replace(/\r?\n/g, "\\n")) as ServiceAccountJson;
    }
  }
  if (env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY) {
    return {
      project_id: env.GCLOUD_PROJECT ?? env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      client_email: env.FIREBASE_CLIENT_EMAIL,
      private_key: env.FIREBASE_PRIVATE_KEY,
    };
  }
  const file = env.FIREBASE_SERVICE_ACCOUNT_FILE;
  if (file) return JSON.parse(readFileSync(path.resolve(process.cwd(), file), "utf8")) as ServiceAccountJson;
  return null;
}

function options(): AppOptions {
  if (usingEmulators) return { projectId };
  const key = serviceAccountFromEnv();
  if (!key) return { projectId };
  // A pasted key may keep its line breaks escaped
  const privateKey = key.private_key?.replace(/\\n/g, "\n");
  const keyProject = key.project_id ?? projectId;
  return {
    projectId: keyProject,
    credential: cert({ projectId: keyProject, clientEmail: key.client_email, privateKey }),
  };
}

const app = getApps()[0] ?? initializeApp(options());

export const adminAuth = getAuth(app);

const globalForDb = globalThis as unknown as { layrdDb?: Firestore };
export const adminDb: Firestore =
  globalForDb.layrdDb ??
  (() => {
    const db = getFirestore(app);
    // Order records carry optional fields; skip them instead of failing
    db.settings({ ignoreUndefinedProperties: true });
    globalForDb.layrdDb = db;
    return db;
  })();

/** Collection names in one place */
export const COLLECTIONS = {
  products: "products",
  users: "users",
  orders: "orders",
  bundlePreorders: "bundlePreorders",
  eventPreorders: "eventPreorders",
  newsletter: "newsletter",
  contactMessages: "contactMessages",
  refundRequests: "refundRequests",
  categories: "categories",
  coupons: "coupons",
  reviews: "reviews",
  quoteRequests: "quoteRequests",
  taxDocuments: "taxDocuments",
  releases: "releases",
} as const;
