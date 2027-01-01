import { expect, it } from "vitest";
import { decodeImageFrame, encodeImageFrame } from "./image-frame";

it("carries the size in front of the file and gives the file back as a view", () => {
  const file = new Uint8Array([1, 2, 3, 4, 5]);
  const frame = encodeImageFrame(file, { width: 70000, height: 9 });
  expect(frame.byteLength).toBe(13);
  const decoded = decodeImageFrame(frame);
  expect(decoded).toMatchObject({ width: 70000, height: 9 });
  expect([...decoded.file]).toEqual([1, 2, 3, 4, 5]);
  expect(decoded.file.buffer).toBe(frame.buffer);
});

it("leaves an unknown size out, and reads a frame that is a view of a larger buffer", () => {
  const padded = new Uint8Array(20);
  padded.set(encodeImageFrame(new Uint8Array([7])), 5);
  const decoded = decodeImageFrame(padded.subarray(5, 14));
  expect(decoded.width).toBeUndefined();
  expect([...decoded.file]).toEqual([7]);
  expect(() => decodeImageFrame(new Uint8Array(3))).toThrow();
});
