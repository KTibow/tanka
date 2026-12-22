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
      random: [1, 6],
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
      default: 0.4,
      random: [0.2, 0.8],
    },
    gap: {
      type: "range",
      label: "Gap",
      min: 0,
      max: 0.9,
      step: 0.05,
      default: 0.1,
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
    const quarters = corners.map(({ center, from }, corner) =>
      colors.map((color, step) => {
        const size = radius * ((steps - step) / steps);
        const controls = Array.from({ length: complexity + 1 }, (_, i) => {
          const isEnd = !i || i == complexity;
          const dent = fixed && isEnd ? 0 : rand("dent", corner, i);
          return size * (1 - dent * contrast * 0.75);
        });
        const last = controls.length - 1;
        const [next, previous] = [controls[1], controls[last - 1]];
        const points = fixed
          ? spline(controls, 2 * controls[0] - next, 2 * controls[last] - previous)
          : spline(controls, next, previous);
        const curve = polarCurve(
          center,
          (from * Math.PI) / 180,
          Math.PI / 2 / complexity,
          points,
          false,
        );
        const path = toPath(center, [[curve.start], ...curve.segments], true);
        return `<path d="${path}" fill="${soft ? `url(#${id}-${corner}-${step})` : color}"/>`;
      }),
    );
    return (
      defs + (params.background ? rect(width, height, params.bg) : "") + quarters.flat().join("")
    );
  },
});
