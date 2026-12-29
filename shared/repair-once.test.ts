// One automatic repair per user message, even when the request has left the timeline page.
import { describe, expect, it, vi } from "vitest";
import contribute from "../index.server";
import { isRepairRequest } from "./fallback";
import { genuiSettings } from "./settings";

function setup(send: (text: string) => Promise<void>) {
  const events = new Map<string, (event: any, context: any) => Promise<void>>();
  const values = genuiSettings.schema.parse({});
  contribute({
    registerSettings: () => ({ read: async () => ({ status: "ready", revision: "1", values }), subscribe: () => () => undefined }),
    before: () => undefined,
    on: (name: string, handler: any) => events.set(name, handler),
    handle: () => undefined,
  } as never);
  const entries = [{ seqStart: 90, seqEnd: 90, item: { type: "assistant_message", text: "```ui\nCard(\n```" } }];
  const paseo = { agents: { ref: () => ({ send, timeline: { refetch: async () => ({ error: null, entries }) } }) } };
  return (kind = "completed") => events.get("agent.turn_ended")!({ agent: { id: "a1" }, outcome: { kind } }, { paseo });
}

describe("automatic repair", () => {
  it("does not repeat after its own turn, and works again on the next one", async () => {
    const send = vi.fn(async (_: string) => undefined);
    const endTurn = setup(send);
    await endTurn();
    expect(isRepairRequest(send.mock.calls[0]![0])).toBe(true);
    await endTurn();
    expect(send).toHaveBeenCalledTimes(1);
    await endTurn();
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("a canceled repair turn does not block the next repair", async () => {
    const send = vi.fn(async (_: string) => undefined);
    const endTurn = setup(send);
    await endTurn();
    await endTurn("canceled");
    await endTurn();
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("only its own message counts as a repair request", () => {
    expect(isRepairRequest("[genui] what is this?")).toBe(false);
  });
});
