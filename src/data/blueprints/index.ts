import type { Blueprint } from '../../engine/types';
import { chip, ent, link, pkt, scene } from '../lessons/helpers';

export const ALL_BLUEPRINTS: Blueprint[] = [
  {
    id: 'architecture-spectrum',
    title: 'The Architecture Spectrum',
    rangeLabel: 'Stage 0 → Stage 6',
    summary: 'Watch an LLM system climb from pure deterministic software through workflows, planners, bounded agents, and multi-agent coordination.',
    sourceChapters: 'Ch. 15, 18, 19',
    stages: [
      {
        stopLabel: 'Stage 0 · Code',
        title: 'Stage 0: Deterministic Software Only',
        subtitle: 'Known inputs, explicit invariants, zero model latency or token bill.',
        tags: ['Deterministic', 'Zero LLM Cost', 'Predictable'],
        metrics: [
          chip('u', 'STAGE', '0 · Code', 'good'),
          chip('lat', 'P95 LATENCY', '12 ms', 'good'),
          chip('cost', 'MODEL BILL', '$0 / mo', 'good'),
          chip('ctrl', 'NEXT STEP', 'Code', 'good'),
          chip('var', 'VARIANCE', 'None', 'good'),
        ],
        whatYouRun: [
          {
            title: 'Domain Rule Engine',
            detail: 'Currency math, access checks, and duplicate charge heuristics (`same_settled_amount`).',
            lessonLink: { lessonId: 'architecture-spectrum', step: 1, label: 'Spectrum · 1' },
          },
        ],
        newAtStage: ['Pure typed business logic + database lookup'],
        deferForNow: ['LLMs, RAG, orchestration frameworks, agents'],
        growWhen: 'Natural-language ambiguity prevents writing deterministic rules.',
        scene: scene(
          [
            ent('u', 'Client', -2.0, 0, 'slab', 'device', {
              inspectInfo: { role: 'Client App', sinceStage: 'Stage 0', description: 'Sends structured API requests with explicit parameters.' },
            }),
            ent('code', 'Deterministic Service', 0, 0, 'green', 'verifier', {
              inspectInfo: { role: 'Business Rules', sinceStage: 'Stage 0', description: 'Enforces exact invariants in integer minor units without model variance.', lessonLink: { lessonId: 'architecture-spectrum', step: 1, label: 'Spectrum · 1' } },
            }),
            ent('db', 'Authoritative DB', 1.8, 0, 'blue', 'db', {
              inspectInfo: { role: 'Database', sinceStage: 'Stage 0', description: 'System of record for accounts and settled charges.' },
            }),
          ],
          [link('l1', 'u', 'code'), link('l2', 'code', 'db', 'beat')],
          [pkt('l1', 'req', 1400, 700), pkt('l2', 'back', 1400, 700, { reverse: true, delayMs: 350, arrivalFx: 'ok' })],
          ['req', 'back']
        ),
      },
      {
        stopLabel: 'Stage 1 · 1 Call',
        title: 'Stage 1: Single Bounded Model Call + Validator',
        subtitle: 'One call for classification, extraction, translation, or concise summarization.',
        tags: ['Single Call', 'Schema Validation'],
        metrics: [
          chip('u', 'STAGE', '1 · Single Call', 'good'),
          chip('lat', 'P95 LATENCY', '850 ms', 'good'),
          chip('cost', 'COST / 1K', '$0.84', 'good'),
          chip('ctrl', 'NEXT STEP', '1-shot', 'good'),
          chip('var', 'VARIANCE', 'Low', 'good'),
        ],
        whatYouRun: [
          {
            title: 'Single Model + Schema Gate',
            detail: 'Bounded `max_tokens` call validated against JSON schema before release.',
            lessonLink: { lessonId: 'architecture-spectrum', step: 2, label: 'Spectrum · 2' },
          },
        ],
        newAtStage: ['Model Gateway call + JSON Schema validator'],
        deferForNow: ['Multi-step chains, vector DBs, agent loops'],
        growWhen: 'One model call cannot reliably extract, verify evidence, and synthesize in one pass.',
        scene: scene(
          [
            ent('u', 'Client', -2.1, 0, 'slab', 'device'),
            ent('llm', 'Single LLM Call', -0.2, 0, 'purple', 'llm', {
              inspectInfo: { role: 'Intelligence', sinceStage: 'Stage 1', description: 'Bounded semantic transformation with explicit token cap.', lessonLink: { lessonId: 'architecture-spectrum', step: 2, label: 'Spectrum · 2' } },
            }),
            ent('val', 'Schema Validator', 1.7, 0, 'orange', 'verifier', {
              inspectInfo: { role: 'Output Validator', sinceStage: 'Stage 1', description: 'Checks JSON schema and finish reason before returning.' },
            }),
          ],
          [link('l1', 'u', 'llm'), link('l2', 'llm', 'val', 'beat')],
          [pkt('l1', 'prefill', 1500, 700), pkt('l2', 'back', 1500, 700, { delayMs: 400, arrivalFx: 'ok' })],
          ['prefill', 'back']
        ),
      },
      {
        stopLabel: 'Stage 2–3 · Workflow',
        title: 'Stages 2–3: Intent Router + Parallel Workflow',
        subtitle: 'Code routes intents and runs independent reads concurrently before synthesis.',
        tags: ['Code-Controlled', 'Parallel Reads', 'Predictable'],
        metrics: [
          chip('u', 'STAGE', '3 · Workflow', 'good'),
          chip('lat', 'P95 LATENCY', '1.9 s', 'good'),
          chip('cost', 'COST / TASK', '$0.014', 'good'),
          chip('ctrl', 'NEXT STEP', 'Code FSM', 'good'),
          chip('var', 'VARIANCE', 'Low', 'good'),
        ],
        whatYouRun: [
          {
            title: 'Calibrated Intent Router',
            detail: 'Cheap deterministic rules first, classifier for ambiguous phrasing.',
            lessonLink: { lessonId: 'intent-routing-orchestration', step: 1, label: 'Routing · 1' },
          },
          {
            title: 'Parallel Evidence Fetch',
            detail: 'Account DB and Policy RAG queried concurrently.',
            lessonLink: { lessonId: 'architecture-spectrum', step: 4, label: 'Spectrum · 4' },
          },
        ],
        newAtStage: ['Intent router', 'Parallel branch execution', 'Typed intermediate contracts'],
        deferForNow: ['Dynamic LLM-chosen planning or agent loops'],
        growWhen: 'Dependencies vary dynamically per request or unknown observations drive investigation.',
        scene: scene(
          [
            ent('rt', 'Intent Router', -2.0, 0, 'green', 'block'),
            ent('acc', 'Account API', -0.2, -0.8, 'blue', 'db'),
            ent('rag', 'Policy RAG', -0.2, 0.8, 'blue', 'db'),
            ent('llm', 'Grounded Synthesis', 1.6, 0, 'purple', 'llm'),
          ],
          [link('l1', 'rt', 'acc'), link('l2', 'rt', 'rag'), link('l3', 'acc', 'llm', 'beat'), link('l4', 'rag', 'llm', 'beat')],
          [pkt('l1', 'retrieve', 1500, 700), pkt('l2', 'retrieve', 1500, 700), pkt('l3', 'back', 1500, 700, { delayMs: 450, arrivalFx: 'ok' })],
          ['retrieve', 'back']
        ),
      },
      {
        stopLabel: 'Stage 3.5 · Planner',
        title: 'Stage 3.5: Model-Assisted Planner-Executor',
        subtitle: 'Model emits a typed JSON DAG once; deterministic code validates cycles/scope and executes.',
        tags: ['One-Shot Plan', 'DAG Validation', 'Auditable'],
        metrics: [
          chip('u', 'STAGE', '3.5 · Planner', 'good'),
          chip('lat', 'P95 LATENCY', '2.8 s', 'neutral'),
          chip('cost', 'PLANNER CALLS', '1 upfront', 'good'),
          chip('ctrl', 'NEXT STEP', 'Validated DAG', 'good'),
          chip('var', 'VARIANCE', 'Moderate', 'neutral'),
        ],
        whatYouRun: [
          {
            title: 'Plan Validator',
            detail: 'Checks cycle freedom, allowed tools, tenant scope, and cost cap before step 1.',
            lessonLink: { lessonId: 'planner-executor-dags', step: 2, label: 'Planner · 2' },
          },
        ],
        newAtStage: ['Planner model', 'Structural DAG validator', 'Parallel leaf executor'],
        deferForNow: ['Unbounded multi-turn agent loops'],
        growWhen: 'Step 2 arguments genuinely cannot be predicted until Step 1 returns.',
        scene: scene(
          [
            ent('pl', 'Planner LLM', -2.0, 0, 'purple', 'llm'),
            ent('val', 'DAG Validator', -0.4, 0, 'orange', 'verifier'),
            ent('ex', 'Parallel Executor', 1.2, 0, 'green', 'block'),
            ent('db', 'Scoped Tools', 2.6, 0, 'blue', 'db'),
          ],
          [link('l1', 'pl', 'val'), link('l2', 'val', 'ex'), link('l3', 'ex', 'db', 'beat')],
          [pkt('l1', 'tool', 1600, 700), pkt('l3', 'retrieve', 1600, 700, { delayMs: 450, arrivalFx: 'ok' })],
          ['tool', 'retrieve']
        ),
      },
      {
        stopLabel: 'Stage 4 · Bounded',
        title: 'Stage 4: Bounded Agent Inside a Workflow',
        subtitle: 'Isolates dynamic read-only exploration to one node while workflow code owns intake, approvals, and writes.',
        tags: ['Localized Autonomy', '8 Budgets', 'Safe Writes'],
        metrics: [
          chip('u', 'STAGE', '4 · Bounded Node', 'good'),
          chip('lat', 'P95 LATENCY', '6.2 s', 'warn'),
          chip('cost', 'COST / TASK', '$0.039', 'warn'),
          chip('ctrl', 'NEXT STEP', 'Scoped Node', 'good'),
          chip('var', 'VARIANCE', 'Contained', 'neutral'),
        ],
        whatYouRun: [
          {
            title: 'Bounded Investigation Node',
            detail: 'Read-only tools, max 5 steps, no-progress detector, artifact handles.',
            lessonLink: { lessonId: 'bounded-agents-feedback', step: 4, label: 'Agents · 4' },
          },
          {
            title: 'External Deterministic Verifier',
            detail: 'Verifies acceptance criteria before controlled write workflow runs.',
            lessonLink: { lessonId: 'architecture-spectrum', step: 6, label: 'Spectrum · 6' },
          },
        ],
        newAtStage: ['Scoped ReAct node', 'No-progress hash guard', 'External verifier gate'],
        deferForNow: ['Multi-agent swarm coordination'],
        growWhen: 'Entire task requires open-ended action sequencing across diverse tools.',
        scene: scene(
          [
            ent('in', 'Workflow Intake', -2.2, 0, 'green', 'shield'),
            ent('ag', 'Bounded Agent', -0.5, 0, 'purple', 'llm', { pill: { text: 'read-only ≤5 steps', tone: 'good' } }),
            ent('ver', 'Verifier', 1.1, 0, 'orange', 'verifier'),
            ent('wr', 'Controlled Write', 2.5, 0, 'blue', 'db'),
          ],
          [link('l1', 'in', 'ag'), link('l2', 'ag', 'ver', 'beat'), link('l3', 'ver', 'wr')],
          [pkt('l1', 'req', 1600, 600), pkt('l2', 'tool', 1600, 700, { delayMs: 350, arrivalFx: 'ok' })],
          ['req', 'tool']
        ),
      },
      {
        stopLabel: 'Stage 5–6 · Multi',
        title: 'Stages 5–6: Broad Agent & Multi-Agent Coordination',
        subtitle: 'Only when independent parallel investigations or context isolation measurably beat simpler stages.',
        tags: ['Context Isolation', 'Parallel Sub-Agents', 'High Eval Bar'],
        metrics: [
          chip('u', 'STAGE', '5–6 · Multi-Agent', 'warn'),
          chip('lat', 'WALL TIME', 'max(t_i) + merge', 'neutral'),
          chip('cost', 'TOTAL COST', 'Coord + Σ C_i', 'bad'),
          chip('ctrl', 'NEXT STEP', 'Dynamic', 'warn'),
          chip('var', 'VARIANCE', 'High', 'warn'),
        ],
        whatYouRun: [
          {
            title: 'Coordinator + Sub-Agents',
            detail: 'Parallel isolated contexts with typed findings and citation verification.',
            lessonLink: { lessonId: 'multi-agent-architecture-choice', step: 1, label: 'Multi-Agent · 1' },
          },
        ],
        newAtStage: ['Coordinator fan-out', 'Isolated sub-agent contexts', 'Cross-agent reconciliation'],
        deferForNow: ['Unbounded recursive spawning or shared blind credentials'],
        growWhen: 'Only expand further if paired McNemar evals prove gains cover coordination cost.',
        scene: scene(
          [
            ent('c', 'Coordinator', -2.0, 0, 'green', 'block'),
            ent('a1', 'Sub-Agent A', -0.2, -0.9, 'purple', 'llm'),
            ent('a2', 'Sub-Agent B', -0.2, 0.9, 'purple', 'llm'),
            ent('v', 'Verifier + Merge', 1.7, 0, 'orange', 'verifier'),
          ],
          [link('l1', 'c', 'a1'), link('l2', 'c', 'a2'), link('l3', 'a1', 'v', 'beat'), link('l4', 'a2', 'v', 'beat')],
          [pkt('l1', 'tool', 1700, 700), pkt('l2', 'tool', 1700, 700), pkt('l3', 'audit', 1700, 700, { delayMs: 500, arrivalFx: 'ok' })],
          ['tool', 'audit']
        ),
      },
    ],
  },

  {
    id: 'billing-support-blueprint',
    title: 'Customer Support & Billing',
    rangeLabel: 'FAQ → Audited Refunds',
    summary: 'Evolution of the #202 reference architecture from policy Q&A to operation-bound approvals and idempotent payment reconciliation.',
    sourceChapters: 'Ch. 20',
    stages: [
      {
        stopLabel: '1 · Policy FAQ',
        title: 'Stage 1: Versioned Policy Q&A Assistant',
        subtitle: 'Read-only grounded answers from versioned support documentation.',
        tags: ['Read-Only', 'No User Data', 'Policy RAG'],
        metrics: [
          chip('u', 'SCOPE', 'Public Docs', 'good'),
          chip('lat', 'P95', '1.8 s', 'good'),
          chip('writes', 'WRITES', 'None', 'good'),
          chip('cost', 'COST / TASK', '$0.008', 'good'),
          chip('risk', 'BLAST RADIUS', 'Low', 'good'),
        ],
        whatYouRun: [
          { title: 'Policy RAG + Citations', detail: 'Hybrid search over versioned refund docs with abstention on missing support.', lessonLink: { lessonId: 'retrieval-grounding-rag', step: 2, label: 'RAG · 2' } },
        ],
        newAtStage: ['Gateway', 'Policy vector/BM25 index', 'Citation validator'],
        deferForNow: ['Account APIs, approvals, refund execution'],
        growWhen: 'Customers ask account-specific questions ("Why was I charged twice?").',
        scene: scene(
          [
            ent('u', 'Customer', -1.9, 0, 'slab', 'device'),
            ent('rag', 'Policy RAG', 0, -0.7, 'blue', 'db'),
            ent('llm', 'Explainer LLM', 0, 0.7, 'purple', 'llm'),
            ent('val', 'Citation Check', 1.8, 0, 'orange', 'verifier'),
          ],
          [link('l1', 'u', 'rag'), link('l2', 'rag', 'llm'), link('l3', 'llm', 'val', 'beat')],
          [pkt('l1', 'req', 1500, 700), pkt('l3', 'back', 1500, 700, { delayMs: 400, arrivalFx: 'ok' })],
          ['req', 'back']
        ),
      },
      {
        stopLabel: '2 · Read Account',
        title: 'Stage 2: Authenticated Read-Only Invoice Lookups',
        subtitle: 'Server-side identity propagation into live transactional Billing APIs.',
        tags: ['Server AuthZ', 'Live Billing API', 'Read-Only'],
        metrics: [
          chip('u', 'SCOPE', 'Tenant-isolated', 'good'),
          chip('lat', 'P95', '2.4 s', 'good'),
          chip('writes', 'WRITES', 'None', 'good'),
          chip('cost', 'COST / TASK', '$0.011', 'good'),
          chip('risk', 'IDOR RISK', 'Gated at API', 'good'),
        ],
        whatYouRun: [
          { title: 'Intent Router + Read Tools', detail: 'Routes `invoice` lookups to `list_payments(principal_id)` — never RAG!', lessonLink: { lessonId: 'billing-case-study', step: 2, label: 'Billing · 2' } },
        ],
        newAtStage: ['Gateway principal propagation', 'Read-only invoice tools', 'Numeric claim validator'],
        deferForNow: ['Write tools, approvals, idempotency store'],
        growWhen: 'Support agents spend too much time manually processing clear duplicate-charge refunds.',
        scene: scene(
          [
            ent('gw', 'Identity GW', -1.8, 0, 'green', 'shield'),
            ent('rt', 'Intent Router', -0.2, 0, 'green', 'block'),
            ent('api', 'Billing API', 1.5, -0.7, 'blue', 'db'),
            ent('val', 'Claim Validator', 1.5, 0.7, 'orange', 'verifier'),
          ],
          [link('l1', 'gw', 'rt'), link('l2', 'rt', 'api', 'beat'), link('l3', 'api', 'val')],
          [pkt('l1', 'req', 1500, 700), pkt('l2', 'retrieve', 1500, 700, { delayMs: 350, arrivalFx: 'ok' })],
          ['req', 'retrieve']
        ),
      },
      {
        stopLabel: '3 · Dispute WF',
        title: 'Stage 3: Deterministic Eligibility + Human Approval',
        subtitle: 'Domain invariants verify duplicate charges in integer minor units; humans approve writes.',
        tags: ['Minor Units', 'Signed Approval', 'Durable Task'],
        metrics: [
          chip('u', 'WORKFLOW', 'Dispute FSM', 'good'),
          chip('lat', 'INTERACTIVE', '2.9 s', 'good'),
          chip('writes', 'APPROVAL', 'Human-signed', 'good'),
          chip('cost', 'COST / TASK', '$0.015', 'good'),
          chip('risk', 'UNAUTH WRITE', '0', 'good'),
        ],
        whatYouRun: [
          { title: 'validate_refund() + Approval Queue', detail: 'Deterministic eligibility + durable suspend/resume approval.', lessonLink: { lessonId: 'billing-case-study', step: 6, label: 'Billing · 6' } },
        ],
        newAtStage: ['Policy engine invariants', 'Durable Task & Approval tables', 'SSE progress events'],
        deferForNow: ['Automated refunds without staff review'],
        growWhen: 'Timeouts on payment gateways cause reconciliation headaches or volume scales.',
        scene: scene(
          [
            ent('wf', 'Dispute Workflow', -1.8, 0, 'green', 'block'),
            ent('pol', 'Policy Invariants', 0, -0.8, 'green', 'verifier'),
            ent('hum', 'Approval Service', 0, 0.8, 'orange', 'human'),
            ent('db', 'Task + Approval DB', 1.7, 0, 'blue', 'db'),
          ],
          [link('l1', 'wf', 'pol'), link('l2', 'wf', 'hum', 'dashed'), link('l3', 'hum', 'db')],
          [pkt('l1', 'audit', 1500, 700, { arrivalFx: 'ok' })],
          ['audit']
        ),
      },
      {
        stopLabel: '4 · Idempotent Pay',
        title: 'Stage 4: Idempotent Refunds & Timeout Reconciliation',
        subtitle: 'Operation store + atomic idempotency keys eliminate duplicate refunds.',
        tags: ['Idempotency Key', 'Reconciliation', 'Honest Pending'],
        metrics: [
          chip('u', 'WRITES', 'Effectively-once', 'good'),
          chip('lat', 'P95', '3.4 s', 'good'),
          chip('dups', 'DUPLICATE REFUNDS', '0', 'good'),
          chip('cost', 'COST / TASK', '$0.016', 'good'),
          chip('risk', 'EGRESS', 'Allowlisted', 'good'),
        ],
        whatYouRun: [
          { title: 'Operation Store + Reconciliation', detail: 'Persists `idempotency_key` pre-call and reconciles timeouts cleanly.', lessonLink: { lessonId: 'idempotency-durable-approvals', step: 3, label: 'Idempotency · 3' } },
        ],
        newAtStage: ['Operation Store', 'Idempotent payment connector', 'Async reconciliation job'],
        deferForNow: ['Multi-agent investigation'],
        growWhen: 'Unusual multi-invoice disputes require flexible read-only investigation before refund.',
        scene: scene(
          [
            ent('wf', 'Dispute Workflow', -1.9, 0, 'green', 'block'),
            ent('ops', 'Operation Store', -0.2, -0.9, 'blue', 'db'),
            ent('pay', 'Payment Service', 1.4, 0, 'blue', 'db', { pill: { text: 'idemp dedup', tone: 'good' } }),
            ent('val', 'Outcome Validator', -0.2, 0.9, 'orange', 'verifier'),
          ],
          [link('l1', 'wf', 'ops'), link('l2', 'wf', 'pay', 'beat'), link('l3', 'wf', 'val')],
          [pkt('l2', 'tool', 1500, 700), pkt('l2', 'back', 1500, 700, { reverse: true, delayMs: 450, arrivalFx: 'ok' })],
          ['tool', 'back']
        ),
      },
      {
        stopLabel: '5 · Full #202',
        title: 'Stage 5: Full #202 Production Observability & Canary Gates',
        subtitle: 'Correlated traces, 99.9% SLO error budget, and regression evals on production edge cases.',
        tags: ['SLOs & Burn Rate', 'Canary Gates', 'Production #202'],
        metrics: [
          chip('u', 'SLO', '99.9% (3k/3M)', 'good'),
          chip('lat', 'FIRST BYTE', '≤ 1.5 s p95', 'good'),
          chip('auth', 'UNAUTH WRITES', '0 tolerated', 'good'),
          chip('cost', 'CASCADE SAVING', '-65% model cost', 'good'),
          chip('risk', 'REGRESSIONS', 'Canary-gated', 'good'),
        ],
        whatYouRun: [
          { title: 'Telemetry + Regression Suite', detail: 'Redacted traces linked to model/policy versions + McNemar release gates.', lessonLink: { lessonId: 'observability-slos-budgets', step: 1, label: 'Obs · 1' } },
        ],
        newAtStage: ['Correlated traces', 'Error budget burn alerts', 'Adversarial injection regression suite'],
        deferForNow: ['Autonomous write loops'],
        growWhen: 'System is production-hardened; maintain continuous canary & trace review.',
        scene: scene(
          [
            ent('gw', 'Gateway + Egress', -2.2, 0, 'green', 'shield'),
            ent('wf', 'Billing Workflow', -0.5, 0, 'green', 'block'),
            ent('pay', 'Idemp Payments', 1.7, -1.2, 'blue', 'db'),
            ent('val', 'Grounding Gate', 1.4, 0.9, 'orange', 'verifier'),
            ent('obs', 'Traces + Burn Alerts', -0.5, 1.6, 'orange', 'db', { shape3d: 'telemetry-eval' }),
          ],
          [link('l1', 'gw', 'wf'), link('l2', 'wf', 'pay', 'beat'), link('l3', 'wf', 'val', 'beat'), link('l4', 'wf', 'obs', 'dashed')],
          [pkt('l1', 'req', 1600, 700), pkt('l2', 'tool', 1600, 680, { delayMs: 250 }), pkt('l2', 'back', 1600, 700, { reverse: true, delayMs: 550, arrivalFx: 'ok' }), pkt('l4', 'audit', 1600, 800, { delayMs: 600 })],
          ['req', 'back', 'audit']
        ),
      },
    ],
  },

  {
    id: 'ci-repair-blueprint',
    title: 'CI Build Repair Agent',
    rangeLabel: 'Log Helper → PR Agent',
    summary: 'How a coding repair system earns bounded autonomy inside isolated sandboxes with read-only test oracles.',
    sourceChapters: 'Ch. 21',
    stages: [
      {
        stopLabel: '1 · Log Summary',
        title: 'Stage 1: Read-Only CI Failure Explainer',
        subtitle: 'Single model call summarizes failing stack traces without editing code.',
        tags: ['Stage 1', 'Read-Only', 'Zero Sandbox'],
        metrics: [
          chip('u', 'AUTONOMY', 'Stage 1', 'good'),
          chip('lat', 'LATENCY', '2.1 s', 'good'),
          chip('cost', 'COST / RUN', '$0.01', 'good'),
          chip('risk', 'REPO RISK', 'Zero', 'good'),
        ],
        whatYouRun: [{ title: 'Bounded Log Summarizer', detail: 'Extracts root-cause lines from tail of CI output.', lessonLink: { lessonId: 'ci-build-repair-agent', step: 1, label: 'CI Repair · 1' } }],
        newAtStage: ['Log truncation + single LLM summary'],
        deferForNow: ['Code editing tools, sandboxes, agent loops'],
        growWhen: 'Engineers want automated candidate patches for trivial dependency/type breaks.',
        scene: scene(
          [ent('ci', 'CI Log', -1.5, 0, 'blue', 'db'), ent('llm', 'Explainer LLM', 0.3, 0, 'purple', 'llm'), ent('dev', 'Developer', 2.0, 0, 'slab', 'device')],
          [link('l1', 'ci', 'llm'), link('l2', 'llm', 'dev', 'beat')],
          [pkt('l2', 'back', 1500, 800, { arrivalFx: 'ok' })],
          ['back']
        ),
      },
      {
        stopLabel: '2 · Isolated Sandbox',
        title: 'Stage 2: Ephemeral Container + Scoped Repo Token',
        subtitle: 'Adds isolated execution environment with zero access to production secrets.',
        tags: ['Container Isolation', 'Egress Policy', 'Scoped Token'],
        metrics: [
          chip('u', 'ISOLATION', 'Container', 'good'),
          chip('sec', 'PROD SECRETS', 'Zero', 'good'),
          chip('net', 'NETWORK', 'Allowlisted', 'good'),
          chip('cost', 'COST / RUN', '$0.04', 'good'),
        ],
        whatYouRun: [{ title: 'Sandboxed Tool Runtime', detail: 'Bounded command runner with read/patch/test tools.', lessonLink: { lessonId: 'ci-build-repair-agent', step: 3, label: 'CI Repair · 3' } }],
        newAtStage: ['Isolated container', 'Command timeout caps', 'Artifact log handles'],
        deferForNow: ['Auto-merging without human review'],
        growWhen: 'Patches often fail on first try and need iterative compiler feedback.',
        scene: scene(
          [ent('ag', 'Agent', -1.4, 0, 'purple', 'llm'), ent('sb', 'Isolated Sandbox', 0.6, 0, 'green', 'sandbox', { pill: { text: 'no prod secrets', tone: 'good' } })],
          [link('l1', 'ag', 'sb', 'beat')],
          [pkt('l1', 'tool', 1400, 800, { arrivalFx: 'ok' })],
          ['tool']
        ),
      },
      {
        stopLabel: '3 · Bounded Loop',
        title: 'Stage 3: 8-Limit Loop + Read-Only Test Verifier',
        subtitle: 'Reproduce → Patch → Test loop with immutable verification criteria preventing test gaming.',
        tags: ['Stage 5 Bounded Loop', 'Read-Only Oracle', 'No-Progress Guard'],
        metrics: [
          chip('u', 'MAX STEPS', '10 iterations', 'good'),
          chip('game', 'TEST GAMING', 'Blocked', 'good'),
          chip('cost', 'BUDGET CAP', '$0.40 / run', 'good'),
          chip('pr', 'MERGE', 'Human PR Gate', 'good'),
        ],
        whatYouRun: [
          { title: 'Diff Scope Guard', detail: 'Prevents agent from deleting/disabling tests to force green build.', lessonLink: { lessonId: 'ci-build-repair-agent', step: 4, label: 'CI Repair · 4' } },
          { title: 'Flaky Test Classifier', detail: 'Detects noisy tests and escalates instead of looping.', lessonLink: { lessonId: 'ci-build-repair-agent', step: 6, label: 'CI Repair · 6' } },
        ],
        newAtStage: ['8 independent harness caps', 'Immutable test oracle', 'Human PR approval'],
        deferForNow: ['Auto-merge to main'],
        growWhen: 'Monorepo builds split cleanly across independent failing packages.',
        scene: scene(
          [
            ent('ag', 'Repair Agent', -1.8, 0, 'purple', 'llm'),
            ent('sb', 'Sandbox', 0, 0, 'green', 'sandbox'),
            ent('ver', 'Read-Only Tests', 1.6, -0.7, 'orange', 'verifier'),
            ent('pr', 'Human PR Review', 1.6, 0.8, 'orange', 'human'),
          ],
          [link('l1', 'ag', 'sb'), link('l2', 'sb', 'ver', 'beat'), link('l3', 'ver', 'pr', 'beat')],
          [pkt('l1', 'tool', 1600, 700), pkt('l2', 'audit', 1600, 700, { delayMs: 350 }), pkt('l3', 'back', 1600, 700, { delayMs: 700, arrivalFx: 'ok' })],
          ['tool', 'audit', 'back']
        ),
      },
      {
        stopLabel: '4 · Fleet Ops',
        title: 'Stage 4: Async Job Queue + Artifact Store + Eval Fleet',
        subtitle: 'Background workers handle long repair runs without blocking interactive developer tools.',
        tags: ['Async Queue', 'Artifact Refs', 'Paired Evals'],
        metrics: [
          chip('u', 'QUEUE', 'Durable Async', 'good'),
          chip('ctx', 'CONTEXT', 'Artifact Slices', 'good'),
          chip('eval', 'EVAL BENCH', 'Verified PR rate', 'good'),
          chip('cost', 'COST / PR', '$0.22 avg', 'good'),
        ],
        whatYouRun: [{ title: 'Durable Background Workers', detail: 'Cancellation support, artifact log handles, and regression dataset.', lessonLink: { lessonId: 'dependency-failure-topology', step: 5, label: 'Topology · 5' } }],
        newAtStage: ['Durable job queue', 'Artifact log store', 'PR acceptance telemetry'],
        deferForNow: ['Unreviewed production deploys'],
        growWhen: 'Ready for enterprise fleet scale.',
        scene: scene(
          [
            ent('q', 'CI Job Queue', -2.0, 0, 'blue', 'queue'),
            ent('w', 'Sandboxed Worker', -0.2, 0, 'green', 'sandbox'),
            ent('art', 'Log Artifacts', 1.5, -0.8, 'blue', 'db'),
            ent('pr', 'PR + Review', 1.5, 0.8, 'orange', 'human'),
          ],
          [link('l1', 'q', 'w'), link('l2', 'w', 'art', 'dashed'), link('l3', 'w', 'pr', 'beat')],
          [pkt('l1', 'req', 1600, 700), pkt('l3', 'back', 1600, 700, { delayMs: 450, arrivalFx: 'ok' })],
          ['req', 'back']
        ),
      },
    ],
  },

  {
    id: 'grounded-rag-blueprint',
    title: 'Enterprise Grounded RAG',
    rangeLabel: 'Basic → Multi-Tenant',
    summary: 'How knowledge assistants evolve from naive vector search to hybrid RRF, pre-retrieval ACLs, rerankers, and CDC freshness.',
    sourceChapters: 'Ch. 7, 8',
    stages: [
      {
        stopLabel: '1 · Naive Vector',
        title: 'Stage 1: Single Vector Index',
        subtitle: 'Works for tiny static internal docs, struggles on exact error codes and ACLs.',
        tags: ['Dense Only', 'Single Tenant'],
        metrics: [
          chip('rec', 'RECALL@10', '0.72', 'warn'),
          chip('lat', 'P95', '1.4 s', 'good'),
          chip('acl', 'TENANT ACL', 'Single scope', 'neutral'),
        ],
        whatYouRun: [{ title: 'Basic Dense Retrieval', detail: 'Fixed chunks + single embedding model.', lessonLink: { lessonId: 'retrieval-grounding-rag', step: 1, label: 'RAG · 1' } }],
        newAtStage: ['Vector DB', 'Context Builder'],
        deferForNow: ['Lexical search, reranking, semantic caching'],
        growWhen: 'Users complain exact IDs/terms are missed or multi-tenant permissions are required.',
        scene: scene(
          [ent('q', 'Query', -1.8, 0, 'slab', 'device'), ent('v', 'Vector Index', 0, 0, 'blue', 'db'), ent('llm', 'LLM', 1.8, 0, 'purple', 'llm')],
          [link('l1', 'q', 'v'), link('l2', 'v', 'llm', 'beat')],
          [pkt('l1', 'req', 1500, 700), pkt('l2', 'retrieve', 1500, 700, { delayMs: 350, arrivalFx: 'ok' })],
          ['req', 'retrieve']
        ),
      },
      {
        stopLabel: '2 · Hybrid + RRF',
        title: 'Stage 2: Structural Chunking + Hybrid BM25 + RRF',
        subtitle: 'Combines semantic recall with exact lexical precision via Reciprocal Rank Fusion (k=60).',
        tags: ['Hybrid Search', 'RRF k=60', 'Parent Retrieval'],
        metrics: [
          chip('rec', 'RECALL@10', '0.91 (+19)', 'good', true),
          chip('lat', 'P95', '1.7 s', 'good'),
          chip('ndcg', 'nDCG@5', '0.84', 'good'),
        ],
        whatYouRun: [{ title: 'Dense + BM25 + RRF Merger', detail: 'Fuses ranks without normalizing incompatible score scales.', lessonLink: { lessonId: 'retrieval-grounding-rag', step: 6, label: 'RAG · 6' } }],
        newAtStage: ['Lexical BM25 index', 'RRF fusion', 'Structure-aware chunker'],
        deferForNow: ['Cross-encoder reranking if nDCG already meets target'],
        growWhen: 'Right docs are retrieved in top-20 but buried too deep in context.',
        scene: scene(
          [
            ent('q', 'Query', -2.1, 0, 'slab', 'device'),
            ent('v', 'Vector DB', -0.4, -0.8, 'purple', 'db'),
            ent('b', 'BM25 Index', -0.4, 0.8, 'blue', 'db'),
            ent('rrf', 'RRF (k=60)', 1.4, 0, 'green', 'block'),
          ],
          [link('l1', 'q', 'v'), link('l2', 'q', 'b'), link('l3', 'v', 'rrf', 'beat'), link('l4', 'b', 'rrf', 'beat')],
          [pkt('l3', 'retrieve', 1500, 700, { arrivalFx: 'ok' }), pkt('l4', 'retrieve', 1500, 700, { arrivalFx: 'ok' })],
          ['retrieve']
        ),
      },
      {
        stopLabel: '3 · ACL + Rerank',
        title: 'Stage 3: Pre-Retrieval ACLs + Reranker + Grounding',
        subtitle: 'Enforces tenant isolation inside index queries and verifies citations + abstention.',
        tags: ['Pre-Retrieval ACL', 'Reranker', 'Faithfulness Gate'],
        metrics: [
          chip('acl', 'TENANT LEAK', '0', 'good'),
          chip('ndcg', 'nDCG@5', '0.94', 'good', true),
          chip('faith', 'FAITHFULNESS', '0.97', 'good', true),
        ],
        whatYouRun: [{ title: 'ACL Filter + Cross-Encoder + Citation Gate', detail: 'Filters scope before top-k, reranks top-20→top-4, abstains on missing evidence.', lessonLink: { lessonId: 'retrieval-grounding-rag', step: 4, label: 'RAG · 4' } }],
        newAtStage: ['In-query tenant ACLs', 'Cross-encoder reranker', 'Citation & abstention gate'],
        deferForNow: ['Custom fine-tuned embeddings'],
        growWhen: 'Document updates lag behind production truth or scale requires caching.',
        scene: scene(
          [
            ent('acl', 'Pre-Ret ACL', -2.0, 0, 'green', 'shield'),
            ent('hyb', 'Hybrid + Rerank', -0.2, 0, 'blue', 'db'),
            ent('llm', 'LLM', 1.3, 0, 'purple', 'llm'),
            ent('cit', 'Citation Gate', 2.6, 0, 'orange', 'verifier'),
          ],
          [link('l1', 'acl', 'hyb'), link('l2', 'hyb', 'llm'), link('l3', 'llm', 'cit', 'beat')],
          [pkt('l1', 'req', 1600, 600), pkt('l2', 'retrieve', 1600, 600, { delayMs: 300 }), pkt('l3', 'back', 1600, 600, { delayMs: 700, arrivalFx: 'ok' })],
          ['req', 'retrieve', 'back']
        ),
      },
      {
        stopLabel: '4 · CDC + Cache',
        title: 'Stage 4: Incremental CDC Freshness & Scoped Caches',
        subtitle: 'Propagates edits/deletions fast and invalidates tenant-scoped caches cleanly.',
        tags: ['CDC Ingestion', 'Deletion Prop', 'Scoped Cache'],
        metrics: [
          chip('fresh', 'INDEX LAG', '< 60 s', 'good'),
          chip('hit', 'CACHE HIT', '38%', 'good'),
          chip('eval', 'RAGAS EVAL', 'Continuous', 'good'),
        ],
        whatYouRun: [{ title: 'CDC Sync + Scoped Retrieval Cache', detail: 'Invalidates on doc version, ACL change, or deletion.', lessonLink: { lessonId: 'rag-diagnostics', step: 5, label: 'RAG Diag · 5' } }],
        newAtStage: ['Incremental CDC pipeline', 'Scoped retrieval & prefix cache', 'Production query sampling'],
        deferForNow: ['Unbounded semantic caching on personalized answers'],
        growWhen: 'Production RAG steady state.',
        scene: scene(
          [
            ent('cdc', 'CDC Sync', -2.0, -0.8, 'green', 'block'),
            ent('idx', 'Versioned Index', -0.3, -0.8, 'blue', 'db'),
            ent('cch', 'Scoped Cache', -0.3, 0.8, 'blue', 'db'),
            ent('val', 'Grounded Gen', 1.6, 0, 'orange', 'verifier'),
          ],
          [link('l1', 'cdc', 'idx', 'beat'), link('l2', 'idx', 'val'), link('l3', 'cch', 'val', 'dashed')],
          [pkt('l1', 'retrieve', 1500, 700, { arrivalFx: 'ok' })],
          ['retrieve']
        ),
      },
    ],
  },

  {
    id: 'production-serving-blueprint',
    title: 'High-Throughput LLM Serving',
    rangeLabel: '1 req/s → 100 req/s',
    summary: 'Scaling inference from one hosted API call to prefix caches, verifier-backed cascades, paged KV pools, and burn-rate SLOs.',
    sourceChapters: 'Ch. 2, 3, 9, 12',
    stages: [
      {
        stopLabel: '1 · Single Hosted',
        title: 'Stage 1: Direct Hosted Provider + Hard Budgets',
        subtitle: 'Single provider with request deadlines, max_tokens, and tenant quotas.',
        tags: ['1 req/s', 'Hosted API', 'Hard Caps'],
        metrics: [
          chip('rps', 'PEAK TRAFFIC', '1 req/s', 'good'),
          chip('ttft', 'TTFT', '420 ms', 'good'),
          chip('rho', 'QUOTA HEADROOM', '90% free', 'good'),
        ],
        whatYouRun: [{ title: 'Bounded API Client', detail: 'Enforces deadlines and `max_output_tokens` in code.', lessonLink: { lessonId: 'token-economics-bounds', step: 5, label: 'Econ · 5' } }],
        newAtStage: ['Gateway quotas', 'Per-request token reservation'],
        deferForNow: ['Self-hosted GPUs, cascades, async queues'],
        growWhen: 'Provider throttling or monthly token bills start biting.',
        scene: scene(
          [ent('app', 'App + Budget', -1.4, 0, 'green', 'shield'), ent('api', 'Hosted LLM', 1.1, 0, 'purple', 'llm')],
          [link('l1', 'app', 'api', 'beat')],
          [pkt('l1', 'prefill', 1400, 800, { arrivalFx: 'ok' })],
          ['prefill']
        ),
      },
      {
        stopLabel: '2 · Gateway + Cache',
        title: 'Stage 2: Model Gateway + Prefix Cache + Cascade',
        subtitle: 'Static system prefixes hit KV reuse; small model + strong verifier cut cost 4×.',
        tags: ['15 req/s', 'Prefix KV', 'Model Cascade'],
        metrics: [
          chip('rps', 'PEAK TRAFFIC', '15 req/s', 'good'),
          chip('cost', 'COST / TASK', '-68%', 'good', true),
          chip('fb', 'FALLBACK', 'Compliant', 'good'),
        ],
        whatYouRun: [{ title: 'Gateway + Verifier Cascade', detail: 'Small model handles 85% of traffic; verifier escalates hard 15%.', lessonLink: { lessonId: 'gateway-caching-cascades', step: 7, label: 'Gateway · 7' } }],
        newAtStage: ['Model Gateway', 'Static-first prompt prefixing', 'Verifier-gated cascade'],
        deferForNow: ['Self-hosted GPU cluster'],
        growWhen: 'Data residency, predictable baseline load, or p99 control warrants self-hosting.',
        scene: scene(
          [
            ent('gw', 'Model Gateway', -1.8, 0, 'green', 'shield'),
            ent('sm', 'Small Model', 0, -0.7, 'purple', 'llm'),
            ent('ver', 'Verifier', 1.6, -0.7, 'orange', 'verifier'),
            ent('lg', 'Large Fallback', 0.8, 0.9, 'purple', 'llm'),
          ],
          [link('l1', 'gw', 'sm', 'beat'), link('l2', 'sm', 'ver'), link('l3', 'ver', 'lg', 'dashed')],
          [pkt('l1', 'prefill', 1500, 700), pkt('l2', 'token', 1500, 700, { delayMs: 350, arrivalFx: 'ok' })],
          ['prefill', 'token']
        ),
      },
      {
        stopLabel: '3 · Paged GPU Pool',
        title: 'Stage 3: Self-Hosted Continuous Batching + PagedAttention',
        subtitle: 'Targets ≤65% utilization with separate prefill/decode sizing and GQA.',
        tags: ['50 req/s', 'PagedAttention', 'Below Knee'],
        metrics: [
          chip('rps', 'PREFILL / DECODE', '120k / 16k tok/s', 'good'),
          chip('rho', 'UTILIZATION', '65% headroom', 'good'),
          chip('kv', 'KV WASTE', '< 4% (Paged)', 'good'),
        ],
        whatYouRun: [{ title: 'Paged KV Inference Fleet', detail: 'Sized at p99 latency SLO rather than peak benchmark tokens/s.', lessonLink: { lessonId: 'capacity-queueing-tails', step: 5, label: 'Capacity · 5' } }],
        newAtStage: ['PagedAttention GPUs', 'Load balancer below utilization knee', 'Per-tenant bulkheads'],
        deferForNow: ['Cross-region active-active if single region meets SLO'],
        growWhen: 'Long background jobs start blocking interactive p95 latency.',
        scene: scene(
          [
            ent('lb', 'Smart LB', -1.8, 0, 'green', 'block'),
            ent('g1', 'GPU Pool A (65%)', 0.4, -0.7, 'purple', 'llm', { pill: { text: '65%', tone: 'good', meterPct: 65 } }),
            ent('g2', 'GPU Pool B (65%)', 0.4, 0.7, 'purple', 'llm', { pill: { text: '65%', tone: 'good', meterPct: 65 } }),
          ],
          [link('l1', 'lb', 'g1', 'beat'), link('l2', 'lb', 'g2', 'beat')],
          [pkt('l1', 'prefill', 1300, 700, { arrivalFx: 'ok' }), pkt('l2', 'prefill', 1300, 700, { delayMs: 300, arrivalFx: 'ok' })],
          ['prefill']
        ),
      },
      {
        stopLabel: '4 · Split + Burn SLOs',
        title: 'Stage 4: Split Interactive/Async + Burn-Rate Alerting',
        subtitle: 'Bounded async queues protect interactive p95; fast burn alerts page on-call.',
        tags: ['100+ req/s', 'Lane Isolation', 'Burn-Rate SLO'],
        metrics: [
          chip('int', 'INTERACTIVE P95', '1.4 s', 'good'),
          chip('slo', 'ERROR BUDGET', '99.9% tracked', 'good'),
          chip('shed', 'OVERLOAD', 'Clean 429 shed', 'good'),
        ],
        whatYouRun: [{ title: 'Lane Split + Burn-Rate Alerts', detail: 'Interactive lane separated from bounded async workers.', lessonLink: { lessonId: 'observability-slos-budgets', step: 6, label: 'Obs · 6' } }],
        newAtStage: ['Interactive vs async lanes', 'Fast/slow burn-rate paging', 'Canary rollout gates'],
        deferForNow: ['—'],
        growWhen: 'Steady-state high-scale serving.',
        scene: scene(
          [
            ent('adm', 'Admission + Shed', -2.0, 0, 'green', 'shield'),
            ent('int', 'Interactive Lane', 0, -0.8, 'purple', 'llm'),
            ent('q', 'Async Job Queue', 0, 0.8, 'blue', 'queue'),
            ent('obs', 'Burn-Rate Monitor', 1.8, 0, 'orange', 'verifier'),
          ],
          [link('l1', 'adm', 'int', 'beat'), link('l2', 'adm', 'q', 'dashed'), link('l3', 'int', 'obs', 'dashed')],
          [pkt('l1', 'req', 1300, 600, { arrivalFx: 'ok' }), pkt('l3', 'audit', 1600, 800)],
          ['req', 'audit']
        ),
      },
    ],
  },

  {
    id: 'research-synthesis-blueprint',
    title: 'Deep Research & Synthesis',
    rangeLabel: 'Summary → Multi-Agent',
    summary: 'Comparing meeting summarization (workflow) against open-ended parallel research (multi-agent + citation verification).',
    sourceChapters: 'Ch. 16, 18, 21.5',
    stages: [
      {
        stopLabel: '1 · Summarizer WF',
        title: 'Stage 1: Meeting Summarization Workflow',
        subtitle: 'Predictable pipeline even on 30k-token transcripts — no agent needed.',
        tags: ['Stage 2 Workflow', 'Low Variance', 'Source-Grounded'],
        metrics: [
          chip('arch', 'PATTERN', 'Fixed Workflow', 'good'),
          chip('lat', 'WALL TIME', '4.2 s', 'good'),
          chip('cost', 'COST / DOC', '$0.03', 'good'),
        ],
        whatYouRun: [{ title: 'Extract → Summarize → Verify', detail: 'Deterministic stages over known transcript structure.', lessonLink: { lessonId: 'contrast-and-design-principles', step: 1, label: 'Principles · 1' } }],
        newAtStage: ['Transcript chunking', 'Action extraction', 'Source grounding validator'],
        deferForNow: ['Planners or multi-agent teams'],
        growWhen: 'Task shifts from one known transcript to open-ended multi-source investigation.',
        scene: scene(
          [ent('t', 'Transcript', -1.8, 0, 'blue', 'db'), ent('s', 'Summarize WF', 0, 0, 'purple', 'llm'), ent('v', 'Grounding', 1.8, 0, 'orange', 'verifier')],
          [link('l1', 't', 's'), link('l2', 's', 'v', 'beat')],
          [pkt('l2', 'back', 1500, 800, { arrivalFx: 'ok' })],
          ['back']
        ),
      },
      {
        stopLabel: '2 · Planner DAG',
        title: 'Stage 2: Planner-Executor for Multi-Source Reports',
        subtitle: 'Decomposes research into independent parallel retrievals validated upfront.',
        tags: ['Stage 3.5 DAG', 'Parallel Reads', 'Typed Plan'],
        metrics: [
          chip('arch', 'PATTERN', 'Planner-Executor', 'good'),
          chip('lat', 'WALL TIME', '0.7× serial', 'good'),
          chip('cost', 'PLANNER', '1 upfront call', 'good'),
        ],
        whatYouRun: [{ title: 'DAG Planner + Parallel Fetch', detail: 'Runs independent source queries concurrently.', lessonLink: { lessonId: 'planner-executor-dags', step: 4, label: 'Planner · 4' } }],
        newAtStage: ['JSON DAG planner', 'Parallel leaf execution'],
        deferForNow: ['Parallel autonomous sub-agents'],
        growWhen: 'Each sub-stream requires multi-step adaptive search that would bloat one context window.',
        scene: scene(
          [
            ent('pl', 'Planner', -1.8, 0, 'purple', 'llm'),
            ent('s1', 'Source A', 0, -0.8, 'blue', 'db'),
            ent('s2', 'Source B', 0, 0.8, 'blue', 'db'),
            ent('syn', 'Synthesize', 1.8, 0, 'green', 'block'),
          ],
          [link('l1', 'pl', 's1'), link('l2', 'pl', 's2'), link('l3', 's1', 'syn', 'beat'), link('l4', 's2', 'syn', 'beat')],
          [pkt('l1', 'retrieve', 1500, 700), pkt('l2', 'retrieve', 1500, 700), pkt('l3', 'back', 1500, 700, { delayMs: 450, arrivalFx: 'ok' })],
          ['retrieve', 'back']
        ),
      },
      {
        stopLabel: '3 · Multi-Agent',
        title: 'Stage 3: Coordinator + Parallel Specialist Sub-Agents',
        subtitle: 'Each sub-agent gets an isolated context window, scoped tools, and typed citation outputs.',
        tags: ['Stage 6 Multi-Agent', 'Context Isolation', 'Citation Verifier'],
        metrics: [
          chip('arch', 'PATTERN', 'Coordinator + 3 Agents', 'neutral'),
          chip('iso', 'CONTEXT', 'Isolated per stream', 'good'),
          chip('cost', 'FAN-OUT CAP', 'Bounded budget', 'warn'),
        ],
        whatYouRun: [
          { title: 'Bounded Parallel Sub-Agents', detail: 'Papers, Docs, and Benchmarks agents emit typed findings + source IDs.', lessonLink: { lessonId: 'multi-agent-architecture-choice', step: 1, label: 'Multi-Agent · 1' } },
          { title: 'Claim & Citation Verifier', detail: 'Checks every synthesized claim against returned source IDs.', lessonLink: { lessonId: 'multi-agent-architecture-choice', step: 2, label: 'Multi-Agent · 2' } },
        ],
        newAtStage: ['Context-isolated sub-agents', 'No permission inheritance', 'Paired baseline evaluation'],
        deferForNow: ['Unbounded agent-to-agent chat'],
        growWhen: 'Always benchmark against simpler parallel workflow via paired McNemar evals.',
        scene: scene(
          [
            ent('c', 'Coordinator', -2.0, 0, 'green', 'block'),
            ent('a1', 'Papers Agent', -0.2, -0.9, 'purple', 'llm'),
            ent('a2', 'Docs Agent', -0.2, 0.9, 'purple', 'llm'),
            ent('v', 'Claim Verifier', 1.8, 0, 'orange', 'verifier'),
          ],
          [link('l1', 'c', 'a1'), link('l2', 'c', 'a2'), link('l3', 'a1', 'v', 'beat'), link('l4', 'a2', 'v', 'beat')],
          [pkt('l1', 'tool', 1600, 700), pkt('l2', 'tool', 1600, 700), pkt('l3', 'audit', 1600, 700, { delayMs: 450, arrivalFx: 'ok' })],
          ['tool', 'audit']
        ),
      },
    ],
  },
];
