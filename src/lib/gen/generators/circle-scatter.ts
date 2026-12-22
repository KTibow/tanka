import { paint } from "../shared/parts";
import { num } from "../shared/path";
import { drawScatter, scatterControls } from "../shared/scatter";
import { defineGenerator } from "../types";

export default defineGenerator({
  id: "circle-scatter",
  name: "Circle Scatter",
  order: 4,
  controls: scatterControls(200),
  draw: (scene) =>
    drawScatter(
      scene,
      ({ center: [x, y], radius, color }, stroke) =>
        `<circle cx="${num(x)}" cy="${num(y)}" r="${num(radius)}" ${paint(scene.params.style, color, stroke)}/>`,
    ),
});
