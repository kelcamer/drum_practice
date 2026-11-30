// Custom beats — grooves you build yourself, saved in the browser.
//
// They look exactly like the built-in grooves (same shape as `P(...)` in
// grooves.js) plus `custom: true`, and they live in the "Custom" section at the
// bottom of the library. Practice time is keyed by name like every other
// groove, so names are unique across the whole library.

export const CUSTOM_CAT = "Custom";
export const MAX_NAME = 40;
export const SUBS = [
  [2, "Eighths"],
  [3, "Triplets"],
  [4, "Sixteenths"],
];

const KEY = "groove-library.custom.v1";
const LANE_KEYS = ["k", "s", "h", "r", "c", "t", "f"];
const VALID = /^[-xXgo ]*$/;

const clampInt = (v, lo, hi, dflt) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : dflt;
};

function fit(str, len) {
  const s = typeof str === "string" && VALID.test(str) ? str : "";
  return (s + "-".repeat(len)).slice(0, len).replace(/ /g, "-");
}

/** Coerce anything groove-shaped (storage, a backup file) into a clean custom groove, or null. */
export function cleanCustom(c) {
  if (!c || typeof c !== "object") return null;
  const name = typeof c.name === "string" ? c.name.trim().slice(0, MAX_NAME) : "";
  if (!name) return null;
  const sub = SUBS.some(([n]) => n === Number(c.sub)) ? Number(c.sub) : 4;
  const beats = clampInt(c.beats, 1, 8, 4);
  const len = sub * beats;
  const lanes = {};
  LANE_KEYS.forEach((k) => {
    const s = fit(c.lanes && c.lanes[k], len);
    if (/[^-]/.test(s)) lanes[k] = s;
  });
  return {
    name,
    cat: CUSTOM_CAT,
    bpm: clampInt(c.bpm, 40, 220, 90),
    sub,
    beats,
    desc: typeof c.desc === "string" ? c.desc.slice(0, 300) : "",
    lanes,
    custom: true,
  };
}

function cleanList(list) {
  const seen = new Set();
  const out = [];
  (Array.isArray(list) ? list : []).forEach((raw) => {
    const c = cleanCustom(raw);
    if (c && !seen.has(c.name.toLowerCase())) {
      seen.add(c.name.toLowerCase());
      out.push(c);
    }
  });
  return out;
}

export function loadCustom() {
  try {
    return cleanList(JSON.parse(localStorage.getItem(KEY) || "[]"));
  } catch {
    return [];
  }
}

export function saveCustom(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* private mode / storage off — the beat still works this visit */
  }
}

/** Custom beats found in a backup file (empty if none). */
export function customsFromBackup(text) {
  try {
    return cleanList(JSON.parse(text).customs);
  } catch {
    return [];
  }
}

export function blankGroove(name, bpm = 90) {
  return { name, cat: CUSTOM_CAT, bpm, sub: 4, beats: 4, desc: "", lanes: {}, custom: true };
}

/** Taps cycle through: off → hit → accent → (ghost | open hat, where it makes sense) → off. */
export function cycleChar(laneKey, ch) {
  const order =
    laneKey === "h"
      ? ["-", "x", "X", "o"]
      : laneKey === "k" || laneKey === "r" || laneKey === "c"
        ? ["-", "x", "X"]
        : ["-", "x", "X", "g"];
  const i = order.indexOf(ch);
  return order[(i + 1) % order.length];
}

/** A copy of `pat` with one step of one lane changed. */
export function setStep(pat, laneKey, step, ch) {
  const len = pat.sub * pat.beats;
  const row = fit(pat.lanes[laneKey], len).split("");
  row[step] = ch;
  return { ...pat, lanes: { ...pat.lanes, [laneKey]: row.join("") } };
}

/** A copy of `pat` with a new grid size; existing steps are kept where they fit. */
export function resize(pat, sub, beats) {
  return cleanCustom({ ...pat, sub, beats });
}

/** Why `name` can't be used, or "" if it's fine. `except` is a name allowed to match (a rename of itself). */
export function nameProblem(name, allNames, except = "") {
  const n = name.trim();
  if (!n) return "Give your beat a name first.";
  if (n.length > MAX_NAME) return `Keep it under ${MAX_NAME} characters.`;
  const dupe = allNames.some(
    (x) => x.toLowerCase() === n.toLowerCase() && x.toLowerCase() !== except.toLowerCase()
  );
  return dupe ? `There's already a beat called "${n}".` : "";
}
