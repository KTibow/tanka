import { mix } from "../color";
import { num, toPath, type Point } from "../shared/path";
import { defineGenerator } from "../types";

/** Twice the signed area: positive when a, b, c turn clockwise on screen. */
const area = (a: Point, b: Point, c: Point) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export default defineGenerator({
  id: "low-poly-grid",
  name: "Low Poly Grid",
  order: 9,
  controls: {
    mode: {
      type: "choice",
      label: "Color mode",
      group: "color",
      options: [
        { value: "random", label: "Random" },
        { value: "linear", label: "Linear" },
      ],
      default: "random",
      random: true,
    },
    from: { type: "color", label: "First color", role: "from", default: "#1c6e8c" },
    to: { type: "color", label: "Second color", role: "to", default: "#7ce0c3" },
    shading: {
      type: "range",
      label: "Shading",
      group: "color",
      min: 0,
      max: 1,
      step: 0.05,
      default: 0.4,
      random: [0.2, 0.7],
      when: (params) => params.mode == "linear",
    },
    border: {
      type: "range",
      label: "Borders",
      group: "color",
      min: 0,
      max: 40,
      step: 1,
      default: 0,
    },
    borderColor: {
      type: "color",
      label: "Border color",
      role: "bg",
      default: "#0b2239",
      when: (params) => !!params.border,
    },
    resolution: {
      type: "range",
      label: "Resolution",
      min: 1,
      max: 30,
      step: 1,
      default: 8,
      random: [5, 16],
    },
    distortion: {
      type: "range",
      label: "Distortion",
      min: 0,
      max: 100,
      step: 5,
      default: 75,
      random: [40, 100],
    },
  },
  draw: ({ width, height, rand, params }) => {
    const cell = Math.max(width, height) / params.resolution;
    const columns = Math.max(1, Math.round(width / cell));
    const rows = Math.max(1, Math.round(height / cell));
    // Under half a cell, so points can't swap places and triangles can't fold over.
    const jitter = (params.distortion / 100) * 0.45;
    const point = (column: number, row: number): Point => {
      const nudge = (axis: string) => (rand(axis, column, row) - 0.5) * 2 * jitter;
      return [
        (width / columns) * (column + (column % columns ? nudge("x") : 0)),
        (height / rows) * (row + (row % rows ? nudge("y") : 0)),
      ];
    };
    const triangle = (points: [Point, Point, Point], key: number) => {
      const [x, y] = [0, 1].map((axis) => points.reduce((sum, p) => sum + p[axis], 0) / 3);
      const chance = rand("color", key);
      const along = (x / width + y / height) / 2;
      const amount = params.mode == "random" ? chance : along + (chance - 0.5) * params.shading;
      const color = mix(params.from, params.to, Math.min(1, Math.max(0, amount)));
      const [start, ...others] = points;
      const path = toPath(
        start,
        others.map((p): [Point] => [p]),
        true,
      );
      // Neighbours that only touch let the page show through, so each reaches a little further.
      return `<path d="${path}" fill="${color}"${params.border ? "" : ` stroke="${color}"`}/>`;
    };
    let triangles = "";
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const [a, b, c, d] = [
          point(column, row),
          point(column + 1, row),
          point(column + 1, row + 1),
          point(column, row + 1),
        ];
        // Split along the shorter diagonal, unless the corner is bent so far that it runs outside.
        const canAc = area(a, b, c) > 0 && area(a, c, d) > 0;
        const canBd = area(a, b, d) > 0 && area(b, c, d) > 0;
        const useAc = canAc && (!canBd || distance(a, c) < distance(b, d));
        const key = (row * 1000 + column) * 2;
        triangles += useAc
          ? triangle([a, b, c], key) + triangle([a, c, d], key + 1)
          : triangle([a, b, d], key) + triangle([b, c, d], key + 1);
      }
    }
    const stroke = params.border
      ? `stroke="${params.borderColor}" stroke-width="${num(params.border)}"`
      : `stroke-width="1"`;
    return `<g ${stroke} stroke-linejoin="round">${triangles}</g>`;
  },
});
