import { createRand } from "./random";
import type { Generator, Params } from "./types";

const files = import.meta.glob<{ default: Generator }>("./generators/*.ts", { eager: true });
/** Every file in `generators/`, in gallery order. */
export const generators = Object.values(files)
  .map((file) => file.default)
  .sort((a, b) => a.order - b.order);
export const findGenerator = (id: string | null) => generators.find((g) => g.id == id);

export const defaultsOf = (generator: Generator): Params =>
  Object.fromEntries(Object.entries(generator.controls).map(([key, c]) => [key, c.default]));

export type Design = {
  generator: Generator;
  seed: string;
  width: number;
  height: number;
  params: Params;
};

/** The whole SVG file for a design. */
export const render = ({ generator, seed, width, height, params }: Design) => {
  const id = `${generator.id}-${seed}`;
  const body = generator.draw({ width, height, id, rand: createRand(seed), params });
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" ` +
    `width="${width}" height="${height}">${body}</svg>`
  );
};
