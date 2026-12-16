# MCP SDK v2 Notes & 10-Question Evaluation Rubric

## 1. TypeScript SDK v2 vs. v1 Notes
- **New servers:** Install `@modelcontextprotocol/server` (v2) with `zod`.
- **Existing v1 servers (`@modelcontextprotocol/sdk`):** Maintenance-only upstream. When upgrading, run the official v1-to-v2 codemod and verify zero mixed imports (`@modelcontextprotocol/sdk/*` + `@modelcontextprotocol/server/*`) remain in `package.json` or `src/`.
- **Structured outputs:** Define `outputSchema` on read/query tools and return both `structuredContent` (matching the schema) and a short `content: [{ type: 'text', text: ... }]` summary.
- **Stateless Streamable HTTP:** Instantiate a fresh transport/request handler per HTTP request with JSON response mode enabled (`enableJsonResponse: true`) so requests scale behind any load balancer without sticky sessions.
- **Live verification:** Run `npx @modelcontextprotocol/inspector <server-cmd>` to test `tools/list`, schema validation, `structuredContent`, and error recovery before writing evaluations.

---

## 2. 10-Question Agent Evaluation Suite Rubric

Create 10 read-only evaluation questions saved as XML to test whether an LLM can actually solve real workflows using your MCP server.

### Question Quality Criteria
1. **Multi-hop:** Each question requires chaining 2+ tool calls (e.g., search → fetch details → cross-reference) rather than a single trivial lookup.
2. **Time-invariant:** Answers must not drift as days pass (anchor to fixed historical ranges, immutable IDs, or deterministic fixture snapshots — never "how many items were created today").
3. **Verifiable single answer:** Each `<answer>` must be a single exact string, number, ID, or canonical name that can be checked unambiguously.
4. **Tool-dependent:** Unanswerable from pretraining memory alone; requires calling the server's tools.
5. **Read-only & independent:** Questions must not mutate state or depend on the order of other questions.

### Canonical XML Format
```xml
<evaluation>
  <qa_pair>
    <question>Find the invoice with the highest amount in Q1 2025 for customer "Acme Corp" and return its invoice ID.</question>
    <answer>inv_2025_0042</answer>
  </qa_pair>
  <!-- 9 more independent, multi-hop, time-invariant qa_pair entries -->
</evaluation>
```

### Iteration Loop
Run the suite against a fresh agent session with only your MCP server tools enabled:
- Inspect every wrong answer or excessive retry loop.
- Fix root causes in tool descriptions, parameter names, `outputSchema`, pagination hints, or actionable error messages — then re-run until accuracy is consistently high.
