import { drawLayered, layeredControls } from "../shared/layers";
import { defineGenerator } from "../types";

export default defineGenerator({
  id: "layered-waves",
  name: "Layered Waves",
  order: 6,
  controls: layeredControls,
  draw: drawLayered("wave"),
});
