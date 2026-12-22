const table = Array.from({ length: 256 }, (_, n) => {
  for (let bit = 0; bit < 8; bit++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});
const uint32 = (n: number) => [24, 16, 8, 0].map((shift) => (n >>> shift) & 255);

const chunk = (name: string, data: number[]) => {
  const bytes = [...Array.from(name, (letter) => letter.charCodeAt(0)), ...data];
  let crc = -1;
  for (const byte of bytes) crc = table[(crc ^ byte) & 255] ^ (crc >>> 8);
  return [...uint32(data.length), ...bytes, ...uint32(~crc)];
};

/**
 * A PNG as a data URL, from rows of red, green and blue bytes. Compressing in a browser means
 * waiting for it, so this doesn't, and only takes pictures under 64 KB.
 */
export const pngUrl = (width: number, rows: number[][]) => {
  // Each row starts with 0, for "stored as it is".
  const data = rows.flatMap((row) => [0, ...row]);
  let [a, b] = [1, 0];
  for (const byte of data) {
    a = (a + byte) % 65521;
    b = (b + a) % 65521;
  }
  const size = [data.length & 255, data.length >> 8];
  const zlib = [
    0x78,
    1,
    1,
    ...size,
    ...size.map((n) => 255 - n),
    ...data,
    ...uint32((b << 16) | a),
  ];
  const bytes = [
    ...[137, 80, 78, 71, 13, 10, 26, 10],
    ...chunk("IHDR", [...uint32(width), ...uint32(rows.length), 8, 2, 0, 0, 0]),
    ...chunk("IDAT", zlib),
    ...chunk("IEND", []),
  ];
  return "data:image/png;base64," + btoa(bytes.map((byte) => String.fromCharCode(byte)).join(""));
};
