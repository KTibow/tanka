import { ramp } from "../color";
import { polarCurve } from "../shared/blob";
import { backgroundControls, rect } from "../shared/parts";
import { num, spline, toPath, type Point } from "../shared/path";
import { defineGenerator } from "../types";

export default defineGenerator({
  id: "blob-scene",
  name: "Blob Scene",
  order: 5,
  controls: {
    corners: {
      type: "choice",
      label: "Position",
      group: "layout",
      options: [
        {
          value: "rising",
          label: "Top right and bottom left",
          path: "M1-1H-.1A1.1 1.1 0 0 0 1 .1ZM-1 1H.1A1.1 1.1 0 0 0-1-.1Z",
        },
        {
          value: "falling",
          label: "Top left and bottom right",
          path: "M-1-1H.1A1.1 1.1 0 0 1-1 .1ZM1 1H-.1A1.1 1.1 0 0 1 1-.1Z",
        },
      ],
      default: "rising",
      random: true,
    },
    ...backgroundControls,
    from: { type: "color", label: "Outer color", role: "from", default: "#1c6e8c" },
    to: { type: "color", label: "Inner color", role: "to", default: "#7ce0c3" },
    soft: {
      type: "toggle",
      label: "Soft color transition",
      group: "color",
      default: false,
      when: (params) => params.steps != 1,
    },
    steps: {
      type: "range",
      label: "Color steps",
      min: 1,
      max: 8,
      step: 1,
      default: 4,
      random: [2, 6],
    },
    fixed: { type: "toggle", label: "Fixed ends", default: true, random: true },
    complexity: {
      type: "range",
      label: "Complexity",
      min: 2,
      max: 12,
      step: 1,
      default: 4,
      random: [3, 7],
    },
    contrast: {
      type: "range",
      label: "Contrast",
      min: 0,
      max: 1,
      step: 0.05,
      default: 0.6,
      random: [0.4, 1],
    },
    gap: {
      type: "range",
      label: "Gap",
      min: 0,
      max: 0.9,
      step: 0.05,
      default: 0.15,
      random: [0, 0.4],
    },
  },
  draw: ({ width, height, id, rand, params }) => {
    const { steps, complexity, contrast, fixed } = params;
    // With no gap the two blobs meet in the middle.
    const reach = Math.min(Math.hypot(width, height) / 2, Math.min(width, height));
    const radius = reach * (1 - params.gap);
    const colors = ramp(params.from, params.to, steps);
    const corners: { center: Point; from: number }[] =
      params.corners == "rising"
        ? [
            { center: [width, 0], from: 90 },
            { center: [0, height], from: 270 },
          ]
        : [
            { center: [0, 0], from: 0 },
            { center: [width, height], from: 180 },
          ];
    // Soft rings start in their own color and reach the next one's where that begins.
    const soft = params.soft && steps > 1;
    const stops = ramp(params.from, params.to, steps + 1);
    const gradients = corners.map(({ center: [cx, cy] }, corner) =>
      colors.map((_, step) => {
        const rings = steps - step;
        return (
          `<radialGradient id="${id}-${corner}-${step}" gradientUnits="userSpaceOnUse" ` +
          `cx="${num(cx)}" cy="${num(cy)}" r="${num((radius * rings) / steps)}">` +
          `<stop offset="${+(1 - 1 / rings).toFixed(3)}" stop-color="${stops[step + 1]}"/>` +
          `<stop offset="1" stop-color="${stops[step]}"/></radialGradient>`
        );
      }),
    );
    const defs = soft ? `<defs>${gradients.flat().join("")}</defs>` : "";
    const quarters = corners.map(({ center, from }, corner) => {
      let outside: number[] | undefined;
      return colors
        .map((color, step) => {
          const size = radius * ((steps - step) / steps);
          const controls = Array.from({ length: complexity + 1 }, (_, i) => {
            const isEnd = !i || i == complexity;
            // Rings mostly follow each other, with a little of their own.
            const own = rand("dent", corner, i) * 0.7 + rand("dent", corner, step, i) * 0.3;
            const dent = fixed && isEnd ? 0 : own;
            const wanted = size - dent * contrast * size * 0.75;
            // Leave some of the ring outside showing.
            return Math.max(
              0,
              outside ? Math.min(wanted, outside[i] - (radius / steps) * 0.25) : wanted,
            );
          });
          outside = controls;
          const last = controls.length - 1;
          const [next, previous] = [controls[1], controls[last - 1]];
          const points = fixed
            ? spline(controls, 2 * controls[0] - next, 2 * controls[last] - previous)
            : spline(controls, next, previous);
          const quarter = Math.PI / 2;
          const curve = polarCurve(
            center,
            (from * Math.PI) / 180,
            quarter / complexity,
            points,
            false,
          );
          const path = toPath(center, [[curve.start], ...curve.segments], true);
          return `<path d="${path}" fill="${soft ? `url(#${id}-${corner}-${step})` : color}"/>`;
        })
        .join("");
    });
    return defs + (params.background ? rect(width, height, params.bg) : "") + quarters.join("");
  },
});
