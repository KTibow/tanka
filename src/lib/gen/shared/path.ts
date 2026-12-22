export type Point = [x: number, y: number];
/** One path step: a single point is a line, three are a curve. */
export type Segment = [Point] | [Point, Point, Point];

export const num = (n: number) => String(Math.round(n * 10) / 10 || 0);
const pair = ([x, y]: Point) => num(x) + " " + num(y);

export const toPath = (start: Point, segments: Segment[], close = false) =>
  "M" +
  pair(start) +
  segments.map((s) => (s.length == 1 ? "L" : "C") + s.map(pair).join(" ")).join("") +
  (close ? "Z" : "");

/**
 * Where a cubic B-spline passes each of its control values, and how steeply. It has no corners or
 * sudden bends, and never leaves the range of its control values. If every control value of one
 * spline is below another's, so is the whole curve. `before` and `after` stand in for the missing
 * neighbours at the ends.
 */
export const spline = (controls: number[], before: number, after: number) =>
  controls.map((control, i) => {
    const previous = i ? controls[i - 1] : before;
    const next = i < controls.length - 1 ? controls[i + 1] : after;
    return { value: (previous + 4 * control + next) / 6, slope: (next - previous) / 2 };
  });

/** A point on a cubic curve. */
export const onCurve = (from: Point, [a, b, to]: [Point, Point, Point], t: number): Point => {
  const at = (axis: 0 | 1) =>
    (1 - t) ** 3 * from[axis] +
    3 * (1 - t) ** 2 * t * a[axis] +
    3 * (1 - t) * t ** 2 * b[axis] +
    t ** 3 * to[axis];
  return [at(0), at(1)];
};
