import type { Rand } from "./random";

type Base = {
  label: string;
  /** Settings are shown under "Shape" unless they say otherwise. Colors are always under "Color". */
  group?: "color" | "layout";
  /** Hide the control when it would do nothing. */
  when?: (params: Record<string, unknown>) => boolean;
};
export type Range = Base & {
  type: "range";
  min: number;
  max: number;
  step: number;
  default: number;
  /** Where "surprise me" picks from. Leave out to keep the setting as it is. */
  random?: readonly [min: number, max: number];
};
export type Choice<V extends string = string> = Base & {
  type: "choice";
  /** `path` is an icon: SVG path data in a box from -1 to 1. */
  options: readonly { value: V; label: string; path?: string }[];
  default: V;
  random?: boolean;
};
export type Toggle = Base & { type: "toggle"; default: boolean; random?: boolean };
/** `role` is the palette colour it takes. */
export type Color = Base & { type: "color"; role: "bg" | "from" | "to"; default: string };

export type Control = Range | Choice | Toggle | Color;
export type Controls = Record<string, Control>;

type ValueOf<C> = C extends { type: "range" }
  ? number
  : C extends { type: "toggle" }
    ? boolean
    : C extends { type: "choice"; options: readonly { value: infer V }[] }
      ? V
      : string;
export type ParamsOf<C extends Controls> = { [K in keyof C]: ValueOf<C[K]> };
export type Value = string | number | boolean;
export type Params = Record<string, Value>;

export type Scene<P> = {
  width: number;
  height: number;
  /** Start every `id` with this, so two designs pasted into one page don't share gradients. */
  id: string;
  rand: Rand;
  params: P;
};

export type Generator = {
  id: string;
  name: string;
  /** Place in the gallery, lowest first. */
  order: number;
  controls: Controls;
  /** Pure: the same scene always gives the same markup, without the outer `<svg>`. */
  draw: (scene: Scene<Params>) => string;
};

/** Defines a generator, with `params` in `draw` typed from `controls`. */
export const defineGenerator = <const C extends Controls>(generator: {
  id: string;
  name: string;
  order: number;
  controls: C;
  draw: (scene: Scene<ParamsOf<C>>) => string;
}) => generator as unknown as Generator;
