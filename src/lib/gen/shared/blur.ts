import { toGamma, toLinear, toRgb } from "../color";
import type { Point } from "./path";

/** How much each sample counts, `pad` samples to either side. */
const bell = (blur: number, step: number, pad: number) => {
  const weights = Array.from({ length: 2 * pad + 1 }, (_, i) =>
    Math.exp(-((((i - pad) * step) / blur) ** 2) / 2),
  );
  const total = weights.reduce((sum, weight) => sum + weight);
  return weights.map((weight) => weight / total);
};

/**
 * Discs painted over each other, the last on top, and then all blurred together. It works out what
 * an SVG blur filter would show, which mixes colors as light, but only at `columns` by `rows`
 * points spread from edge to edge. Gives rows of red, green and blue bytes.
 */
export const blurredDiscs = ({
  width,
  height,
  columns,
  rows,
  background,
  discs,
  radius,
  blur,
}: {
  width: number;
  height: number;
  columns: number;
  rows: number;
  background: string;
  discs: { center: Point; color: string }[];
  radius: number;
  blur: number;
}) => {
  const [stepX, stepY] = [width / (columns - 1), height / (rows - 1)];
  // Color from past the edges blurs in too.
  const [padX, padY] = [stepX, stepY].map((step) => Math.ceil((3 * blur) / step));
  const [weightsX, weightsY] = [bell(blur, stepX, padX), bell(blur, stepY, padY)];
  const onTop = discs
    .map(({ center, color }) => ({ center, light: [...toRgb(color).map(toLinear), 1] }))
    .reverse();
  const nothing = [0, 0, 0, 0];

  const blurredAcross = Array.from({ length: rows + 2 * padY }, (_, row) => {
    const y = (row - padY) * stepY;
    const line = Array.from({ length: columns + 2 * padX }, (_, column) => {
      const x = (column - padX) * stepX;
      const disc = onTop.find(({ center: [cx, cy] }) => Math.hypot(x - cx, y - cy) < radius);
      return disc?.light ?? nothing;
    });
    return Array.from({ length: columns }, (_, column) => {
      const sum = [0, 0, 0, 0];
      weightsX.forEach((weight, i) => {
        for (let c = 0; c < 4; c++) sum[c] += weight * line[column + i][c];
      });
      return sum;
    });
  });

  const back = toRgb(background);
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (_, column) => {
      const sum = [0, 0, 0, 0];
      weightsY.forEach((weight, i) => {
        for (let c = 0; c < 4; c++) sum[c] += weight * blurredAcross[row + i][column][c];
      });
      const [solid, light] = [sum[3], sum.slice(0, 3)];
      return light.map((l, c) =>
        Math.round(((solid && toGamma(l / solid)) * solid + back[c] * (1 - solid)) * 255),
      );
    }).flat(),
  );
};
