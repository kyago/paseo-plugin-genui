// An image over the base64 limit still loads as bytes.
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterAll, expect, it } from "vitest";
import { decodeImageFrame } from "../shared/logic/image-frame";
import { agentStorageDir, loadAgentImage, loadAgentImageFrame, MAX_IMAGE_BYTES } from "./data-source";

const agentId = `frame-test-${process.pid}`;
const paseo = { agents: { ref: () => ({ current: () => null, refresh: async () => null }) } } as never;
afterAll(() => rm(agentStorageDir(agentId), { recursive: true, force: true }));

it("sends a file larger than the base64 limit, with its size", async () => {
  // A PNG signature and IHDR (640x480), padded past the limit.
  const png = Buffer.alloc(MAX_IMAGE_BYTES + 1024);
  Buffer.from("89504e470d0a1a0a0000000d49484452" + "00000280" + "000001e0", "hex").copy(png);
  await mkdir(agentStorageDir(agentId), { recursive: true });
  await writeFile(path.join(agentStorageDir(agentId), "big.png"), png);

  const refused = await loadAgentImage(paseo, agentId, "$BB_THREAD_STORAGE/big.png");
  expect(refused.ok).toBe(false);
  const decoded = decodeImageFrame(await loadAgentImageFrame(paseo, agentId, "$BB_THREAD_STORAGE/big.png"));
  expect(decoded).toMatchObject({ width: 640, height: 480 });
  expect(decoded.file.byteLength).toBe(png.byteLength);
  await expect(loadAgentImageFrame(paseo, agentId, "$BB_THREAD_STORAGE/none.png")).rejects.toThrow("file not found");
  await expect(loadAgentImageFrame(paseo, agentId, "/etc/hosts.png")).rejects.toThrow("only files in");
});
