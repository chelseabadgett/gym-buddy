"use client";

const STORAGE_KEY = "gymbuddy.customExercises.v1";
const UNASSIGNED = "__unassigned__";

const hasWindow = () => typeof window !== "undefined" && !!window.localStorage;

function safeParse(raw) {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed ? parsed : {};
  } catch {
    return {};
  }
}

function readStore() {
  if (!hasWindow()) return {};
  return safeParse(window.localStorage.getItem(STORAGE_KEY));
}

function writeStore(store) {
  if (!hasWindow()) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function bucketFor(category) {
  if (!category || category === "undefined") return UNASSIGNED;
  return category;
}

function dedupe(list) {
  const seen = new Set();
  const result = [];
  for (const name of list) {
    const trimmed = typeof name === "string" ? name.trim() : "";
    if (!trimmed || seen.has(trimmed.toLowerCase())) continue;
    seen.add(trimmed.toLowerCase());
    result.push(trimmed);
  }
  return result;
}

export function listCustomExercises(dayType) {
  if (!hasWindow()) return [];
  const store = readStore();
  const bucket = bucketFor(dayType);
  const allBuckets = Object.values(store);
  if (bucket === "All") {
    return dedupe(allBuckets.flat());
  }
  const exact = store[bucket] || [];
  const universal = store["All"] || [];
  const fallback = store[UNASSIGNED] || [];
  return dedupe([...exact, ...universal, ...fallback]);
}

export function addCustomExercise({ name, category }) {
  if (!hasWindow()) return { ok: false, reason: "window_unavailable" };
  const trimmed = (name || "").trim();
  if (!trimmed) return { ok: false, reason: "blank" };
  const key = bucketFor(category);
  const store = readStore();
  const current = store[key] || [];
  store[key] = dedupe([trimmed, ...current]);
  writeStore(store);
  return { ok: true, name: trimmed, category: key };
}

export function getAllCustomExercises() {
  if (!hasWindow()) return [];
  const store = readStore();
  return dedupe(Object.values(store).flat());
}
