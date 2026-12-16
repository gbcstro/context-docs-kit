---
name: mcp-engineering
description: Use when designing, implementing, reviewing, or evaluating a Model Context Protocol (MCP) server in TypeScript (SDK v2 @modelcontextprotocol/server or v1 migration) or Python (FastMCP). Guides protocol doc lookup, workflow-oriented tool design, outputSchema/structuredContent, stateless Streamable HTTP, MCP Inspector verification, security boundaries, and 10-question XML agent evaluation suites.
license: MIT
---

# MCP Engineering

Build Model Context Protocol servers that AI agents can use reliably on the first try — with clear tool boundaries, strict input/output schemas, bounded payloads, MCP Inspector verification, and deterministic evaluations.

## Shared Context

Read `references/hosts.md`, `references/dependencies.md`, `references/closing-questions.md`, and `references/ecosystem.md` as needed. Load `references/evaluation-and-sdk.md` for SDK v2 migration details and the 10-question XML evaluation rubric.

---

## Phase 1 — Research & Tool Ergonomics

1. **Fetch current protocol docs first:** Check `https://modelcontextprotocol.io/sitemap.xml` and fetch the relevant `.md` spec pages before writing server code, alongside the target service's official API docs, auth, rate limits, and pagination semantics.
2. **Design workflow tools, not blind 1:1 REST wrappers:** Group high-frequency multi-step sequences into cohesive task-oriented tools alongside essential primitives.
3. **Consistent naming & discoverability:** Prefix every tool with the service name (`<service>_<action>`, e.g., `billing_list_invoices`) and write unambiguous descriptions stating inputs, side effects, and return shape.
4. **Protect the agent's context window:**
   - Support `limit` / `cursor` pagination and concise `format: "concise" | "detailed"` modes.
   - Truncate oversized responses cleanly with a clear hint on how to narrow the query.
5. **Actionable errors:** Return errors that tell the model *how to recover* (missing field, valid enum values, next cursor), never opaque stack traces.

---

## Phase 2 — Implementation (TypeScript or Python)

- **TypeScript (SDK v2 preferred):**
  - Use **v2 (`@modelcontextprotocol/server`)** for new servers; `@modelcontextprotocol/sdk` (v1) is maintenance-only. Use the official v1-to-v2 codemod when upgrading, and **never mix v1 and v2 imports** in the same package.
  - Validate inputs with `zod`, declare **`outputSchema`** alongside returning **`structuredContent`** (plus concise text fallback) so clients parse typed results reliably, and set explicit tool annotations (`readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint`).
- **Python:** Use `FastMCP` (`mcp.server.fastmcp`) with typed Pydantic models, structured outputs, and async I/O (`httpx`).
- **Transport & Logging:**
  - **`stdio`:** **Never write logs to `stdout`** (it corrupts JSON-RPC framing); log exclusively to `stderr`.
  - **Streamable HTTP:** Prefer **stateless JSON response mode** (`sessionIdGenerator: undefined`, `enableJsonResponse: true`) for horizontally scalable servers unless stateful subscriptions are explicitly required; validate `Origin`, enforce auth middleware, and set request timeouts.
- **Secrets:** Read credentials strictly from environment variables or OS secret stores — never hardcode keys or echo tokens in tool outputs or errors.

---

## Phase 3 — Security, Inspector & Code Quality Review

Verify before shipping:
1. Every external input, file path, and URL is validated against path traversal and SSRF.
2. Shared HTTP client, retry/backoff, and error-mapping helpers are not duplicated across tools.
3. Destructive tools clearly declare `destructiveHint: true` and confirm irreversible targets.
4. Run build/type-check (`tsc --noEmit` / `pyright`), unit tests, and **MCP Inspector** (`npx @modelcontextprotocol/inspector <command>`) to verify tool discovery, schemas, and live responses end-to-end.

---

## Phase 4 — Agent Evaluation Suite

Load `references/evaluation-and-sdk.md` and write a **10-question XML evaluation suite** (`<evaluation><qa_pair>`) of realistic, **multi-hop**, **time-invariant**, **verifiable single-answer** read-only tasks. Refine tool names, schemas, or error messages wherever evaluation traces show repeated model confusion.
