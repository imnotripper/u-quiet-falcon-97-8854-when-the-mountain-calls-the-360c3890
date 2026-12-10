// rng.js — seeded randomness. One seed builds the whole pass: quest, clue,
// region shapes, gear placement and encounter order all derive from it, so a
// seed number is a complete, shareable run.

/** Hash any seed text/number into a 32-bit integer. */
export function seedToInt(seed) {
  const text = String(seed);
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32: small, fast, deterministic. Returns floats in [0, 1). */
export function makeRng(seed) {
  let a = seedToInt(seed);
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A named sub-stream, so region 4's shape never depends on region 3's rolls. */
export function streamRng(seed, stream) {
  return makeRng(`${seed}:${stream}`);
}

export function randInt(rng, lo, hi) {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function chance(rng, p) {
  return rng() < p;
}
