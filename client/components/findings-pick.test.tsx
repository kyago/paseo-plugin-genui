// Picking some findings to fix instead of one or all.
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
vi.mock("@getpaseo/plugin/client/ui", () => ({ ExternalLink: () => null }));
vi.mock("@getpaseo/plugin/client", () => ({ openExternalUrl: () => undefined }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const { UiRuntimeContext } = await import("../runtime");
const { Findings } = await import("./dev");

const items = [
  { severity: "high", title: "First" },
  { severity: "low", title: "Second" },
  { severity: "low", title: "Third" },
  { severity: "low", title: "Done", status: "fixed" },
];

function render(run: (actions: { text: string }[]) => Promise<boolean>) {
  const value = { run, platform: "web", compact: false, blockKey: null, monoFont: "mono", setQueued: () => undefined, theme: { colors: new Proxy({}, { get: () => "#000" }) } } as never;
  let r!: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(<UiRuntimeContext.Provider value={value}><Findings props={{ items } as never} /></UiRuntimeContext.Provider>);
  });
  const boxes = () => r.root.findAll((n) => (n.type as unknown) === "Pressable" && n.props.accessibilityRole === "checkbox");
  const label = (n: TestRenderer.ReactTestInstance) => n.findAll((c) => (c.type as unknown) === "Text").flatMap((c) => c.children).join("");
  const fix = () => r.root.findAll((n) => (n.type as unknown) === "Pressable" && /^Fix (all|\d+ selected)$/.test(label(n)))[0]!;
  return { boxes, fix, fixLabel: () => label(fix()) };
}

describe("Findings selection", () => {
  it("sends only the picked open findings, then clears the picks", async () => {
    const run = vi.fn(async (_: { text: string }[]) => true);
    const ui = render(run);
    expect(ui.boxes()).toHaveLength(3);
    expect(ui.fixLabel()).toBe("Fix all");
    act(() => ui.boxes()[0]!.props.onPress());
    act(() => ui.boxes()[2]!.props.onPress());
    expect(run).not.toHaveBeenCalled();
    expect(ui.fixLabel()).toBe("Fix 2 selected");
    await act(async () => ui.fix().props.onPress());
    const text = run.mock.calls[0]![0][0]!.text;
    expect(text).toContain("First");
    expect(text).toContain("Third");
    expect(text).not.toContain("Second");
    expect(ui.fixLabel()).toBe("Fix all");
  });

  it("keeps the picks when sending fails", async () => {
    const ui = render(async () => false);
    act(() => ui.boxes()[1]!.props.onPress());
    await act(async () => ui.fix().props.onPress());
    expect(ui.fixLabel()).toBe("Fix 1 selected");
    act(() => ui.boxes()[1]!.props.onPress());
  });
});
