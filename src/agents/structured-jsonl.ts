import { isRecord } from "../utils.js";

type ParsedStructuredJsonlRecord = {
  raw: Record<string, unknown>;
  type?: string;
  item?: Record<string, unknown> | null;
  threadId?: string;
  sessionId?: string;
};

function parseStructuredJsonlRecords(raw: string): ParsedStructuredJsonlRecord[] {
  return raw
    .split(/\r?\n/g)
    .map((line) => line.trim())
    .filter(Boolean)
    .flatMap((line) => {
      try {
        const parsed = JSON.parse(line);
        if (!isRecord(parsed)) {
          return [];
        }
        const item = isRecord(parsed.item) ? parsed.item : null;
        return [
          {
            raw: parsed,
            type: typeof parsed.type === "string" ? parsed.type : undefined,
            item,
            threadId: typeof parsed.thread_id === "string" ? parsed.thread_id.trim() : undefined,
            sessionId: typeof parsed.session_id === "string" ? parsed.session_id.trim() : undefined,
          },
        ];
      } catch {
        return [];
      }
    });
}

export function looksLikeStructuredJsonlEventStream(raw: string): boolean {
  const records = parseStructuredJsonlRecords(raw);
  if (records.length === 0) {
    return false;
  }
  for (const record of records) {
    const itemType = typeof record.item?.type === "string" ? record.item.type : "";
    if (
      record.type === "thread.started" ||
      record.type === "turn.started" ||
      record.type === "turn.completed" ||
      record.type === "item.started" ||
      record.type === "item.completed" ||
      itemType === "command_execution" ||
      itemType === "agent_message"
    ) {
      return true;
    }
  }
  return records.length > 0;
}

export function detectStructuredJsonlSessionId(
  raw: string,
  sessionIdFields?: string[],
): string | undefined {
  const records = parseStructuredJsonlRecords(raw);
  for (const record of records) {
    if (sessionIdFields?.length) {
      for (const field of sessionIdFields) {
        const value = record.raw[field];
        if (typeof value === "string" && value.trim()) {
          return value.trim();
        }
      }
    }
    if (record.sessionId) {
      return record.sessionId;
    }
    if (record.threadId) {
      return record.threadId;
    }
  }
  return undefined;
}
