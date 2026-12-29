// On a phone an app block runs in Paseo's HtmlFrame, or names the way out when Paseo has none.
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
    Platform: { OS: "ios", select: (choices: Record<string, unknown>) => choices.ios ?? choices.default },
  };
});
vi.mock("@getpaseo/plugin/client/react-native", () => ({
  Icon: () => null,
  Modal: () => null,
  TextInput: (props: Record<string, unknown>) => React.createElement("TextInput", props),
  copyText: () => undefined,
  useToast: () => ({ show: () => undefined }),
}));
const host = vi.hoisted(() => ({ HtmlFrame: undefined as unknown }));
vi.mock("@getpaseo/plugin/client/ui", () => ({
  ExternalLink: () => null,
  Markdown: () => null,
  get HtmlFrame() {
    return host.HtmlFrame;
  },
}));
vi.mock("@getpaseo/plugin/client", () => ({ openExternalUrl: () => undefined, useAgent: () => null, usePaseo: () => ({}), useRpc: () => async () => ({}) }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const { TimelineBlockItem } = await import("./live-ui");

const theme = (foreground: string) => ({ appearance: "dark", colors: { foreground, border: "#111", surface1: "#222" }, fontSize: {} });
const block = (foreground: string) => (
  <TimelineBlockItem
    {...({
      agentId: "a1",
      timestamp: new Date(0),
      theme: theme(foreground),
      layout: { compact: false, platform: "ios" },
      playAudio: async () => undefined,
      item: { type: "plugin", kind: "genui-block", version: 1, data: { language: "app", code: "<p>hi</p>", complete: true, fenceIndex: 0 } },
    } as never as React.ComponentProps<typeof TimelineBlockItem>)}
  />
);

describe("app block on a phone", () => {
  it("runs in Paseo's frame, themed, and shows a script error", () => {
    const Frame = (_: { html: string; onError(event: { type: string; message: string }): void }) => null;
    host.HtmlFrame = Frame;
    let r!: TestRenderer.ReactTestRenderer;
    act(() => {
      r = TestRenderer.create(block("#abc"));
    });
    const frame = r.root.findByType(Frame);
    expect(frame.props.html).toContain("--foreground:#abc");
    expect(frame.props.html).toContain("touch-action:manipulation"); // no double-tap zoom
    expect(frame.props.html).toMatch(/<p>hi<\/p>$/);
    const before = frame.props.html;
    act(() => frame.props.onError({ type: "navigation", message: "blocked link" }));
    expect(JSON.stringify(r.toJSON())).not.toContain("blocked link");
    act(() => frame.props.onError({ type: "script", message: "x is not defined" }));
    expect(JSON.stringify(r.toJSON())).toContain("x is not defined");
    expect(r.root.findByType(Frame).props.html).toBe(before);
  });

  it("keeps the notice when Paseo has no HtmlFrame", () => {
    host.HtmlFrame = undefined;
    let r!: TestRenderer.ReactTestRenderer;
    act(() => {
      r = TestRenderer.create(block("#abc"));
    });
    expect(JSON.stringify(r.toJSON())).toContain("open on desktop");
  });
});
