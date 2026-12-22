import { drawLayered, layeredControls } from "../shared/layers";
import { defineGenerator } from "../types";

export default defineGenerator({
  id: "layered-steps",
  name: "Layered Steps",
  order: 13,
  controls: layeredControls,
  draw: drawLayered("step"),
});
