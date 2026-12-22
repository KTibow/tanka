import type { Rand } from "../random";
import { onCurve, toPath, type Point, type Segment } from "./path";

/** A curve around `center` through points that are `turn` radians apart. */
export const polarCurve = (
  [cx, cy]: Point,
  first: number,
  turn: number,
  points: { value: number; slope: number }[],
  closed: boolean,
) => {
  // The handle length that makes a true circle when the distance never changes.
  const handle = (4 / 3) * Math.tan(turn / 4);
  const at = (i: number) => {
    const { value, slope } = points[i % points.length];
    const [cos, sin] = [Math.cos(first + i * turn), Math.sin(first + i * turn)];
    return {
      point: [cx + value * cos, cy + value * sin] as Point,
      x: ((slope / turn) * cos - value * sin) * handle,
      y: ((slope / turn) * sin + value * cos) * handle,
    };
  };
  const segments: Segment[] = [];
  for (let i = 0; i < points.length - (closed ? 0 : 1); i++) {
    const [a, b] = [at(i), at(i + 1)];
    segments.push([
      [a.point[0] + a.x, a.point[1] + a.y],
      [b.point[0] - b.x, b.point[1] - b.y],
      b.point,
    ]);
  }
  return { start: at(0).point, segments };
};

/**
 * Directions for the smoothest closed curve through `points`, which are spread evenly around 0,0.
 * Each depends on both of its neighbours, and going around a few times settles them all.
 */
const directions = (points: Point[]) => {
  const n = points.length;
  let found = points.map((): Point => [0, 0]);
  for (let round = 0; round < 24; round++)
    found = found.map((_, i) => {
      const [before, after] = [(i + n - 1) % n, (i + 1) % n];
      const along = (axis: 0 | 1) =>
        (3 * (points[after][axis] - points[before][axis]) -
          found[before][axis] -
          found[after][axis]) /
        4;
      return [along(0), along(1)];
    });
  // With few points that is flatter than an arc. This makes a circle when they are equally far out.
  const turn = (2 * Math.PI) / n;
  const rounder = (4 * Math.tan(turn / 4) * (2 + Math.cos(turn))) / (3 * Math.sin(turn));
  return found.map(([x, y]): Point => [x * rounder, y * rounder]);
};

/**
 * A closed shape from `complexity` points around a center. It reaches `radius` at its furthest and
 * never beyond. Contrast 0 is a circle and 1 has dents most of the way in.
 */
export const blob = (
  rand: Rand,
  key: string | number,
  { radius, complexity: n, contrast }: { radius: number; complexity: number; contrast: number },
  [cx, cy]: Point = [0, 0],
) => {
  const first = rand("turn", key) * 2 * Math.PI;
  // One point stays out and one goes in, so contrast always shows.
  const out = Math.floor(rand("out", key) * n);
  const inside = (out + 1 + Math.floor(rand("in", key) * (n - 1))) % n;
  const corners = Array.from({ length: n }, (_, i): Point => {
    const dent = i == out ? 0 : i == inside ? 1 : rand("dent", key, i);
    const distance = 1 - contrast * 0.95 * dent;
    const angle = first + (i / n) * 2 * Math.PI;
    return [distance * Math.cos(angle), distance * Math.sin(angle)];
  });
  // Pulling each a little towards its neighbours keeps lobes round instead of pointed.
  const points = corners.map((corner, i): Point => {
    const [before, after] = [corners[(i + n - 1) % n], corners[(i + 1) % n]];
    const pull = (axis: 0 | 1) => corner[axis] * 0.74 + (before[axis] + after[axis]) * 0.13;
    return [pull(0), pull(1)];
  });
  const along = directions(points);
  const segments = points.map((from, i): [Point, Point, Point] => {
    const next = (i + 1) % n;
    const [to, a, b] = [points[next], along[i], along[next]];
    return [[from[0] + a[0] / 3, from[1] + a[1] / 3], [to[0] - b[0] / 3, to[1] - b[1] / 3], to];
  });

  // The curve swings a little past its points, so measure it and fit it to size.
  let reach = 0;
  segments.forEach((segment, i) => {
    for (let t = 0.05; t < 1.02; t += 0.05)
      reach = Math.max(reach, Math.hypot(...onCurve(points[i], segment, t)));
  });
  const scale = (radius / reach) * 0.998;
  const place = ([x, y]: Point): Point => [cx + x * scale, cy + y * scale];
  return {
    start: place(points[0]),
    segments: segments.map((s): Segment => [place(s[0]), place(s[1]), place(s[2])]),
  };
};

export const blobPath = (...args: Parameters<typeof blob>) => {
  const { start, segments } = blob(...args);
  return toPath(start, segments, true);
};

/** The exact box around a run of curves. */
export const bounds = (start: Point, segments: Segment[]) => {
  const box = { left: start[0], right: start[0], top: start[1], bottom: start[1] };
  const add = ([x, y]: Point) => {
    box.left = Math.min(box.left, x);
    box.right = Math.max(box.right, x);
    box.top = Math.min(box.top, y);
    box.bottom = Math.max(box.bottom, y);
  };
  let from = start;
  for (const segment of segments) {
    if (segment.length == 3) {
      const curve = [from, ...segment];
      const point = (t: number) => onCurve(from, segment, t);
      for (const axis of [0, 1]) {
        const [p0, p1, p2, p3] = curve.map((p) => p[axis]);
        const a = -p0 + 3 * p1 - 3 * p2 + p3;
        const b = 2 * (p0 - 2 * p1 + p2);
        const c = p1 - p0;
        const roots =
          Math.abs(a) < 1e-9
            ? [-c / b]
            : [1, -1].map((sign) => (-b + sign * Math.sqrt(b * b - 4 * a * c)) / (2 * a));
        for (const t of roots) if (t > 0 && t < 1) add(point(t));
      }
    }
    from = segment[segment.length - 1]!;
    add(from);
  }
  return box;
};
