import { describe, expect, it } from "vitest";
import {
  detectStructuredJsonlSessionId,
  looksLikeStructuredJsonlEventStream,
} from "./structured-jsonl.js";

describe("structured JSONL helpers", () => {
  it("detects Codex-style event streams", () => {
    const raw = [
      JSON.stringify({ type: "thread.started", thread_id: "thread-123" }),
      JSON.stringify({ type: "turn.started" }),
      JSON.stringify({
        type: "item.completed",
        item: { type: "agent_message", text: "hi" },
      }),
    ].join("\n");

    expect(looksLikeStructuredJsonlEventStream(raw)).toBe(true);
  });

  it("extracts a session id from common JSONL ids", () => {
    const raw = [
      JSON.stringify({ type: "thread.started", thread_id: "thread-123" }),
      JSON.stringify({ type: "turn.completed" }),
    ].join("\n");

    expect(detectStructuredJsonlSessionId(raw, ["session_id", "thread_id"])).toBe("thread-123");
  });
});
