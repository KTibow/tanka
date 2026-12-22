import { drawStacked, stackedControls } from "../shared/layers";
import { defineGenerator } from "../types";

export default defineGenerator({
  id: "stacked-peaks",
  name: "Stacked Peaks",
  order: 11,
  controls: stackedControls,
  draw: drawStacked("peak"),
});
