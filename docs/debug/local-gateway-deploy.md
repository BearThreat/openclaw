---
summary: Canonical local source-to-gateway deploy, restart, and verification flow for Linux systemd user installs
read_when:
  - You changed source and need to confirm the live local gateway is actually running it
  - You run OpenClaw as a systemd user service on Linux
  - You want a repeatable restart + verification checklist after a hotfix
title: "Local Gateway Deploy"
---

# Local Gateway Deploy

## Goal

Use one repeatable flow so source changes, built artifacts, and the running gateway service do not drift apart.

## Canonical flow

1. Make and verify the source change.

   ```bash
   pnpm exec vitest run --config vitest.agents.config.ts src/agents/cli-output.test.ts --pool forks
   ```

2. Build the runtime artifacts the gateway service actually runs.

   ```bash
   pnpm build
   ```

   If the repo has unrelated failures, do not assume source changes are live just because files in `src/` changed.

3. Restart the local gateway service.

   ```bash
   systemctl --user restart openclaw-gateway.service
   ```

4. Confirm the service is healthy.

   ```bash
   systemctl --user status openclaw-gateway.service --no-pager -l
   openclaw gateway status --deep
   ```

5. Verify the running artifact contains the expected fix.

   ```bash
   grep -n "detectStructuredJsonlSessionId\|looksLikeStructuredJsonlEventStream" dist/cli-runner-*.js
   ```

6. Verify a user-visible behavior path, not just structure.
   - Send a real Telegram probe that exercises the affected runtime.
   - Confirm the chat receives human-facing text instead of raw JSONL event records.

## Notes

- On this setup, multiple local agents share the same `openclaw-gateway.service`, so one verified gateway restart updates all local agents on this machine.
- Emergency direct patching of `dist/` is acceptable only as a temporary hotfix. The durable state is source + reproducible build + restart.
