import { livelyValues, type Rand } from "../random";
import { bounds } from "./blob";
import { spline, toPath, type Point, type Segment } from "./path";

export type Side = "top" | "right" | "bottom" | "left";
export type Shape = "wave" | "peak" | "step";

/**
 * Waves are drawn as if they rose from one side: `along` runs beside it and `out` is the distance
 * from it. `place` turns that into canvas coordinates.
 */
export const sideOf = (side: Side, width: number, height: number) => {
  const upright = side == "top" || side == "bottom";
  const place = ([along, out]: Point): Point =>
    side == "top"
      ? [along, out]
      : side == "bottom"
        ? [along, height - out]
        : side == "left"
          ? [out, along]
          : [width - out, along];
  return { length: upright ? width : height, depth: upright ? height : width, place };
};

/** How far along each point is. Steps need one more edge than they have treads. */
export const spots = (rand: Rand, shape: Shape, complexity: number, length: number) =>
  Array.from({ length: complexity + 1 }, (_, i) => {
    // Uneven spacing keeps a wave from looking like a graph.
    const nudge =
      i && i < complexity ? (rand("spot", i) - 0.5) * (shape == "step" ? 0.35 : 0.5) : 0;
    return ((i + nudge) / complexity) * length;
  });

/** Waves lie flat where they meet the ends, as if mirrored there. */
const smooth = (controls: number[]) => spline(controls, controls[1], controls[controls.length - 2]);

/** Heights for `edge`, chosen so that what it draws spans 0 to 1. */
export const heights = (rand: Rand, shape: Shape, complexity: number, key: string | number) => {
  const values = livelyValues(rand, key, shape == "step" ? complexity : complexity + 1);
  // A wave can crest between two high points, so this measures the curve and not the points.
  const drawn = edge(shape, [...values.keys(), values.length], values);
  const { top: low, bottom: high } = bounds(drawn.start, drawn.segments);
  return values.map((value) => (value - low) / (high - low));
};

/** The outline from one end of the side to the other, in along/out coordinates. */
export const edge = (shape: Shape, along: number[], out: number[]) => {
  if (shape == "wave") {
    const points = smooth(out);
    // Mirroring the spacing too keeps the ends exactly on the ends.
    const last = along.length - 1;
    const spots = spline(along, -along[1], 2 * along[last] - along[last - 1]);
    const point = (i: number): Point => [spots[i].value, points[i].value];
    const segments = points
      .slice(1)
      .map((_, i): Segment => [
        [spots[i].value + spots[i].slope / 3, points[i].value + points[i].slope / 3],
        [
          spots[i + 1].value - spots[i + 1].slope / 3,
          points[i + 1].value - points[i + 1].slope / 3,
        ],
        point(i + 1),
      ]);
    return { start: point(0), segments };
  }
  const start: Point = [along[0], out[0]];
  const segments: Segment[] = [];
  for (let i = 0; i < out.length; i++) {
    if (i) segments.push([[along[i], out[i]]]);
    if (shape == "step") segments.push([[along[i + 1], out[i]]]);
  }
  return { start, segments };
};

type Edge = ReturnType<typeof edge>;
type Place = (point: Point) => Point;
const placed = (segments: Segment[], place: Place) => segments.map((s) => s.map(place) as Segment);

export const edgeLine = ({ start, segments }: Edge, place: Place) =>
  toPath(place(start), placed(segments, place));
/** Everything between the outline and the side it rises from. */
export const edgeArea = ({ start, segments }: Edge, place: Place) => {
  const end = segments.at(-1)!.at(-1)!;
  return toPath(place([start[0], 0]), placed([[start], ...segments, [[end[0], 0]]], place), true);
};
