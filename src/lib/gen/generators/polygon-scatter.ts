import { paint } from "../shared/parts";
import { toPath, type Point, type Segment } from "../shared/path";
import { drawScatter, scatterControls } from "../shared/scatter";
import { defineGenerator } from "../types";

const { count, ...rest } = scatterControls(100);

export default defineGenerator({
  id: "polygon-scatter",
  name: "Polygon Scatter",
  order: 12,
  controls: {
    ...rest,
    count,
    size: { ...rest.size, default: 24, random: [12, 38] },
    edges: { type: "range", label: "Edges", min: 3, max: 14, step: 1, default: 6, random: [3, 8] },
    rotate: { type: "toggle", label: "Random rotation", default: true },
  },
  draw: (scene) =>
    drawScatter(scene, ({ index, center: [cx, cy], radius, color }, stroke) => {
      const { edges, rotate, style } = scene.params;
      const turn = rotate ? scene.rand("rotate", index) * 2 * Math.PI : -Math.PI / 2;
      // An outline's corners reach past its line by more than half the stroke.
      const reach = radius + stroke / 2 - stroke / 2 / Math.cos(Math.PI / edges);
      const [start, ...others] = Array.from({ length: edges }, (_, i): Point => {
        const angle = turn + (i / edges) * 2 * Math.PI;
        return [cx + reach * Math.cos(angle), cy + reach * Math.sin(angle)];
      });
      const path = toPath(
        start,
        others.map((point): Segment => [point]),
        true,
      );
      return `<path d="${path}" ${paint(style, color, stroke)}/>`;
    }),
});
