// lib/bundle/bundleCheckoutStore.ts
// Keeps the bundle draft and the last placed order in the browser between pages.
import type { BundleDraft, BundleRecord } from "./bundleRules";

export type { BundleDraft, BundleRecord };

const DRAFT_KEY = "layrd-bundle-draft";
const LAST_KEY = "layrd-bundle-last-order";

function read<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: the checkout page will show "nothing to check out" */
  }
}

// The draft is in localStorage: a new customer may leave this tab to confirm their
// email and sign up, and the bundle has to still be there when they come back.
export function saveBundleDraft(draft: BundleDraft) {
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    /* storage full or blocked: the checkout page will show "nothing to check out" */
  }
}

export function loadBundleDraft(): BundleDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as BundleDraft) : null;
  } catch {
    return null;
  }
}

export function clearBundleDraft() {
  try {
    window.localStorage.removeItem(DRAFT_KEY);
  } catch {
    /* ignore */
  }
}

export function saveLastOrder(record: BundleRecord) {
  write(LAST_KEY, record);
}

export function loadLastOrder(): BundleRecord | null {
  return read<BundleRecord>(LAST_KEY);
}