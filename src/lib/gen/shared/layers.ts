import { ramp } from "../color";
import type { Rand } from "../random";
import type { Controls, ParamsOf, Scene } from "../types";
import { edge, edgeArea, heights, sideOf, spots, type Shape, type Side } from "./edge";
import { backgroundControls, rect, sides } from "./parts";
import { num } from "./path";

const colorControls = {
  from: { type: "color", label: "First color", role: "from", default: "#1c6e8c" },
  to: { type: "color", label: "Second color", role: "to", default: "#7ce0c3" },
  order: {
    type: "choice",
    label: "Color order",
    group: "color",
    options: [
      { value: "forward", label: "First to second", path: "M-1 1L1-1V1Z" },
      { value: "middle", label: "Second in the middle", path: "M-1 1L0-1L1 1Z" },
      { value: "ends", label: "Second at both ends", path: "M-1-1L0 .8L1-1V1H-1Z" },
      { value: "reverse", label: "Second to first", path: "M-1-1L1 1H-1Z" },
    ],
    default: "forward",
    random: true,
  },
  soft: { type: "toggle", label: "Soft color transition", group: "color", default: false },
} as const satisfies Controls;

const complexity = {
  type: "range",
  label: "Complexity",
  min: 2,
  max: 24,
  step: 1,
  default: 7,
  random: [4, 12],
} as const;

export const layeredControls = {
  side: { ...sides, default: "bottom", random: true },
  ...backgroundControls,
  ...colorControls,
  balance: {
    type: "range",
    label: "Balance",
    min: 0.1,
    max: 1,
    step: 0.05,
    default: 0.35,
    random: [0.3, 0.7],
  },
  count: { type: "range", label: "Layers", min: 1, max: 12, step: 1, default: 5, random: [3, 7] },
  complexity,
  contrast: {
    type: "range",
    label: "Contrast",
    min: 0,
    max: 1,
    step: 0.05,
    default: 0.5,
    random: [0.3, 0.9],
  },
  overlap: {
    type: "range",
    label: "Overlap",
    min: 0,
    max: 1,
    step: 0.05,
    default: 0.2,
    random: [0, 0.6],
  },
} as const satisfies Controls;

export const stackedControls = {
  side: { ...sides, default: "bottom", random: true },
  ...colorControls,
  count: { type: "range", label: "Layers", min: 2, max: 12, step: 1, default: 5, random: [3, 8] },
  complexity: { ...complexity, default: 11 },
  contrast: {
    type: "range",
    label: "Contrast",
    min: 0,
    max: 1,
    step: 0.05,
    default: 0.5,
    random: [0.3, 0.9],
  },
} as const satisfies Controls;

type ColorParams = Pick<ParamsOf<typeof colorControls>, "from" | "to" | "order">;
const colorsOf = ({ from, to, order }: ColorParams, count: number) => {
  if (order == "forward") return ramp(from, to, count);
  if (order == "reverse") return ramp(to, from, count);
  const [ends, middle] = order == "middle" ? [from, to] : [to, from];
  const half = ramp(ends, middle, Math.ceil(count / 2));
  return Array.from({ length: count }, (_, i) => half[Math.min(i, count - 1 - i)]);
};

const sum = (numbers: number[]) => numbers.reduce((total, n) => total + n, 0);

/**
 * Outlines for layers, back to front. `bands` is how much of each shows, starting with what is
 * behind them all. Without overlap a layer never rises above the one behind it, so every color
 * stays visible.
 */
const outlines = (
  rand: Rand,
  shape: Shape,
  settings: { complexity: number; contrast: number; overlap?: number },
  { length, bands, limit, gap }: { length: number; bands: number[]; limit: number; gap?: number },
) => {
  const { complexity, contrast, overlap = 0 } = settings;
  const along = spots(complexity, length);
  let behind: number[] | undefined;
  return bands.slice(1).map((band, layer) => {
    const middle = sum(bands.slice(layer + 1));
    const room = Math.min(bands[layer], band);
    const out = heights(rand, shape, complexity, layer, gap).map((height, i) => {
      const swing = (height - 0.5) * 2 * contrast * room * (1 + overlap * 1.5);
      const ceiling = behind ? behind[i] - room * (0.2 - overlap * 2.5) : limit;
      return Math.max(0, Math.min(middle + swing, ceiling, limit));
    });
    behind = out;
    return edge(shape, along, out);
  });
};

/** Fills for each layer: flat colors, or blends that run into the next layer's color. */
const fills = (
  params: ColorParams & { soft: boolean },
  count: number,
  id: string,
  side: Side,
  span: (i: number) => [near: number, far: number],
  place: ReturnType<typeof sideOf>["place"],
) => {
  if (!params.soft) return { defs: "", fill: colorsOf(params, count) };
  const colors = colorsOf(params, count + 1);
  const gradients = Array.from({ length: count }, (_, i) => {
    const [near, far] = span(i);
    const [[x1, y1], [x2, y2]] = [place([0, far]), place([0, near])];
    return (
      `<linearGradient id="${id}-${i}" gradientUnits="userSpaceOnUse" ` +
      `x1="${num(x1)}" y1="${num(y1)}" x2="${num(x2)}" y2="${num(y2)}">` +
      `<stop stop-color="${colors[i]}"/><stop offset="1" stop-color="${colors[i + 1]}"/>` +
      `</linearGradient>`
    );
  });
  return {
    defs: `<defs>${gradients.join("")}</defs>`,
    fill: gradients.map((_, i) => `url(#${id}-${i})`),
  };
};

/** Layers rising from one side, with the background showing past them. */
export const drawLayered =
  (shape: Shape) =>
  ({ width, height, id, rand, params }: Scene<ParamsOf<typeof layeredControls>>) => {
    const { length, depth, place } = sideOf(params.side, width, height);
    const { count } = params;
    const gap = (params.balance * depth) / count;
    const top = (i: number) => Math.min(depth, gap * (count - i + params.contrast));
    const { defs, fill } = fills(
      params,
      count,
      id,
      params.side,
      (i) => [Math.max(0, top(i) - gap * 2), top(i)],
      place,
    );
    return (
      defs +
      (params.background ? rect(width, height, params.bg) : "") +
      outlines(rand, shape, params, { length, bands: Array(count + 1).fill(gap), limit: depth })
        .map((outline, i) => `<path d="${edgeArea(outline, place)}" fill="${fill[i]}"/>`)
        .join("")
    );
  };

/** Layers that fill the whole canvas. The first is the canvas itself. */
export const drawStacked =
  (shape: Shape) =>
  ({ width, height, id, rand, params }: Scene<ParamsOf<typeof stackedControls>>) => {
    const { length, depth, place } = sideOf(params.side, width, height);
    const { count } = params;
    // Uneven bands, the thickest up to three times the thinnest.
    const weights = Array.from({ length: count }, (_, i) => 0.5 + rand("band", i));
    const bands = weights.map((weight) => (weight / sum(weights)) * depth);
    const { defs, fill } = fills(
      params,
      count,
      id,
      params.side,
      (i) => {
        const [near, far] = [sum(bands.slice(i + 1)), sum(bands.slice(i))];
        return [Math.max(0, near - bands[i] / 2), Math.min(depth, far + bands[i] / 2)];
      },
      place,
    );
    return (
      defs +
      rect(width, height, fill[0]) +
      // With this many points, big gaps between neighbors would make them all zigzag.
      outlines(rand, shape, params, { length, bands, limit: depth, gap: 0.08 })
        .map((outline, i) => `<path d="${edgeArea(outline, place)}" fill="${fill[i + 1]}"/>`)
        .join("")
    );
  };
