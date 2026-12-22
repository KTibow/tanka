# Adding a generator

Add one file to `src/lib/gen/generators/`. It shows up in the gallery, gets its settings panel and is covered by the tests (add its id to the list in `tests/generators.test.ts`).

```ts
import { defineGenerator } from "../types";

export default defineGenerator({
  id: "dot",
  name: "Dot",
  order: 16,
  controls: {
    fill: { type: "color", label: "Dot", role: "to", default: "#7ce0c3" },
    size: {
      type: "range",
      label: "Size",
      min: 1,
      max: 100,
      step: 1,
      default: 50,
      random: [20, 80],
    },
  },
  draw: ({ width, height, rand, params }) =>
    `<circle cx="${rand("x") * width}" cy="${rand("y") * height}" r="${params.size}" fill="${params.fill}"/>`,
});
```

- `rand("x")` always gives the same number for the same seed and name. Name what each number is for, so moving a slider bends the design instead of rolling a new one.
- `random` is the range "Surprise me" picks from.
- Colours take a role (`bg`, `from` or `to`), so palettes carry over between generators.
- Control names can't be `generator`, `seed`, `canvas`, `bg`, `from` or `to` unless they are that colour, because links use those.
- A design that is one small `<image>` and no shapes (Blurry Gradient) is exported as that picture: the SVG buttons go away and Copy CSS puts the picture itself in the background.
