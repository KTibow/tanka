import { blurredDiscs } from "../shared/blur";
import { num } from "../shared/path";
import { pngUrl } from "../shared/png";
import { defineGenerator } from "../types";

export default defineGenerator({
  id: "blurry-gradient",
  name: "Blurry Gradient",
  order: 3,
  controls: {
    from: { type: "color", label: "First color", role: "from", default: "#1c6e8c" },
    to: { type: "color", label: "Second color", role: "to", default: "#7ce0c3" },
    base: { type: "toggle", label: "Third color as base", group: "color", default: false },
    bg: {
      type: "color",
      label: "Base",
      role: "bg",
      default: "#0b2239",
      when: (params) => !!params.base,
    },
    count: { type: "range", label: "Spots", min: 2, max: 12, step: 1, default: 6, random: [4, 9] },
    size: {
      type: "range",
      label: "Spot size",
      min: 0.3,
      max: 1.5,
      step: 0.05,
      default: 0.85,
      random: [0.6, 1.2],
    },
  },
  draw: ({ width, height, rand, params }) => {
    const radius = Math.hypot(width, height) * 0.39 * params.size;
    const blur = radius * 0.45;
    // Something this blurry has no detail to lose, so a tiny picture of it can be stretched over
    // the canvas. Unlike a blur filter, that looks the same everywhere and is quick to draw.
    const [columns, rows] = [width, height].map((side) => Math.ceil((side / blur) * 5) + 1);
    // The base is under the discs and also the color of every third one. Unless it has its own color
    // that's the first color, as in haikei.
    const { from, to } = params;
    const base = params.base ? params.bg : from;
    const colors = [params.base ? from : to, base, to];
    const turn = rand("turn") * 2 * Math.PI;
    const picture = blurredDiscs({
      width,
      height,
      columns,
      rows,
      background: base,
      discs: Array.from({ length: params.count }, (_, i) => {
        // Around the canvas in golden-angle steps, so no side is left empty.
        const angle = turn + i * 2.39996;
        const out = 0.25 + 0.4 * rand("out", i);
        return {
          center: [width * (0.5 + Math.cos(angle) * out), height * (0.5 + Math.sin(angle) * out)],
          color: colors[i % 3],
        };
      }),
      radius,
      blur,
    });
    // Browsers blend from the middle of one pixel to the next, so the outer ones are centred on the
    // edges and stick out by half.
    const [cellX, cellY] = [width / (columns - 1), height / (rows - 1)];
    return (
      `<image x="${num(-cellX / 2)}" y="${num(-cellY / 2)}" width="${num(width + cellX)}" ` +
      `height="${num(height + cellY)}" preserveAspectRatio="none" href="${pngUrl(columns, picture)}"/>`
    );
  },
});
