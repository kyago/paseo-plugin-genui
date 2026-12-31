// A failed image load is retried on its own, and a tap retries again.
import React from "react";
import TestRenderer, { act } from "react-test-renderer";
import { expect, it, vi } from "vitest";

vi.mock("react-native", () => {
  const host = (name: string) => (props: Record<string, unknown>) => React.createElement(name, props);
  return { View: host("View"), Text: host("Text"), Pressable: host("Pressable"), Image: host("Image"), ScrollView: host("ScrollView"), StyleSheet: { hairlineWidth: 1, create: (s: unknown) => s, flatten: (s: unknown) => s }, Platform: { OS: "ios", select: (c: Record<string, unknown>) => c.ios ?? c.default } };
});
vi.mock("@getpaseo/plugin/client/react-native", () => ({ Icon: () => null, Modal: () => null }));
vi.mock("@getpaseo/plugin/client/ui", () => ({ ExternalLink: () => null }));
vi.mock("@getpaseo/plugin/client", () => ({ openExternalUrl: () => undefined }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const { UiRuntimeContext } = await import("../runtime");
const { LoadedImageView } = await import("./content");

it("retries a failed load twice, then on a tap", async () => {
  vi.useFakeTimers();
  const results = [false, false, false, true];
  const loadImage = vi.fn(async () => (results.shift() ? { ok: true, url: "data:x" } : { ok: false, error: "Transport closed (code 1006)" }));
  const runtime = { theme: { colors: {} }, loadImage } as never;
  let tree!: TestRenderer.ReactTestRenderer;
  await act(async () => void (tree = TestRenderer.create(<UiRuntimeContext.Provider value={runtime}><LoadedImageView src="a.png" /></UiRuntimeContext.Provider>)));
  // Effects flush when act exits, so each retry gets its own act.
  for (let i = 0; i < 3; i++) await act(async () => void (await vi.advanceTimersByTimeAsync(5_000)));
  expect(loadImage).toHaveBeenCalledTimes(3);
  const retry = tree.root.findByProps({ accessibilityLabel: "Retry loading the image" });
  await act(async () => void (retry.props.onPress as () => void)());
  expect(loadImage).toHaveBeenCalledTimes(4);
  expect(tree.root.findAllByType("Image" as never).length).toBe(1);
  vi.useRealTimers();
});
