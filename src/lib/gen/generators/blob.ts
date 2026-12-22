import { blob, bounds } from "../shared/blob";
import { backgroundControls, paint, rect, styleControls } from "../shared/parts";
import { toPath, type Point } from "../shared/path";
import { defineGenerator } from "../types";

export default defineGenerator({
  id: "blob",
  name: "Blob",
  order: 1,
  controls: {
    ...styleControls,
    position: {
      type: "choice",
      label: "Position",
      group: "layout",
      options: [
        { value: "top-left", label: "Top left" },
        { value: "top", label: "Top" },
        { value: "top-right", label: "Top right" },
        { value: "left", label: "Left" },
        { value: "center", label: "Center" },
        { value: "right", label: "Right" },
        { value: "bottom-left", label: "Bottom left" },
        { value: "bottom", label: "Bottom" },
        { value: "bottom-right", label: "Bottom right" },
      ],
      default: "center",
    },
    ...backgroundControls,
    fill: { type: "color", label: "Blob", role: "to", default: "#7ce0c3" },
    complexity: {
      type: "range",
      label: "Complexity",
      min: 3,
      max: 12,
      step: 1,
      default: 8,
      random: [4, 10],
    },
    contrast: {
      type: "range",
      label: "Contrast",
      min: 0,
      max: 1,
      step: 0.05,
      default: 0.5,
      random: [0.3, 0.8],
    },
    size: {
      type: "range",
      label: "Size",
      min: 0.25,
      max: 4,
      step: 0.05,
      default: 0.85,
      random: [0.6, 1.1],
    },
  },
  draw: ({ width, height, rand, params }) => {
    const radius = (params.size * Math.min(width, height)) / 2;
    const { start, segments } = blob(rand, 0, { ...params, radius });
    // Center what was drawn, not the point it grew from.
    const box = bounds(start, segments);
    const { position } = params;
    const across = position.endsWith("left") ? 0 : position.endsWith("right") ? 1 : 0.5;
    const down = position.startsWith("top") ? 0 : position.startsWith("bottom") ? 1 : 0.5;
    const x = width * across - (box.left + box.right) / 2;
    const y = height * down - (box.top + box.bottom) / 2;
    const move = ([px, py]: Point): Point => [px + x, py + y];
    const path = toPath(
      move(start),
      segments.map((s) => s.map(move) as typeof s),
      true,
    );
    return (
      (params.background ? rect(width, height, params.bg) : "") +
      `<path d="${path}" ${paint(params.style, params.fill, params.stroke)}/>`
    );
  },
});
