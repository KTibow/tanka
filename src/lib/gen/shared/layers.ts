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
  default: 5,
  random: [3, 9],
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
    default: 0.65,
    random: [0.45, 0.8],
  },
  count: { type: "range", label: "Layers", min: 1, max: 12, step: 1, default: 5, random: [3, 7] },
  complexity,
  contrast: {
    type: "range",
    label: "Contrast",
    min: 0,
    max: 1,
    step: 0.05,
    default: 0.6,
    random: [0.4, 1],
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
  count: { type: "range", label: "Layers", min: 2, max: 12, step: 1, default: 6, random: [4, 9] },
  complexity,
  contrast: {
    type: "range",
    label: "Contrast",
    min: 0,
    max: 1,
    step: 0.05,
    default: 0.6,
    random: [0.4, 1],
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

/**
 * Outlines for `count` layers, back to front, `gap` apart. Without overlap a layer never rises
 * above the one behind it, so every color stays visible.
 */
const outlines = (
  rand: Rand,
  shape: Shape,
  settings: { count: number; complexity: number; contrast: number; overlap?: number },
  { length, gap, limit }: { length: number; gap: number; limit: number },
) => {
  const { count, complexity, contrast, overlap = 0 } = settings;
  const along = spots(rand, shape, complexity, length);
  let behind: number[] | undefined;
  return Array.from({ length: count }, (_, layer) => {
    const out = heights(rand, shape, complexity, layer).map((height, i) => {
      const swing = (height - 0.5) * 2 * contrast * gap * (1 + overlap * 1.5);
      const wanted = gap * (count - layer) + swing;
      const ceiling = behind ? behind[i] - gap * (0.2 - overlap * 2.5) : limit;
      return Math.max(0, Math.min(wanted, ceiling, limit));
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
      outlines(rand, shape, params, { length, gap, limit: depth })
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
    const gap = depth / count;
    const { defs, fill } = fills(
      params,
      count,
      id,
      params.side,
      (i) => [Math.max(0, gap * (count - i - 1.5)), Math.min(depth, gap * (count - i + 0.5))],
      place,
    );
    return (
      defs +
      rect(width, height, fill[0]) +
      outlines(rand, shape, { ...params, count: count - 1 }, { length, gap, limit: depth })
        .map((outline, i) => `<path d="${edgeArea(outline, place)}" fill="${fill[i + 1]}"/>`)
        .join("")
    );
  };
