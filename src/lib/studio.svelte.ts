import { findGenerator, generators, render } from "./gen";
import { palettes, randomPalette } from "./gen/palettes";
import { createRand, newSeed } from "./gen/random";
import type { Params, Value } from "./gen/types";
import {
  clampSize,
  decode,
  encode,
  roles,
  settingsOf,
  surprise,
  toDesign,
  type Colors,
  type Settings,
} from "./settings";

const firstColors = (): Colors => {
  const { bg, from, to } = palettes[0];
  return { bg, from, to };
};

/** What the app is showing, and every way to change it. */
export class Studio {
  settings: Settings = $state.raw(
    decode(new URLSearchParams(), { seed: "a", colors: firstColors() }),
  );
  lockColors = $state(false);
  /** What each other generator was last set to. */
  #left: Record<string, { seed: string; params: Params }> = $state.raw({});
  #past: Settings[] = $state.raw([]);
  #future: Settings[] = $state.raw([]);
  /** Changes with the same tag in quick succession, like a slider being dragged, undo as one. */
  #lastTag = "";
  #lastTime = 0;

  generator = $derived(findGenerator(this.settings.generator) ?? generators[0]);
  svg = $derived(render(toDesign(this.settings)));
  canUndo = $derived(this.#past.length > 0);
  canRedo = $derived(this.#future.length > 0);

  constructor(query: URLSearchParams) {
    this.settings = decode(query, { seed: newSeed(), colors: firstColors() });
  }

  get query() {
    return encode(this.settings);
  }

  #change(change: Partial<Settings>, tag = "") {
    const now = performance.now();
    const isSame = tag && tag == this.#lastTag && now - this.#lastTime < 1000;
    if (!isSame) this.#past = [...this.#past.slice(-99), this.settings];
    this.#lastTag = tag;
    this.#lastTime = now;
    this.#future = [];
    this.settings = { ...this.settings, ...change };
  }

  #travel(settings: Settings) {
    this.#lastTag = "";
    this.settings = settings;
  }
  undo() {
    const settings = this.#past.at(-1);
    if (!settings) return;
    this.#past = this.#past.slice(0, -1);
    this.#future = [...this.#future, this.settings];
    this.#travel(settings);
  }
  redo() {
    const settings = this.#future.at(-1);
    if (!settings) return;
    this.#future = this.#future.slice(0, -1);
    this.#past = [...this.#past, this.settings];
    this.#travel(settings);
  }

  /** The settings another generator would open with. */
  peek(id: string): Settings {
    if (id == this.settings.generator) return this.settings;
    const left = this.#left[id];
    return {
      ...this.settings,
      generator: id,
      seed: left?.seed ?? this.settings.seed,
      params: left?.params ?? settingsOf(findGenerator(id)!),
    };
  }
  open(id: string) {
    if (id == this.settings.generator) return;
    const next = this.peek(id);
    const { generator, seed, params } = this.settings;
    this.#left = { ...this.#left, [generator]: { seed, params } };
    this.#change(next);
  }
  step(by: number) {
    const at = generators.indexOf(this.generator) + by;
    this.open(generators[(at + generators.length) % generators.length].id);
  }

  setParam(key: string, value: Value) {
    if (this.settings.params[key] == value) return;
    this.#change({ params: { ...this.settings.params, [key]: value } }, "param " + key);
  }
  setColors(colors: Partial<Colors>) {
    const next = { ...this.settings.colors, ...colors };
    if (roles.every((role) => next[role] == this.settings.colors[role])) return;
    this.#change({ colors: next }, "color " + Object.keys(colors));
  }
  setSize(width: number, height: number) {
    this.#change({ width: clampSize(width), height: clampSize(height) }, "size");
  }

  shuffle() {
    this.#change({ seed: newSeed() });
  }
  #newColors(seed: string): Colors {
    const rand = createRand(seed);
    const others = palettes.filter((p) => p.to != this.settings.colors.to);
    const { bg, from, to } =
      rand("curated") < 0.4
        ? others[Math.floor(rand("palette") * others.length)]
        : randomPalette(rand);
    return { bg, from, to };
  }
  shuffleColors() {
    this.#change({ colors: this.#newColors(newSeed()) });
  }
  surprise() {
    const seed = newSeed();
    this.#change({
      seed,
      params: surprise(this.generator, this.settings.params, createRand(seed)),
      ...(!this.lockColors && { colors: this.#newColors(seed) }),
    });
  }
  reset() {
    this.#change({ params: settingsOf(this.generator) });
  }
}
