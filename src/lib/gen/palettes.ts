import type { Rand } from "./random";
import { fromLch } from "./color";

/** `from` sits next to the background and `to` is the far end of a blend. */
export type Palette = { name: string; bg: string; from: string; to: string };

export const palettes: Palette[] = [
  { name: "Harbour", bg: "#0b2239", from: "#1c6e8c", to: "#7ce0c3" },
  { name: "Ember", bg: "#2a0f1f", from: "#b3263b", to: "#ffb454" },
  { name: "Orchid", bg: "#1b1140", from: "#6b3fd4", to: "#ff8fc7" },
  { name: "Meadow", bg: "#10261c", from: "#2f7d4f", to: "#d5ea7a" },
  { name: "Dusk", bg: "#1c1b3a", from: "#5b4b9a", to: "#ff9e7a" },
  { name: "Signal", bg: "#101418", from: "#ff4f2e", to: "#ffd23f" },
  { name: "Lagoon", bg: "#e6f7f4", from: "#8fdccb", to: "#0f7c86" },
  { name: "Sorbet", bg: "#fff1e6", from: "#ffc2a1", to: "#ef5d78" },
  { name: "Lilac", bg: "#f5f0ff", from: "#cdb7ff", to: "#5b45c9" },
  { name: "Citrus", bg: "#fffbe0", from: "#ffe066", to: "#f08a24" },
  { name: "Mist", bg: "#eef2f6", from: "#b9c9d9", to: "#34506b" },
  { name: "Clay", bg: "#f7efe6", from: "#e3b899", to: "#8c4a32" },
];

/** 1 for yellows, which turn to mud when they are dark, down to 0 for hues far from them. */
const sunny = (hue: number) => Math.max(0, Math.cos(((hue - 95) * Math.PI) / 180)) ** 2;

/** A new palette that hangs together: two related hues on a very dark or very light ground. */
export const randomPalette = (rand: Rand): Palette => {
  const hue = rand("hue") * 360;
  const turn = (rand("turn") < 0.5 ? -1 : 1) * (25 + rand("spread") * 55);
  const dark = rand("dark") < 0.55;
  return dark
    ? {
        name: "Random",
        bg: fromLch(0.2 + rand("bg") * 0.07, 0.045, hue - turn * 0.2),
        from: fromLch(0.5 + rand("from") * 0.08 + sunny(hue) * 0.12, 0.15, hue),
        to: fromLch(0.8 + rand("to") * 0.08, 0.13, hue + turn),
      }
    : {
        name: "Random",
        bg: fromLch(0.965, 0.018, hue),
        from: fromLch(0.84 + rand("from") * 0.04, 0.085, hue),
        to: fromLch(0.48 + rand("to") * 0.1 + sunny(hue + turn) * 0.16, 0.15, hue + turn),
      };
};
