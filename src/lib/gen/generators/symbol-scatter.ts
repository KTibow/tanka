import { num } from "../shared/path";
import { drawScatter, scatterControls } from "../shared/scatter";
import { defineGenerator } from "../types";

/** Corners at the given angle (degrees, clockwise from up) and distance from the middle. */
const corners = (...points: [angle: number, distance: number][]) =>
  "M" +
  points
    .map(([angle, distance]) => {
      const turn = ((angle - 90) * Math.PI) / 180;
      return `${(Math.cos(turn) * distance).toFixed(3)} ${(Math.sin(turn) * distance).toFixed(3)}`;
    })
    .join("L") +
  "Z";
const star = (tips: number, inner: number) =>
  corners(
    ...Array.from({ length: tips * 2 }, (_, i): [number, number] => [
      (i * 180) / tips,
      i % 2 ? inner : 1,
    ]),
  );

/** Every symbol fits in a circle of radius 1 around 0,0. */
const symbols = {
  plus: "M-.28-.95H.28V-.28H.95V.28H.28V.95H-.28V.28H-.95V-.28H-.28Z",
  cross: corners(
    ...[45, 135, 225, 315].flatMap((angle): [number, number][] => [
      [angle - 16.4, 0.99],
      [angle + 16.4, 0.99],
      [angle + 45, 0.396],
    ]),
  ),
  wye: corners(
    ...[0, 120, 240].flatMap((angle): [number, number][] => [
      [angle - 16.4, 0.99],
      [angle + 16.4, 0.99],
      [angle + 60, 0.323],
    ]),
  ),
  triangle: corners([0, 1], [120, 1], [240, 1]),
  square: corners([45, 1], [135, 1], [225, 1], [315, 1]),
  diamond: corners([0, 1], [90, 0.68], [180, 1], [270, 0.68]),
  star: star(5, 0.45),
  burst: star(12, 0.72),
  sparkle: "M0-1C.12-.3.3-.12 1 0C.3.12.12.3 0 1C-.12.3-.3.12-1 0C-.3-.12-.12-.3 0-1Z",
  heart:
    "M0 .88C-.3.62-.92.22-.92-.26C-.92-.56-.7-.72-.48-.72C-.26-.72-.08-.6 0-.42C.08-.6.26-.72.48-.72C.7-.72.92-.56.92-.26C.92.22.3.62 0 .88Z",
  drop: "M0-1C.2-.62.62-.2.62.32C.62.68.34.94 0 .94C-.34.94-.62.68-.62.32C-.62-.2-.2-.62 0-1Z",
  moon: "M.3-.94A.96.96 0 1 0 .94.3A.78.78 0 1 1 .3-.94Z",
  bolt: "M.22-.97L-.6.14H-.08L-.22.97L.6-.14H.08Z",
  arrow: "M0-.98L.72-.22H.27V.92H-.27V-.22H-.72Z",
} as const;
type Name = keyof typeof symbols;
const names = Object.keys(symbols) as Name[];

const { count, ...rest } = scatterControls(200);

export default defineGenerator({
  id: "symbol-scatter",
  name: "Symbol Scatter",
  order: 15,
  controls: {
    symbol: {
      type: "choice",
      label: "Symbol",
      options: [
        {
          value: "mixed",
          label: "Mixed",
          path: "M-.9-.9H-.15V-.15H-.9ZM.52-.95L.95-.1H.1ZM-.52.1L-.1.52L-.52.95L-.95.52ZM.4.1H.65V.4H.95V.65H.65V.95H.4V.65H.1V.4H.4Z",
        },
        ...names.map((value) => ({
          value,
          label: value[0].toUpperCase() + value.slice(1),
          path: symbols[value],
        })),
      ] as { value: Name | "mixed"; label: string; path: string }[],
      default: "plus",
      random: true,
    },
    ...rest,
    count: { ...count, default: 40, random: [20, 80] },
    size: { ...rest.size, default: 14, random: [8, 22] },
    rotation: {
      type: "range",
      label: "Rotation",
      min: 0,
      max: 180,
      step: 5,
      default: 30,
      random: [0, 180],
    },
  },
  draw: (scene) =>
    drawScatter(scene, ({ index, center: [x, y], radius, color }, stroke) => {
      const { symbol, rotation, style } = scene.params;
      const name =
        symbol == "mixed" ? names[Math.floor(scene.rand("symbol", index) * names.length)] : symbol;
      const turn = (scene.rand("rotate", index) - 0.5) * 2 * rotation;
      const scale = Math.max(radius, 0.1);
      const look =
        style == "solid"
          ? `fill="${color}"`
          : `fill="none" stroke="${color}" stroke-linejoin="round" stroke-width="${+(stroke / scale).toFixed(3)}"`;
      return `<path transform="translate(${num(x)} ${num(y)}) rotate(${num(turn)}) scale(${+scale.toFixed(2)})" d="${symbols[name]}" ${look}/>`;
    }),
});
