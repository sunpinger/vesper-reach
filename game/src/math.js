// Small deterministic maths and noise helpers. Nothing here touches the DOM.
export const TAU = Math.PI * 2;

export function clamp(value, lo, hi) {
  return value < lo ? lo : value > hi ? hi : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smooth(t) {
  return t * t * (3 - 2 * t);
}

export function wrapAngle(angle) {
  while (angle > Math.PI) angle -= TAU;
  while (angle < -Math.PI) angle += TAU;
  return angle;
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

export function mulberry32(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Value noise in one dimension, smooth and cheap, used for terrain and nebula softness. */
export function noise1(seed) {
  const random = mulberry32(seed);
  const table = Array.from({ length: 512 }, () => random());
  return function at(x) {
    const i = Math.floor(x);
    const f = x - i;
    const a = table[(i & 511 + 512) % 512];
    const b = table[((i + 1) & 511 + 512) % 512];
    return lerp(a, b, smooth(f));
  };
}

/** A soft radial falloff, zero outside `radius`. */
export function falloff(distanceToCentre, radius) {
  if (distanceToCentre >= radius) return 0;
  const t = 1 - distanceToCentre / radius;
  return t * t;
}
