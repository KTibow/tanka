import { drawLayered, layeredControls } from "../shared/layers";
import { defineGenerator } from "../types";

export default defineGenerator({
  id: "layered-peaks",
  name: "Layered Peaks",
  order: 10,
  controls: layeredControls,
  draw: drawLayered("peak"),
});
