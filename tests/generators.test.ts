import { describe, expect, it } from "vitest";
import { defaultsOf, generators, render } from "#lib/gen/index.ts";
import { createRand } from "#lib/gen/random.ts";
import type { Control, Generator, Params, Value } from "#lib/gen/types.ts";
import { surprise } from "#lib/settings.ts";

const draw = (generator: Generator, params: Params = {}, seed = "abc", size = [900, 600]) =>
  render({
    generator,
    seed,
    width: size[0],
    height: size[1],
    params: { ...defaultsOf(generator), ...params },
  });

/** Well formed, only elements an SVG needs, numbers that are numbers, and ids that exist. */
const expectValid = (svg: string) => {
  expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" /);
  const readable = svg.replace(/#[0-9a-f]{6}\b|data:[^"]*/g, "");
  expect(readable).not.toMatch(/NaN|Infinity|undefined|null|\de[-+]?\d/);
  const open: string[] = [];
  let rest = "";
  let at = 0;
  const tag = /<(\/?)([a-zA-Z]+)((?: [a-zA-Z][a-zA-Z0-9-]*="[^"<>&]*")*)(\/?)>/g;
  for (const match of svg.matchAll(tag)) {
    rest += svg.slice(at, match.index);
    at = match.index + match[0].length;
    const [, closes, name, , alone] = match;
    if (closes) expect(open.pop()).toBe(name);
    else if (!alone) open.push(name);
  }
  expect(open).toEqual([]);
  expect(rest + svg.slice(at)).toBe("");
  const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  expect(new Set(ids).size).toBe(ids.length);
  for (const [, id] of svg.matchAll(/url\(#([^)]+)\)/g)) expect(ids).toContain(id);
  for (const [, d] of svg.matchAll(/ d="([^"]*)"/g)) expect(d).toMatch(/^M[-\d. MLHVCSQTAZ]*Z?$/);
};

const extremes = (control: Control): Value[] =>
  control.type == "range"
    ? [control.min, control.max]
    : control.type == "toggle"
      ? [true, false]
      : control.type == "choice"
        ? control.options.map((o) => o.value)
        : ["#000000"];

it("has every generator, once each", () => {
  expect(generators.map((g) => g.id)).toEqual([
    "blob",
    "wave",
    "blurry-gradient",
    "circle-scatter",
    "blob-scene",
    "layered-waves",
    "stacked-waves",
    "blob-scatter",
    "low-poly-grid",
    "layered-peaks",
    "stacked-peaks",
    "polygon-scatter",
    "layered-steps",
    "stacked-steps",
    "symbol-scatter",
  ]);
});

describe.each(generators.map((g) => [g.id, g] as const))("%s", (_, generator) => {
  const controls = Object.entries(generator.controls);

  it("gives the same SVG for the same seed, and another for another", () => {
    expect(draw(generator)).toBe(draw(generator));
    expect(draw(generator, {}, "abd")).not.toBe(draw(generator));
  });

  it("is valid at both ends of every control", () => {
    for (const [key, control] of controls)
      for (const value of extremes(control)) expectValid(draw(generator, { [key]: value }));
  });

  it("is valid with every slider at one end, in every combination of choices", () => {
    for (const end of [0, 1]) {
      const sliders = Object.fromEntries(
        controls.flatMap(([key, c]) => (c.type == "range" ? [[key, extremes(c)[end]]] : [])),
      );
      const others = controls.filter(([, c]) => c.type == "toggle" || c.type == "choice");
      let combinations: Params[] = [sliders];
      for (const [key, control] of others) {
        // Every symbol draws the same way, so two of them are enough here.
        const values = extremes(control).slice(0, control.type == "choice" ? 5 : 2);
        combinations = combinations.flatMap((c) => values.map((value) => ({ ...c, [key]: value })));
      }
      for (const params of combinations) expectValid(draw(generator, params));
    }
  });

  it("is valid at any canvas size", () => {
    for (const size of [
      [16, 16],
      [9999, 16],
      [16, 9999],
      [9999, 9999],
    ])
      expectValid(draw(generator, {}, "abc", size));
  });

  it("is valid for a hundred surprises, and quick", () => {
    const start = performance.now();
    for (let i = 0; i < 100; i++) {
      const params = surprise(generator, defaultsOf(generator), createRand("s" + i));
      const svg = draw(generator, params, "s" + i);
      if (i % 10 == 0) expectValid(svg);
    }
    expect((performance.now() - start) / 100).toBeLessThan(40);
  });

  it("changes when a control does", () => {
    for (const [key, control] of controls) {
      // Things that only show up together with another setting.
      const context: Params = {
        ...("style" in generator.controls && key == "stroke" && { style: "outline" }),
        ...(key == "borderColor" && { border: 4 }),
        ...(key == "fixed" && { contrast: 1 }),
        ...(key == "bg" && { base: true }),
        ...(key == "shading" && { mode: "linear" }),
      };
      const values =
        control.type == "color" ? ["#123456", "#654321"] : [...new Set(extremes(control))];
      const drawn = values.map((value) => draw(generator, { ...context, [key]: value }));
      expect(new Set(drawn).size, key).toBe(values.length);
    }
  });

  it("starts where its own sliders can stand", () => {
    for (const [key, c] of controls) {
      if (c.type != "range") continue;
      const steps = (c.default - c.min) / c.step;
      expect(Math.abs(steps - Math.round(steps)), key).toBeLessThan(1e-6);
      expect(c.default, key).toBeGreaterThanOrEqual(c.min);
      expect(c.default, key).toBeLessThanOrEqual(c.max);
      if (!c.random) continue;
      expect(c.random[0], key).toBeGreaterThanOrEqual(c.min);
      expect(c.random[1], key).toBeLessThanOrEqual(c.max);
    }
  });
});
