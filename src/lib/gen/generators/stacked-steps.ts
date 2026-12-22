import { drawStacked, stackedControls } from "../shared/layers";
import { defineGenerator } from "../types";

export default defineGenerator({
  id: "stacked-steps",
  name: "Stacked Steps",
  order: 14,
  controls: stackedControls,
  draw: drawStacked("step"),
});
