/** Browsers give up on canvases somewhere above this, so larger PNGs aren't offered. */
const maxSide = 16384;
const maxPixels = 120_000_000;
export const canExport = (width: number, height: number, scale: number) =>
  Math.max(width, height) * scale <= maxSide && width * height * scale ** 2 <= maxPixels;

/**
 * The small picture in a design that is one picture stretched over the canvas, and not shapes. It is
 * exported as that picture, since an SVG would only be wrapping around it.
 */
export const pictureIn = (svg: string) => {
  const found = /<image x="(.+?)" y="(.+?)" width="(.+?)" height="(.+?)" .*?href="(.+?)"/.exec(svg);
  if (!found) return;
  const [x, y, width, height] = found.slice(1, 5).map(Number);
  return { url: found[5], x, y, width, height };
};

export const toPng = async (svg: string, width: number, height: number, scale: number) => {
  // Drawn without its SVG, because Safari may not wait for a picture inside one.
  const picture = pictureIn(svg);
  const url = picture?.url ?? URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = width * scale;
    canvas.height = height * scale;
    const context = canvas.getContext("2d")!;
    context.imageSmoothingQuality = "high";
    const place = picture ?? { x: 0, y: 0, width, height };
    const [x, y, w, h] = [place.x, place.y, place.width, place.height].map((n) => n * scale);
    context.drawImage(image, x, y, w, h);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No image came out")))),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
};

export const download = (blob: Blob, name: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
};

/** An SVG as a URL short enough to read, for `<img>` and CSS. */
export const toDataUrl = (svg: string) =>
  "data:image/svg+xml," +
  svg.replaceAll('"', "'").replace(/[%#<>?[\\\]^`{|}\n]/g, (c) => encodeURIComponent(c));

export const toCss = (svg: string, width: number, height: number) => {
  const picture = pictureIn(svg);
  if (!picture) return `background: url("${toDataUrl(svg)}") center / cover no-repeat;`;
  const percent = (part: number, whole: number) => +((part / whole) * 100).toFixed(2) + "%";
  const size = percent(picture.width, width) + " " + percent(picture.height, height);
  return `background: url("${picture.url}") center / ${size} no-repeat;`;
};
