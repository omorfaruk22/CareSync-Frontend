"use client";

import { useSyncExternalStore } from "react";

/**
 * Saved-specialists store (Task 3 of the completion audit).
 *
 * The CareSync backend does NOT expose wishlist endpoints yet (see README
 * "Required backend endpoints"). Until it does, saves are kept on THIS
 * device only — clearly labelled as such in the UI — and are never
 * presented as server-side accounts of record. When the backend contract
 * lands, swap the internals of this module for API calls; the hook API
 * stays the same.
 */
const STORAGE_KEY = "caresync:saved-specialists";

let snapshot: string[] = [];
let hydrated = false;
const listeners = new Set<() => void>();

function hydrate(): string[] {
  if (hydrated || typeof window === "undefined") return snapshot;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    snapshot = Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string" && id.length > 0)
      : [];
  } catch {
    snapshot = [];
  }
  return snapshot;
}

function persist(next: string[]): void {
  snapshot = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* Storage unavailable — the in-memory snapshot still works. */
  }
  for (const listener of listeners) listener();
}

/** Current saved doctor ids (empty during SSR). */
export function getSavedIds(): string[] {
  return hydrate();
}

/** Toggle a doctor id; returns the updated list. */
export function toggleSavedId(id: string): string[] {
  const current = hydrate();
  const next = current.includes(id)
    ? explicitRemove(current, id)
    : [...current, id];
  persist(next);
  return next;
}

function explicitRemove(list: string[], id: string): string[] {
  return list.filter((item) => item !== id);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** React hook over the saved-specialists store (SSR-safe). */
export function useSavedIds(): string[] {
  return useSyncExternalStore(subscribe, getSavedIds, () => []);
}
