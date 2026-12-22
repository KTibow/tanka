/** Browsers give up on canvases somewhere above this, so larger PNGs aren't offered. */
const maxSide = 16384;
const maxPixels = 120_000_000;
export const canExport = (width: number, height: number, scale: number) =>
  Math.max(width, height) * scale <= maxSide && width * height * scale ** 2 <= maxPixels;

export const toPng = async (svg: string, width: number, height: number, scale: number) => {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const image = new Image(width, height);
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = width * scale;
    canvas.height = height * scale;
    canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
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

export const toCss = (svg: string) =>
  `background: url("${toDataUrl(svg)}") center / cover no-repeat;`;
