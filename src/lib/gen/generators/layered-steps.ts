import { drawLayered, layeredControls } from "../shared/layers";
import { defineGenerator } from "../types";

const { balance, count, ...rest } = layeredControls;

export default defineGenerator({
  id: "layered-steps",
  name: "Layered Steps",
  order: 13,
  controls: { ...rest, balance: { ...balance, default: 0.5 }, count: { ...count, default: 3 } },
  draw: (scene) => drawLayered("step")(scene),
});
