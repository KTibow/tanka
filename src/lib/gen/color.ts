type Lab = [l: number, a: number, b: number];

/** Red, green and blue from 0 to 1. */
export const toRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
export const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const toGamma = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

const toLab = (hex: string): Lab => {
  const [r, g, b] = toRgb(hex).map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};

const toHex = ([L, a, b]: Lab) => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return (
    "#" +
    rgb
      .map((c) => Math.round(Math.min(1, Math.max(0, toGamma(Math.max(0, c)))) * 255))
      .map((c) => c.toString(16).padStart(2, "0"))
      .join("")
  );
};

/** Blend in OKLab, so the middle of two colours looks like the middle and not like mud. */
export const mix = (from: string, to: string, t: number) => {
  if (t <= 0) return from;
  if (t >= 1) return to;
  const [a, b] = [toLab(from), toLab(to)];
  return toHex([0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as Lab);
};

/** `n` colours from `from` to `to`, both included. */
export const ramp = (from: string, to: string, n: number) =>
  Array.from({ length: n }, (_, i) => mix(from, to, n == 1 ? 1 : i / (n - 1)));

/** Lighten (positive) or darken (negative) by an amount of OKLab lightness. */
export const shade = (hex: string, amount: number) => {
  const [l, a, b] = toLab(hex);
  return toHex([Math.min(1, Math.max(0, l + amount)), a, b]);
};

export const lightness = (hex: string) => toLab(hex)[0];
export const fromLch = (l: number, c: number, h: number) =>
  toHex([l, c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)]);

export const isHex = (text: string) => /^#[0-9a-f]{6}$/.test(text);
/** Accepts what people paste: `#ABC`, `abc123`, ` #AABBCC `. */
export const parseHex = (text: string) => {
  const digits = text.trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{3}$/.test(digits)) return "#" + [...digits].map((d) => d + d).join("");
  if (/^[0-9a-f]{6}$/.test(digits)) return "#" + digits;
};
