// Typing in a field must redraw only the nodes whose evaluated props changed.
import React from "react";
import TestRenderer, { act } from "react-test-renderer";
import { expect, it, vi } from "vitest";

vi.mock("react-native", () => ({ View: () => null, Text: () => null, StyleSheet: { hairlineWidth: 1 }, Platform: { OS: "ios" } }));
vi.mock("@getpaseo/plugin/client/react-native", () => ({}));
vi.mock("@getpaseo/plugin/client/ui", () => ({}));
vi.mock("@getpaseo/plugin/client", () => ({}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const { compile, evaluate, initialState } = await import("../shared/core");
const { registerRenderers, RenderNodes } = await import("./node-renderer");

const renders = { Image: 0, TextArea: 0 };
registerRenderers(
  {
    Card: ({ props }: { props: { children: never } }) => <RenderNodes nodes={props.children} />,
    Image: () => (renders.Image++, null),
    TextArea: () => (renders.TextArea++, null),
  } as never,
  () => null,
);

it("leaves an unchanged sibling alone when a bound value changes", () => {
  const { program } = compile('$memo = ""\nCard("c", [Image("a.png"), TextArea($memo)])');
  const roots = (memo: string) => evaluate(program, { ...initialState(program), memo }).roots;
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => void (tree = TestRenderer.create(<RenderNodes nodes={roots("")} isolate />)));
  expect(renders).toEqual({ Image: 1, TextArea: 1 });
  act(() => tree.update(<RenderNodes nodes={roots("typed")} isolate />));
  expect(renders).toEqual({ Image: 1, TextArea: 2 });
});
