import type { Lesson } from '../../engine/types';
import { chip, ent, link, pkt, scene } from './helpers';

export const MOD08_LESSONS: Lesson[] = [
  {
    id: 'billing-case-study',
    moduleId: 'mod08',
    order: 26,
    title: 'Case Study: Customer Support & Billing',
    subtitle: 'Full walkthrough of the #202 reference architecture: duplicate-charge complaint, domain invariants, approvals, and idempotent refunds.',
    sourceChapters: 'Ch. 20.1–20.8',
    durationMin: 13,
    difficulty: 'Intermediate',
    objectives: [
      'Trace the #202 reference architecture from customer complaint to reconciled refund',
      'Enforce integer minor-unit domain invariants and operation-bound approvals in code',
      'Explain why billing & refunds are primarily a controlled workflow rather than an autonomous agent',
    ],
    concepts: [
      { term: '#202 Billing reference architecture', step: 2 },
      { term: 'Duplicate-charge walkthrough', step: 4 },
      { term: 'Refund domain invariants', step: 6 },
      { term: 'Minimal persistent data model', step: 8 },
    ],
    steps: [
      {
        shortTitle: 'Requirements',
        badge: 'CONCEPT',
        title: 'Online subscription billing assistant requirements',
        body: [
          'The assistant must answer policy questions, inspect authorized invoices & payments, explain billing disputes, and initiate approved refunds.',
          'Non-functional constraints are strict: **tenant isolation, explicit authorization, idempotency, bounded cost, and authoritative financial state**.',
        ],
        metrics: [
          chip('dom', 'DOMAIN', 'Subscription Billing', 'neutral'),
          chip('risk', 'SIDE EFFECT', 'Money movement', 'warn'),
        ],
        scene: scene(
          [
            ent('cust', 'Customer', -2.1, 0, 'slab', 'device'),
            ent('asst', 'Billing Assistant', 0, 0, 'green', 'block'),
            ent('pol', 'Policy Docs', 1.7, -0.8, 'blue', 'db'),
            ent('bill', 'Billing & Payment API', 1.7, 0.8, 'blue', 'db'),
          ],
          [
            link('l1', 'cust', 'asst'),
            link('l2', 'asst', 'pol', 'dashed'),
            link('l3', 'asst', 'bill'),
          ],
          [
            pkt('l1', 'req', 1600, 700),
            pkt('l2', 'retrieve', 1600, 700, { delayMs: 300 }),
            pkt('l3', 'tool', 1600, 700, { delayMs: 400, arrivalFx: 'ok' }),
          ],
          ['req', 'retrieve', 'tool']
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: '#202 Architecture',
        badge: 'CONCEPT',
        title: 'Reference architecture for billing support (#202)',
        body: [
          'Ingress verifies identity and attaches request budget. The **Intent Router** separates **FAQ (RAG)**, **Read-Only Invoice**, and **Billing Dispute Workflow** — keeping general chat far away from refund APIs.',
        ],
        metrics: [
          chip('routes', 'ROUTES', 'FAQ | Invoice | Dispute', 'good'),
          chip('iso', 'AUTHZ', 'Tenant-scoped', 'good'),
        ],
        scene: scene(
          [
            ent('u', 'Customer', -2.5, 0, 'slab', 'device'),
            ent('gw', 'Identity + Budget', -1.2, 0, 'green', 'shield'),
            ent('rt', 'Intent Router', 0.1, 0, 'green', 'block'),
            ent('faq', 'Policy RAG', 1.8, -1.5, 'blue', 'db'),
            ent('ro', 'Invoice Read WF', 1.8, 0, 'blue', 'db'),
            ent('disp', 'Dispute Workflow', 1.8, 1.5, 'orange', 'shield'),
          ],
          [
            link('l1', 'u', 'gw'),
            link('l2', 'gw', 'rt'),
            link('l3', 'rt', 'faq', 'dashed'),
            link('l4', 'rt', 'ro', 'dashed'),
            link('l5', 'rt', 'disp', 'beat'),
          ],
          [
            pkt('l1', 'req', 1700, 600),
            pkt('l2', 'req', 1700, 600, { delayMs: 250 }),
            pkt('l5', 'tool', 1700, 700, { delayMs: 550, arrivalFx: 'ok' }),
          ],
          ['req', 'tool']
        ),
      },
      {
        shortTitle: 'Step 1–3: Intake',
        badge: 'TECHNIQUE',
        title: 'Walkthrough: "I think I was charged twice this month"',
        body: [
          '**1.** Gateway authenticates `user_42` and sets deadline/budget. **2.** Router classifies intent as `billing_dispute`, and code enters the dispute workflow. **3.** Workflow fetches live payment records via an authorized tool (never from RAG memory!).',
        ],
        metrics: [
          chip('src', 'PAYMENTS', 'Live Billing API', 'good'),
          chip('intent', 'ROUTE', 'billing_dispute', 'good'),
        ],
        scene: scene(
          [
            ent('wf', 'Dispute Workflow', -1.6, 0, 'green', 'block'),
            ent('llm', 'Intent Extract (LLM)', 0, -0.9, 'purple', 'llm'),
            ent('api', 'Billing API (user_42)', 0.4, 0.9, 'blue', 'db', {
              pill: { text: '2 settled × 75 SAR', tone: 'warn' },
            }),
          ],
          [
            link('l1', 'wf', 'llm', 'dashed'),
            link('l2', 'wf', 'api', 'beat'),
          ],
          [
            pkt('l1', 'prefill', 1600, 700),
            pkt('l2', 'retrieve', 1600, 700, { reverse: true, delayMs: 400, arrivalFx: 'ok' }),
          ],
          ['prefill', 'retrieve']
        ),
      },
      {
        shortTitle: 'Step 4–5: Policy',
        badge: 'INSIGHT',
        title: 'A complaint is NOT an authorization to refund',
        body: [
          '**4.** Billing policy engine checks whether both charges are settled for the same subscription and period (same amount alone is never enough!). **5.** Even when eligible, code checks explicit customer refund authorization AND any required staff approval bound to `(principal, payment_id, amount_minor)`.',
        ],
        callout: {
          kind: 'DESIGN RULE',
          text: 'Never trigger a refund from a complaint question alone; require explicit authorization and operation-bound approval.',
        },
        metrics: [
          chip('elig', 'ELIGIBILITY', 'Policy engine check', 'good'),
          chip('app', 'APPROVAL', 'Op-bound record', 'good', true),
        ],
        scene: scene(
          [
            ent('wf', 'Dispute Workflow', -1.8, 0, 'green', 'block'),
            ent('pol', 'Policy Engine', 0, -0.8, 'green', 'verifier', {
              pill: { text: 'duplicate confirmed', tone: 'good' },
            }),
            ent('app', 'Approval Service', 0, 0.9, 'orange', 'human', {
              pill: { text: 'signed op_hash', tone: 'good' },
            }),
          ],
          [
            link('l1', 'wf', 'pol', 'beat'),
            link('l2', 'wf', 'app', 'beat'),
          ],
          [
            pkt('l1', 'audit', 1500, 700, { arrivalFx: 'ok' }),
            pkt('l2', 'tool', 1500, 700, { delayMs: 400, arrivalFx: 'ok' }),
          ],
          ['audit', 'tool']
        ),
      },
      {
        shortTitle: 'Step 6–7: Refund',
        badge: 'SOLUTION',
        title: 'Idempotent refund execution & grounded explanation',
        body: [
          '**6.** Workflow writes a durable `Operation` record + `idempotency_key`, executes the refund, and reconciles any timeout instead of blindly retrying. **7.** Only after confirmed status does the LLM draft a clear explanation, and a validator verifies stated amounts (`75 SAR`), currency, and status match the authoritative record.',
        ],
        whatChanged: [
          { op: '+', text: 'Idempotent refund executed + reconciled via Operation store' },
          { op: '+', text: 'Output validator cross-checks amounts & status against API truth' },
        ],
        metrics: [
          chip('refund', 'REFUND STATUS', 'Confirmed ✓', 'good', true),
          chip('claims', 'CLAIM CHECK', '75 SAR verified', 'good', true),
        ],
        scene: scene(
          [
            ent('wf', 'Dispute Workflow', -2.0, 0, 'green', 'block'),
            ent('pay', 'Payment Service', -0.2, -0.8, 'blue', 'db', {
              pill: { text: 'idemp_key dedup', tone: 'good' },
            }),
            ent('llm', 'Explain State (LLM)', -0.2, 0.8, 'purple', 'llm'),
            ent('val', 'Claim Validator', 1.6, 0, 'orange', 'verifier', {
              pill: { text: '75 SAR + status match', tone: 'good' },
            }),
          ],
          [
            link('l1', 'wf', 'pay', 'beat'),
            link('l2', 'wf', 'llm'),
            link('l3', 'llm', 'val', 'beat'),
          ],
          [
            pkt('l1', 'tool', 1700, 700, { arrivalFx: 'ok' }),
            pkt('l2', 'prefill', 1700, 700, { delayMs: 400 }),
            pkt('l3', 'back', 1700, 700, { delayMs: 850, arrivalFx: 'ok' }),
          ],
          ['tool', 'prefill', 'back']
        ),
      },
      {
        shortTitle: 'Domain invariants',
        badge: 'TECHNIQUE',
        title: 'Enforce monetary invariants in integer minor units',
        body: [
          '`validate_refund()` in code checks: `payment.customer_id == principal.customer_id`, `currency` match, `0 < amount_minor <= refundable_minor` (integer cents/halalas — never floats!), `policy.allows_refund()`, and valid operation-bound approval.',
        ],
        metrics: [
          chip('unit', 'CURRENCY', 'Integer minor units', 'good'),
          chip('atom', 'PAYMENT DB', 'Atomic balance check', 'good'),
        ],
        scene: scene(
          [
            ent('prop', 'RefundProposal', -1.4, 0, 'purple', 'block'),
            ent('inv', 'validate_refund()', 0.8, 0, 'green', 'shield', {
              pill: { text: '6 hard assertions', tone: 'good' },
            }),
          ],
          [link('l1', 'prop', 'inv', 'beat')],
          [pkt('l1', 'tool', 1400, 800, { arrivalFx: 'ok' })],
          ['tool']
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: 'Data & API model',
        badge: 'CONCEPT',
        title: '7 persistent entities & 5 authenticated endpoints',
        body: [
          'Persist `Conversation`, `Message`, `Task`, `StepExecution`, `Operation` (with `idempotency_key`), `Approval` (with `operation_hash` & `expires_at`), and `Trace`. Expose `POST /messages`, `GET /tasks/{id}`, `GET /tasks/{id}/events`, `POST /approvals/{id}/decisions`, and `POST /tasks/{id}/cancel`.',
        ],
        metrics: [
          chip('tables', 'ENTITIES', '7 core tables', 'neutral'),
          chip('api', 'ENDPOINTS', '5 authZ routes', 'good'),
        ],
        scene: scene(
          [
            ent('api', 'Authenticated API', -1.5, 0, 'green', 'shield'),
            ent('db', 'Task + Op + Approval DB', 0.9, 0, 'blue', 'db'),
          ],
          [link('l1', 'api', 'db', 'beat')],
          [pkt('l1', 'audit', 1500, 800, { arrivalFx: 'ok' })],
          ['audit']
        ),
      },
      {
        shortTitle: '9 failure tests',
        badge: 'FAILURE',
        title: 'How the design handles all 9 adversarial/fault cases',
        body: [
          'Other user’s invoice → denied at API. Prompt injection in policy doc → data only, zero privileges. Over-limit refund → rejected by `validate_refund()`. Concurrent refund → atomic dedup. Timeout → reconciled. Missing evidence → escalate, never auto-refund.',
        ],
        metrics: [
          chip('safe', 'ADVERSARIAL', '9/9 scenarios safe', 'good'),
        ],
        scene: scene(
          [
            ent('atk', '9 Failure Scenarios', -1.4, 0, 'red', 'crowd'),
            ent('wall', 'Code Invariants + Egress', 1.0, 0, 'green', 'shield', {
              pill: { text: 'all blocked/reconciled', tone: 'good' },
            }),
          ],
          [link('l1', 'atk', 'wall', 'cut')],
          [pkt('l1', 'poison', 1300, 800, { arrivalFx: 'fail' })],
          ['poison']
        ),
      },
      {
        shortTitle: 'Why workflow',
        badge: 'INSIGHT',
        title: 'Why billing is primarily a workflow, not an agent',
        body: [
          'Billing rules are explicit, branches are known, data is authoritative, and errors cost real money. Even if an unusual read-only dispute uses a bounded investigation node, **approval and refund execution must remain deterministic workflows**.',
        ],
        metrics: [
          chip('arch', 'ARCHITECTURE', 'Controlled Workflow', 'good'),
        ],
        scene: scene(
          [
            ent('wf', 'Deterministic Workflow', -1.2, 0, 'green', 'block'),
            ent('llm', 'Language Interface', 1.2, 0, 'purple', 'llm'),
          ],
          [link('l1', 'wf', 'llm', 'beat')],
          [pkt('l1', 'back', 1400, 800, { reverse: true, arrivalFx: 'ok' })],
          ['back']
        ),
        unlocksObjectiveIdx: 2,
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'Billing case study summary',
        body: [
          'Let the LLM classify intent and phrase verified facts; let code own identity, policy eligibility, integer invariants, signed approvals, and idempotent reconciliation.',
        ],
        metrics: [
          chip('b1', 'LLM', 'Interprets & explains', 'neutral'),
          chip('b2', 'CODE', 'Authorizes & executes', 'good'),
        ],
        scene: scene(
          [
            ent('u', 'Customer', -2.0, 0, 'slab', 'device'),
            ent('wf', 'Billing Workflow', 0, 0, 'green', 'shield'),
            ent('pay', 'Atomic Ledger', 1.9, 0, 'blue', 'db'),
          ],
          [
            link('l1', 'u', 'wf'),
            link('l2', 'wf', 'pay', 'beat'),
          ],
          [
            pkt('l1', 'req', 1500, 700),
            pkt('l2', 'back', 1500, 700, { reverse: true, delayMs: 400, arrivalFx: 'ok' }),
          ],
          ['req', 'back']
        ),
      },
    ],
  },

  {
    id: 'ci-build-repair-agent',
    moduleId: 'mod08',
    order: 27,
    title: 'Case Study: CI Build Repair Agent',
    subtitle: 'When a bounded agent actually shines: isolated sandboxes, read-only test oracles, flaky test traps, and PR gates.',
    sourceChapters: 'Ch. 21.1–21.4',
    durationMin: 10,
    difficulty: 'Intermediate',
    objectives: [
      'Explain why CI build repair meets all 3 conditions for bounded agency',
      'Enforce sandbox isolation, scoped repo credentials, and read-only verification criteria',
      'Handle flaky tests without chasing noise or lowering autonomy guardrails',
    ],
    concepts: [
      { term: 'CI repair agent loop', step: 1 },
      { term: 'Isolated sandbox & constraints', step: 3 },
      { term: 'Read-only verification criteria', step: 5 },
      { term: 'Flaky test failure mode', step: 7 },
    ],
    steps: [
      {
        shortTitle: 'Why an agent',
        badge: 'CONCEPT',
        title: 'Why CI build repair justifies a bounded agent',
        body: [
          'A failing CI job can stem from dependency shifts, compiler errors, API mismatches, or subtle logic bugs — the next diagnostic step depends on what the previous log revealed, and **compilers + test suites provide strong external feedback**.',
        ],
        metrics: [
          chip('c1', 'PATH', 'Observation-driven', 'neutral'),
          chip('c2', 'FEEDBACK', 'Compiler + Tests', 'good'),
        ],
        scene: scene(
          [
            ent('goal', 'Failing CI Job', -2.2, 0, 'red', 'block'),
            ent('ag', 'Diagnostic Agent', -0.4, 0, 'purple', 'llm'),
            ent('sb', 'Isolated Workspace', 1.4, 0, 'green', 'sandbox'),
            ent('ver', 'Build & Test Suite', 1.4, 1.3, 'orange', 'verifier'),
          ],
          [
            link('l1', 'goal', 'ag'),
            link('l2', 'ag', 'sb'),
            link('l3', 'sb', 'ver', 'beat'),
            link('l4', 'ver', 'ag', 'dashed'),
          ],
          [
            pkt('l2', 'tool', 1700, 700),
            pkt('l3', 'audit', 1700, 700, { delayMs: 350 }),
            pkt('l4', 'back', 1700, 700, { delayMs: 750, arrivalFx: 'ok' }),
          ],
          ['tool', 'audit', 'back']
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: 'Reproduce first',
        badge: 'TECHNIQUE',
        title: 'Reproduce → Inspect → Scoped Patch → Test → Loop',
        body: [
          'Start by reproducing the exact CI failure inside the sandbox, then iterate read/edit/test cycles within strict iteration, time, and token budgets. If budget runs out or no progress occurs, stop cleanly with a structured diagnostic report.',
        ],
        metrics: [
          chip('step1', 'FIRST STEP', 'Reproduce failure', 'good'),
          chip('fail', 'ON BUDGET OUT', 'Diagnostic report', 'good'),
        ],
        scene: scene(
          [
            ent('rep', '1. Reproduce', -1.8, 0, 'blue', 'db'),
            ent('pat', '2. Scoped Patch', 0, 0, 'purple', 'llm'),
            ent('tst', '3. Run Tests', 1.8, 0, 'orange', 'verifier'),
          ],
          [
            link('l1', 'rep', 'pat'),
            link('l2', 'pat', 'tst', 'beat'),
          ],
          [pkt('l2', 'audit', 1400, 800, { arrivalFx: 'ok' })],
          ['audit']
        ),
      },
      {
        shortTitle: 'Sandbox limits',
        badge: 'SOLUTION',
        title: 'Environment constraints protect production & secrets',
        body: [
          'Run the agent in an **isolated container/workspace** with bounded command execution, explicit outbound network policy, scoped repository tokens, and **zero access to production secrets**. Log every modified file and command exit code.',
        ],
        metrics: [
          chip('net', 'EGRESS', 'Allowlisted/Blocked', 'good'),
          chip('sec', 'PROD SECRETS', 'Zero access', 'good', true),
        ],
        scene: scene(
          [
            ent('ag', 'Agent Sandbox', -0.8, 0, 'green', 'sandbox', {
              pill: { text: 'scoped repo token only', tone: 'good' },
            }),
            ent('prod', 'Prod Secrets (Blocked)', 1.5, 0, 'red', 'shield', { status: 'dim' }),
          ],
          [link('l1', 'ag', 'prod', 'cut')],
          [pkt('l1', 'poison', 1500, 800, { arrivalFx: 'fail' })],
          ['poison'],
          undefined,
          [{ id: 'zsb', label: 'Isolated CI Container', gx1: -1.5, gy1: -0.9, gx2: 0.0, gy2: 0.9, tone: 'sandbox' }]
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: 'No test gaming',
        badge: 'PROBLEM',
        title: 'Prevent verification gaming (editing or skipping tests)',
        body: [
          'Left unconstrained, an agent trying to make CI green may delete failing assertions, comment out tests, or weaken linter rules! Make required verification criteria **read-only** or trigger separate review if any test file is touched.',
        ],
        callout: {
          kind: 'WATCH OUT',
          text: 'Never let an agent mutate the oracle that grades its own work.',
        },
        metrics: [
          chip('game', 'TEST EDITS', 'Protected / Flagged', 'good', true),
        ],
        scene: scene(
          [
            ent('ag', 'Agent Patch', -1.4, 0, 'purple', 'llm'),
            ent('gate', 'Diff Scope Guard', 0.2, 0, 'green', 'shield', {
              pill: { text: 'blocks test deletion', tone: 'good' },
            }),
            ent('tests', 'Protected Test Suite', 1.8, 0, 'orange', 'verifier'),
          ],
          [
            link('l1', 'ag', 'gate'),
            link('l2', 'gate', 'tests', 'beat'),
          ],
          [pkt('l1', 'poison', 1400, 800, { arrivalFx: 'fail' })],
          ['poison']
        ),
      },
      {
        shortTitle: '5 criteria',
        badge: 'TECHNIQUE',
        title: 'Completion criteria before opening a PR',
        body: [
          'Require all five: (1) original failure reproduced, (2) patch builds & passes required tests, (3) static analysis & security scans pass, (4) diff stays in authorized scope, and (5) **human/policy review before merge**.',
        ],
        metrics: [
          chip('pr', 'MERGE POLICY', 'Human PR review', 'good'),
        ],
        scene: scene(
          [
            ent('ver', 'Build + Lint + Sec', -1.2, 0, 'orange', 'verifier'),
            ent('hum', 'Human PR Review', 1.1, 0, 'orange', 'human', {
              pill: { text: 'required before merge', tone: 'good' },
            }),
          ],
          [link('l1', 'ver', 'hum', 'beat')],
          [pkt('l1', 'back', 1400, 800, { arrivalFx: 'ok' })],
          ['back']
        ),
      },
      {
        shortTitle: 'Flaky tests',
        badge: 'PROBLEM',
        title: 'What happens when tests are flaky?',
        body: [
          'If test feedback is noisy, the agent will chase phantom bugs, discard a valid patch, or falsely celebrate an accidental pass! Improve test determinism first, track known flakes, or **reduce autonomy and escalate to humans**.',
        ],
        metrics: [
          chip('flaky', 'NOISY ORACLE', 'Degrades autonomy!', 'bad', true),
        ],
        scene: scene(
          [
            ent('flk', 'Flaky Test Suite', -1.3, 0, 'red', 'verifier', { status: 'warn' }),
            ent('ag', 'Confused Agent', 1.0, 0, 'purple', 'llm', {
              pill: { text: 'chases noise', tone: 'bad' },
            }),
          ],
          [link('l1', 'flk', 'ag', 'cut')],
          [pkt('l1', 'slow', 1400, 900, { arrivalFx: 'fail' })],
          ['slow']
        ),
        unlocksObjectiveIdx: 2,
      },
      {
        shortTitle: 'Green ≠ proof',
        badge: 'INSIGHT',
        title: 'A green build is evidence, not mathematical proof',
        body: [
          'Test coverage can be incomplete. Combine green CI with static checks, diff inspection, and regression evals before merging automated fixes.',
        ],
        metrics: [
          chip('sig', 'GREEN BUILD', 'Strong signal ≠ proof', 'neutral'),
        ],
        scene: scene(
          [
            ent('ci', 'Green CI', -1.2, 0, 'green', 'verifier'),
            ent('rev', 'Diff & Coverage Review', 1.0, 0, 'orange', 'human'),
          ],
          [link('l1', 'ci', 'rev', 'beat')],
          [pkt('l1', 'audit', 1400, 800, { arrivalFx: 'ok' })],
          ['audit']
        ),
      },
      {
        shortTitle: 'Artifact logs',
        badge: 'TECHNIQUE',
        title: 'Store large build logs as artifact handles',
        body: [
          'A 15,000-line compiler log would blow up context quadratically across loop steps. Save logs to an artifact file and give the agent a bounded `read_log_slice(offset, limit)` tool.',
        ],
        metrics: [
          chip('logs', 'BUILD LOGS', 'Artifact + Slice tool', 'good'),
        ],
        scene: scene(
          [
            ent('log', '15k-Line Log Artifact', -1.2, 0, 'blue', 'db'),
            ent('ag', 'Agent (Reads Slices)', 1.0, 0, 'purple', 'llm'),
          ],
          [link('l1', 'log', 'ag', 'beat')],
          [pkt('l1', 'retrieve', 1400, 800, { arrivalFx: 'ok' })],
          ['retrieve']
        ),
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'CI build repair summary',
        body: [
          'Bounded agents thrive when steps are unpredictable and compiler/test feedback is crisp — provided sandboxes are isolated, verification is read-only, flakes are controlled, and humans review merges.',
        ],
        metrics: [
          chip('r1', 'SANDBOX', 'Isolated + Scoped', 'good'),
          chip('r2', 'ORACLE', 'Read-only + Human PR', 'good'),
        ],
        scene: scene(
          [
            ent('ag', 'Sandboxed Agent', -1.4, 0, 'purple', 'sandbox'),
            ent('ver', 'Read-Only CI', 0.2, 0, 'orange', 'verifier'),
            ent('pr', 'Human Merge Gate', 1.8, 0, 'green', 'human'),
          ],
          [
            link('l1', 'ag', 'ver', 'beat'),
            link('l2', 'ver', 'pr', 'beat'),
          ],
          [pkt('l2', 'back', 1400, 800, { arrivalFx: 'ok' })],
          ['back']
        ),
      },
    ],
  },

  {
    id: 'contrast-and-design-principles',
    moduleId: 'mod08',
    order: 28,
    title: 'Summarization Contrast & 8 Final Principles',
    subtitle: 'Why meeting summarization stays a workflow despite long inputs — and the 8 principles tying the whole guide together.',
    sourceChapters: 'Ch. 21.5 + Final',
    durationMin: 8,
    difficulty: 'Beginner',
    objectives: [
      'Contrast long-input workflows (meeting summarization) against true agentic workloads',
      'Synthesize all 8 Final Design Principles across inference, workflows, security, and evals',
    ],
    concepts: [
      { term: 'Long input ≠ agent', step: 1 },
      { term: 'Eight final design principles', step: 4 },
    ],
    steps: [
      {
        shortTitle: 'Long input ≠ agent',
        badge: 'CONCEPT',
        title: 'Meeting summarization is a workflow, not an agent',
        body: [
          'A 2-hour meeting transcript may be 30,000 tokens long, yet its steps are completely predictable: **Fetch transcript → Extract decisions & actions → Summarize → Grounding check**.',
          'Long input or a capable model does **not** justify turning a fixed pipeline into an agent.',
        ],
        metrics: [
          chip('arch', 'SUMMARIZER', 'Bounded Workflow', 'good'),
          chip('var', 'VARIANCE', 'Low & predictable', 'good'),
        ],
        scene: scene(
          [
            ent('tr', 'Transcript (30k tok)', -2.1, 0, 'blue', 'db'),
            ent('ext', 'Extract Actions', -0.6, 0, 'purple', 'llm'),
            ent('sum', 'Summarize', 0.9, 0, 'purple', 'llm'),
            ent('val', 'Source Grounding', 2.3, 0, 'orange', 'verifier'),
          ],
          [
            link('l1', 'tr', 'ext'),
            link('l2', 'ext', 'sum'),
            link('l3', 'sum', 'val', 'beat'),
          ],
          [
            pkt('l1', 'prefill', 1600, 700),
            pkt('l3', 'back', 1600, 700, { delayMs: 650, arrivalFx: 'ok' }),
          ],
          ['prefill', 'back']
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: 'Compare 3 apps',
        badge: 'INSIGHT',
        title: 'Match architecture to unpredictability & side-effect risk',
        body: [
          '**Meeting Summarizer:** stable path, low risk → Stage 2–3 Workflow. **Billing Support:** strict rules + money writes → Controlled Workflow (#202). **CI Build Repair:** unpredictable root cause + compiler oracle → Stage 4–5 Bounded Agent.',
        ],
        metrics: [
          chip('m1', 'MEETING', 'Stage 2 Workflow', 'good'),
          chip('m2', 'BILLING', 'Controlled Workflow', 'good'),
          chip('m3', 'CI REPAIR', 'Bounded Agent', 'neutral'),
        ],
        scene: scene(
          [
            ent('a1', 'Summarizer (WF)', -1.6, -0.8, 'blue', 'block'),
            ent('a2', 'Billing (Strict WF)', -1.6, 0.8, 'green', 'shield'),
            ent('a3', 'CI Repair (Agent)', 1.2, 0, 'purple', 'sandbox'),
          ],
          [
            link('l1', 'a1', 'a3', 'dashed'),
            link('l2', 'a2', 'a3', 'dashed'),
          ],
          [pkt('l2', 'audit', 1600, 800, { arrivalFx: 'ok' })],
          ['audit']
        ),
      },
      {
        shortTitle: 'Principles 1–4',
        badge: 'CONCEPT',
        title: 'Final Design Principles 1–4',
        body: [
          '**1.** Put the LLM where semantic flexibility is needed, not where deterministic code solves it. **2.** Treat model responses & tool calls as proposals until contracts pass. **3.** Keep authoritative identity, state, rules, and permissions outside the model. **4.** Bound inference, tools, deadlines, cost, and loops.',
        ],
        metrics: [
          chip('p1', 'CODE', 'Owns truth & bounds', 'good'),
        ],
        scene: scene(
          [
            ent('code', 'Code Contracts & Bounds', -1.2, 0, 'green', 'shield'),
            ent('llm', 'Scoped Semantic LLM', 1.1, 0, 'purple', 'llm'),
          ],
          [link('l1', 'code', 'llm', 'beat')],
          [pkt('l1', 'req', 1400, 800, { arrivalFx: 'ok' })],
          ['req']
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: 'Principles 5–8',
        badge: 'CONCEPT',
        title: 'Final Design Principles 5–8',
        body: [
          '**5.** Rely on external evidence & feedback, never confidence or blind self-critique. **6.** Prefer explicit workflows where paths are known. **7.** Use multiple agents only when decomposition shows measured value. **8.** Evaluate complete tasks and operational outcomes, not fluent text.',
        ],
        metrics: [
          chip('p2', 'EVALS', 'Outcomes > prose', 'good'),
        ],
        scene: scene(
          [
            ent('ev', 'External Evidence', -1.2, 0, 'blue', 'db'),
            ent('meas', 'Outcome Evaluation', 1.1, 0, 'orange', 'verifier'),
          ],
          [link('l1', 'ev', 'meas', 'beat')],
          [pkt('l1', 'back', 1400, 800, { arrivalFx: 'ok' })],
          ['back']
        ),
      },
      {
        shortTitle: 'Next steps',
        badge: 'SOLUTION',
        title: 'Put the field guide into practice',
        body: [
          'Head to **Practice** to debug live incidents and test your math, explore **Blueprints** to watch architectures evolve across scale stages, and use the interactive **39-item Production Readiness Checklist** in **Cheatsheets** on your next design review.',
        ],
        metrics: [
          chip('done', 'CURRICULUM', '28/28 Lessons Ready', 'good', true),
        ],
        scene: scene(
          [
            ent('learn', 'Learn (28 Lessons)', -1.8, 0, 'green', 'block'),
            ent('prac', 'Practice (24 Drills)', -0.1, -0.9, 'orange', 'verifier'),
            ent('bp', 'Blueprints (6)', -0.1, 0.9, 'purple', 'llm'),
            ent('cs', 'Cheatsheets (13)', 1.7, 0, 'blue', 'db'),
          ],
          [
            link('l1', 'learn', 'prac', 'beat'),
            link('l2', 'learn', 'bp', 'beat'),
            link('l3', 'prac', 'cs', 'beat'),
            link('l4', 'bp', 'cs', 'beat'),
          ],
          [
            pkt('l1', 'req', 1500, 700),
            pkt('l2', 'tool', 1500, 700),
            pkt('l3', 'back', 1500, 700, { delayMs: 400, arrivalFx: 'ok' }),
          ],
          ['req', 'tool', 'back']
        ),
      },
    ],
  },
];
