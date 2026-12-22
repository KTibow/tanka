import { blobPath } from "../shared/blob";
import { paint } from "../shared/parts";
import { drawScatter, scatterControls } from "../shared/scatter";
import { defineGenerator } from "../types";

const { count, ...rest } = scatterControls(100);

export default defineGenerator({
  id: "blob-scatter",
  name: "Blob Scatter",
  order: 8,
  controls: {
    ...rest,
    count: { ...count, default: 16, random: [6, 40] },
    size: { ...rest.size, default: 30, random: [16, 45] },
    complexity: {
      type: "range",
      label: "Complexity",
      min: 3,
      max: 9,
      step: 1,
      default: 6,
      random: [4, 8],
    },
    contrast: {
      type: "range",
      label: "Contrast",
      min: 0,
      max: 1,
      step: 0.05,
      default: 0.4,
      random: [0.25, 0.6],
    },
  },
  draw: (scene) =>
    drawScatter(scene, ({ index, center, radius, color }, stroke) => {
      const path = blobPath(scene.rand, index, { ...scene.params, radius }, center);
      return `<path d="${path}" ${paint(scene.params.style, color, stroke)}/>`;
    }),
});
