import { describe, expect, it } from "vitest";
import { parseCliJsonl, parseCliOutput } from "./cli-output.js";

describe("parseCliJsonl", () => {
  it("parses Claude stream-json result events", () => {
    const result = parseCliJsonl(
      [
        JSON.stringify({ type: "init", session_id: "session-123" }),
        JSON.stringify({
          type: "result",
          session_id: "session-123",
          result: "Claude says hello",
          usage: {
            input_tokens: 12,
            output_tokens: 3,
            cache_read_input_tokens: 4,
          },
        }),
      ].join("\n"),
      {
        command: "claude",
        output: "jsonl",
        sessionIdFields: ["session_id"],
      },
      "claude-cli",
    );

    expect(result).toEqual({
      text: "Claude says hello",
      sessionId: "session-123",
      usage: {
        input: 12,
        output: 3,
        cacheRead: 4,
        cacheWrite: undefined,
        total: undefined,
      },
    });
  });

  it("preserves Claude session metadata even when the final result text is empty", () => {
    const result = parseCliJsonl(
      [
        JSON.stringify({ type: "init", session_id: "session-456" }),
        JSON.stringify({
          type: "result",
          session_id: "session-456",
          result: "   ",
          usage: {
            input_tokens: 18,
            output_tokens: 0,
          },
        }),
      ].join("\n"),
      {
        command: "claude",
        output: "jsonl",
        sessionIdFields: ["session_id"],
      },
      "claude-cli",
    );

    expect(result).toEqual({
      text: "",
      sessionId: "session-456",
      usage: {
        input: 18,
        output: undefined,
        cacheRead: undefined,
        cacheWrite: undefined,
        total: undefined,
      },
    });
  });
});

describe("parseCliOutput", () => {
  it("parses structured Codex JSONL even when the backend is configured for text mode", () => {
    const result = parseCliOutput({
      raw: [
        JSON.stringify({ type: "thread.started", thread_id: "thread-123" }),
        JSON.stringify({
          type: "item.completed",
          item: {
            type: "agent_message",
            text: "create an aggressive executable agent action plan",
          },
        }),
        JSON.stringify({
          type: "turn.completed",
          usage: { input_tokens: 10, output_tokens: 5 },
        }),
      ].join("\n"),
      backend: {
        command: "codex",
        output: "text",
        sessionIdFields: ["thread_id"],
      },
      providerId: "codex-cli",
      outputMode: "text",
      fallbackSessionId: "fallback-thread",
    });

    expect(result).toEqual({
      text: "create an aggressive executable agent action plan",
      sessionId: "thread-123",
      usage: {
        input: 10,
        output: 5,
        cacheRead: undefined,
        cacheWrite: undefined,
        total: undefined,
      },
    });
  });

  it("suppresses raw structured JSONL when it has no user-facing message text", () => {
    const result = parseCliOutput({
      raw: [
        JSON.stringify({ type: "thread.started", thread_id: "thread-456" }),
        JSON.stringify({ type: "turn.started" }),
        JSON.stringify({ type: "turn.completed", usage: { input_tokens: 1, output_tokens: 2 } }),
      ].join("\n"),
      backend: {
        command: "codex",
        output: "text",
        sessionIdFields: ["thread_id"],
      },
      providerId: "codex-cli",
      outputMode: "text",
      fallbackSessionId: "fallback-thread",
    });

    expect(result).toEqual({
      text: "",
      sessionId: "thread-456",
    });
  });
});
