/**
 * An image sent as bytes: its width and height (0 when unknown) as two big-endian uint32, then the
 * file. A Uint8Array must be the whole RPC value to cross as binary, so the size rides in front.
 */
const HEADER = 8;

export const IMAGE_MIME: Readonly<Record<string, string>> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
  avif: "image/avif",
};

export function encodeImageFrame(file: Uint8Array, size?: { width: number; height: number }): Uint8Array<ArrayBuffer> {
  const frame = new Uint8Array(HEADER + file.byteLength);
  const view = new DataView(frame.buffer);
  view.setUint32(0, size?.width ?? 0);
  view.setUint32(4, size?.height ?? 0);
  frame.set(file, HEADER);
  return frame;
}

export function decodeImageFrame(frame: Uint8Array): { file: Uint8Array; width?: number; height?: number } {
  if (frame.byteLength < HEADER) throw new Error("image frame is too short");
  const view = new DataView(frame.buffer, frame.byteOffset, HEADER);
  const width = view.getUint32(0);
  const height = view.getUint32(4);
  // A view, not a copy.
  return { file: frame.subarray(HEADER), ...(width > 0 && height > 0 ? { width, height } : {}) };
}
