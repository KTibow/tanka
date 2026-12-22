import { expect, it } from "vitest";
import { generators, render } from "#lib/gen/index.ts";
import { palettes } from "#lib/gen/palettes.ts";
import { createRand } from "#lib/gen/random.ts";
import { decode, encode, first, settingsOf, snap, surprise, toDesign } from "#lib/settings.ts";
import { sizes } from "#lib/sizes.ts";
import { pictureIn, toCss, toDataUrl } from "#lib/export.ts";

const { bg, from, to } = palettes[0];
const fallback = { seed: "fallback", colors: { bg, from, to } };

it("brings every design back from its link", () => {
  for (const generator of generators)
    for (let i = 0; i < 30; i++) {
      const settings = {
        generator: generator.id,
        seed: "s" + i,
        width: 640,
        height: 480,
        colors: { bg: "#010203", from: "#a0b0c0", to: "#ffffff" },
        params: surprise(generator, settingsOf(generator), createRand("s" + i)),
      };
      const back = decode(new URLSearchParams(encode(settings).toString()), fallback);
      expect(back).toEqual(settings);
      expect(render(toDesign(back))).toBe(render(toDesign(settings)));
    }
});

it("keeps the names of controls apart from the rest of the link", () => {
  for (const generator of generators)
    for (const key of Object.keys(settingsOf(generator)))
      expect(["generator", "seed", "canvas", "bg", "from", "to"]).not.toContain(key);
});

it("puts nothing from a hostile link into the page", () => {
  const nasty = '"><img src=x onerror=alert(1)>';
  for (const generator of generators) {
    const query = new URLSearchParams({ generator: generator.id, seed: nasty, canvas: nasty });
    for (const key of ["bg", "from", "to", ...Object.keys(generator.controls)])
      query.set(key, nasty);
    const settings = decode(query, fallback);
    expect(settings).toEqual({
      generator: generator.id,
      seed: "fallback",
      width: 900,
      height: 600,
      colors: fallback.colors,
      params: settingsOf(generator),
    });
    expect(render(toDesign(settings))).not.toContain("<img");
  }
});

it("pulls numbers in links back into range", () => {
  const read = (query: string) => decode(new URLSearchParams(query), fallback);
  expect(read("generator=wave&complexity=1e9").params.complexity).toBe(32);
  expect(read("generator=wave&complexity=-4").params.complexity).toBe(2);
  expect(read("generator=wave&complexity=").params.complexity).toBe(7);
  expect(read("canvas=0x99999")).toMatchObject({ width: 16, height: 9999 });
});

it("opens links from haikei, and something for no link or a wrong one", () => {
  const read = (query: string) => decode(new URLSearchParams(query), fallback).generator;
  expect(read("generator=stacked-peaks")).toBe("stacked-peaks");
  expect(read("generator=low-poly")).toBe("low-poly-grid");
  expect(read("generator=constructor")).toBe(first);
  expect(read("")).toBe(first);
});

it("snaps to where a slider can stand", () => {
  const range = { min: 0.1, max: 1, step: 0.05 };
  expect(snap(range, 0.33)).toBe(0.35);
  expect(snap(range, 7)).toBe(1);
  expect(snap(range, -7)).toBe(0.1);
});

it("lists every size once", () => {
  const all = Object.values(sizes)
    .flat()
    .map(([, w, h]) => `${w}x${h}`);
  expect(new Set(all).size).toBe(all.length);
});

it("makes data URLs that decode to the same picture", () => {
  for (const generator of generators) {
    const svg = render(
      toDesign(decode(new URLSearchParams({ generator: generator.id }), fallback)),
    );
    const url = toDataUrl(svg);
    expect(url).not.toMatch(/["#<>]/);
    expect(decodeURIComponent(url.split(",").slice(1).join(","))).toBe(svg.replaceAll('"', "'"));
  }
});

it("exports a blurry gradient as its small picture, and shapes as SVG", () => {
  for (const { id } of generators) {
    const design = toDesign(decode(new URLSearchParams({ generator: id }), fallback));
    const svg = render(design);
    const isPicture = id == "blurry-gradient";
    expect(!!pictureIn(svg)).toBe(isPicture);
    expect(toCss(svg, design.width, design.height)).toMatch(
      isPicture
        ? /^background: url\("data:image\/png;base64,[\w+/=]+"\) center \/ 10[\d.]+% 10[\d.]+% no-repeat;$/
        : /^background: url\("data:image\/svg\+xml,[^"]+"\) center \/ cover no-repeat;$/,
    );
  }
});
