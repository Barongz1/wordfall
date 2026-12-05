// A tiny seeded random source (mulberry32), so a screenshot scene with the
// same seed always rains the same letters in the same order.
export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  return {
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    int(bound) {
      return Math.floor(this.next() * bound);
    },
    pickWeighted(weights) {
      let total = 0;
      for (const key of Object.keys(weights)) total += weights[key];
      let roll = this.next() * total;
      for (const key of Object.keys(weights)) {
        roll -= weights[key];
        if (roll < 0) return key;
      }
      return Object.keys(weights)[0];
    },
  };
}
