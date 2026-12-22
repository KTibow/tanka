import { ramp } from "../color";
import type { Rand } from "../random";
import type { Controls, ParamsOf, Scene } from "../types";
import { backgroundControls, rect, styleControls } from "./parts";
import type { Point } from "./path";

export const scatterControls = (maxCount: number) =>
  ({
    ...styleControls,
    ...backgroundControls,
    from: { type: "color", label: "First color", role: "from", default: "#1c6e8c" },
    to: { type: "color", label: "Second color", role: "to", default: "#7ce0c3" },
    contain: { type: "toggle", label: "Keep inside the canvas", default: false, random: true },
    count: {
      type: "range",
      label: "Count",
      min: 1,
      max: maxCount,
      step: 1,
      default: 8,
      random: [3, 30],
    },
    size: {
      type: "range",
      label: "Size",
      min: 1,
      max: 100,
      step: 1,
      default: 40,
      random: [12, 50],
    },
    variation: {
      type: "range",
      label: "Size variation",
      min: 0,
      max: 1,
      step: 0.05,
      default: 0.6,
      random: [0.2, 0.95],
    },
  }) as const satisfies Controls;

type ScatterParams = ParamsOf<ReturnType<typeof scatterControls>>;
export type Spot = {
  /** Place in the order things were added, for looking up more randomness. */
  index: number;
  center: Point;
  /** Nothing may be drawn further from `center` than this, strokes included. */
  radius: number;
  color: string;
};

/**
 * Spread `count` circles that never overlap. Each new centre is the loneliest of a few candidates,
 * whatever the size, so changing the size or the count moves nothing that is already there.
 */
const spread = (rand: Rand, count: number, width: number, height: number) => {
  const centers: Point[] = [];
  for (let i = 0; i < count; i++) {
    let best: Point = [0, 0];
    let loneliest = -1;
    for (let candidate = 0; candidate < 10; candidate++) {
      const [x, y] = [rand("x", i, candidate), rand("y", i, candidate)];
      let nearest = Infinity;
      for (const [cx, cy] of centers)
        nearest = Math.min(nearest, ((cx - x) * width) ** 2 + ((cy - y) * height) ** 2);
      if (nearest <= loneliest) continue;
      loneliest = nearest;
      best = [x, y];
      if (!i) break;
    }
    centers.push(best);
  }
  return centers;
};

const scatter = (rand: Rand, width: number, height: number, params: ScatterParams): Spot[] => {
  const { count, size, variation, contain } = params;
  const colors = ramp(params.from, params.to, 5);
  const largest = (Math.min(width, height) / 2) * (size / 100);
  const wanted = spread(rand, count, width, height).map(([x, y], index) => {
    // The first one is always full size, so the size slider does what it says.
    const radius = largest * (1 - (index ? rand("size", index) : 0) * variation * 0.9);
    const inset = contain ? radius : 0;
    const center: Point = [inset + x * (width - 2 * inset), inset + y * (height - 2 * inset)];
    const color = colors[Math.floor(rand("color", index) * colors.length)];
    return { index, center, radius, color };
  });
  // Where two would touch, they share the distance between them by size.
  return wanted.map((spot) => {
    let { radius } = spot;
    for (const other of wanted) {
      if (other == spot) continue;
      const gap = Math.hypot(spot.center[0] - other.center[0], spot.center[1] - other.center[1]);
      radius = Math.min(radius, (gap * 0.96 * spot.radius) / (spot.radius + other.radius));
    }
    return { ...spot, radius };
  });
};

/**
 * Draws one thing per spot. `drawOne` gets the radius its outline has to stay within and the
 * attributes to paint it with.
 */
export const drawScatter = <P extends ScatterParams>(
  { width, height, rand, params }: Scene<P>,
  drawOne: (spot: Spot, stroke: number) => string,
) =>
  (params.background ? rect(width, height, params.bg) : "") +
  scatter(rand, width, height, params)
    .map((spot) => {
      // A stroke is centred on its line, so the line moves in to keep the whole stroke inside.
      const stroke = params.style == "outline" ? Math.min(params.stroke, spot.radius) : 0;
      return drawOne({ ...spot, radius: spot.radius - stroke / 2 }, stroke);
    })
    .join("");
