import type { Cheatsheet } from '../../engine/types';

export const ALL_CHEATSHEETS: Cheatsheet[] = [
  /* 5 Cross-course Cheatsheets */
  {
    id: 'formulas-numbers',
    category: 'cross-course',
    title: 'Formulas & Back-of-the-Envelope Numbers',
    subtitle: 'Every core equation from inference to capacity, eval sizing, and the 100k req/day worksheet.',
    ribbonTitle: 'Eight key numbers & anchors to carry in your head',
    ribbon: [
      { code: 'KV', label: '$2L\\,S\\,H_{KV}\\,d_h\\,b$', detail: '32L, 8 KV, 4K tok BF16 ≈ 512 MiB/seq' },
      { code: 'WAIT', label: 'Kingman Knee', detail: '70% ρ = 2.3τ · 90% ρ = 9.0τ (4×!)' },
      { code: 'TAIL', label: '$1-(1-p)^n$', detail: '1% per-call × 10 calls = 9.6% slow' },
      { code: 'RRF', label: '$\\sum 1/(60+rank)$', detail: 'Fuses dense + BM25 without scaling' },
      { code: 'EVAL', label: '±2 pts @ 90%', detail: '$n \\approx 865$ cases (4× for ½ error)' },
      { code: 'RULE 3', label: '$0/n \\implies \\le 3/n$', detail: '0 fails in 300 tests only bounds ≤1%' },
      { code: 'AGENT', label: '$KN_0 + \\Delta K(K-1)/2$', detail: 'Quadratic input growth if uncompacted' },
      { code: 'SLO', label: '99.9% / 30d', detail: '43.2 min · Burn 10× empties in 3 days' },
    ],
    cards: [
      {
        title: 'Inference, Latency & Economics',
        seeIt: { lessonId: 'latency-reasoning', step: 5, label: 'Latency · 5' },
        table: {
          headers: ['Quantity', 'Formula'],
          rows: [
            ['KV memory/seq', '$M_{KV} \\approx 2 L\\, S\\, H_{KV}\\, d_h\\, b$'],
            ['First visible', '$T_{in} + T_{ret} + T_{1st} + N_{reason}\\,TPOT$'],
            ['End-to-end', '$T_{1st} + (N_{reason} + N_{out} - 1)\\,TPOT + T_{post}$'],
            ['Call cost', '$(N_{in}p_{in} + (N_{out}+N_{reason})p_{out}) / 10^6$'],
          ],
        },
      },
      {
        title: 'Queueing, Context & Evals',
        seeIt: { lessonId: 'capacity-queueing-tails', step: 4, label: 'Capacity · 4' },
        table: {
          headers: ['Quantity', 'Formula'],
          rows: [
            ["Little's Law", '$L = \\lambda W$'],
            ['Kingman wait', '$W_q \\approx \\frac{\\rho}{1-\\rho} \\cdot \\frac{c_a^2+c_s^2}{2} \\cdot \\tau$'],
            ['Context cap', '$N_{sys}+N_{tools}+N_{hist}+N_{ret}+N_{req}+N_{out} \\le C$'],
            ['Eval sample size', '$n = 1.96^2 p(1-p) / E^2$'],
            ['Paired McNemar', '$\\chi^2 = (b-c)^2 / (b+c)$ (3.84 @ p=0.05)'],
          ],
        },
      },
      {
        title: 'Sec 22.3 Back-of-the-Envelope Worksheet (100k req/day)',
        seeIt: { lessonId: 'token-economics-bounds', step: 1, label: 'Econ · 1' },
        table: {
          headers: ['Metric (2,500 in, 300 out, $2/$8, 10× peak, 3s W)', 'Estimate'],
          rows: [
            ['Daily input / output tokens', '250M in / 30M out'],
            ['Cost per req / day / 30 days', '$0.0074 / $740 / $22,200'],
            ['Avg / Peak arrival rate', '1.16 req/s / 11.6 req/s'],
            ['Peak in-flight (L=λW)', '35 concurrent requests'],
            ['Peak prefill / decode load', '29,000 in-tok/s / 3,480 out-tok/s'],
          ],
        },
      },
    ],
  },

  {
    id: 'which-architecture',
    category: 'cross-course',
    title: 'Which Architecture Do I Pick?',
    subtitle: 'Decision tree, Stage 0–6 spectrum, Workflow vs Agent, Sources of Truth, Caches, and Compaction order.',
    ribbonTitle: 'Six decision steps before adding an agent',
    ribbon: [
      { code: '01', label: 'Pure Code?', detail: 'Known rules & math → Stage 0' },
      { code: '02', label: '1 Call?', detail: 'Single semantic transform → Stage 1' },
      { code: '03', label: 'Known Paths?', detail: 'Code transitions → Stages 2–3 WF' },
      { code: '04', label: 'Fixed Plan?', detail: 'Validated DAG → Stage 3.5' },
      { code: '05', label: 'Feedback + ROI?', detail: 'All 3 conditions → Stage 4–5 Agent' },
      { code: '06', label: 'Context Iso?', detail: 'Independent adaptive → Stage 6' },
    ],
    cards: [
      {
        title: 'Workflow vs Agent',
        seeIt: { lessonId: 'workflows-vs-agents', step: 1, label: 'WF vs Agent · 1' },
        table: {
          headers: ['Dimension', 'Workflow', 'Agent'],
          rows: [
            ['Control flow', 'Predefined in code', 'Dynamic within harness bounds'],
            ['Completion', 'Explicit program check', 'Model proposal + external verifier'],
            ['Cost & variance', 'Easier to budget', 'Higher variance; O(K²) context'],
            ['Best for', 'Billing, summarization, fixed policy', 'CI repair, open-ended search'],
          ],
        },
      },
      {
        title: 'Sources of Truth & 5 Cache Layers',
        seeIt: { lessonId: 'gateway-caching-cascades', step: 4, label: 'Caching · 4' },
        table: {
          headers: ['Layer / Source', 'Use for / Correctness rule'],
          rows: [
            ['Policy RAG vs Billing API', 'Docs for policy; live authorized APIs for amounts/charges'],
            ['Exact / Retrieval Cache', 'Key by `tenant + auth_scope + policy_ver + data_ver`'],
            ['Semantic Cache', 'Public FAQ only — NEVER personalized or transactional'],
            ['Prefix / KV Cache', 'Reuses compute, not answers; put static prefix first'],
          ],
        },
      },
      {
        title: 'Context Management Priority Order (Ch. 7.5)',
        tone: 'good',
        seeIt: { lessonId: 'state-vs-context', step: 7, label: 'Context · 7' },
        bullets: [
          '**1. Typed task state first:** exact IDs, amounts, constraints outside prose.',
          '**2. Artifact references second:** store huge logs/outputs externally + read slices.',
          '**3. Retrieval memory third:** scoped by user/task with expiry.',
          '**4. Summarization last:** lossy; summarize from source, never summary-of-summary.',
        ],
      },
    ],
  },

  {
    id: 'failure-modes',
    category: 'cross-course',
    title: 'Failure Modes & Diagnostics',
    subtitle: 'Unified symptom → cause → check → fix handbook across RAG, Agents, Security, Dependencies, and Estimation.',
    cards: [
      {
        title: 'RAG Failure Modes (Ch. 8.6)',
        seeIt: { lessonId: 'rag-diagnostics', step: 2, label: 'RAG Diag · 2' },
        table: {
          headers: ['Symptom', 'Cause', 'Fix'],
          rows: [
            ['Ignores existing doc', 'Retrieval miss', 'Hybrid BM25+Vector, chunking'],
            ['Retrieved but wrong', 'Buried in middle / low rank', 'Rerank + fewer focused passages'],
            ['Confident, no support', 'Parametric guess', 'Citations + abstention gate'],
            ['Cross-tenant leak', 'Post-retrieval auth filter', 'Filter ACL inside index query'],
          ],
        },
      },
      {
        title: 'Agent Failure Modes (Ch. 17.6)',
        seeIt: { lessonId: 'bounded-agents-feedback', step: 7, label: 'Agents · 7' },
        table: {
          headers: ['Failure', 'Trace signal', 'Mitigation'],
          rows: [
            ['Looping', 'Identical tool args & state hash', 'No-progress detector + cap'],
            ['Premature done', 'Claims success while check fails', 'External verifier owns done'],
            ['Verification gaming', 'Agent edits tests/checks', 'Make verifier read-only'],
            ['Runaway cost', 'Quadratic history growth', '8 independent budgets + artifacts'],
          ],
        },
      },
    ],
    diagnostics: [
      { symptom: 'HTTP 200 with wrong refund amount', cause: 'Transport ≠ semantic or domain validity', check: 'Domain invariant + grounding check', fix: 'Enforce validate_refund() + claim validator' },
      { symptom: '6.7s freeze before 1st visible word', cause: 'Hidden reasoning tokens + silent SSE', check: 'Compare TTFT vs first visible content', fix: 'Route simple tasks to N_reason=0; stream progress' },
      { symptom: 'Duplicate refund on payment timeout', cause: 'Blind retry without deduplication', check: 'Operation store & idempotency logs', fix: 'Persist key pre-call; query status or reuse key' },
      { symptom: 'Private data leaked via ![](url)', cause: 'Lethal Trifecta active', check: 'Untrusted data + private data + open Markdown', fix: 'Allowlist URLs, strip external images, dual-LLM' },
      { symptom: 'Cascade accuracy drops after launch', cause: 'Weak verifier misses small-model fails', check: 'Measure verifier recall on true failures', fix: 'Upgrade verifier or adjust escalation boundary' },
    ],
  },

  {
    id: 'readiness-checklist',
    category: 'cross-course',
    title: 'Production Readiness Checklist',
    subtitle: 'All 39 design-review controls from Chapter 23 — interactive and persisted in your browser.',
    isChecklist: true,
    cards: [],
  },

  {
    id: 'interview-playbook',
    category: 'cross-course',
    title: 'Interview Playbook, Glossary & References',
    subtitle: '10-step interview sequence, strong answers to Q1–Q15, 8 Final Design Principles, 27 glossary terms, and 25 cited papers.',
    ribbonTitle: 'Ten-step interview sequence (Sec 22.1)',
    ribbon: [
      { code: '01–02', label: 'Reqs & SLOs', detail: 'Users, latency, cost, safety' },
      { code: '03–04', label: 'Criteria & Base', detail: 'Can code or 1 call solve it?' },
      { code: '05', label: 'Minimal Path', detail: 'Request path + stores' },
      { code: '06', label: 'Deep Dives', detail: 'RAG, context, auth, workflow' },
      { code: '07–08', label: 'Capacity & Faults', detail: 'Tokens, tails, idempotency' },
      { code: '09–10', label: 'Evals & Omissions', detail: 'Gates + what was omitted' },
    ],
    cards: [
      {
        title: 'Interview Q1–Q8 Strong Answer Directions',
        seeIt: { lessonId: 'billing-case-study', step: 2, label: 'Case Study · 2' },
        table: {
          headers: ['Question', 'Core Engineering Answer'],
          rows: [
            ['Q1 Reliability w/ nondeterminism', 'External contracts: schemas, deterministic auth, tool truth, bounded retries, statistical evals (T=0 ≠ deterministic).'],
            ['Q2 Why Model Gateway?', 'Normalizes providers, quotas, accounting, compliant fallback. Start as a library before a service.'],
            ['Q3 History > window?', 'Separate state DBs; typed state + artifact handles + retrieval + source-grounded summaries.'],
            ['Q4 Prevent fake financials', 'Live authorized API truth, integer minor units, claim validator, abstain if missing.'],
            ['Q5 Reduce LLM latency', 'Output caps, fast routing, parallel reads, safe caching, account for hidden N_reason.'],
            ['Q6 Agent vs Workflow', 'Agent only when paths unpredictable + reliable external feedback + measured ROI.'],
            ['Q7 Prefix vs Semantic cache', 'Prefix reuses prefill compute safely; semantic reuses prior answers (FAQ only!).'],
            ['Q8 Tool timeout?', 'Reads: retry in deadline. Writes: status query or same idempotency_key; stay pending until reconciled.'],
          ],
        },
      },
      {
        title: 'Interview Q9–Q15 & 8 Final Design Principles',
        seeIt: { lessonId: 'contrast-and-design-principles', step: 3, label: 'Principles · 3' },
        table: {
          headers: ['Topic', 'Core Engineering Answer'],
          rows: [
            ['Q9–10 Eval & Multi-agent', 'Evaluate full trajectories + safety with Wilson/McNemar CIs; test parallel workflows before swarms.'],
            ['Q11–12 Injection & Sem-cache', 'Break Trifecta in code (auth/egress/dual-LLM); semantic cache only for public versioned FAQs.'],
            ['Q13–15 Sizing / N / Stream', 'Size in+out tok/s @ SLO + KV VRAM; 865 cases for ±2pts @ 90%; stream progress + validated chunks.'],
            ['8 Final Principles', 'Semantic flexibility only · Proposals ≠ truth · Code owns auth/state · Bound loops · External feedback · Workflows first · Justify multi-agent · Eval outcomes.'],
          ],
        },
      },
      {
        title: 'Key Glossary Terms (Ch. 24)',
        table: {
          headers: ['Term', 'Definition'],
          rows: [
            ['Harness', 'Runtime software supplying state, invoking models, authorizing tools, enforcing limits.'],
            ['KV Cache', 'Cached attention Key/Value tensors trading VRAM to speed decode.'],
            ['Prefill / Decode', 'Parallel prompt pass (TTFT) vs sequential token generation (TPOT).'],
            ['Constrained Decoding', 'Token masking guaranteeing grammar/schema structure (not semantic truth).'],
            ['Idempotency', 'Repeating a logical write operation creates no duplicate business effect.'],
          ],
        },
      },
      {
        title: 'Published References Cited (Ch. 25)',
        bullets: [
          '**Inference & Sampling:** Ainslie et al. (2023) GQA · Atil et al. (2025) Non-Determinism · Holtzman et al. (2020) Nucleus · Kwon et al. (2023) PagedAttention · Willard & Louf (2023) / Beurer-Kellner et al. (2024) Constrained Gen.',
          '**Systems, Security & RAG:** Dean & Barroso (2013) Tail at Scale · Little (1961) · Kingman (1961) · Greshake et al. (2023) Indirect Injection · Willison (2025) Lethal Trifecta · Debenedetti et al. (2025) Dual-LLM · Lewis et al. (2020) RAG · Cormack et al. (2009) RRF · Järvelin & Kekäläinen (2002) nDCG · Liu et al. (2024) Lost in Middle.',
          '**Evals & Agents:** Bowyer et al. (2025) · Miller (2024) · McNemar (1947) · Wilson (1927) · Cohen (1960) · Zheng et al. (2023) LLM-as-Judge · Guo et al. (2017) Calibration · Es et al. (2024) RAGAs · Anthropic (2024) · Yao et al. (2023) ReAct · Huang et al. (2024) Self-Correction · Cemri et al. (2025) Multi-Agent Failures.',
        ],
      },
    ],
  },

  /* 8 Module Cheatsheets */
  {
    id: 'cs-mod01',
    category: 'module',
    moduleId: 'mod01',
    title: '01. Foundations & Mental Model',
    subtitle: 'Four responsibilities, autoregressive sampling, prefill vs decode, and KV cache sizing.',
    cards: [
      {
        title: 'Four Responsibilities & HTTP 200 Rule',
        seeIt: { lessonId: 'probabilistic-component', step: 3, label: 'Mod 1 · 3' },
        bullets: [
          '**Intelligence (LLM):** interpret ambiguity, propose actions.',
          '**Control (Code):** permissions, budgets, workflow transitions.',
          '**Truth (DB/APIs):** authoritative invoices, policies, records.',
          '**Measurement (Evals):** schema, grounding, safety, latency.',
        ],
      },
      {
        title: 'Inference Mechanics',
        seeIt: { lessonId: 'prefill-decode-kv-cache', step: 4, label: 'KV · 4' },
        bullets: [
          'Temperature zero reduces variance but is **not** deterministic across batching/weights (Atil et al., 2025).',
          'Prefill is compute-bound (TTFT); Decode is memory-bandwidth-bound (TPOT).',
          'GQA + PagedAttention maximize concurrent sequences inside fixed GPU VRAM.',
        ],
      },
    ],
  },
  {
    id: 'cs-mod02',
    category: 'module',
    moduleId: 'mod02',
    title: '02. Latency, Capacity & Economics',
    subtitle: 'Hidden reasoning delays, cost per accepted task, Little’s Law, Kingman’s knee, and tails.',
    cards: [
      {
        title: 'Latency & Economics',
        seeIt: { lessonId: 'latency-reasoning', step: 5, label: 'Mod 2 · 5' },
        bullets: [
          'Hidden reasoning tokens $N_{reason}$ delay first visible text AND bill at output rate $p_{out}$.',
          'Optimize **cost per accepted task**, not raw cost per call.',
          'Reserve budget before every call and reconcile actual usage afterward.',
        ],
      },
      {
        title: 'Capacity & Tail Amplification',
        seeIt: { lessonId: 'capacity-queueing-tails', step: 6, label: 'Tails · 6' },
        bullets: [
          'Size prefill (`in-tok/s`) and decode (`out-tok/s`) separately.',
          'Leave headroom below Kingman’s knee (~65–70% utilization).',
          'With 10 serial calls at p99=1%, 9.6% of requests hit a slow call.',
        ],
      },
    ],
  },
  {
    id: 'cs-mod03',
    category: 'module',
    moduleId: 'mod03',
    title: '03. Architecture, Security & Routing',
    subtitle: '12-component map, server-side identity, breaking the Lethal Trifecta, and calibrated routing.',
    cards: [
      {
        title: 'Security Boundaries',
        seeIt: { lessonId: 'identity-injection-exfiltration', step: 7, label: 'Security · 7' },
        bullets: [
          'Identity comes from ingress auth, never model JSON.',
          'Break the **Lethal Trifecta** (Private Data + Untrusted Input + Outbound Channel).',
          'Consider Privileged Planner + Quarantined Zero-Tool Reader for high risk.',
        ],
      },
      {
        title: 'Routing & Omission',
        seeIt: { lessonId: 'intent-routing-orchestration', step: 4, label: 'Routing · 4' },
        bullets: [
          'Omit components that don’t earn their maintenance cost.',
          'Judge routers by asymmetric error cost and calibrate thresholds on labeled data.',
        ],
      },
    ],
  },
  {
    id: 'cs-mod04',
    category: 'module',
    moduleId: 'mod04',
    title: '04. Context, Retrieval & Gateways',
    subtitle: '6 authoritative state stores, context budgeting, hybrid RRF, and model cascades.',
    cards: [
      {
        title: 'Context & RAG',
        seeIt: { lessonId: 'retrieval-grounding-rag', step: 6, label: 'RRF · 6' },
        bullets: [
          'Reserve output tokens inside context budget; beware Lost-in-the-Middle.',
          'Enforce tenant ACLs inside index queries, not post-retrieval.',
          'Use RRF ($k=60$) to combine dense + lexical BM25 cleanly.',
        ],
      },
      {
        title: 'Gateway & Caching',
        seeIt: { lessonId: 'gateway-caching-cascades', step: 8, label: 'Cascades · 8' },
        bullets: [
          'Order prompts static-prefix-first for KV reuse.',
          'Cascade savings depend directly on verifier recall.',
        ],
      },
    ],
  },
  {
    id: 'cs-mod05',
    category: 'module',
    moduleId: 'mod05',
    title: '05. Tools, Validation & Streaming',
    subtitle: 'Typed tool contracts, idempotency keys, durable approvals, 7 validation layers, and SSE.',
    cards: [
      {
        title: 'Tool Execution & Idempotency',
        seeIt: { lessonId: 'idempotency-durable-approvals', step: 3, label: 'Idemp · 3' },
        bullets: [
          'Split read tools from write tools; make errors actionable.',
          'Record pending Operation + `idempotency_key` before writes; reconcile timeouts.',
          'Suspend long approvals durably and revalidate invariants on resume.',
        ],
      },
      {
        title: 'Validation & Streaming',
        seeIt: { lessonId: 'validation-streaming', step: 6, label: 'SSE · 6' },
        bullets: [
          'Constrained decoding ensures syntax, not truth or domain rules.',
          'Stream progress events; buffer sensitive claims/JSON until validated.',
        ],
      },
    ],
  },
  {
    id: 'cs-mod06',
    category: 'module',
    moduleId: 'mod06',
    title: '06. Reliability, Ops & Evaluation',
    subtitle: 'Circuit breakers, interactive/async lanes, burn-rate SLOs, and statistical evals.',
    cards: [
      {
        title: 'Reliability & Burn Rates',
        seeIt: { lessonId: 'observability-slos-budgets', step: 6, label: 'Burn · 6' },
        bullets: [
          'Separate fast interactive lanes from bounded async job queues.',
          'Count validation rejections & exhausted budgets as user-side SLO failures.',
          'Redact PII from traces and page on fast error-budget burn.',
        ],
      },
      {
        title: 'Statistical Evals',
        seeIt: { lessonId: 'statistical-evals-sample-size', step: 5, label: 'McNemar · 5' },
        bullets: [
          'Report Wilson intervals (and clustered SEs for grouped items).',
          'Compare versions with paired McNemar tests on shared cases + holdout gates.',
        ],
      },
    ],
  },
  {
    id: 'cs-mod07',
    category: 'module',
    moduleId: 'mod07',
    title: '07. Workflows, Agents & Autonomy',
    subtitle: 'Stages 0–6 spectrum, DAG planners, 8 agent budgets, $O(K^2)$ growth, and multi-agent bar.',
    cards: [
      {
        title: 'Choosing Autonomy',
        seeIt: { lessonId: 'architecture-spectrum', step: 9, label: 'Spectrum · 9' },
        bullets: [
          'Stay as low on Stages 0–6 as acceptance criteria allow.',
          'Bounded agents need 8 limits, read-only verifiers, and external feedback.',
          'Test parallel workflows before multi-agent coordination.',
        ],
      },
    ],
  },
  {
    id: 'cs-mod08',
    category: 'module',
    moduleId: 'mod08',
    title: '08. Case Studies & Final Principles',
    subtitle: 'Customer Support & Billing (#202), CI Build Repair, Meeting Summarization, and 8 Principles.',
    cards: [
      {
        title: 'Applied Design Contrasts',
        seeIt: { lessonId: 'billing-case-study', step: 2, label: 'Billing · 2' },
        bullets: [
          '**Billing (#202):** Controlled workflow, integer minor units, signed approvals, idempotent refunds.',
          '**CI Repair:** Bounded agent in isolated container with read-only test oracle and human PR gate.',
          '**Summarizer:** Fixed workflow even on 30k-token transcripts.',
        ],
      },
    ],
  },
];
