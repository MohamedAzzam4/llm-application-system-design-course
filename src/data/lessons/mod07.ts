import type { Lesson } from '../../engine/types';
import { chip, ent, link, pkt, scene } from './helpers';

export const MOD07_LESSONS: Lesson[] = [
  {
    id: 'workflows-vs-agents',
    moduleId: 'mod07',
    order: 21,
    title: 'Workflows vs Agents',
    subtitle: 'Control over the next execution step — and how workflows and bounded agents compose cleanly.',
    sourceChapters: 'Ch. 14.1–14.3',
    durationMin: 9,
    difficulty: 'Intermediate',
    objectives: [
      'Define the operational boundary between a workflow (code chooses next step) and an agent (model chooses)',
      'Trace the ReAct loop inside a permission- and verifier-enforced harness',
      'Compose workflows and bounded agent nodes without over-delegating control',
    ],
    concepts: [
      { term: 'Workflow transitions', step: 1 },
      { term: 'ReAct agent loop', step: 3 },
      { term: 'Workflow-agent composition', step: 6 },
    ],
    steps: [
      {
        shortTitle: 'Who decides?',
        badge: 'CONCEPT',
        title: 'The distinction is who controls the next step',
        body: [
          'It is not about which framework you import or whether tools exist. In a **workflow**, application code defines allowed transitions (Anthropic, 2024). In an **agent**, the model chooses its next action dynamically from observations.',
        ],
        metrics: [
          chip('wf', 'WORKFLOW', 'Code-owned flow', 'good'),
          chip('ag', 'AGENT', 'Model-selected flow', 'neutral'),
        ],
        scene: scene(
          [
            ent('u', 'Request', -2.2, 0, 'slab', 'device'),
            ent('clf', 'Classify Intent (LLM)', -0.7, 0, 'purple', 'llm'),
            ent('rule', 'Code Branch Rule', 0.8, 0, 'green', 'block', {
              pill: { text: 'code picks branch', tone: 'good' },
            }),
            ent('b1', 'Account Path', 2.2, -0.7, 'blue', 'db'),
            ent('b2', 'Billing Path', 2.2, 0.7, 'blue', 'db'),
          ],
          [
            link('l1', 'u', 'clf'),
            link('l2', 'clf', 'rule'),
            link('l3', 'rule', 'b1', 'beat'),
            link('l4', 'rule', 'b2', 'dashed'),
          ],
          [
            pkt('l1', 'req', 1600, 700),
            pkt('l2', 'token', 1600, 700, { delayMs: 250 }),
            pkt('l3', 'retrieve', 1600, 700, { delayMs: 600, arrivalFx: 'ok' }),
          ],
          ['req', 'token', 'retrieve']
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: 'Workflow strengths',
        badge: 'INSIGHT',
        title: 'Enumerable paths, predictable budgets, clear fault localization',
        body: [
          'Workflows shine when policies and branches are known: paths are testable, costs are bounded, and failures pinpoint to a named stage. Their weakness appears when unknown observations make enumerating branches brittle.',
        ],
        metrics: [
          chip('test', 'TESTING', 'Enumerable paths', 'good'),
          chip('debug', 'DEBUGGING', 'Named stage fails', 'good'),
        ],
        scene: scene(
          [
            ent('s1', 'Stage 1: Auth', -1.6, 0, 'green', 'shield'),
            ent('s2', 'Stage 2: Fetch', 0, 0, 'blue', 'db'),
            ent('s3', 'Stage 3: Validate', 1.6, 0, 'orange', 'verifier'),
          ],
          [
            link('l1', 's1', 's2', 'beat'),
            link('l2', 's2', 's3', 'beat'),
          ],
          [pkt('l2', 'back', 1400, 800, { arrivalFx: 'ok' })],
          ['back']
        ),
      },
      {
        shortTitle: 'ReAct agent',
        badge: 'CONCEPT',
        title: 'Agent: interleaved reasoning, action, and observation',
        body: [
          'In an agent (ReAct; Yao et al., 2023), the model inspects the goal and prior observations, proposes an action or completion, the **harness validates permissions & budget**, executes the tool, feeds back the observation, and repeats.',
        ],
        metrics: [
          chip('loop', 'PATTERN', 'Reason → Act → Observe', 'neutral'),
          chip('stop', 'COMPLETION', 'Harness-verified', 'good'),
        ],
        scene: scene(
          [
            ent('m', 'Model Picks Action', -1.2, 0, 'purple', 'llm'),
            ent('h', 'Harness Auth+Budget', 0.6, -0.9, 'green', 'shield'),
            ent('t', 'Tool Environment', 1.8, 0, 'blue', 'db'),
            ent('v', 'External Verifier', 0.6, 0.9, 'orange', 'verifier'),
          ],
          [
            link('l1', 'm', 'h'),
            link('l2', 'h', 't', 'beat'),
            link('l3', 't', 'm', 'dashed', { waypoints: [[0, 0]] }),
            link('l4', 'm', 'v', 'beat'),
          ],
          [
            pkt('l1', 'tool', 1800, 700),
            pkt('l2', 'tool', 1800, 700, { delayMs: 300 }),
            pkt('l3', 'retrieve', 1800, 800, { delayMs: 700, arrivalFx: 'ok' }),
          ],
          ['tool', 'retrieve']
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: 'Agent cost',
        badge: 'TRADE-OFF',
        title: 'Adaptability trades against variance and trace complexity',
        body: [
          'Agents handle open-ended investigation well, but trajectories vary per run, token spend grows across iterations, and debugging requires full action/observation traces rather than single-stage logs.',
        ],
        metrics: [
          chip('var', 'COST VARIANCE', 'Higher (dynamic K)', 'warn'),
          chip('eval', 'EVAL UNIT', 'Full trajectory', 'warn'),
        ],
        scene: scene(
          [
            ent('ag', 'Dynamic Trajectory', -1.2, 0, 'purple', 'llm', {
              pill: { text: 'variable steps K', tone: 'warn' },
            }),
            ent('tr', 'Trajectory Evaluator', 1.1, 0, 'orange', 'verifier'),
          ],
          [link('l1', 'ag', 'tr', 'dashed')],
          [pkt('l1', 'slow', 1500, 900)],
          ['slow']
        ),
      },
      {
        shortTitle: 'They compose',
        badge: 'SOLUTION',
        title: 'Embed a bounded agent inside a deterministic workflow',
        body: [
          'Workflows and agents are not mutually exclusive: a deterministic workflow can contain one bounded investigation agent node, and an agent can invoke deterministic workflows as safe, audited tools.',
        ],
        callout: {
          kind: 'KEY IDEA',
          text: 'Document exactly which decisions are delegated to the model instead of arguing about marketing labels.',
        },
        metrics: [
          chip('comp', 'COMPOSITION', 'Workflow + Bounded Node', 'good', true),
        ],
        scene: scene(
          [
            ent('in', 'Workflow Intake', -2.0, 0, 'green', 'shield'),
            ent('ag', 'Bounded Agent Node', -0.2, 0, 'purple', 'llm', {
              pill: { text: 'read-only scope', tone: 'good' },
            }),
            ent('act', 'Deterministic Write WF', 1.7, 0, 'green', 'block'),
          ],
          [
            link('l1', 'in', 'ag'),
            link('l2', 'ag', 'act', 'beat'),
          ],
          [
            pkt('l1', 'req', 1500, 700),
            pkt('l2', 'back', 1500, 700, { delayMs: 400, arrivalFx: 'ok' }),
          ],
          ['req', 'back']
        ),
        unlocksObjectiveIdx: 2,
      },
      {
        shortTitle: 'One-shot freedom',
        badge: 'TECHNIQUE',
        title: 'One-shot model decisions avoid full agent loops',
        body: [
          'Choosing between two read tools in a single model call gives helpful flexibility without creating a multi-step loop or unbounded context growth.',
        ],
        metrics: [
          chip('k', 'MODEL CALLS', 'K = 1–2', 'good'),
        ],
        scene: scene(
          [
            ent('m', '1-Shot Tool Pick', -1.0, 0, 'purple', 'llm'),
            ent('t', 'Selected Tool', 1.2, 0, 'blue', 'db'),
          ],
          [link('l1', 'm', 't', 'beat')],
          [pkt('l1', 'tool', 1400, 800, { arrivalFx: 'ok' })],
          ['tool']
        ),
      },
      {
        shortTitle: 'Comparison',
        badge: 'CONCEPT',
        title: 'Side-by-side decision rule',
        body: [
          'Use a workflow when paths are enumerable and policies are strict; use an agent only when observations genuinely dictate unpredictable next steps and external feedback can verify progress.',
        ],
        metrics: [
          chip('wf', 'WORKFLOW', 'Known branches', 'good'),
          chip('ag', 'AGENT', 'Unknown observations', 'neutral'),
        ],
        scene: scene(
          [
            ent('wf', 'Workflow (Default)', -1.2, 0, 'green', 'block'),
            ent('ag', 'Agent (Justified)', 1.2, 0, 'purple', 'llm'),
          ],
          [link('l1', 'wf', 'ag', 'dashed')],
          [pkt('l1', 'audit', 1500, 800, { arrivalFx: 'ok' })],
          ['audit']
        ),
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'Workflows vs agents takeaways',
        body: [
          'Control flow defines the label, workflows minimize variance and localize failures, and composition lets you contain autonomy inside a deterministic harness.',
        ],
        metrics: [
          chip('r1', 'CONTROL', 'Explicit ownership', 'good'),
        ],
        scene: scene(
          [
            ent('h', 'Harness', 0, 0, 'green', 'shield'),
            ent('m', 'Model', 1.6, 0, 'purple', 'llm'),
          ],
          [link('l1', 'h', 'm', 'beat')],
          [pkt('l1', 'tool', 1400, 800, { arrivalFx: 'ok' })],
          ['tool']
        ),
      },
    ],
  },

  {
    id: 'architecture-spectrum',
    moduleId: 'mod07',
    order: 22,
    title: 'The Architecture Spectrum (Stages 0–6)',
    subtitle: 'Eight concrete stages from pure deterministic software to multi-agent coordination — climbing only on measured failure.',
    sourceChapters: 'Ch. 15',
    durationMin: 12,
    difficulty: 'Intermediate',
    objectives: [
      'Recognize when deterministic code (Stage 0) beats using an LLM at all',
      'Climb Stages 1 through 4 only in response to measured limitations of the simpler stage',
      'Evaluate the true justification bar for Stage 5 broad agents and Stage 6 multi-agent systems',
    ],
    concepts: [
      { term: 'Stage 0 deterministic code', step: 1 },
      { term: 'Stages 1–3 workflows', step: 3 },
      { term: 'Stage 3.5 & 4 bounded autonomy', step: 6 },
      { term: 'Stages 5–6 broad & multi-agent', step: 8 },
    ],
    steps: [
      {
        shortTitle: 'Stage 0: Code',
        badge: 'CONCEPT',
        title: 'Stage 0: Deterministic code needs no LLM',
        body: [
          'Refund eligibility arithmetic, currency math (`amount_minor`), permission checks, and exact DB lookups belong in pure code (`same_settled_amount()`). Never send deterministic rules to a model just because the product says "AI".',
        ],
        metrics: [
          chip('stage', 'STAGE', '0 · Deterministic', 'good'),
          chip('cost', 'MODEL COST', '$0 · < 1 ms', 'good'),
        ],
        scene: scene(
          [
            ent('in', 'Typed Charge Struct', -1.8, 0, 'blue', 'db'),
            ent('fn', 'same_settled_amount()', 0.2, 0, 'green', 'verifier', {
              pill: { text: '100% predictable', tone: 'good' },
            }),
            ent('out', 'Boolean Signal', 2.0, 0, 'green', 'block'),
          ],
          [
            link('l1', 'in', 'fn'),
            link('l2', 'fn', 'out', 'beat'),
          ],
          [pkt('l2', 'back', 1200, 600, { arrivalFx: 'ok' })],
          ['back']
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: 'Stage 1: 1 Call',
        badge: 'TECHNIQUE',
        title: 'Stage 1: Single model call + validation',
        body: [
          'Use one LLM call + schema validator for bounded semantic tasks: summarization, translation, classification, extraction. Avoid orchestration until real multi-step dependencies appear.',
        ],
        metrics: [
          chip('stage', 'STAGE', '1 · Single Call', 'good'),
          chip('calls', 'LLM CALLS', '1', 'good'),
        ],
        scene: scene(
          [
            ent('in', 'Input Text', -1.8, 0, 'slab', 'device'),
            ent('llm', 'LLM Call', 0, 0, 'purple', 'llm'),
            ent('val', 'Schema Validator', 1.8, 0, 'orange', 'verifier'),
          ],
          [
            link('l1', 'in', 'llm'),
            link('l2', 'llm', 'val', 'beat'),
          ],
          [
            pkt('l1', 'prefill', 1400, 700),
            pkt('l2', 'back', 1400, 700, { delayMs: 350, arrivalFx: 'ok' }),
          ],
          ['prefill', 'back']
        ),
      },
      {
        shortTitle: 'Stage 2: Chain',
        badge: 'TECHNIQUE',
        title: 'Stage 2: Structured sequential chain',
        body: [
          'Split a single call into sequential typed stages (Extract Facts → Check Evidence → Generate Explanation → Validate) only when intermediate contracts measurably improve reliability.',
        ],
        metrics: [
          chip('stage', 'STAGE', '2 · Chain', 'good'),
          chip('calls', 'CALLS', '2–3 typed steps', 'neutral'),
        ],
        scene: scene(
          [
            ent('s1', 'Extract Facts', -2.0, 0, 'purple', 'llm'),
            ent('s2', 'Check Evidence', -0.4, 0, 'blue', 'db'),
            ent('s3', 'Synthesize', 1.1, 0, 'purple', 'llm'),
            ent('s4', 'Validate', 2.4, 0, 'orange', 'verifier'),
          ],
          [
            link('l1', 's1', 's2'),
            link('l2', 's2', 's3'),
            link('l3', 's3', 's4', 'beat'),
          ],
          [
            pkt('l1', 'token', 1700, 600),
            pkt('l2', 'retrieve', 1700, 600, { delayMs: 300 }),
            pkt('l3', 'back', 1700, 600, { delayMs: 700, arrivalFx: 'ok' }),
          ],
          ['token', 'retrieve', 'back']
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: 'Stage 3: Parallel',
        badge: 'TECHNIQUE',
        title: 'Stage 3: Routing & parallel workflows',
        body: [
          'Route known intents to tailored workflows and execute independent reads concurrently (`get_account` ∥ `get_transactions`). Multiple known branches do **not** require an agent; parallelism cuts wall-clock time without cutting total token/API work.',
        ],
        metrics: [
          chip('stage', 'STAGE', '3 · Router + Parallel', 'good'),
          chip('lat', 'WALL TIME', 'Reduced via fan-out', 'good', true),
        ],
        scene: scene(
          [
            ent('rt', 'Intent Router', -2.0, 0, 'green', 'block'),
            ent('a', 'Fetch Account', -0.2, -0.8, 'blue', 'db'),
            ent('tx', 'Fetch Payments', -0.2, 0.8, 'blue', 'db'),
            ent('join', 'Join & Respond', 1.6, 0, 'green', 'block'),
          ],
          [
            link('l1', 'rt', 'a'),
            link('l2', 'rt', 'tx'),
            link('l3', 'a', 'join', 'beat'),
            link('l4', 'tx', 'join', 'beat'),
          ],
          [
            pkt('l1', 'retrieve', 1500, 700),
            pkt('l2', 'retrieve', 1500, 700),
            pkt('l3', 'back', 1500, 700, { delayMs: 450, arrivalFx: 'ok' }),
          ],
          ['retrieve', 'back']
        ),
      },
      {
        shortTitle: 'Stage 3.5: Plan',
        badge: 'TECHNIQUE',
        title: 'Stage 3.5: Model-assisted planning',
        body: [
          'The LLM emits a typed dependency DAG upfront; code validates tools, cycles, and budgets, then executes the fixed plan. Easier to audit than step-by-step dynamic loops.',
        ],
        metrics: [
          chip('stage', 'STAGE', '3.5 · Planner DAG', 'good'),
        ],
        scene: scene(
          [
            ent('plan', 'Planner LLM', -1.6, 0, 'purple', 'llm'),
            ent('val', 'Plan Validator', 0, 0, 'orange', 'verifier'),
            ent('exec', 'DAG Executor', 1.7, 0, 'green', 'block'),
          ],
          [
            link('l1', 'plan', 'val'),
            link('l2', 'val', 'exec', 'beat'),
          ],
          [
            pkt('l1', 'tool', 1500, 700),
            pkt('l2', 'back', 1500, 700, { delayMs: 400, arrivalFx: 'ok' }),
          ],
          ['tool', 'back']
        ),
        unlocksObjectiveIdx: 2,
      },
      {
        shortTitle: 'Stage 4: Bounded',
        badge: 'SOLUTION',
        title: 'Stage 4: Bounded agent inside a workflow',
        body: [
          'Isolate dynamic exploration to **one adaptive subtask** (e.g., read-only investigation), while deterministic intake, authorization, verification, human approval, and business writes stay in the surrounding workflow.',
        ],
        metrics: [
          chip('stage', 'STAGE', '4 · Bounded Node', 'good', true),
          chip('blast', 'RISK SCOPE', 'Localized', 'good'),
        ],
        scene: scene(
          [
            ent('in', 'Intake + RAG', -2.2, 0, 'green', 'shield'),
            ent('ag', 'Bounded Investigation', -0.5, 0, 'purple', 'llm', {
              pill: { text: 'max 5 steps · read-only', tone: 'good' },
            }),
            ent('ver', 'Deterministic Verifier', 1.2, 0, 'orange', 'verifier'),
            ent('act', 'Controlled Write', 2.5, 0, 'blue', 'db'),
          ],
          [
            link('l1', 'in', 'ag'),
            link('l2', 'ag', 'ver', 'beat'),
            link('l3', 'ver', 'act'),
          ],
          [
            pkt('l1', 'req', 1600, 600),
            pkt('l2', 'tool', 1600, 700, { delayMs: 350 }),
            pkt('l3', 'back', 1600, 700, { delayMs: 750, arrivalFx: 'ok' }),
          ],
          ['req', 'tool', 'back']
        ),
      },
      {
        shortTitle: 'Stage 5: Loop',
        badge: 'TRADE-OFF',
        title: 'Stage 5: Broader agent loop (like CI build repair)',
        body: [
          'Only delegate full sequencing when environments are too varied to pre-plan *and* strong external feedback exists (compilers, test suites). Even here, the harness owns budgets, isolation, and acceptance criteria.',
        ],
        metrics: [
          chip('stage', 'STAGE', '5 · Broad Agent', 'warn'),
          chip('req', 'PREREQUISITE', 'Reliable oracle', 'warn'),
        ],
        scene: scene(
          [
            ent('ag', 'Agent Loop', -0.8, 0, 'purple', 'llm', {
              pill: { text: 'sandboxed + budgeted', tone: 'warn' },
            }),
            ent('env', 'Build & Test Sandbox', 1.2, 0, 'green', 'sandbox'),
          ],
          [
            link('l1', 'ag', 'env'),
            link('l2', 'env', 'ag', 'beat', { waypoints: [[0.2, -1.0]] }),
          ],
          [
            pkt('l1', 'tool', 1500, 700),
            pkt('l2', 'audit', 1500, 700, { delayMs: 500, arrivalFx: 'ok' }),
          ],
          ['tool', 'audit']
        ),
      },
      {
        shortTitle: 'Stage 6: Multi',
        badge: 'TRADE-OFF',
        title: 'Stage 6: Multi-agent coordination (highest bar)',
        body: [
          'Split work across multiple agents only when independent parallel exploration or context isolation measurably beats a single agent or parallel workflow — coordination, duplicate work, and reconciliation add significant cost.',
        ],
        metrics: [
          chip('stage', 'STAGE', '6 · Multi-Agent', 'warn'),
          chip('bar', 'COST', 'Coordinator + Σ Agents', 'warn'),
        ],
        scene: scene(
          [
            ent('c', 'Coordinator', -1.6, 0, 'green', 'block'),
            ent('a1', 'Agent A', 0.4, -0.9, 'purple', 'llm'),
            ent('a2', 'Agent B', 0.4, 0.9, 'purple', 'llm'),
            ent('v', 'Reconcile & Verify', 2.0, 0, 'orange', 'verifier'),
          ],
          [
            link('l1', 'c', 'a1'),
            link('l2', 'c', 'a2'),
            link('l3', 'a1', 'v'),
            link('l4', 'a2', 'v'),
          ],
          [
            pkt('l1', 'tool', 1600, 700),
            pkt('l2', 'tool', 1600, 700),
            pkt('l3', 'audit', 1600, 700, { delayMs: 500, arrivalFx: 'ok' }),
          ],
          ['tool', 'audit']
        ),
      },
      {
        shortTitle: 'Move-up rule',
        badge: 'INSIGHT',
        title: 'Each step up buys flexibility and adds variance',
        body: [
          'Choose the **lowest stage** that meets acceptance criteria. Move up one rung only in response to a **measured failure mode** of the current stage.',
        ],
        callout: {
          kind: 'DESIGN RULE',
          text: 'Autonomy is a cost-and-variance dial, not a maturity badge. Stay as low on the staircase as possible.',
        },
        metrics: [
          chip('rule', 'CLIMB RULE', 'Measured failure only', 'good'),
        ],
        scene: scene(
          [
            ent('low', 'Stage 0–3 (Workflow)', -1.2, 0, 'green', 'block'),
            ent('hi', 'Stage 4–6 (Autonomy)', 1.2, 0, 'purple', 'llm'),
          ],
          [link('l1', 'low', 'hi', 'dashed')],
          [pkt('l1', 'audit', 1600, 800)],
          ['audit']
        ),
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'Spectrum summary',
        body: [
          'Keep deterministic math at Stage 0, prefer Stage 1–3 workflows when paths are known, localize open-ended search in Stage 4, and justify Stages 5–6 with data.',
        ],
        metrics: [
          chip('s', 'SPECTRUM', '0 → 6 Continuum', 'good'),
        ],
        scene: scene(
          [
            ent('s0', 'Code (0)', -2.0, 0, 'blue', 'db'),
            ent('s3', 'Workflow (3)', -0.4, 0, 'green', 'block'),
            ent('s4', 'Bounded (4)', 1.1, 0, 'purple', 'llm'),
            ent('s6', 'Multi (6)', 2.4, 0, 'orange', 'sandbox'),
          ],
          [
            link('l1', 's0', 's3'),
            link('l2', 's3', 's4'),
            link('l3', 's4', 's6', 'dashed'),
          ],
          [pkt('l1', 'back', 1500, 700, { arrivalFx: 'ok' })],
          ['back']
        ),
      },
    ],
  },

  {
    id: 'planner-executor-dags',
    moduleId: 'mod07',
    order: 23,
    title: 'Planner-Executor & Parallel DAGs',
    subtitle: 'Typed DAG plans validated in code, parallel wall-clock speedups, and bounded replanning when assumptions break.',
    sourceChapters: 'Ch. 16.1–16.3',
    durationMin: 9,
    difficulty: 'Intermediate',
    objectives: [
      'Validate planner-generated JSON DAGs for cycles, tool allowlists, permissions, and cost before execution',
      'Quantify parallel vs sequential elapsed time (1.7 s → 0.7 s) while noting total work stays constant',
      'Recognize when fixed plans fail and bound replanning loops safely',
    ],
    concepts: [
      { term: 'Typed DAG plan validation', step: 2 },
      { term: 'Parallel vs sequential timeline', step: 4 },
      { term: 'Bounded replanning', step: 7 },
    ],
    steps: [
      {
        shortTitle: 'Split plan/exec',
        badge: 'CONCEPT',
        title: 'Separate planning from execution',
        body: [
          'A **planner-executor** asks a model once to output a typed step list or DAG (`depends_on`), validates the whole graph in code, and runs ready steps deterministically without re-calling the planner between every read.',
        ],
        metrics: [
          chip('calls', 'PLANNER CALLS', '1 upfront', 'good'),
        ],
        scene: scene(
          [
            ent('u', 'Goal', -2.2, 0, 'slab', 'device'),
            ent('pl', 'Planner Model', -0.7, 0, 'purple', 'llm'),
            ent('val', 'DAG Validator', 0.8, 0, 'orange', 'verifier'),
            ent('ex', 'Controlled Executor', 2.3, 0, 'green', 'block'),
          ],
          [
            link('l1', 'u', 'pl'),
            link('l2', 'pl', 'val'),
            link('l3', 'val', 'ex', 'beat'),
          ],
          [
            pkt('l1', 'req', 1600, 700),
            pkt('l2', 'tool', 1600, 700, { delayMs: 300 }),
            pkt('l3', 'back', 1600, 700, { delayMs: 650, arrivalFx: 'ok' }),
          ],
          ['req', 'tool', 'back']
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: 'Validate DAG',
        badge: 'TECHNIQUE',
        title: 'Eight checks before executing step 1',
        body: [
          'Before executing a plan, verify: (1) allowed tool names, (2) argument schemas, (3) valid `depends_on` IDs, (4) **no cycles**, (5) max step count, (6) principal resource scope, (7) approval requirements, and (8) cumulative cost cap.',
        ],
        metrics: [
          chip('dag', 'GRAPH CHECK', 'Acyclic & scoped', 'good'),
          chip('ro', 'PLAN MODE', 'Read-only safe', 'good'),
        ],
        scene: scene(
          [
            ent('dag', 'JSON Plan (4 steps)', -1.4, 0, 'purple', 'block'),
            ent('chk', '8 Structural Checks', 0.9, 0, 'green', 'shield', {
              pill: { text: 'acyclic + budgeted', tone: 'good' },
            }),
          ],
          [link('l1', 'dag', 'chk', 'beat')],
          [pkt('l1', 'audit', 1400, 800, { arrivalFx: 'ok' })],
          ['audit']
        ),
      },
      {
        shortTitle: 'Sequential 1.7s',
        badge: 'PROBLEM',
        title: 'Running 3 independent reads one-by-one wastes time',
        body: [
          'Looking up `account` (400 ms), `payments` (700 ms), and `refund_policy` (600 ms) sequentially takes **1.7 seconds** before assessment even starts.',
        ],
        metrics: [
          chip('seq', 'SEQUENTIAL', '400+700+600 = 1.70 s', 'warn'),
        ],
        scene: scene(
          [
            ent('ex', 'Serial Runner', -1.8, 0, 'green', 'block'),
            ent('s1', 'Account 400ms', -0.2, 0, 'blue', 'db'),
            ent('s2', 'Payments 700ms', 1.4, 0, 'blue', 'db'),
          ],
          [
            link('l1', 'ex', 's1'),
            link('l2', 's1', 's2'),
          ],
          [pkt('l1', 'slow', 1500, 1000)],
          ['slow'],
          [{ id: 'par1', chart: 'parallel-timeline', title: 'Sequential vs Parallel Reads', position: 'top-right', params: {} }]
        ),
      },
      {
        shortTitle: 'Parallel 0.7s',
        badge: 'SOLUTION',
        title: 'Parallel DAG cuts elapsed time, NOT total work',
        body: [
          'Because `account`, `payments`, and `policy` all have `depends_on: []`, the executor runs them concurrently, dropping elapsed latency from **1.7 s to ~0.7 s** (`max(400, 700, 600)` + overhead). Total API/compute cost stays unchanged.',
        ],
        whatChanged: [
          { op: '~', text: '3 independent reads launched concurrently' },
          { op: '~', text: 'Elapsed wall time drops 1.70 s → 0.70 s' },
        ],
        metrics: [
          chip('par', 'PARALLEL DAG', '~0.70 s (-59%)', 'good', true),
          chip('work', 'TOTAL COST', 'Unchanged', 'neutral'),
        ],
        scene: scene(
          [
            ent('ex', 'DAG Executor', -2.0, 0, 'green', 'block'),
            ent('a', 'Account (400ms)', -0.2, -1.0, 'blue', 'db'),
            ent('p', 'Payments (700ms)', -0.2, 0, 'blue', 'db'),
            ent('pol', 'Policy (600ms)', -0.2, 1.0, 'blue', 'db'),
            ent('ass', 'Assess Dispute', 1.6, 0, 'green', 'verifier'),
          ],
          [
            link('l1', 'ex', 'a', 'beat'),
            link('l2', 'ex', 'p', 'beat'),
            link('l3', 'ex', 'pol', 'beat'),
            link('l4', 'a', 'ass'),
            link('l5', 'p', 'ass'),
            link('l6', 'pol', 'ass'),
          ],
          [
            pkt('l1', 'retrieve', 1500, 600),
            pkt('l2', 'retrieve', 1500, 900),
            pkt('l3', 'retrieve', 1500, 750),
            pkt('l5', 'back', 1500, 600, { delayMs: 900, arrivalFx: 'ok' }),
          ],
          ['retrieve', 'back']
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: 'When plans fail',
        badge: 'PROBLEM',
        title: 'Fixed plans break when observations surprise you',
        body: [
          'In debugging or dynamic exploration, step 2’s parameters depend on what step 1 unexpectedly discovers. A static upfront plan becomes invalid mid-run.',
        ],
        metrics: [
          chip('assump', 'ASSUMPTION', 'Known deps upfront', 'warn'),
        ],
        scene: scene(
          [
            ent('s1', 'Step 1 Observation', -1.4, 0, 'blue', 'db'),
            ent('s2', 'Stale Step 2 Plan', 1.0, 0, 'red', 'block', {
              status: 'warn',
              pill: { text: 'plan invalidated!', tone: 'bad' },
            }),
          ],
          [link('l1', 's1', 's2', 'cut')],
          [pkt('l1', 'poison', 1400, 800, { arrivalFx: 'fail' })],
          ['poison']
        ),
        unlocksObjectiveIdx: 2,
      },
      {
        shortTitle: 'Bound replanning',
        badge: 'TECHNIQUE',
        title: 'Replanning is a loop — bound it & preserve completed work',
        body: [
          'If you allow replanning after failed/surprising steps, cap total replans, validate every revised plan, reuse already-completed read results, and **never repeat irreversible writes**.',
        ],
        metrics: [
          chip('cap', 'MAX REPLANS', 'Bounded (e.g. 2)', 'good'),
          chip('idemp', 'IRREVERSIBLE', 'Never repeated', 'good'),
        ],
        scene: scene(
          [
            ent('ex', 'Executor State', -1.4, 0, 'green', 'block'),
            ent('re', 'Bounded Replanner (≤2)', 1.0, 0, 'purple', 'llm', {
              pill: { text: 'keeps completed reads', tone: 'good' },
            }),
          ],
          [link('l1', 'ex', 're', 'dashed')],
          [pkt('l1', 'tool', 1500, 800, { arrivalFx: 'ok' })],
          ['tool']
        ),
      },
      {
        shortTitle: 'Choose approach',
        badge: 'INSIGHT',
        title: 'Fixed workflow → One-shot plan → Replan → Agent',
        body: [
          'Pick the simplest control pattern that matches predictability: fixed code workflow for known branches, one-shot planner for known dependency shapes, bounded replanner for light adaptation, full agent loop for open-ended feedback-rich environments.',
        ],
        metrics: [
          chip('fit', 'MATCH', 'Predictability → Pattern', 'good'),
        ],
        scene: scene(
          [
            ent('w', 'Workflow', -1.8, 0, 'green', 'block'),
            ent('p', '1-Shot Plan', -0.4, 0, 'blue', 'block'),
            ent('r', 'Replan', 1.0, 0, 'orange', 'block'),
            ent('a', 'Agent', 2.3, 0, 'purple', 'llm'),
          ],
          [
            link('l1', 'w', 'p'),
            link('l2', 'p', 'r'),
            link('l3', 'r', 'a', 'dashed'),
          ],
          [pkt('l1', 'req', 1500, 700)],
          ['req']
        ),
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'Planner-executor takeaways',
        body: [
          'Validate planner graphs before execution, parallelize independent leaves to shrink wall-clock latency, and bound any replanning loop.',
        ],
        metrics: [
          chip('p1', 'DAG', 'Validated upfront', 'good'),
          chip('p2', 'PARALLEL', 'Cuts elapsed time', 'good'),
        ],
        scene: scene(
          [
            ent('pl', 'Planner', -1.4, 0, 'purple', 'llm'),
            ent('ex', 'Parallel Executor', 1.0, 0, 'green', 'block'),
          ],
          [link('l1', 'pl', 'ex', 'beat')],
          [pkt('l1', 'back', 1400, 800, { arrivalFx: 'ok' })],
          ['back']
        ),
      },
    ],
  },

  {
    id: 'bounded-agents-feedback',
    moduleId: 'mod07',
    order: 24,
    title: 'Bounded Agents, Feedback & Context Growth',
    subtitle: 'The 8-limit agent contract, why self-critique fails without external feedback, quadratic token growth, and 8 agent failure modes.',
    sourceChapters: 'Ch. 17.1–17.6',
    durationMin: 13,
    difficulty: 'Advanced',
    objectives: [
      'Implement a bounded agent loop with reservation, no-progress detection, and external verification',
      'Explain why external environment feedback beats model self-critique without new evidence',
      'Calculate quadratic input token growth $KN_0 + \\Delta K(K-1)/2$ and mitigate all 8 agent failure modes',
    ],
    concepts: [
      { term: 'Agent loop state machine', step: 1 },
      { term: 'External feedback vs self-critique', step: 4 },
      { term: '8 independent agent budgets', step: 5 },
      { term: 'Quadratic agent context growth', step: 7 },
    ],
    steps: [
      {
        shortTitle: 'State machine',
        badge: 'CONCEPT',
        title: 'An agent loop is a strictly bounded state machine',
        body: [
          'An agent moves through `Ready → Decide → Authorize → Execute → Observe → Verify → Completed | Stopped`. Notice: **completion is only a proposal** — an external verifier owns acceptance.',
        ],
        metrics: [
          chip('ctrl', 'TERMINATION', 'Harness-owned', 'good'),
        ],
        scene: scene(
          [
            ent('dec', 'Decide (LLM)', -2.0, 0, 'purple', 'llm', { shape3d: 'agent-loop' }),
            ent('auth', 'Authorize + Budget', 0, -1.3, 'green', 'shield', { shape3d: 'budget-gauge' }),
            ent('exec', 'Execute & Observe', 2.0, 0, 'blue', 'db'),
            ent('ver', 'External Verifier', 0, 1.4, 'orange', 'verifier'),
          ],
          [
            link('l1', 'dec', 'auth'),
            link('l2', 'auth', 'exec', 'beat'),
            link('l3', 'exec', 'dec', 'dashed'),
            link('l4', 'dec', 'ver', 'beat'),
          ],
          [
            pkt('l1', 'tool', 1800, 700),
            pkt('l2', 'tool', 1800, 700, { delayMs: 300 }),
            pkt('l3', 'retrieve', 1800, 700, { delayMs: 700 }),
            pkt('l4', 'audit', 1800, 700, { delayMs: 1100, arrivalFx: 'ok' }),
          ],
          ['tool', 'retrieve', 'audit']
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: 'Bounded code',
        badge: 'TECHNIQUE',
        title: 'Reserve before each call; detect stalled state',
        body: [
          'Inside `while budget.can_start_step()`: reserve token/cost budget before `model.choose_action()`, reconcile actual usage, authorize & execute tool within `budget.deadline`, record observation, and abort via `runtime.is_stalled(state)` on repeated identical actions.',
        ],
        metrics: [
          chip('res', 'RESERVATION', 'Per-call atomic', 'good'),
          chip('stall', 'NO-PROGRESS', 'Stops spinning', 'good'),
        ],
        scene: scene(
          [
            ent('bud', 'Budget.reserve()', -1.4, 0, 'green', 'shield'),
            ent('llm', 'choose_action()', 0.2, 0, 'purple', 'llm'),
            ent('stall', 'is_stalled()?', 1.8, 0, 'orange', 'verifier'),
          ],
          [
            link('l1', 'bud', 'llm'),
            link('l2', 'llm', 'stall', 'beat'),
          ],
          [pkt('l2', 'audit', 1400, 800, { arrivalFx: 'ok' })],
          ['audit']
        ),
      },
      {
        shortTitle: 'Feedback problem',
        badge: 'INSIGHT',
        title: 'Autonomy is only as good as environment feedback',
        body: [
          'Compilers, unit test suites, databases, and schema validators give cheap, objective signals. By contrast, asking an LLM to **self-critique without new external evidence** often fails to improve — and can even degrade right answers (Huang et al., 2024).',
        ],
        callout: {
          kind: 'KEY IDEA',
          citation: 'Huang et al., 2024',
          text: 'Do not substitute "ask the model to double-check itself" for a real compiler, API check, or human rubric.',
        },
        metrics: [
          chip('comp', 'EXTERNAL ORACLE', 'Compiler / Tests / DB', 'good'),
          chip('self', 'BLIND SELF-CRITIQUE', 'Unreliable oracle', 'bad', true),
        ],
        scene: scene(
          [
            ent('self', 'Self-Critique (No Evidence)', -1.4, -0.7, 'red', 'llm', { status: 'warn' }),
            ent('ext', 'Tests / DB / Verifier', -1.4, 0.7, 'green', 'verifier', {
              pill: { text: 'grounded signal', tone: 'good' },
            }),
            ent('ag', 'Agent Adaptation', 1.1, 0, 'purple', 'llm'),
          ],
          [
            link('l1', 'self', 'ag', 'cut'),
            link('l2', 'ext', 'ag', 'beat'),
          ],
          [pkt('l2', 'back', 1400, 800, { arrivalFx: 'ok' })],
          ['back']
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: '8 hard budgets',
        badge: 'SOLUTION',
        title: 'Never rely on max-iterations alone — enforce 8 limits',
        body: [
          'Enforce independent limits for: **1.** Max iterations, **2.** Max model calls, **3.** Max input/output tokens, **4.** Max monetary cost, **5.** Max tool calls, **6.** Wall-clock deadline, **7.** Scoped permissions, and **8.** No-progress threshold (unchanged state hash).',
        ],
        metrics: [
          chip('lim', 'INDEPENDENT CAPS', '8 enforced limits', 'good', true),
        ],
        scene: scene(
          [
            ent('b1', 'Iter / Model / Tool Caps', -1.3, -0.7, 'green', 'shield'),
            ent('b2', 'Token / $ / Deadline', -1.3, 0.7, 'green', 'shield'),
            ent('b3', 'Scope + No-Progress', 1.0, 0, 'orange', 'verifier', {
              pill: { text: 'state hash check', tone: 'good' },
            }),
          ],
          [
            link('l1', 'b1', 'b3', 'beat'),
            link('l2', 'b2', 'b3', 'beat'),
          ],
          [pkt('l1', 'audit', 1500, 800, { arrivalFx: 'ok' })],
          ['audit']
        ),
      },
      {
        shortTitle: 'Quadratic growth',
        badge: 'PROBLEM',
        title: 'Why resending agent history costs $O(K^2)$ tokens',
        body: [
          'If initial context is $N_0$ and each of $K$ calls appends $\\Delta$ tokens of action/observation, total cumulative input tokens are: $$N_{total,in}\\approx K N_0+\\frac{\\Delta K(K-1)}{2}$$',
          'For $N_0=2{,}000$, $\\Delta=500$, $K=10$: total = **42,500 tokens** (and at $K=12$ with $N_0=3k, \\Delta=800$, total = **88,800** vs naive 36,000!).',
        ],
        metrics: [
          chip('k10', 'K=10 FULL HIST', '42,500 in-tokens!', 'bad', true),
          chip('scale', 'GROWTH ORDER', 'Quadratic O(K²)', 'bad'),
        ],
        scene: scene(
          [
            ent('ag', 'K-Step Agent Loop', -1.6, 0, 'purple', 'llm', {
              pill: { text: 'history balloons', tone: 'bad' },
            }),
          ],
          [],
          [],
          [],
          [{ id: 'ag1', chart: 'agent-context-growth', title: 'Cumulative Input Tokens (K=1..20)', position: 'top-right', params: { compacted: false } }]
        ),
        unlocksObjectiveIdx: 2,
      },
      {
        shortTitle: 'Compact & refs',
        badge: 'SOLUTION',
        title: 'Artifact handles + pinned state tame context growth',
        body: [
          'Store large build logs or tool payloads as external **artifact references**, pin exact goal/constraints outside compaction, truncate stale observations, and measure whether compaction keeps task success intact.',
        ],
        whatChanged: [
          { op: '+', text: 'Large tool outputs stored as artifacts with slice-read handle' },
          { op: '~', text: 'Working context capped around 4,000 tokens' },
        ],
        metrics: [
          chip('comp', 'WORKING CTX', 'Capped ~4,000 tok', 'good', true),
        ],
        scene: scene(
          [
            ent('ag', 'Compacted Agent', -1.8, 0, 'purple', 'llm', {
              pill: { text: 'pins goal + handles', tone: 'good' },
            }),
            ent('art', 'Artifact Store', -0.2, 0.9, 'blue', 'db'),
          ],
          [link('l1', 'ag', 'art', 'dashed')],
          [pkt('l1', 'retrieve', 1500, 800, { arrivalFx: 'ok' })],
          ['retrieve'],
          [{ id: 'ag2', chart: 'agent-context-growth', title: 'Full History vs 4K Compacted', position: 'top-right', params: { compacted: true } }]
        ),
      },
      {
        shortTitle: '8 failure modes',
        badge: 'FAILURE',
        title: 'Trace review checklist: 8 agent failure modes',
        body: [
          'Classify failed traces across: **1. Looping**, **2. Premature completion**, **3. Goal drift**, **4. Tool misuse**, **5. Context overflow**, **6. Verification gaming** (agent edits tests to pass!), **7. Runaway cost**, and **8. Injection-driven unsafe action**.',
          'Keep verification criteria strictly **read-only** to the agent!',
        ],
        metrics: [
          chip('game', 'TEST GAMING', 'Read-only verifier!', 'good'),
        ],
        scene: scene(
          [
            ent('ag', 'Agent Patcher', -1.4, 0, 'purple', 'llm'),
            ent('test', 'Read-Only Test Oracle', 1.1, 0, 'green', 'verifier', {
              pill: { text: 'immutable by agent', tone: 'good' },
            }),
          ],
          [link('l1', 'ag', 'test', 'cut')],
          [pkt('l1', 'poison', 1500, 800, { arrivalFx: 'fail' })],
          ['poison']
        ),
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'Bounded agents summary',
        body: [
          'Enforce 8 independent harness limits, require grounded external feedback, keep verification read-only, and manage $O(K^2)$ context growth with artifact handles and pinned state.',
        ],
        metrics: [
          chip('b1', 'BOUNDS', '8 limits + stall', 'good'),
          chip('b2', 'CONTEXT', 'Artifact handles', 'good'),
        ],
        scene: scene(
          [
            ent('h', 'Bounded Harness', -1.2, 0, 'green', 'shield'),
            ent('ag', 'Agent', 0.4, 0, 'purple', 'llm'),
            ent('v', 'Read-Only Verifier', 1.9, 0, 'orange', 'verifier'),
          ],
          [
            link('l1', 'h', 'ag'),
            link('l2', 'ag', 'v', 'beat'),
          ],
          [pkt('l2', 'back', 1400, 800, { arrivalFx: 'ok' })],
          ['back']
        ),
      },
    ],
  },

  {
    id: 'multi-agent-architecture-choice',
    moduleId: 'mod07',
    order: 25,
    title: 'Multi-Agent Systems & Choosing Architecture',
    subtitle: 'Coordination costs, preferring cheaper decompositions, the Decision Tree, and paired Workflow-vs-Agent measurement.',
    sourceChapters: 'Ch. 18 & 19',
    durationMin: 12,
    difficulty: 'Advanced',
    objectives: [
      'Quantify multi-agent latency ($T_{split} + \\max t_i + T_{merge}$) vs multiplicative coordination cost',
      'Apply the 3 conditions for useful autonomy and the 7-step Architecture Decision Tree',
      'Decide between Workflow and Bounded Agent using paired McNemar evaluation and non-negotiable safety gates',
    ],
    concepts: [
      { term: 'Multi-agent coordination cost', step: 2 },
      { term: 'Architecture decision tree', step: 4 },
      { term: 'Three conditions for autonomy', step: 6 },
      { term: 'Workflow vs agent paired eval', step: 8 },
    ],
    steps: [
      {
        shortTitle: 'When multi helps',
        badge: 'CONCEPT',
        title: 'Multi-agent coordination only pays for separable work',
        body: [
          'Spawning multiple agents adds extra calls, message traffic, context duplication, and disagreement reconciliation. One empirical trace study found 14 failure modes across multi-agent frameworks with often small gains over single-agent baselines (Cemri et al., 2025).',
          'Use multi-agent only for genuinely **independent parallel investigations** or **context isolation**.',
        ],
        metrics: [
          chip('gain', 'BENEFIT', 'Parallel + Context iso', 'neutral'),
          chip('risk', 'FAILURE MODES', '14 observed classes', 'warn'),
        ],
        scene: scene(
          [
            ent('c', 'Coordinator', -2.0, 0, 'green', 'block'),
            ent('a1', 'Agent A: Papers', -0.2, -1.0, 'purple', 'llm'),
            ent('a2', 'Agent B: Docs', -0.2, 0, 'purple', 'llm'),
            ent('a3', 'Agent C: Evals', -0.2, 1.0, 'purple', 'llm'),
            ent('syn', 'Synthesize + Verify', 1.7, 0, 'orange', 'verifier'),
          ],
          [
            link('l1', 'c', 'a1'),
            link('l2', 'c', 'a2'),
            link('l3', 'c', 'a3'),
            link('l4', 'a1', 'syn'),
            link('l5', 'a2', 'syn'),
            link('l6', 'a3', 'syn'),
          ],
          [
            pkt('l1', 'tool', 1700, 600),
            pkt('l2', 'tool', 1700, 600),
            pkt('l3', 'tool', 1700, 600),
            pkt('l5', 'audit', 1700, 700, { delayMs: 650, arrivalFx: 'ok' }),
          ],
          ['tool', 'audit']
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: 'Speed vs cost',
        badge: 'INSIGHT',
        title: 'Parallelism cuts elapsed time, NOT total spending',
        body: [
          'Parallel time drops to $T_{parallel}\\approx T_{split}+\\max(t_1,\\ldots,t_n)+T_{merge}$, whereas total cost is $C_{multi}\\approx C_{coordinator}+\\sum C_i + C_{verification}$. Sharing a huge initial context across $n$ agents duplicates expensive prefill work!',
        ],
        metrics: [
          chip('time', 'WALL TIME', 'max(t_i) + merge', 'good'),
          chip('cost', 'TOTAL COST', 'Coord + Σ C_i + Ver', 'warn', true),
        ],
        scene: scene(
          [
            ent('c', 'Coordinator', -1.4, 0, 'green', 'block'),
            ent('sum', 'Sum of Agent Costs', 1.0, 0, 'orange', 'verifier', {
              pill: { text: 'budget fan-out!', tone: 'warn' },
            }),
          ],
          [link('l1', 'c', 'sum', 'dashed')],
          [pkt('l1', 'slow', 1500, 900)],
          ['slow']
        ),
      },
      {
        shortTitle: 'Cheaper first',
        badge: 'SOLUTION',
        title: 'Test parallel tools or model calls before parallel agents',
        body: [
          'One coordinator + 3 parallel structured model calls is a **parallel workflow**, not a multi-agent system. Always test parallel API calls or parallel single-shot model calls first — and never pass permissions from one agent to another blindly.',
        ],
        metrics: [
          chip('order', 'TRY FIRST', 'Parallel tools / calls', 'good', true),
        ],
        scene: scene(
          [
            ent('wf', 'Parallel Workflow', -1.5, -1.1, 'green', 'block', {
              pill: { text: 'test first ✓', tone: 'good' },
            }),
            ent('ma', 'Multi-Agent Swarm', -1.5, 1.1, 'purple', 'llm', { status: 'dim', shape3d: 'agent-loop' }),
            ent('res', 'Same Elapsed Speed', 1.2, 0, 'blue', 'db'),
          ],
          [
            link('l1', 'wf', 'res', 'beat'),
            link('l2', 'ma', 'res', 'off'),
          ],
          [pkt('l1', 'retrieve', 1400, 700, { arrivalFx: 'ok' })],
          ['retrieve']
        ),
      },
      {
        shortTitle: 'Decision tree',
        badge: 'CONCEPT',
        title: 'The Architecture Decision Tree',
        body: [
          'Ask in strict order: (1) Can known code solve it? → **Deterministic code**. (2) One bounded semantic op? → **Single call**. (3) Control paths specifiable? → **Workflow**. (4) Validatable upfront plan? → **Planner-Executor**. (5) Reliable env feedback AND value > cost/risk? → **Bounded agent** (multi-agent only if subtasks are independently adaptive).',
        ],
        metrics: [
          chip('tree', 'DECISION ORDER', 'Simplest viable first', 'good'),
        ],
        scene: scene(
          [
            ent('q', 'Define Task + SLO', -2.3, 0, 'green', 'shield'),
            ent('c', 'Code / 1-Call / WF', -0.6, -0.7, 'green', 'block'),
            ent('p', 'Planner / Agent', -0.6, 0.7, 'purple', 'llm'),
            ent('out', 'Selected Arch', 1.4, 0, 'orange', 'verifier'),
          ],
          [
            link('l1', 'q', 'c', 'beat'),
            link('l2', 'q', 'p', 'dashed'),
            link('l3', 'c', 'out'),
            link('l4', 'p', 'out'),
          ],
          [pkt('l1', 'req', 1500, 700, { arrivalFx: 'ok' })],
          ['req']
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: '3 conditions',
        badge: 'INSIGHT',
        title: 'Three conditions required for useful autonomy',
        body: [
          '**1.** Execution path cannot be adequately specified upfront. **2.** Environment gives reliable external feedback. **3.** Measured benefit justifies added latency, spend, complexity, and risk.',
          'If condition #2 fails, adding autonomy amplifies errors — improve feedback or add human review instead.',
        ],
        callout: {
          kind: 'DESIGN RULE',
          text: 'All 3 autonomy conditions must hold. Weak feedback + high autonomy = confident failure at higher cost.',
        },
        metrics: [
          chip('c1', 'PATH', 'Unpredictable', 'neutral'),
          chip('c2', 'FEEDBACK', 'Reliable oracle', 'good'),
          chip('c3', 'ROI', 'Worth overhead', 'good'),
        ],
        scene: scene(
          [
            ent('c1', '1. Unknown Path', -1.4, -0.7, 'purple', 'block'),
            ent('c2', '2. Reliable Feedback', -1.4, 0.7, 'green', 'verifier'),
            ent('c3', '3. Net ROI', 0.4, 0.7, 'orange', 'shield'),
            ent('ok', 'Autonomy Justified', 1.8, 0, 'purple', 'llm'),
          ],
          [
            link('l1', 'c1', 'ok'),
            link('l2', 'c2', 'ok', 'beat'),
            link('l3', 'c3', 'ok', 'beat'),
          ],
          [pkt('l2', 'back', 1500, 800, { arrivalFx: 'ok' })],
          ['back']
        ),
      },
      {
        shortTitle: 'Why workflows win',
        badge: 'INSIGHT',
        title: 'Why explicit workflows win most production tasks',
        body: [
          'Workflows expose named stages, typed intermediate payloads, targeted retries, and allow assigning fast cheap models to easy steps while reserving strong models for hard steps.',
        ],
        metrics: [
          chip('wf', 'WORKFLOW ADV', 'Typed & model-tiered', 'good'),
        ],
        scene: scene(
          [
            ent('s1', 'Step 1 (Small LLM)', -1.5, 0, 'green', 'block'),
            ent('s2', 'Step 2 (Code Check)', 0.1, 0, 'blue', 'verifier'),
            ent('s3', 'Step 3 (Strong LLM)', 1.7, 0, 'purple', 'llm'),
          ],
          [
            link('l1', 's1', 's2', 'beat'),
            link('l2', 's2', 's3', 'beat'),
          ],
          [pkt('l2', 'token', 1400, 800, { arrivalFx: 'ok' })],
          ['token']
        ),
      },
      {
        shortTitle: 'Paired decision',
        badge: 'TECHNIQUE',
        title: 'Worked comparison: Workflow vs Agent on 1,000 tasks',
        body: [
          'On 1,000 shared tasks: Workflow gets **870/1000** (\\$12, 2.6 s mean); Agent gets **930/1000** (\\$36, 8.4 s mean) — +60 wins for +\\$24 (**\\$0.40 per extra success**).',
          'Paired McNemar analysis ($b=85, c=25 \\implies \\chi^2=32.7$) narrows the 95% diff CI to **+4.0 to +8.0 pts**. Crucially, the table reveals **25 tasks** where the agent *failed* that the workflow *passed* — routing between them can beat either alone!',
        ],
        metrics: [
          chip('wf', 'WORKFLOW', '87% · $12 · 2.6s', 'good'),
          chip('ag', 'AGENT', '93% · $36 · 8.4s', 'neutral'),
          chip('inc', 'MARGINAL COST', '$0.40 / extra win', 'warn', true),
        ],
        scene: scene(
          [
            ent('wf', 'Workflow (870)', -2.0, -0.6, 'green', 'block'),
            ent('ag', 'Agent (930)', -2.0, 0.6, 'purple', 'llm'),
            ent('rt', 'Hybrid Router?', -0.2, 0, 'orange', 'verifier', {
              pill: { text: '85 wins vs 25 regressions', tone: 'good' },
            }),
          ],
          [
            link('l1', 'wf', 'rt'),
            link('l2', 'ag', 'rt'),
          ],
          [pkt('l1', 'audit', 1500, 800, { arrivalFx: 'ok' })],
          ['audit'],
          [{ id: 'ev4', chart: 'eval-uncertainty', title: 'Workflow vs Agent (Paired 95% CI)', position: 'top-right', params: { mode: 'paired' } }]
        ),
        unlocksObjectiveIdx: 2,
      },
      {
        shortTitle: 'Hard constraints',
        badge: 'SOLUTION',
        title: 'Keep safety rules outside the cost/accuracy trade-off',
        body: [
          'Never trade a 0-unauthorized-writes safety constraint against marginal accuracy gains. Enforce non-negotiable invariants in deterministic gates regardless of architecture choice.',
        ],
        metrics: [
          chip('inv', 'SAFETY', 'Non-negotiable', 'good'),
        ],
        scene: scene(
          [
            ent('arch', 'Chosen Architecture', -1.2, 0, 'purple', 'block'),
            ent('safe', 'Hard Policy Boundary', 1.1, 0, 'green', 'shield'),
          ],
          [link('l1', 'arch', 'safe', 'beat')],
          [pkt('l1', 'back', 1400, 800, { arrivalFx: 'ok' })],
          ['back']
        ),
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'Multi-agent & architecture choice summary',
        body: [
          'Follow the Decision Tree from Stage 0 upward, test parallel tools before multi-agent swarms, check all 3 autonomy conditions, and settle Workflow-vs-Agent debates with paired evals.',
        ],
        metrics: [
          chip('m1', 'SIMPLE', 'Lowest viable stage', 'good'),
          chip('m2', 'PROVEN', 'Paired eval data', 'good'),
        ],
        scene: scene(
          [
            ent('t', 'Decision Tree', -1.4, 0, 'green', 'block'),
            ent('e', 'Paired Measurement', 1.0, 0, 'orange', 'verifier'),
          ],
          [link('l1', 't', 'e', 'beat')],
          [pkt('l1', 'audit', 1400, 800, { arrivalFx: 'ok' })],
          ['audit']
        ),
      },
    ],
  },
];
