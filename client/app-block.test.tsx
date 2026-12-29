// An app block keeps its iframe while the reply below it grows.
import React from "react";
import TestRenderer, { act } from "react-test-renderer";
import { describe, expect, it, vi } from "vitest";

vi.mock("react-native", () => {
  const host = (name: string) =>
    function HostComponent(props: Record<string, unknown>) {
      return React.createElement(name, props);
    };
  return {
    View: host("View"),
    Text: host("Text"),
    Pressable: host("Pressable"),
    ScrollView: host("ScrollView"),
    Image: host("Image"),
    Modal: host("Modal"),
    StyleSheet: { hairlineWidth: 1, create: <T,>(styles: T) => styles, flatten: (style: unknown) => style },
    Platform: { OS: "web", select: (choices: Record<string, unknown>) => choices.web ?? choices.default },
  };
});
vi.mock("@getpaseo/plugin/client/react-native", () => ({
  Icon: () => null,
  Modal: () => null,
  TextInput: (props: Record<string, unknown>) => React.createElement("TextInput", props),
  copyText: () => undefined,
  useToast: () => ({ show: () => undefined }),
}));
vi.mock("@getpaseo/plugin/client/ui", () => ({ ExternalLink: () => null, Markdown: () => null }));
vi.mock("@getpaseo/plugin/client", () => ({ openExternalUrl: () => undefined, useAgent: () => null, usePaseo: () => ({}), useRpc: () => async () => ({}) }));
const unmount = vi.fn();
const mount = vi.fn((..._: unknown[]) => ({ unmount, updateTypography: () => undefined }));
vi.mock("./web", async (original) => ({
  ...(await original<typeof import("./web")>()),
  canRenderWebIframe: () => true,
  mountSandboxedAppIframe: (...args: unknown[]) => mount(...args),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const { TimelineBlockItem } = await import("./live-ui");

const theme = (foreground: string) => ({ appearance: "dark", colors: { foreground, border: "#111", surface1: "#222" }, fontSize: {} });
const block = (foreground: string) => (
  <TimelineBlockItem
    {...({
      agentId: "a1",
      timestamp: new Date(0),
      theme: theme(foreground),
      layout: { compact: false, platform: "web" },
      playAudio: async () => undefined,
      item: { type: "plugin", kind: "genui-block", version: 1, data: { language: "app", code: "<p>hi</p>", complete: true, fenceIndex: 0 } },
    } as never as React.ComponentProps<typeof TimelineBlockItem>)}
  />
);

describe("app block", () => {
  it("remounts its iframe only when a theme value changes", () => {
    let r!: TestRenderer.ReactTestRenderer;
    act(() => {
      r = TestRenderer.create(block("#fff"), { createNodeMock: () => ({}) });
    });
    act(() => r.update(block("#fff")));
    act(() => r.update(block("#fff")));
    expect(mount).toHaveBeenCalledTimes(1);
    expect(unmount).not.toHaveBeenCalled();
    act(() => r.update(block("#000")));
    expect(mount).toHaveBeenCalledTimes(2);
  });
});
