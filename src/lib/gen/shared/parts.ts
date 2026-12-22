import type { Controls } from "../types";
import { num } from "./path";

export const rect = (width: number, height: number, fill: string) =>
  `<rect width="${width}" height="${height}" fill="${fill}"/>`;

/** `fill` for a solid shape, or an unfilled outline. */
export const paint = (style: "solid" | "outline", color: string, stroke: number) =>
  style == "solid"
    ? `fill="${color}"`
    : `fill="none" stroke="${color}" stroke-width="${num(stroke)}"`;

/** The outline of a canvas, for the icons. */
const frame = "M-1-1H1V1H-1ZM-.85-.85V.85H.85V-.85Z";

export const sides = {
  type: "choice",
  label: "Direction",
  group: "layout",
  options: [
    { value: "left", label: "From the left", path: frame + "M-1-1H-.1V1H-1Z" },
    { value: "bottom", label: "From the bottom", path: frame + "M-1 .1H1V1H-1Z" },
    { value: "top", label: "From the top", path: frame + "M-1-1H1V-.1H-1Z" },
    { value: "right", label: "From the right", path: frame + "M.1-1H1V1H.1Z" },
  ],
} as const;

/** Solid or outline, with a stroke width that only shows for outlines. */
export const styleControls = {
  style: {
    type: "choice",
    label: "Style",
    group: "layout",
    options: [
      { value: "solid", label: "Solid" },
      { value: "outline", label: "Outline" },
    ],
    default: "solid",
    random: true,
  },
  stroke: {
    type: "range",
    label: "Stroke width",
    group: "layout",
    min: 1,
    max: 99,
    step: 1,
    default: 12,
    random: [6, 30],
    when: (params) => params.style == "outline",
  },
} as const satisfies Controls;

export const backgroundControls = {
  background: { type: "toggle", label: "Show background", group: "color", default: true },
  bg: {
    type: "color",
    label: "Background",
    role: "bg",
    default: "#0b2239",
    when: (params) => !!params.background,
  },
} as const satisfies Controls;
