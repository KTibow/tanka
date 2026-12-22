import { crc32, inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { mix, parseHex, ramp } from "#lib/gen/color.ts";
import { defaultsOf, findGenerator, render } from "#lib/gen/index.ts";
import { createRand } from "#lib/gen/random.ts";
import { blob } from "#lib/gen/shared/blob.ts";
import { blurredDiscs } from "#lib/gen/shared/blur.ts";
import { edge, edgeLine, heights, spots } from "#lib/gen/shared/edge.ts";
import { onCurve, type Point } from "#lib/gen/shared/path.ts";
import { pngUrl } from "#lib/gen/shared/png.ts";
import type { Params } from "#lib/gen/types.ts";

const draw = (id: string, params: Params, seed: string, width = 900, height = 600) => {
  const generator = findGenerator(id)!;
  return render({
    generator,
    seed,
    width,
    height,
    params: { ...defaultsOf(generator), ...params },
  });
};
const seeds = Array.from({ length: 40 }, (_, i) => "seed" + i);
/** The points a path visits, following its curves closely. */
const trace = (d: string) => {
  const points: Point[] = [];
  let from: Point = [0, 0];
  for (const [, command, text] of d.matchAll(/([MLC])([^MLCZ]*)/g)) {
    const n = [...text.matchAll(/-?[\d.]+/g)].map(([x]) => +x);
    const pairs = Array.from({ length: n.length / 2 }, (_, i): Point => [n[i * 2], n[i * 2 + 1]]);
    if (command == "C")
      for (let t = 0.05; t < 1.01; t += 0.05)
        points.push(onCurve(from, pairs as [Point, Point, Point], t));
    else points.push(...pairs);
    from = pairs[pairs.length - 1];
  }
  return points;
};
const paths = (svg: string) => [...svg.matchAll(/<path d="([^"]*)"/g)].map((m) => trace(m[1]));

describe("blob", () => {
  it("never reaches past its radius, and gets there", () => {
    for (const seed of seeds)
      for (const complexity of [3, 7, 12])
        for (const contrast of [0, 0.5, 1]) {
          const { start, segments } = blob(createRand(seed), 0, {
            radius: 100,
            complexity,
            contrast,
          });
          let reach = 0;
          let from = start;
          for (const segment of segments) {
            for (let t = 0; t <= 1; t += 0.02)
              reach = Math.max(
                reach,
                Math.hypot(...onCurve(from, segment as [Point, Point, Point], t)),
              );
            from = segment[2]!;
          }
          expect(reach).toBeLessThanOrEqual(100);
          expect(reach).toBeGreaterThan(99);
        }
  });

  it("is a circle without contrast", () => {
    for (const complexity of [3, 4, 12]) {
      const { start, segments } = blob(createRand("a"), 0, {
        radius: 100,
        complexity,
        contrast: 0,
      });
      let from = start;
      for (const segment of segments) {
        const middle = Math.hypot(...onCurve(from, segment as [Point, Point, Point], 0.5));
        expect(Math.abs(middle - 100)).toBeLessThan(1);
        from = segment[2]!;
      }
    }
  });

  it("fits the canvas up to size 1 in the center", () => {
    for (const seed of seeds)
      for (const [x, y] of paths(draw("blob", { size: 1, contrast: 1 }, seed)).flat()) {
        expect(y).toBeGreaterThanOrEqual(-0.1);
        expect(y).toBeLessThanOrEqual(600.1);
        expect(x).toBeGreaterThanOrEqual(-0.1);
        expect(x).toBeLessThanOrEqual(900.1);
      }
  });
});

const circles = (svg: string) =>
  [...svg.matchAll(/<circle cx="([^"]*)" cy="([^"]*)" r="([^"]*)"/g)].map(([, x, y, r]) => ({
    x: +x,
    y: +y,
    r: +r,
  }));
describe("scatter", () => {
  it("draws as many as it says, none touching another", () => {
    for (const seed of seeds) {
      const all = circles(draw("circle-scatter", { count: 80, size: 60 }, seed));
      expect(all).toHaveLength(80);
      all.forEach((a, i) =>
        all.slice(i + 1).forEach((b) => {
          expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.r + b.r - 0.25);
        }),
      );
    }
  });

  it("keeps everything inside, outlines included", () => {
    for (const seed of seeds)
      for (const stroke of [1, 99]) {
        const params = { contain: true, size: 80, style: "outline", stroke };
        const svg = draw("circle-scatter", params, seed);
        const widths = [...svg.matchAll(/stroke-width="([^"]*)"/g)].map((m) => +m[1]);
        circles(svg).forEach(({ x, y, r }, i) => {
          const reach = r + widths[i] / 2 - 0.25;
          expect(Math.min(x, y, 900 - x, 600 - y)).toBeGreaterThanOrEqual(reach);
        });
      }
  });

  it("keeps polygons and blobs inside", () => {
    for (const seed of seeds.slice(0, 15))
      for (const id of ["polygon-scatter", "blob-scatter"])
        for (const [x, y] of paths(draw(id, { contain: true, size: 100, count: 9 }, seed)).flat()) {
          expect(Math.min(x, y, 900 - x, 600 - y)).toBeGreaterThanOrEqual(-0.2);
        }
  });

  it("leaves what is there alone when more are added", () => {
    const centers = (count: number) =>
      circles(draw("circle-scatter", { count }, "a")).map(({ x, y }) => [x, y]);
    expect(centers(60).slice(0, 20)).toEqual(centers(20));
  });
});

