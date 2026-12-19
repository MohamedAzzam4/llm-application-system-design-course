import type { Lesson } from '../../engine/types';
import { chip, ent, link, pkt, scene } from './helpers';

export const MOD05_LESSONS: Lesson[] = [
  {
    id: 'typed-tools-safety',
    moduleId: 'mod05',
    order: 14,
    title: 'Typed Tools & Execution Safety',
    subtitle: 'Why a tool call is a proposal, how schemas differ from permissions, and 7 rules for LLM-friendly tools.',
    sourceChapters: 'Ch. 10.1–10.2, 10.5',
    durationMin: 11,
    difficulty: 'Intermediate',
    objectives: [
      'Separate argument validation (JSON Schema) from runtime authorization and ownership checks',
      'Apply the 7 tool-design guidelines (task-level tools, bounded outputs, actionable errors)',
      'Understand what MCP standardizes vs what the execution runtime must still enforce',
    ],
    concepts: [
      { term: 'Typed tool contract', step: 1 },
      { term: 'Execution safety pipeline', step: 3 },
      { term: 'Tool design guidelines', step: 6 },
      { term: 'MCP & runtime boundary', step: 8 },
    ],
    steps: [
      {
        shortTitle: 'Proposal ≠ action',
        badge: 'CONCEPT',
        title: 'A tool call is only a proposal',
        body: [
          'When an LLM emits `lookup_invoice(invoice_id="inv_882")`, it is proposing an action, not executing it. A JSON Schema (`additionalProperties: false`) describes argument syntax — it says nothing about whether the authenticated user owns `inv_882`.',
        ],
        metrics: [
          chip('schema', 'JSON SCHEMA', 'Validates args', 'good'),
          chip('auth', 'OWNERSHIP', 'Runtime check', 'good'),
        ],
        scene: scene(
          [
            ent('llm', 'LLM Proposal', -1.8, 0, 'purple', 'llm'),
            ent('rt', 'Tool Runtime', 0, 0, 'green', 'shield', {
              pill: { text: 'schema + auth + deadline', tone: 'good' },
            }),
            ent('biz', 'Billing API', 1.8, 0, 'blue', 'db'),
          ],
          [
            link('l1', 'llm', 'rt'),
            link('l2', 'rt', 'biz', 'beat'),
          ],
          [
            pkt('l1', 'tool', 1500, 800),
            pkt('l2', 'retrieve', 1500, 800, { delayMs: 400, arrivalFx: 'ok' }),
          ],
          ['tool', 'retrieve']
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: 'Least privilege',
        badge: 'PROBLEM',
        title: 'Never hand the tool runtime a universal admin token',
        body: [
          'If your tool executor uses one global service-role key without verifying object ownership against the gateway’s principal, indirect prompt injection can trick the model into reading or modifying another customer’s records.',
        ],
        metrics: [
          chip('cred', 'SERVICE KEY', 'Universal = Danger', 'bad', true),
        ],
        scene: scene(
          [
            ent('llm', 'Injected Proposal', -1.8, 0, 'purple', 'llm'),
            ent('rt', 'Admin-Key Runtime', 0, 0, 'red', 'block', { status: 'error' }),
            ent('other', 'Other Tenant DB!', 1.8, 0, 'red', 'db', { status: 'error' }),
          ],
          [
            link('l1', 'llm', 'rt', 'cut'),
            link('l2', 'rt', 'other', 'cut'),
          ],
          [pkt('l2', 'poison', 1400, 800, { arrivalFx: 'fail' })],
          ['poison']
        ),
      },
      {
        shortTitle: 'Safety pipeline',
        badge: 'SOLUTION',
        title: 'Schema → Auth → Sensitive Write? → Approval → Execute',
        body: [
          'Every tool call traverses a strict runtime pipeline: (1) Valid schema? (2) Authorized action & object for this principal? (3) If sensitive write, valid signed approval tied to exact params & expiry? (4) Attach idempotency key, execute with deadline, and persist typed outcome.',
        ],
        metrics: [
          chip('s1', 'SCHEMA', 'Typed error', 'good'),
          chip('s2', 'AUTHZ', 'Deny + Audit', 'good'),
          chip('s3', 'WRITE', 'Signed Approval', 'good', true),
        ],
        scene: scene(
          [
            ent('prop', 'Proposed Call', -2.6, 0, 'purple', 'llm'),
            ent('sch', '1. Schema', -1.1, 0, 'orange', 'verifier'),
            ent('auth', '2. AuthZ', 0.3, 0.2, 'green', 'shield'),
            ent('app', '3. Approval', 2.0, -1.6, 'orange', 'human'),
            ent('exec', '4. Idemp Exec', 2.2, 0.9, 'blue', 'db'),
          ],
          [
            link('l1', 'prop', 'sch'),
            link('l2', 'sch', 'auth'),
            link('l3', 'auth', 'app', 'dashed'),
            link('l4', 'auth', 'exec', 'beat'),
            link('l5', 'app', 'exec', 'beat'),
          ],
          [
            pkt('l1', 'tool', 1800, 600),
            pkt('l2', 'tool', 1800, 600, { delayMs: 250 }),
            pkt('l4', 'back', 1800, 700, { delayMs: 650, arrivalFx: 'ok' }),
            pkt('l5', 'back', 1800, 700, { delayMs: 800, arrivalFx: 'ok' }),
          ],
          ['tool', 'back']
        ),
      },
      {
        shortTitle: 'Operation approval',
        badge: 'INSIGHT',
        title: 'Free-text model prose is NEVER an approval',
        body: [
          'Treat human approval as a cryptographic or database-backed record bound to the exact `(principal, operation, arguments, expiry)`. A model saying *"The user confirmed the refund"* inside chat text does not authorize money movement.',
        ],
        metrics: [
          chip('bind', 'APPROVAL BINDING', 'Hash(op + args + exp)', 'good'),
        ],
        scene: scene(
          [
            ent('chat', 'Model Chat Text', -1.4, -0.6, 'purple', 'llm'),
            ent('app', 'Signed Approval Record', -1.4, 0.8, 'green', 'human', {
              pill: { text: 'validates op_hash', tone: 'good' },
            }),
            ent('gate', 'Write Gate', 1.0, 0.1, 'green', 'shield'),
          ],
          [
            link('l1', 'chat', 'gate', 'off'),
            link('l2', 'app', 'gate', 'beat'),
          ],
          [pkt('l2', 'back', 1400, 800, { arrivalFx: 'ok' })],
          ['back']
        ),
      },
      {
        shortTitle: 'Task-level tools',
        badge: 'TECHNIQUE',
        title: 'Tool design #1–3: Task-level, constrained, bounded',
        body: [
          'The model cannot read your source code; it infers usage from names, descriptions, and errors. **1.** Describe *when* to use and not use the tool. **2.** Prefer task-level tools (`find_customer_invoices`) over thin list/filter/page wrappers. **3.** Constrain arguments with enums and formats.',
        ],
        metrics: [
          chip('gran', 'GRANULARITY', 'Task-level', 'good'),
          chip('enums', 'CONSTRAINTS', 'Enums & formats', 'good'),
        ],
        scene: scene(
          [
            ent('thin', '4 Thin Wrappers', -1.3, -0.7, 'orange', 'block', { status: 'dim' }),
            ent('task', '1 Task-Level Tool', -1.3, 0.7, 'green', 'block', {
              pill: { text: 'fewer round trips', tone: 'good' },
            }),
            ent('llm', 'LLM Caller', 1.1, 0, 'purple', 'llm'),
          ],
          [
            link('l1', 'llm', 'thin', 'off'),
            link('l2', 'llm', 'task', 'beat'),
          ],
          [pkt('l2', 'tool', 1400, 800, { arrivalFx: 'ok' })],
          ['tool']
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: 'Actionable errors',
        badge: 'TECHNIQUE',
        title: 'Tool design #4–7: Bounded outputs & actionable errors',
        body: [
          '**4.** Return typed, paginated/truncated results so one 50k-token dump never floods context. **5.** Return actionable errors (`"invoice_id not found for account"` instead of `"error 400"`). **6.** Separate read tools from write tools. **7.** Version tool schemas — editing a description changes behavior!',
        ],
        metrics: [
          chip('err', 'ERRORS', 'Actionable hints', 'good'),
          chip('rw', 'READ vs WRITE', 'Split permissions', 'good'),
        ],
        scene: scene(
          [
            ent('ro', 'Read Tools (Cheap)', -1.2, -0.7, 'blue', 'db'),
            ent('wr', 'Write Tools (Gated)', -1.2, 0.7, 'orange', 'shield'),
            ent('rt', 'Bounded Runtime', 1.1, 0, 'green', 'block', {
              pill: { text: 'paginated + typed', tone: 'good' },
            }),
          ],
          [
            link('l1', 'ro', 'rt', 'beat'),
            link('l2', 'wr', 'rt', 'dashed'),
          ],
          [pkt('l1', 'retrieve', 1500, 800, { arrivalFx: 'ok' })],
          ['retrieve']
        ),
      },
      {
        shortTitle: 'MCP boundary',
        badge: 'INSIGHT',
        title: 'Standard protocols (MCP) do not replace runtime safety',
        body: [
          'The Model Context Protocol (MCP) standardizes how tools are described and invoked across clients and models. **Validation, tenant authorization, approval enforcement, and idempotency still belong to your execution runtime.**',
        ],
        metrics: [
          chip('mcp', 'MCP', 'Wire protocol', 'neutral'),
          chip('sec', 'SAFETY', 'Runtime responsibility', 'good'),
        ],
        scene: scene(
          [
            ent('mcp', 'MCP Interface', -1.2, 0, 'blue', 'block'),
            ent('rt', 'Your Safety Runtime', 1.0, 0, 'green', 'shield', {
              pill: { text: 'auth + idempotency', tone: 'good' },
            }),
          ],
          [link('l1', 'mcp', 'rt', 'beat')],
          [pkt('l1', 'tool', 1400, 800, { arrivalFx: 'ok' })],
          ['tool']
        ),
        unlocksObjectiveIdx: 2,
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'Tool runtime checklist',
        body: [
          'Treat tool calls as proposals, check ownership in both runtime and downstream service, split reads from writes, and keep tool outputs bounded and errors actionable.',
        ],
        metrics: [
          chip('r1', 'PROPOSAL', 'Validate + AuthZ', 'good'),
          chip('r2', 'OUTPUT', 'Typed & bounded', 'good'),
        ],
        scene: scene(
          [
            ent('llm', 'LLM', -1.6, 0, 'purple', 'llm'),
            ent('rt', 'Safe Runtime', 0, 0, 'green', 'shield'),
            ent('svc', 'Scoped Service', 1.6, 0, 'blue', 'db'),
          ],
          [
            link('l1', 'llm', 'rt'),
            link('l2', 'rt', 'svc', 'beat'),
          ],
          [
            pkt('l1', 'tool', 1500, 700),
            pkt('l2', 'back', 1500, 700, { reverse: true, delayMs: 400, arrivalFx: 'ok' }),
          ],
          ['tool', 'back']
        ),
      },
    ],
  },

  {
    id: 'idempotency-durable-approvals',
    moduleId: 'mod05',
    order: 15,
    title: 'Idempotency, Uncertain Writes & Approvals',
    subtitle: 'Handling lost-response timeouts without duplicate refunds, plus durable human-in-the-loop suspend/resume.',
    sourceChapters: 'Ch. 10.3–10.4',
    durationMin: 10,
    difficulty: 'Intermediate',
    objectives: [
      'Explain the four possible states of the world when a write tool call times out',
      'Prevent duplicate side effects using an operation store and atomic idempotency keys',
      'Implement durable suspend/resume for human approvals with expiration and revalidation',
    ],
    concepts: [
      { term: 'Uncertain write outcome', step: 1 },
      { term: 'Idempotency key & reconciliation', step: 3 },
      { term: 'Effectively-once business effects', step: 5 },
      { term: 'Durable human approval', step: 7 },
    ],
    steps: [
      {
        shortTitle: 'Timeout ambiguity',
        badge: 'PROBLEM',
        title: 'A refund request timed out. Did it happen?',
        body: [
          'When a payment API times out, four realities are indistinguishable from the caller’s side: (1) never reached payment service, (2) still executing, (3) **committed with response lost**, or (4) rolled back.',
          'Blindly retrying with a fresh request or letting an LLM loop re-call `refund` can **double-charge or double-refund** the customer!',
        ],
        metrics: [
          chip('net', 'HTTP RESULT', 'Timeout (Ambiguous)', 'bad', true),
          chip('risk', 'BLIND RETRY', 'Duplicate refund!', 'bad', true),
        ],
        scene: scene(
          [
            ent('wf', 'Workflow', -1.8, 0, 'green', 'block'),
            ent('pay', 'Payment Service', 0.4, 0, 'blue', 'db', {
              pill: { text: 'committed? response lost!', tone: 'bad' },
            }),
          ],
          [link('l1', 'wf', 'pay', 'cut')],
          [pkt('l1', 'poison', 1400, 900, { arrivalFx: 'fail' })],
          ['poison']
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: 'Record pending',
        badge: 'TECHNIQUE',
        title: 'Persist a pending operation + idempotency key first',
        body: [
          'Before calling the payment service, write a row in your **Operation Store** (`operation_id`, `idempotency_key`, `status: pending`, `params_hash`). Never generate a new key on retry of the same logical operation.',
        ],
        metrics: [
          chip('op', 'OP STORE', 'Pending + Key', 'good', true),
        ],
        scene: scene(
          [
            ent('wf', 'Workflow', -1.8, 0, 'green', 'block'),
            ent('ops', 'Operation Store', -0.1, -0.9, 'blue', 'db', {
              pill: { text: 'idemp_key=op_77', tone: 'good' },
            }),
            ent('pay', 'Payment Service', 1.4, 0, 'blue', 'db'),
          ],
          [
            link('l1', 'wf', 'ops', 'beat'),
            link('l2', 'wf', 'pay'),
          ],
          [
            pkt('l1', 'audit', 1600, 700, { arrivalFx: 'ok' }),
            pkt('l2', 'tool', 1600, 800, { delayMs: 350 }),
          ],
          ['audit', 'tool']
        ),
      },
      {
        shortTitle: 'Atomic dedup',
        badge: 'SOLUTION',
        title: 'Reconcile via status query or same idempotency key',
        body: [
          'On timeout, query operation status or retry with the **exact same idempotency key**. The receiving service deduplicates atomically and returns the confirmed existing outcome, which you record as terminal.',
        ],
        whatChanged: [
          { op: '+', text: 'Atomic deduplication by idempotency key on Payment Service' },
          { op: '~', text: 'Retry returns confirmed original refund without duplicating' },
        ],
        metrics: [
          chip('eff', 'BUSINESS EFFECT', 'Effectively-once ✓', 'good', true),
          chip('dup', 'DUPLICATES', '0', 'good'),
        ],
        scene: scene(
          [
            ent('wf', 'Workflow', -1.8, 0, 'green', 'block'),
            ent('ops', 'Operation Store', 0, -1.0, 'blue', 'db'),
            ent('pay', 'Payment Service', 1.4, 0, 'blue', 'db', {
              pill: { text: 'dedup key=op_77', tone: 'good' },
            }),
          ],
          [
            link('l1', 'wf', 'pay', 'beat'),
            link('l2', 'wf', 'ops', 'beat'),
          ],
          [
            pkt('l1', 'tool', 1500, 700),
            pkt('l1', 'back', 1500, 700, { reverse: true, delayMs: 500, arrivalFx: 'ok' }),
          ],
          ['tool', 'back']
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: 'Honest pending',
        badge: 'INSIGHT',
        title: 'Never say "refund completed" while reconciliation is pending',
        body: [
          'If reconciliation hasn’t confirmed a terminal state yet, return `pending` to the user and schedule background reconciliation or manual review. Do not let network delivery claims ("exactly-once network") fool you — aim for **effectively-once business effects**.',
        ],
        metrics: [
          chip('ux', 'USER STATUS', 'Pending (honest)', 'warn'),
        ],
        scene: scene(
          [
            ent('ops', 'Status: Uncertain', -1.2, 0, 'orange', 'db'),
            ent('user', 'Honest "Pending" UI', 1.0, 0, 'slab', 'device'),
          ],
          [link('l1', 'ops', 'user', 'dashed')],
          [pkt('l1', 'slow', 1600, 900)],
          ['slow']
        ),
      },
      {
        shortTitle: 'Open HTTP trap',
        badge: 'PROBLEM',
        title: 'Human approval cannot hold an HTTP connection open',
        body: [
          'Approvals, multi-step investigations, and batch jobs take seconds to hours. Keeping an in-memory HTTP worker blocked leaks connections and loses state on deploy/restart.',
        ],
        metrics: [
          chip('http', 'OPEN SOCKET', 'Drops on timeout!', 'bad'),
        ],
        scene: scene(
          [
            ent('req', 'Open HTTP Request', -1.5, 0, 'slab', 'device'),
            ent('hum', 'Reviewer (15 min)', 0.9, 0, 'orange', 'human', { status: 'warn' }),
          ],
          [link('l1', 'req', 'hum', 'cut')],
          [pkt('l1', 'slow', 1400, 1200, { arrivalFx: 'fail' })],
          ['slow']
        ),
      },
      {
        shortTitle: 'Durable suspend',
        badge: 'SOLUTION',
        title: 'Checkpoint state, suspend, and emit progress',
        body: [
          'Persist a task record + proposed operation hash, suspend the workflow cleanly, and notify the approver. Expose `GET /v1/tasks/{id}` and SSE events so clients see progress without holding execution threads.',
        ],
        whatChanged: [
          { op: '+', text: 'Durable Task & Approval tables suspend execution cleanly' },
        ],
        metrics: [
          chip('state', 'DURABLE STATE', 'Checkpointed', 'good', true),
          chip('thread', 'WORKER THREAD', 'Freed immediately', 'good'),
        ],
        scene: scene(
          [
            ent('wf', 'Durable Workflow', -1.8, 0, 'green', 'block'),
            ent('db', 'Task + Approval DB', 0, -0.9, 'blue', 'db', {
              pill: { text: 'status: awaiting_approval', tone: 'warn' },
            }),
            ent('hum', 'Human Approver', 1.6, 0, 'orange', 'human'),
          ],
          [
            link('l1', 'wf', 'db', 'beat'),
            link('l2', 'db', 'hum', 'dashed'),
          ],
          [pkt('l1', 'audit', 1500, 800, { arrivalFx: 'ok' })],
          ['audit']
        ),
        unlocksObjectiveIdx: 2,
      },
      {
        shortTitle: 'Revalidate resume',
        badge: 'TECHNIQUE',
        title: 'Revalidate business invariants on resume',
        body: [
          'Hours may pass between proposal and human approval. When approval arrives (and before expiry!), resume from checkpointed state and **revalidate current business conditions** (e.g., refundable balance wasn’t already refunded elsewhere).',
        ],
        metrics: [
          chip('reval', 'ON RESUME', 'Re-check invariants', 'good', true),
        ],
        scene: scene(
          [
            ent('hum', 'Signed Decision', -1.8, 0, 'orange', 'human'),
            ent('reval', 'Revalidate Balance & Exp', 0, 0, 'green', 'shield', {
              pill: { text: 'not expired + valid', tone: 'good' },
            }),
            ent('pay', 'Execute w/ Idemp Key', 1.8, 0, 'blue', 'db'),
          ],
          [
            link('l1', 'hum', 'reval'),
            link('l2', 'reval', 'pay', 'beat'),
          ],
          [
            pkt('l1', 'tool', 1500, 700),
            pkt('l2', 'back', 1500, 700, { delayMs: 400, arrivalFx: 'ok' }),
          ],
          ['tool', 'back']
        ),
      },
      {
        shortTitle: 'Expiration & cancel',
        badge: 'INSIGHT',
        title: 'Handle expiration and cancellation explicitly',
        body: [
          'Silence is never authorization: expired approvals transition cleanly to `expired`. Task cancellation halts future steps, while already-committed external operations report their confirmed business status.',
        ],
        metrics: [
          chip('exp', 'SILENCE', 'Expires safely', 'good'),
        ],
        scene: scene(
          [
            ent('app', 'Expired Approval', -1.2, 0, 'orange', 'human'),
            ent('wf', 'Terminal State: Expired', 1.0, 0, 'green', 'verifier'),
          ],
          [link('l1', 'app', 'wf', 'dashed')],
          [pkt('l1', 'audit', 1500, 800, { arrivalFx: 'ok' })],
          ['audit']
        ),
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'Idempotency & durability takeaways',
        body: [
          'Write pending operations before side effects, reconcile timeouts using the same idempotency key, checkpoint long waits, and always revalidate invariants after human approval.',
        ],
        metrics: [
          chip('r1', 'WRITES', 'Idempotent + Reconciled', 'good'),
          chip('r2', 'APPROVALS', 'Durable + Revalidated', 'good'),
        ],
        scene: scene(
          [
            ent('ops', 'Operation Store', -1.4, 0, 'blue', 'db'),
            ent('wf', 'Durable Engine', 0.2, 0, 'green', 'block'),
            ent('pay', 'Atomic Service', 1.8, 0, 'blue', 'db'),
          ],
          [
            link('l1', 'ops', 'wf'),
            link('l2', 'wf', 'pay', 'beat'),
          ],
          [pkt('l2', 'back', 1400, 800, { arrivalFx: 'ok' })],
          ['back']
        ),
      },
    ],
  },

  {
    id: 'validation-streaming',
    moduleId: 'mod05',
    order: 16,
    title: 'Layered Validation & Safe Streaming',
    subtitle: '7 acceptance layers, constrained decoding limits, streaming vs buffering trade-offs, and honest outcome reporting.',
    sourceChapters: 'Ch. 11.1–11.3',
    durationMin: 10,
    difficulty: 'Intermediate',
    objectives: [
      'Enforce 7 layered acceptance checks (syntax through task quality) with bounded repair',
      'Distinguish structural guarantees of constrained decoding from semantic truth',
      'Design an SSE release policy balancing perceived latency against validation safety',
    ],
    concepts: [
      { term: '7 validation layers', step: 1 },
      { term: 'Bounded repair', step: 3 },
      { term: 'Constrained decoding', step: 4 },
      { term: 'Streaming release policy', step: 6 },
    ],
    steps: [
      {
        shortTitle: '7 layers',
        badge: 'CONCEPT',
        title: 'Layered acceptance gates before release',
        body: [
          'Validate candidate outputs across seven layers: **1. Syntax** (parseable JSON), **2. Schema** (types/minor units), **3. Domain** (refund ≤ refundable balance), **4. Grounding** (matches API/RAG IDs), **5. Authorization** (no cross-tenant leakage), **6. Safety**, and **7. Task quality**.',
        ],
        metrics: [
          chip('layers', 'VALIDATION', '7 sequential gates', 'good'),
        ],
        scene: scene(
          [
            ent('llm', 'Candidate Output', -2.2, 0, 'purple', 'llm'),
            ent('syn', 'Syntax + Schema', -0.7, 0, 'orange', 'verifier'),
            ent('dom', 'Domain + Grounding', 0.8, 0, 'green', 'shield'),
            ent('rel', 'Safe Release', 2.3, 0, 'blue', 'device'),
          ],
          [
            link('l1', 'llm', 'syn'),
            link('l2', 'syn', 'dom'),
            link('l3', 'dom', 'rel', 'beat'),
          ],
          [
            pkt('l1', 'token', 1600, 700),
            pkt('l2', 'tool', 1600, 700, { delayMs: 300 }),
            pkt('l3', 'back', 1600, 700, { delayMs: 650, arrivalFx: 'ok' }),
          ],
          ['token', 'tool', 'back']
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: 'Abstain safely',
        badge: 'TECHNIQUE',
        title: 'Reject, abstain, or escalate when evidence fails',
        body: [
          'If syntax passes but domain invariants fail (e.g., refund exceeds balance) or evidence is missing, reject or abstain rather than releasing confident misinformation.',
        ],
        metrics: [
          chip('fail', 'ON EVIDENCE MISS', 'Abstain / Clarify', 'good'),
        ],
        scene: scene(
          [
            ent('cand', 'Valid JSON, Wrong Amount', -1.4, 0, 'purple', 'llm'),
            ent('dom', 'Domain Rule Gate', 0.6, 0, 'green', 'shield', {
              pill: { text: 'amount > refundable!', tone: 'bad' },
            }),
          ],
          [link('l1', 'cand', 'dom', 'cut')],
          [pkt('l1', 'poison', 1400, 800, { arrivalFx: 'fail' })],
          ['poison']
        ),
      },
      {
        shortTitle: 'Bounded repair',
        badge: 'INSIGHT',
        title: 'Repair attempts must consume request budget',
        body: [
          'Never loop indefinitely re-prompting the model until JSON parses. Give repair attempts a hard cap (e.g. 1 retry) charged against the request’s token and deadline budget.',
        ],
        metrics: [
          chip('rep', 'MAX REPAIRS', '1 bounded retry', 'good'),
        ],
        scene: scene(
          [
            ent('val', 'Schema Fail', -1.2, 0, 'orange', 'verifier'),
            ent('bud', 'Budget Check (retry ≤ 1)', 0.9, 0, 'green', 'shield'),
          ],
          [link('l1', 'val', 'bud', 'dashed')],
          [pkt('l1', 'tool', 1500, 800, { arrivalFx: 'ok' })],
          ['tool']
        ),
      },
      {
        shortTitle: 'Constrained decoding',
        badge: 'TECHNIQUE',
        title: 'Constrained decoding guarantees structure, NOT truth',
        body: [
          'Guided decoding masks invalid tokens at every decoding step so outputs conform to a JSON Schema or grammar by construction (Willard & Louf, 2023).',
          'Three caveats: (1) valid schema can still hold a hallucinated dollar amount; (2) check `finish_reason` for token-limit truncation; (3) test whether grammar constraints hurt reasoning quality (Beurer-Kellner et al., 2024).',
        ],
        callout: {
          kind: 'KEY IDEA',
          citation: 'Beurer-Kellner et al., 2024',
          text: 'Constrained decoding eliminates syntax bugs, but domain & grounding checks are still mandatory.',
        },
        metrics: [
          chip('syn', 'SYNTAX VALIDITY', '100% by masking', 'good', true),
          chip('sem', 'SEMANTIC TRUTH', 'Still needs checks!', 'warn'),
        ],
        scene: scene(
          [
            ent('llm', 'Logit Masking', -1.4, 0, 'purple', 'llm', {
              pill: { text: 'regex / JSON CFG', tone: 'good' },
            }),
            ent('dom', 'Domain + Grounding', 1.0, 0, 'orange', 'verifier', {
              pill: { text: 'still required!', tone: 'warn' },
            }),
          ],
          [link('l1', 'llm', 'dom', 'beat')],
          [pkt('l1', 'token', 1400, 800, { arrivalFx: 'ok' })],
          ['token']
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: 'Immediate SSE',
        badge: 'TRADE-OFF',
        title: 'Streaming tokens early vs releasing unvalidated text',
        body: [
          'SSE pushes chunks progressively over HTTP (WebSockets when bidirectional control is needed). Streaming every raw token immediately lowers perceived latency — but can show an unverified claim or injected markdown link before final checks run.',
        ],
        metrics: [
          chip('ux', 'PERCEIVED LATENCY', 'Lowest', 'good'),
          chip('risk', 'PRE-VALIDATION LEAK', 'Risky if raw!', 'bad', true),
        ],
        scene: scene(
          [
            ent('llm', 'Token Stream', -1.8, 0, 'purple', 'llm'),
            ent('sse', 'Raw SSE Pass-Through', 0, 0, 'orange', 'block', { status: 'warn' }),
            ent('cli', 'Client UI', 1.8, 0, 'slab', 'device'),
          ],
          [
            link('l1', 'llm', 'sse'),
            link('l2', 'sse', 'cli', 'cut'),
          ],
          [pkt('l2', 'poison', 1400, 800, { arrivalFx: 'fail' })],
          ['poison']
        ),
        unlocksObjectiveIdx: 2,
      },
      {
        shortTitle: 'Release policy',
        badge: 'SOLUTION',
        title: 'Stream progress events + validated segments',
        body: [
          'Define an explicit release policy: stream **progress events** (`"Checking invoice..."`) while buffering structured objects or sensitive claims until final validation passes; release validated prose segments progressively, and define clean rollback/error events if final validation fails.',
        ],
        whatChanged: [
          { op: '+', text: 'Explicit SSE release policy separates progress vs validated chunks' },
        ],
        metrics: [
          chip('prog', 'PROGRESS SSE', 'Immediate feedback', 'good', true),
          chip('safe', 'CLAIMS / JSON', 'Validated first', 'good', true),
        ],
        scene: scene(
          [
            ent('llm', 'Model Stream', -2.0, 0, 'purple', 'llm'),
            ent('pol', 'Release Policy Buffer', -0.2, 0, 'green', 'shield', {
              pill: { text: 'progress + verified chunks', tone: 'good' },
            }),
            ent('cli', 'Client SSE', 1.8, 0, 'slab', 'device'),
          ],
          [
            link('l1', 'llm', 'pol'),
            link('l2', 'pol', 'cli', 'beat'),
          ],
          [
            pkt('l1', 'token', 1500, 700),
            pkt('l2', 'back', 1500, 700, { delayMs: 400, arrivalFx: 'ok' }),
          ],
          ['token', 'back']
        ),
      },
      {
        shortTitle: 'Honest outcomes',
        badge: 'INSIGHT',
        title: 'Represent failure and partial states honestly',
        body: [
          'Distinguish `completed`, `partially_completed`, `rejected`, `failed`, `expired`, `pending_approval`, and `uncertain`. Never announce an action succeeded just because the model wrote *"Done!"* — read the Operation Store.',
        ],
        metrics: [
          chip('src', 'TRUTH SOURCE', 'Operation Store', 'good'),
        ],
        scene: scene(
          [
            ent('ops', 'Operation Store', -1.2, 0, 'blue', 'db'),
            ent('res', 'Typed Outcome Event', 1.0, 0, 'green', 'verifier'),
          ],
          [link('l1', 'ops', 'res', 'beat')],
          [pkt('l1', 'back', 1400, 800, { arrivalFx: 'ok' })],
          ['back']
        ),
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'Validation & streaming summary',
        body: [
          'Validate across all 7 layers, treat constrained decoding as syntax-only, align SSE buffering with risk, and report tool-verified outcomes.',
        ],
        metrics: [
          chip('v1', '7 LAYERS', 'Syntax → Task', 'good'),
          chip('v2', 'SSE', 'Explicit release policy', 'good'),
        ],
        scene: scene(
          [
            ent('llm', 'LLM', -1.6, 0, 'purple', 'llm'),
            ent('val', '7-Layer Gate', 0, 0, 'orange', 'verifier'),
            ent('cli', 'Client', 1.6, 0, 'slab', 'device'),
          ],
          [
            link('l1', 'llm', 'val'),
            link('l2', 'val', 'cli', 'beat'),
          ],
          [pkt('l2', 'back', 1400, 800, { arrivalFx: 'ok' })],
          ['back']
        ),
      },
    ],
  },
];
