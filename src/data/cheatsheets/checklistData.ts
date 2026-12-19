export interface ChecklistGroup {
  section: string;
  items: { id: string; text: string }[];
}

export const READINESS_CHECKLIST: ChecklistGroup[] = [
  {
    section: '1. Architecture and contracts',
    items: [
      { id: 'ac-1', text: 'Functional requirements and measurable acceptance criteria are documented.' },
      { id: 'ac-2', text: 'The simplest viable baseline has been evaluated.' },
      { id: 'ac-3', text: 'Each component has a purpose, input/output contract, owner, and failure behavior.' },
      { id: 'ac-4', text: 'Control flow is explicit; model-delegated decisions are identified.' },
      { id: 'ac-5', text: 'Critical business invariants are enforced by code and authoritative services.' },
      { id: 'ac-6', text: 'Conversation, task, business, and model context state are distinguished.' },
    ],
  },
  {
    section: '2. Security and privacy',
    items: [
      { id: 'sp-1', text: 'Identity and tenant scope are verified and propagated server-side.' },
      { id: 'sp-2', text: 'Authorization is enforced at the tool and resource boundary.' },
      { id: 'sp-3', text: 'Retrieved evidence and tool results are treated as untrusted input.' },
      { id: 'sp-4', text: 'Tool privileges, network access, and data disclosure are scoped.' },
      { id: 'sp-5', text: 'Sensitive actions require explicit policy and operation-bound approval where necessary.' },
      { id: 'sp-6', text: 'Secrets, logs, artifacts, backups, and evaluation datasets follow retention and access policy.' },
      { id: 'sp-7', text: 'Cross-tenant cache and retrieval isolation is tested.' },
      { id: 'sp-8', text: 'Outbound channels (rendered links/images, outbound tools, shared writes) are allowlisted and tested against exfiltration.' },
    ],
  },
  {
    section: '3. Inference and efficiency',
    items: [
      { id: 'ie-1', text: 'Model choice is justified by task-specific evaluations.' },
      { id: 'ie-2', text: 'Model, prompt, tool schema, and retrieval versions are tracked.' },
      { id: 'ie-3', text: 'Context and output budgets reserve room for completion.' },
      { id: 'ie-4', text: 'Deadlines, cost, token, and tool-call limits are enforced in code.' },
      { id: 'ie-5', text: 'Rate limits, admission control, and overload behavior are tested.' },
      { id: 'ie-6', text: 'TTFT, TPOT, tail latency, concurrency, and cost per accepted task are measured.' },
      { id: 'ie-7', text: 'Capacity plan covers prefill & decode token rates, reasoning tokens, target utilization, and tail latency under load.' },
      { id: 'ie-8', text: 'Cache keys, invalidation, access, and freshness semantics are defined.' },
      { id: 'ie-9', text: 'Fallback models meet the same privacy and safety constraints.' },
    ],
  },
  {
    section: '4. Execution and reliability',
    items: [
      { id: 'er-1', text: 'Retryable errors and permanent errors are distinguished.' },
      { id: 'er-2', text: 'Write operations have deduplication and reconciliation mechanisms.' },
      { id: 'er-3', text: 'Long-running tasks persist state and checkpoints where needed.' },
      { id: 'er-4', text: 'Agent loops have hard termination limits and no-progress detection.' },
      { id: 'er-5', text: 'Human approval expiration, rejection, and task cancellation are handled.' },
      { id: 'er-6', text: 'Streaming policy prevents premature release of sensitive or invalid results.' },
      { id: 'er-7', text: 'Partial completion and uncertain outcomes are communicated accurately.' },
    ],
  },
  {
    section: '5. Evaluation and operations',
    items: [
      { id: 'eo-1', text: 'Unit and integration tests cover deterministic components.' },
      { id: 'eo-2', text: 'Evaluations cover representative requests, edge cases, and high-risk scenarios.' },
      { id: 'eo-3', text: 'Factual claims and side effects are evaluated against appropriate evidence.' },
      { id: 'eo-4', text: 'Human-calibrated evaluation is used where deterministic scoring is unavailable.' },
      { id: 'eo-5', text: 'Quality, safety, latency, and cost have separate release gates.' },
      { id: 'eo-6', text: 'Comparisons between versions report confidence intervals and use paired analysis on shared cases.' },
      { id: 'eo-7', text: 'Traces correlate model calls, retrieval, tool actions, validation, and final status.' },
      { id: 'eo-8', text: 'Load tests, fault injection, canary rollout, and rollback are supported as appropriate.' },
      { id: 'eo-9', text: 'Production failures can be converted into controlled regression cases.' },
    ],
  },
];
