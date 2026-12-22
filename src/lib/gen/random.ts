/**
 * Randomness you can look up instead of draw. `rand("layer", 2, 5)` is always the same number for
 * the same seed, whatever else was asked for before it, so dragging one slider bends a design
 * instead of replacing it.
 */
export type Rand = {
  /** A number in [0, 1). */
  (...key: (string | number)[]): number;
};

const hash = (text: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
};

export const createRand =
  (seed: string): Rand =>
  (...key) =>
    hash(seed + "/" + key.join("/")) / 2 ** 32;

/**
 * `n` numbers in [0, 1] where neighbours always differ by at least `gap`. Plain random numbers
 * often come out nearly equal in a row, which draws a dull flat wave.
 */
export const livelyValues = (rand: Rand, key: string | number, n: number, gap = 0.28) => {
  const values: number[] = [];
  for (let i = 0; i < n; i++) {
    const r = rand("lively", key, i);
    if (!i) {
      values.push(r);
      continue;
    }
    const previous = values[i - 1];
    const below = Math.max(0, previous - gap);
    const above = Math.max(0, 1 - previous - gap);
    const at = r * (below + above);
    values.push(at < below ? at : previous + gap + (at - below));
  }
  return values;
};

const letters = "abcdefghijkmnpqrstuvwxyz23456789";
/** A fresh seed. The only randomness in the app that isn't derived from a seed. */
export const newSeed = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => letters[b % 32]).join("");
