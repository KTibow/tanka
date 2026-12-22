import { parseHex } from "./gen/color";
import { defaultsOf, findGenerator, generators, type Design } from "./gen";
import type { Palette } from "./gen/palettes";
import type { Rand } from "./gen/random";
import type { Control, Generator, Params, Value } from "./gen/types";

export type Colors = Pick<Palette, "bg" | "from" | "to">;
export const roles = ["bg", "from", "to"] as const;

/** Everything that makes a design, and what a link holds. Colors are shared by all generators. */
export type Settings = {
  generator: string;
  seed: string;
  width: number;
  height: number;
  colors: Colors;
  /** The generator's own settings, without its colors. */
  params: Params;
};

/** What a visit without a link opens on. */
export const first = "layered-waves";
/** Old haikei links also said this. */
const aliases: Record<string, string> = { "low-poly": "low-poly-grid" };

export const minSize = 16;
export const maxSize = 9999;
export const clampSize = (n: number) =>
  Math.min(maxSize, Math.max(minSize, Math.round(n) || minSize));

export const settingsOf = (generator: Generator): Params => {
  const params = defaultsOf(generator);
  for (const [key, control] of Object.entries(generator.controls))
    if (control.type == "color") delete params[key];
  return params;
};

/** Turns settings into something `render` takes, handing each color control its role's color. */
export const toDesign = (settings: Settings): Design => {
  const generator = findGenerator(settings.generator) ?? generators[0];
  const params = { ...settingsOf(generator), ...settings.params };
  for (const [key, control] of Object.entries(generator.controls))
    if (control.type == "color") params[key] = settings.colors[control.role];
  const { seed, width, height } = settings;
  return { generator, seed, width, height, params };
};

const decimals = (step: number) => (String(step).split(".")[1] ?? "").length;
/** The nearest value the slider can stand on. */
export const snap = (
  { min, max, step }: { min: number; max: number; step: number },
  value: number,
) => {
  const snapped = min + Math.round((Math.min(max, Math.max(min, value)) - min) / step) * step;
  return +Math.min(max, snapped).toFixed(decimals(step) + 1);
};

/** Links can say anything, and the result is put in the page as markup, so nothing gets past here unchecked. */
const parse = (control: Control, text: string): Value | undefined => {
  if (control.type == "range") {
    const value = Number(text);
    return text.trim() && Number.isFinite(value) ? snap(control, value) : undefined;
  }
  if (control.type == "toggle") return text == "1" ? true : text == "0" ? false : undefined;
  if (control.type == "choice") return control.options.find((o) => o.value == text)?.value;
};

export const isSeed = (text: string | null) => !!text && /^[a-z0-9]{1,24}$/i.test(text);

export const encode = ({ generator, seed, width, height, colors, params }: Settings) => {
  const query = new URLSearchParams({ generator, seed, canvas: `${width}x${height}` });
  for (const role of roles) query.set(role, colors[role].slice(1));
  for (const [key, value] of Object.entries(params))
    query.set(key, typeof value == "boolean" ? (value ? "1" : "0") : String(value));
  return query;
};

/** Reads a link. Whatever is missing or makes no sense is taken from `fallback`. */
export const decode = (
  query: URLSearchParams,
  fallback: { seed: string; colors: Colors },
): Settings => {
  const wanted = query.get("generator");
  const generator = findGenerator(aliases[wanted ?? ""] ?? wanted) ?? findGenerator(first)!;
  const seed = query.get("seed");
  const size = /^(\d{1,5})x(\d{1,5})$/.exec(query.get("canvas") ?? "");
  const colors = { ...fallback.colors };
  for (const role of roles) colors[role] = parseHex(query.get(role) ?? "") ?? colors[role];
  const params = settingsOf(generator);
  for (const key of Object.keys(params)) {
    const text = query.get(key);
    if (text != null) params[key] = parse(generator.controls[key], text) ?? params[key];
  }
  return {
    generator: generator.id,
    seed: isSeed(seed) ? seed! : fallback.seed,
    width: clampSize(size ? +size[1] : 900),
    height: clampSize(size ? +size[2] : 600),
    colors,
    params,
  };
};

/** New settings within the ranges each generator says look good. */
export const surprise = (generator: Generator, current: Params, rand: Rand) => {
  const params = { ...current };
  for (const [key, control] of Object.entries(generator.controls)) {
    const r = rand("surprise", key);
    if (control.type == "color" || !control.random) continue;
    if (control.type == "range") {
      const [low, high] = control.random;
      params[key] = snap(control, low + r * (high - low));
    } else if (control.type == "toggle") {
      params[key] = r < 0.5;
    } else {
      // Half the time the usual look, otherwise anything goes.
      params[key] =
        r < 0.5
          ? control.default
          : control.options[Math.floor((r - 0.5) * 2 * control.options.length)].value;
    }
  }
  return params;
};