describe("layers", () => {
  it("never leave the canvas", () => {
    for (const id of ["layered-waves", "layered-peaks", "layered-steps", "stacked-waves"])
      for (const seed of seeds.slice(0, 10))
        for (const side of ["left", "right", "top", "bottom"])
          for (const [x, y] of paths(
            draw(id, { side, contrast: 1, balance: 1, overlap: 1 }, seed),
          ).flat()) {
            expect(Math.min(x, y, 900 - x, 600 - y)).toBeGreaterThanOrEqual(-0.1);
          }
  });

  it("don't cross without overlap, so each color shows", () => {
    for (const seed of seeds) {
      const layers = paths(draw("layered-peaks", { overlap: 0, contrast: 1 }, seed)).map((points) =>
        points.filter(([, y]) => y < 600),
      );
      layers.slice(1).forEach((layer, i) =>
        layer.forEach(([x, y]) => {
          const behind = layers[i].find((p) => p[0] == x);
          if (behind) expect(y).toBeGreaterThan(behind[1]);
        }),
      );
    }
  });
});

it("draws edges in order from end to end, using the full height", () => {
  for (const seed of seeds)
    for (const shape of ["wave", "peak", "step"] as const)
      for (const complexity of [2, 7, 24]) {
        const rand = createRand(seed);
        const along = spots(complexity, 900);
        const line = edge(shape, along, heights(rand, shape, complexity, 0));
        const points = trace(edgeLine(line, ([x, y]) => [x, y * 100]));
        expect(points[0][0]).toBe(0);
        expect(points[points.length - 1][0]).toBeCloseTo(900);
        points.slice(1).forEach(([x], i) => expect(x).toBeGreaterThanOrEqual(points[i][0]));
        const ys = points.map(([, y]) => y);
        expect(Math.min(...ys)).toBeGreaterThanOrEqual(-0.1);
        expect(Math.min(...ys)).toBeLessThan(5);
        expect(Math.max(...ys)).toBeLessThanOrEqual(100.1);
        expect(Math.max(...ys)).toBeGreaterThan(95);
      }
});

it("covers the whole canvas with triangles that don't fold", () => {
  for (const seed of seeds.slice(0, 10))
    for (const resolution of [1, 8, 30]) {
      const svg = draw("low-poly-grid", { distortion: 100, resolution }, seed);
      let total = 0;
      for (const [a, b, c] of paths(svg)) {
        const area = ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
        expect(area).toBeGreaterThan(-1);
        total += area;
      }
      expect(Math.abs(total - 900 * 600)).toBeLessThan(900 * 600 * 0.001);
    }
});

describe("blurry gradient", () => {
  const canvas = { width: 900, height: 600, columns: 31, rows: 21, background: "#102030" };

  it("fades from a disc's color to the background", () => {
    const disc = { center: [0, 300] as Point, color: "#ffffff" };
    const rows = blurredDiscs({ ...canvas, columns: 46, discs: [disc], radius: 310, blur: 60 });
    expect(rows).toHaveLength(21);
    const middle = rows[10];
    expect(middle).toHaveLength(46 * 3);
    expect(middle.slice(0, 3).every((c) => c > 253)).toBe(true);
    // Half done where the disc ends, which is between these two.
    const [before, after] = [middle[15 * 3], middle[16 * 3]];
    expect(Math.abs((before + after) / 2 - (255 + 16) / 2)).toBeLessThan(20);
    expect(middle.slice(-3)).toEqual([16, 32, 48]);
  });

  it("puts the last disc on top", () => {
    const discs = ["#ff0000", "#00ff00"].map((color) => ({ center: [450, 300] as Point, color }));
    const rows = blurredDiscs({ ...canvas, discs, radius: 300, blur: 60 });
    expect(rows[10].slice(15 * 3, 16 * 3)).toEqual([0, 255, 0]);
  });

  it("writes a PNG that reads back", () => {
    const rows = [
      [1, 2, 3, 4, 5, 6],
      [250, 251, 252, 253, 254, 255],
    ];
    const png = Buffer.from(pngUrl(2, rows).split(",")[1], "base64");
    const chunks: Record<string, Buffer> = {};
    for (let at = 8; at < png.length;) {
      const end = at + 8 + png.readUInt32BE(at);
      expect(png.readUInt32BE(end)).toBe(crc32(png.subarray(at + 4, end)));
      chunks[png.toString("latin1", at + 4, at + 8)] = png.subarray(at + 8, end);
      at = end + 4;
    }
    expect(Object.keys(chunks)).toEqual(["IHDR", "IDAT", "IEND"]);
    expect([chunks.IHDR.readUInt32BE(0), chunks.IHDR.readUInt32BE(4)]).toEqual([2, 2]);
    expect([...inflateSync(chunks.IDAT)]).toEqual(rows.flatMap((row) => [0, ...row]));
  });
});

describe("color", () => {
  it("keeps the ends and blends between them", () => {
    expect(mix("#112233", "#ffeedd", 0)).toBe("#112233");
    expect(mix("#112233", "#ffeedd", 1)).toBe("#ffeedd");
    expect(ramp("#000000", "#ffffff", 3)[1]).toMatch(/^#6[0-9a-f]{5}$/);
  });
  it("reads what people paste", () => {
    expect(parseHex(" #AbC ")).toBe("#aabbcc");
    expect(parseHex("1c6e8c")).toBe("#1c6e8c");
    expect(parseHex("red")).toBeUndefined();
    expect(parseHex('#fff"/>')).toBeUndefined();
  });
});
