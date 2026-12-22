import { ramp } from "../color";
import { rect } from "../shared/parts";
import { num } from "../shared/path";
import { defineGenerator } from "../types";

// A bell curve in stops. A radial gradient draws the same everywhere and scales freely, where an
// SVG blur is slow, and cut off by some editors.
const bell = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].map(
  (offset) => [offset, offset == 1 ? 0 : Math.exp(-4 * offset ** 2)] as const,
);

export default defineGenerator({
  id: "blurry-gradient",
  name: "Blurry Gradient",
  order: 3,
  controls: {
    bg: { type: "color", label: "Base", role: "bg", default: "#0b2239" },
    from: { type: "color", label: "First color", role: "from", default: "#1c6e8c" },
    to: { type: "color", label: "Second color", role: "to", default: "#7ce0c3" },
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
  draw: ({ width, height, id, rand, params }) => {
    const { count } = params;
    const colors = ramp(params.from, params.to, 3);
    const reach = ((width + height) / 2) * params.size;
    const turn = rand("turn") * 2 * Math.PI;
    let defs = "";
    let spots = "";
    for (let i = 0; i < count; i++) {
      // Around the canvas in golden-angle steps, so no side is left empty.
      const angle = turn + i * 2.39996;
      const out = 0.25 + 0.4 * rand("out", i);
      const cx = width * (0.5 + Math.cos(angle) * out);
      const cy = height * (0.5 + Math.sin(angle) * out);
      const r = reach * (0.6 + 0.5 * rand("size", i));
      const color = colors[(i * 2) % 3];
      defs +=
        `<radialGradient id="${id}-${i}" gradientUnits="userSpaceOnUse" cx="${num(cx)}" cy="${num(cy)}" r="${num(r)}">` +
        bell
          .map(
            ([offset, opacity]) =>
              `<stop offset="${offset}" stop-color="${color}" stop-opacity="${+opacity.toFixed(3)}"/>`,
          )
          .join("") +
        `</radialGradient>`;
      spots += rect(width, height, `url(#${id}-${i})`);
    }
    return `<defs>${defs}</defs>` + rect(width, height, params.bg) + spots;
  },
});
