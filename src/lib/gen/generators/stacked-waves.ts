import { drawStacked, stackedControls } from "../shared/layers";
import { defineGenerator } from "../types";

export default defineGenerator({
  id: "stacked-waves",
  name: "Stacked Waves",
  order: 7,
  controls: stackedControls,
  draw: drawStacked("wave"),
});
