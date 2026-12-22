import { edge, edgeArea, edgeLine, heights, sideOf, spots } from "../shared/edge";
import { backgroundControls, paint, rect, sides, styleControls } from "../shared/parts";
import { defineGenerator } from "../types";

export default defineGenerator({
  id: "wave",
  name: "Wave",
  order: 2,
  controls: {
    ...styleControls,
    shape: {
      type: "choice",
      label: "Curve",
      group: "layout",
      options: [
        { value: "wave", label: "Wave" },
        { value: "peak", label: "Peak" },
        { value: "step", label: "Step" },
      ],
      default: "wave",
    },
    side: { ...sides, default: "bottom", random: true },
    ...backgroundControls,
    fill: { type: "color", label: "Wave", role: "to", default: "#7ce0c3" },
    balance: {
      type: "range",
      label: "Balance",
      min: 0.05,
      max: 1,
      step: 0.05,
      default: 0.25,
      random: [0.15, 0.5],
    },
    complexity: {
      type: "range",
      label: "Complexity",
      min: 2,
      max: 32,
      step: 1,
      default: 7,
      random: [3, 12],
    },
    contrast: {
      type: "range",
      label: "Contrast",
      min: 0,
      max: 1,
      step: 0.05,
      default: 0.35,
      random: [0.2, 0.7],
    },
  },
  draw: ({ width, height, rand, params }) => {
    const { length, depth, place } = sideOf(params.side, width, height);
    const { shape, complexity, balance } = params;
    const swing = Math.min(balance, 1 - balance) * params.contrast;
    const out = heights(rand, shape, complexity, 0).map(
      (height) => depth * (balance + (height - 0.5) * 2 * swing),
    );
    const line = edge(shape, spots(complexity, length), out);
    const path = params.style == "solid" ? edgeArea(line, place) : edgeLine(line, place);
    return (
      (params.background ? rect(width, height, params.bg) : "") +
      `<path d="${path}" ${paint(params.style, params.fill, params.stroke)}/>`
    );
  },
});
