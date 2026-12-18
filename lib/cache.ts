import { createHash } from "node:crypto";

/**
 * In-memory cache of generated plans keyed by user + normalized input.
 * Repeating the same request returns the saved plan instantly, without calling
 * the model or spending a free generation slot.
 */
type Entry = { planId: string; at: number };

const TTL_MS = 24 * 60 * 60 * 1000;
const MAX_ENTRIES = 2_000;
const store = new Map<string, Entry>();

function normalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    const items = value.map(normalize);
    return items.every((item) => typeof item === "string")
      ? [...(items as string[])].sort()
      : items;
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      out[key] = normalize((value as Record<string, unknown>)[key]);
    }
    return out;
  }
  if (typeof value === "string") return value.trim().toLowerCase().replace(/\s+/g, " ");
  return value;
}

export function planCacheKey(kind: string, input: unknown): string {
  const canonical = JSON.stringify(normalize(input));
  return createHash("sha256").update(`${kind}:${canonical}`).digest("hex");
}

function scopedKey(userId: string, key: string): string {
  return `${userId}:${key}`;
}

export function getCachedPlanId(userId: string, key: string): string | null {
  const fullKey = scopedKey(userId, key);
  const entry = store.get(fullKey);
  if (!entry) return null;
  if (Date.now() - entry.at > TTL_MS) {
    store.delete(fullKey);
    return null;
  }
  return entry.planId;
}

export function rememberPlan(userId: string, key: string, planId: string): void {
  if (store.size >= MAX_ENTRIES) {
    const now = Date.now();
    for (const [bucketKey, entry] of store) {
      if (now - entry.at > TTL_MS) store.delete(bucketKey);
    }
    if (store.size >= MAX_ENTRIES) {
      const oldest = store.keys().next().value;
      if (oldest) store.delete(oldest);
    }
  }
  store.set(scopedKey(userId, key), { planId, at: Date.now() });
}
