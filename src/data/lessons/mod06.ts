import type { Lesson } from '../../engine/types';
import { chip, ent, link, pkt, scene } from './helpers';

export const MOD06_LESSONS: Lesson[] = [
  {
    id: 'dependency-failure-topology',
    moduleId: 'mod06',
    order: 17,
    title: 'Dependency Failures & Serving Topology',
    subtitle: 'Failure contracts for 8 external fault modes, circuit breakers, and separating interactive vs async work.',
    sourceChapters: 'Ch. 12.1–12.2',
    durationMin: 10,
    difficulty: 'Intermediate',
    objectives: [
      'Match each of the 8 external failure modes to its safe recovery strategy',
      'Apply circuit breakers, jittered exponential backoff, deadlines, and per-tenant bulkheads',
      'Separate short interactive traffic from long-running async jobs with bounded queues',
    ],
    concepts: [
      { term: 'Dependency failure contracts', step: 1 },
      { term: 'Circuit breakers & bulkheads', step: 4 },
      { term: 'Interactive vs async topology', step: 6 },
    ],
    steps: [
      {
        shortTitle: '8 failure modes',
        badge: 'CONCEPT',
        title: 'Every external dependency needs a failure contract',
        body: [
          'Model throttling, provider outage, malformed schema, empty retrieval, denied tool auth, unknown write outcome, exhausted budget, and expired human approval are **different problems** — each needs its own matched recovery rule.',
        ],
        metrics: [
          chip('modes', 'FAULT CLASSES', '8 distinct contracts', 'neutral'),
        ],
        scene: scene(
          [
            ent('orch', 'Orchestrator', -1.8, 0, 'green', 'block'),
            ent('llm', 'Throttling / Outage', 0.8, -0.9, 'purple', 'llm', { status: 'warn' }),
            ent('ret', 'Empty / Stale RAG', 0.8, 0, 'blue', 'db'),
            ent('tool', 'Denied / Timeout Write', 0.8, 0.9, 'orange', 'shield'),
          ],
          [
            link('l1', 'orch', 'llm', 'dashed'),
            link('l2', 'orch', 'ret'),
            link('l3', 'orch', 'tool'),
          ],
          [pkt('l1', 'slow', 1500, 900)],
          ['slow']
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: 'Retryable vs not',
        badge: 'PROBLEM',
        title: 'Never blindly retry permission denials or unkeyed writes',
        body: [
          'Unlimited immediate retries amplify throttling storms. Retrying a denied tool call wastes budget, and retrying an unkeyed payment write risks duplicate charges. Retry **only** transient errors with bounded jittered backoff within the request deadline.',
        ],
        metrics: [
          chip('storm', 'BLIND RETRIES', 'Amplifies outage!', 'bad', true),
        ],
        scene: scene(
          [
            ent('cli', 'App Workers', -1.8, 0, 'green', 'block'),
            ent('prov', 'Throttled Provider (429)', 0.6, 0, 'red', 'llm', {
              status: 'error',
              pill: { text: 'retry storm!', tone: 'bad' },
            }),
          ],
          [link('l1', 'cli', 'prov', 'cut')],
          [pkt('l1', 'poison', 800, 700, { count: 3, arrivalFx: 'fail' })],
          ['poison']
        ),
      },
      {
        shortTitle: 'Matched recovery',
        badge: 'SOLUTION',
        title: 'Match strategy to failure type',
        body: [
          'Throttling → bounded jittered backoff + quota-aware routing. Provider down → compliant fallback (same privacy boundary). Bad schema → 1 bounded repair. Empty RAG → abstain. Uncertain write → reconcile by key. Budget exhausted → safe checkpoint.',
        ],
        metrics: [
          chip('fb', 'FALLBACK', 'Same security tier', 'good', true),
          chip('rec', 'RECOVERY', 'Typed per fault', 'good'),
        ],
        scene: scene(
          [
            ent('gw', 'Resilient Gateway', -1.4, 0, 'green', 'shield'),
            ent('p1', 'Primary (Open Circuit)', 0.8, -0.7, 'red', 'llm', { status: 'down' }),
            ent('p2', 'Compliant Fallback', 0.8, 0.7, 'purple', 'llm', {
              pill: { text: 'same privacy tier', tone: 'good' },
            }),
          ],
          [
            link('l1', 'gw', 'p1', 'cut'),
            link('l2', 'gw', 'p2', 'beat'),
          ],
          [pkt('l2', 'back', 1400, 800, { reverse: true, arrivalFx: 'ok' })],
          ['back']
        ),
      },
      {
        shortTitle: 'Bulkheads',
        badge: 'TECHNIQUE',
        title: 'Circuit breakers, deadlines, and tenant bulkheads',
        body: [
          'Use **circuit breakers** to stop hammering unhealthy providers, propagate **remaining deadlines** downstream so work isn’t completed after the caller gave up, and isolate tenants via **bulkheads & quotas** so one noisy tenant doesn’t starve everyone.',
        ],
        metrics: [
          chip('cb', 'CIRCUIT BREAKER', 'Sheds unhealthy calls', 'good'),
          chip('bh', 'BULKHEADS', 'Isolates blast radius', 'good'),
        ],
        scene: scene(
          [
            ent('t1', 'Tenant A (Noisy)', -2.0, -0.7, 'red', 'crowd'),
            ent('t2', 'Tenant B (Normal)', -2.0, 0.7, 'slab', 'crowd'),
            ent('bh', 'Per-Tenant Bulkhead', -0.2, 0, 'green', 'shield'),
            ent('pool', 'Protected Serving Pool', 1.7, 0, 'purple', 'llm'),
          ],
          [
            link('l1', 't1', 'bh', 'cut'),
            link('l2', 't2', 'bh', 'beat'),
            link('l3', 'bh', 'pool', 'beat'),
          ],
          [
            pkt('l1', 'poison', 1400, 800, { arrivalFx: 'fail' }),
            pkt('l2', 'req', 1400, 800),
            pkt('l3', 'req', 1400, 800, { delayMs: 350, arrivalFx: 'ok' }),
          ],
          ['poison', 'req']
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: 'Interactive lane',
        badge: 'CONCEPT',
        title: 'Split interactive requests from background agent jobs',
        body: [
          'A 1.5-second FAQ request and a 4-minute CI repair agent have incompatible latency objectives. Running both on one worker pool causes head-of-line blocking.',
        ],
        metrics: [
          chip('int', 'INTERACTIVE', 'p95 < 5s lane', 'good'),
          chip('bg', 'ASYNC JOBS', 'Durable queue', 'good'),
        ],
        scene: scene(
          [
            ent('ing', 'Admission Control', -2.0, 0, 'green', 'shield'),
            ent('fast', 'Interactive Workers', 0, -0.8, 'green', 'block', {
              pill: { text: 'low latency', tone: 'good' },
            }),
            ent('q', 'Durable Job Queue', 0, 0.8, 'blue', 'queue', { fillLevel: 0.45 }),
            ent('bg', 'Background Workers', 1.8, 0.8, 'purple', 'llm'),
          ],
          [
            link('l1', 'ing', 'fast', 'beat'),
            link('l2', 'ing', 'q'),
            link('l3', 'q', 'bg', 'dashed'),
          ],
          [
            pkt('l1', 'req', 1300, 600, { arrivalFx: 'ok' }),
            pkt('l2', 'tool', 2200, 900),
            pkt('l3', 'audit', 2200, 1000, { delayMs: 400 }),
          ],
          ['req', 'tool', 'audit']
        ),
        unlocksObjectiveIdx: 2,
      },
      {
        shortTitle: 'Bounded queues',
        badge: 'INSIGHT',
        title: 'A queue is not an infinite buffer',
        body: [
          'Letting a queue grow unboundedly means requests expire past user deadlines *after* waiting — and still burn LLM tokens if workers process stale items. Enforce queue depth caps, priority classes, cancellation checks, and explicit load shedding (`429 / 503`).',
        ],
        metrics: [
          chip('qcap', 'QUEUE CAP', 'Bounded + Shed', 'good'),
        ],
        scene: scene(
          [
            ent('q', 'Bounded Queue', -1.2, 0, 'blue', 'queue', {
              fillLevel: 0.85,
              pill: { text: 'sheds overload', tone: 'warn', meterPct: 85 },
            }),
            ent('w', 'Worker (checks cancel)', 1.0, 0, 'green', 'block'),
          ],
          [link('l1', 'q', 'w', 'beat')],
          [pkt('l1', 'req', 1500, 800, { arrivalFx: 'ok' })],
          ['req']
        ),
      },
      {
        shortTitle: 'Self-hosted opts',
        badge: 'TECHNIQUE',
        title: 'Serving engine knobs to benchmark at SLO',
        body: [
          'For self-hosted inference, benchmark **continuous batching**, **prefix caching**, **paged KV management**, **quantization**, **tensor parallelism**, and **speculative decoding** against actual TTFT, TPOT, p99 latency, and task quality — never tune on peak tok/s alone.',
        ],
        metrics: [
          chip('eng', 'SERVING KNOBS', 'Eval quality + p99', 'good'),
        ],
        scene: scene(
          [
            ent('eng', 'vLLM / Inference Engine', -1.0, 0, 'purple', 'llm'),
            ent('bench', 'Load & Quality Bench', 1.2, 0, 'orange', 'verifier'),
          ],
          [link('l1', 'eng', 'bench', 'beat')],
          [pkt('l1', 'audit', 1500, 800, { arrivalFx: 'ok' })],
          ['audit']
        ),
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'Production topology summary',
        body: [
          'Match recovery to fault type, protect pools with circuit breakers and tenant bulkheads, split interactive vs async queues, and shed overload before deadlines expire.',
        ],
        metrics: [
          chip('r1', 'FAULTS', '8 contracts', 'good'),
          chip('r2', 'LANES', 'Interactive vs Async', 'good'),
        ],
        scene: scene(
          [
            ent('adm', 'Admission + Shed', -1.6, 0, 'green', 'shield'),
            ent('int', 'Interactive', 0.4, -0.7, 'green', 'block'),
            ent('async', 'Async Queue', 0.4, 0.7, 'blue', 'queue'),
          ],
          [
            link('l1', 'adm', 'int', 'beat'),
            link('l2', 'adm', 'async', 'dashed'),
          ],
          [pkt('l1', 'req', 1400, 700, { arrivalFx: 'ok' })],
          ['req']
        ),
      },
    ],
  },

  {
    id: 'observability-slos-budgets',
    moduleId: 'mod06',
    order: 18,
    title: 'Observability, SLOs & Error Budgets',
    subtitle: 'Correlated request traces, privacy-safe logging, user-side failure SLOs, and burn-rate alerting.',
    sourceChapters: 'Ch. 12.3–12.5',
    durationMin: 10,
    difficulty: 'Intermediate',
    objectives: [
      'Trace every request end-to-end with correlation IDs and model/prompt/policy versions',
      'Compute 30-day error budgets and fast/slow burn-rate alerts',
      'Count validation rejections and budget exhaustion as SLO failures while separating quality regressions',
    ],
    concepts: [
      { term: 'Correlated LLM traces', step: 1 },
      { term: 'Trace privacy & redaction', step: 3 },
      { term: 'User-side SLOs', step: 4 },
      { term: 'Error budget burn rate', step: 6 },
    ],
    steps: [
      {
        shortTitle: 'Causal trace',
        badge: 'CONCEPT',
        title: 'One correlation ID across every span and version',
        body: [
          'Propagate `request_id` across Ingress, Router, Context/Retrieval, Model calls, Tool/Auth checks, and Output Validation. Attach **model version, prompt version, index version, and policy version** so regressions are reproducible.',
        ],
        metrics: [
          chip('id', 'TRACE ID', 'Propagated E2E', 'good'),
          chip('ver', 'VERSIONS', 'Model+Prompt+Policy', 'good'),
        ],
        scene: scene(
          [
            ent('ing', 'Ingress', -2.2, 0, 'green', 'shield'),
            ent('ret', 'Retrieval', -0.7, 0, 'blue', 'db'),
            ent('llm', 'Model', 0.8, 0, 'purple', 'llm'),
            ent('val', 'Validator', 2.2, 0, 'orange', 'verifier'),
            ent('obs', 'Trace Collector', 0, 1.3, 'orange', 'db'),
          ],
          [
            link('l1', 'ing', 'ret'),
            link('l2', 'ret', 'llm'),
            link('l3', 'llm', 'val'),
            link('l4', 'ing', 'obs', 'dashed'),
            link('l5', 'ret', 'obs', 'dashed'),
            link('l6', 'llm', 'obs', 'dashed'),
            link('l7', 'val', 'obs', 'dashed'),
          ],
          [
            pkt('l1', 'req', 1800, 600),
            pkt('l4', 'audit', 1800, 800, { delayMs: 150 }),
            pkt('l6', 'audit', 1800, 800, { delayMs: 600 }),
            pkt('l7', 'audit', 1800, 800, { delayMs: 900, arrivalFx: 'ok' }),
          ],
          ['req', 'audit']
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: '9 metric families',
        badge: 'TECHNIQUE',
        title: 'Observe 9 metric families — not just HTTP latency',
        body: [
          'Track **Service** (p95/p99, error rate), **Model** (TTFT, TPOT, tokens), **Retrieval** (empty-result rate, Recall@k), **Tools** (denied, uncertain writes), **Validation** (schema/grounding fails, repair rate), **Agent** (steps, loops), **Cost** ($/accepted task), **Safety**, and **Human Ops**.',
        ],
        metrics: [
          chip('fams', 'METRIC FAMILIES', '9 families tracked', 'good'),
        ],
        scene: scene(
          [
            ent('obs', 'Trace Collector', -1.2, 0, 'orange', 'db'),
            ent('dash', '9-Family Dashboards', 1.0, 0, 'green', 'verifier', {
              pill: { text: 'Cost + Safety + Latency', tone: 'good' },
            }),
          ],
          [link('l1', 'obs', 'dash', 'beat')],
          [pkt('l1', 'audit', 1400, 800, { arrivalFx: 'ok' })],
          ['audit']
        ),
      },
      {
        shortTitle: 'Privacy redaction',
        badge: 'INSIGHT',
        title: 'Traces and eval sets are privacy-sensitive assets',
        body: [
          'Do not blindly dump raw customer prompts, secrets, retrieved documents, or payment payloads into general log sinks. Log safe IDs, token counts, outcome codes, redacted payloads, and strictly access-controlled samples.',
        ],
        metrics: [
          chip('pii', 'PII / SECRETS', 'Redacted pre-sink', 'good'),
        ],
        scene: scene(
          [
            ent('raw', 'Raw Trace Span', -1.4, 0, 'purple', 'block'),
            ent('red', 'PII Redactor', 0.2, 0, 'green', 'shield'),
            ent('sink', 'Scoped Trace Store', 1.8, 0, 'blue', 'db'),
          ],
          [
            link('l1', 'raw', 'red'),
            link('l2', 'red', 'sink', 'beat'),
          ],
          [pkt('l2', 'audit', 1400, 800, { arrivalFx: 'ok' })],
          ['audit']
        ),
      },
      {
        shortTitle: 'User-side SLO',
        badge: 'CONCEPT',
        title: 'Count validation rejections & timeouts as SLO failures',
        body: [
          'An illustrative interactive support SLO: `99.9%` availability, `p95 ≤ 1.5s` first visible content, `p95 ≤ 5s` grounded FAQ completion, `100%` released schema validity, and **0 unauthorized writes**.',
          'Crucially: an HTTP `200` returning an apology after validation rejection or exhausted budget is a **user-side failure**, not a success.',
        ],
        callout: {
          kind: 'DESIGN RULE',
          text: 'Define availability from the user’s perspective: timeouts, exhausted budgets, and blocked invalid responses burn your error budget.',
        },
        metrics: [
          chip('slo', 'AVAILABILITY SLO', '99.9% (30-day)', 'good'),
          chip('auth', 'UNAUTH WRITES', '0 tolerated (Safety)', 'good'),
        ],
        scene: scene(
          [
            ent('val', 'Blocked / Timeout (HTTP 200)', -1.2, 0, 'orange', 'verifier', { status: 'warn' }),
            ent('slo', 'SLO Error Counter', 1.1, 0, 'red', 'block', {
              pill: { text: 'counts as failure!', tone: 'bad' },
            }),
          ],
          [link('l1', 'val', 'slo', 'cut')],
          [pkt('l1', 'poison', 1400, 800, { arrivalFx: 'fail' })],
          ['poison']
        ),
        unlocksObjectiveIdx: 2,
      },
      {
        shortTitle: 'Error budget',
        badge: 'CONCEPT',
        title: 'Turn 99.9% into a concrete 30-day error budget',
        body: [
          'In 30 days (43,200 minutes), a **99.9% SLO** allows **43.2 minutes** of full unavailability — or at 100k req/day (3,000,000 req/month), exactly **3,000 failed requests**.',
        ],
        metrics: [
          chip('time', 'TIME BUDGET', '43.2 min / 30d', 'neutral'),
          chip('reqs', 'REQUEST BUDGET', '3,000 fails / 3M', 'good', true),
        ],
        scene: scene(
          [
            ent('pool', '3,000,000 Monthly Reqs', -1.3, 0, 'blue', 'db'),
            ent('bud', 'Error Budget (3,000)', 1.0, 0, 'green', 'verifier', {
              pill: { text: '0.1% allowed', tone: 'good' },
            }),
          ],
          [link('l1', 'pool', 'bud', 'beat')],
          [pkt('l1', 'audit', 1500, 800, { arrivalFx: 'ok' })],
          ['audit']
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: 'Burn rate',
        badge: 'TECHNIQUE',
        title: 'Alert on burn rate, not raw error spikes',
        body: [
          '`Burn rate = observed error rate / allowed error rate`. At burn rate 1×, the budget lasts 30 days. At **10×** (1% failure rate), the entire monthly budget disappears in **3 days**! Page an engineer on fast short-window burn; file a ticket on slow long-window burn.',
        ],
        metrics: [
          chip('br1', 'BURN 1× (0.1%)', 'Lasts 30 days', 'good'),
          chip('br10', 'BURN 10× (1.0%)', 'Gone in 3 days! PAGE', 'bad', true),
        ],
        scene: scene(
          [
            ent('sli', '1.0% Error Stream', -1.4, 0, 'red', 'block', { status: 'warn' }),
            ent('al', 'Burn-Rate Alert (10×)', 1.0, 0, 'red', 'verifier', {
              pill: { text: 'PAGE ON-CALL!', tone: 'bad' },
            }),
          ],
          [link('l1', 'sli', 'al', 'cut')],
          [pkt('l1', 'poison', 1100, 700, { arrivalFx: 'fail' })],
          ['poison']
        ),
      },
      {
        shortTitle: 'Partial deg',
        badge: 'INSIGHT',
        title: 'Expect latency burn before availability burn',
        body: [
          'Provider incidents typically show up first as throttling and slower TPOT rather than hard HTTP 5xx outages — so **latency SLOs burn before availability SLOs**. Keep quality regressions in offline/canary evals rather than mixing them into availability budgets.',
        ],
        metrics: [
          chip('lat', 'LATENCY SLO', 'Burns first', 'warn'),
          chip('qual', 'QUALITY REG', 'Separate canary gate', 'good'),
        ],
        scene: scene(
          [
            ent('prov', 'Slow Provider', -1.4, 0, 'purple', 'llm'),
            ent('lat', 'Latency Burn Alert', 1.0, -0.6, 'orange', 'verifier'),
            ent('can', 'Quality Canary Eval', 1.0, 0.7, 'green', 'verifier'),
          ],
          [
            link('l1', 'prov', 'lat', 'dashed'),
            link('l2', 'prov', 'can', 'beat'),
          ],
          [pkt('l1', 'slow', 1500, 1000)],
          ['slow']
        ),
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'Observability & SLO takeaways',
        body: [
          'Correlate spans with model/prompt versions, redact sensitive payloads, count user-visible failures in your error budget, and page on fast burn rate.',
        ],
        metrics: [
          chip('o1', 'TRACES', 'Versioned & redacted', 'good'),
          chip('o2', 'ALERTS', 'Burn-rate driven', 'good'),
        ],
        scene: scene(
          [
            ent('app', 'Instrumented App', -1.4, 0, 'green', 'block'),
            ent('obs', 'Traces + Burn Alerts', 1.0, 0, 'orange', 'verifier'),
          ],
          [link('l1', 'app', 'obs', 'beat')],
          [pkt('l1', 'audit', 1400, 800, { arrivalFx: 'ok' })],
          ['audit']
        ),
      },
    ],
  },

  {
    id: 'testing-evaluator-hierarchy',
    moduleId: 'mod06',
    order: 19,
    title: 'Testing Pyramid & Evaluator Hierarchy',
    subtitle: 'Traditional tests for deterministic code, 10 uncollapsed eval dimensions, and calibrating LLM-as-judge.',
    sourceChapters: 'Ch. 13.1–13.2, 13.4–13.6',
    durationMin: 11,
    difficulty: 'Intermediate',
    objectives: [
      'Separate deterministic unit/integration tests from statistical model evaluations',
      'Track 10 evaluation dimensions without collapsing safety into a single average score',
      'Apply the Evaluator Hierarchy (Deterministic Oracle → Grounded Rubric → Human Calibration)',
    ],
    concepts: [
      { term: 'Testing pyramid', step: 1 },
      { term: '10 evaluation dimensions', step: 3 },
      { term: 'Evaluator hierarchy', step: 5 },
      { term: 'LLM-as-judge biases & kappa', step: 6 },
    ],
    steps: [
      {
        shortTitle: 'Keep unit tests',
        badge: 'CONCEPT',
        title: 'Do not use an LLM to test deterministic code',
        body: [
          'Test routing branches, token budget math, JSON schema parsers, authZ rules, caching keys, retries, and business invariants with fast deterministic unit & integration tests — reserve LLM evals for semantic behavior.',
        ],
        metrics: [
          chip('unit', 'PURE CODE', 'Unit + Integration', 'good'),
          chip('eval', 'SEMANTIC', 'Dataset Evals', 'good'),
        ],
        scene: scene(
          [
            ent('u', 'Unit Tests (Invariants)', -1.6, -0.7, 'green', 'verifier'),
            ent('i', 'Integration & Fault Inj', -1.6, 0.7, 'blue', 'verifier'),
            ent('e', 'Offline Model Evals', 0.4, 0, 'orange', 'verifier'),
            ent('c', 'Canary + Monitoring', 2.0, 0, 'green', 'shield'),
          ],
          [
            link('l1', 'u', 'e'),
            link('l2', 'i', 'e'),
            link('l3', 'e', 'c', 'beat'),
          ],
          [
            pkt('l1', 'back', 1500, 700),
            pkt('l3', 'audit', 1500, 700, { delayMs: 400, arrivalFx: 'ok' }),
          ],
          ['back', 'audit']
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: 'Structured fixtures',
        badge: 'TECHNIQUE',
        title: 'Define expected invariants, not one exact prose string',
        body: [
          'An eval case specifies a deterministic fixture (`invoice_amount_minor: 7500`, `settled_payment_count: 2`), `required_tool`, `must_state`, `must_not_claim` (`"refund completed"`), and `allowed_side_effects: []` — allowing valid phrasing variation while catching hallucinations and unauthorized writes.',
        ],
        metrics: [
          chip('fix', 'EVAL FIXTURE', 'State + Must-Not-Claim', 'good'),
        ],
        scene: scene(
          [
            ent('case', 'Fixture Case #001', -1.4, 0, 'blue', 'db'),
            ent('check', 'Contract Assertions', 1.0, 0, 'orange', 'verifier', {
              pill: { text: '0 unauthorized writes', tone: 'good' },
            }),
          ],
          [link('l1', 'case', 'check', 'beat')],
          [pkt('l1', 'audit', 1400, 800, { arrivalFx: 'ok' })],
          ['audit']
        ),
      },
      {
        shortTitle: '10 dimensions',
        badge: 'INSIGHT',
        title: 'Never collapse safety and quality into one score',
        body: [
          'Measure 10 dimensions separately: **Task success**, **Factual accuracy**, **Grounding**, **Citation quality**, **Tool selection**, **Argument accuracy**, **Action safety**, **Abstention**, **Robustness**, and **Efficiency**.',
          'A 95% fluency score cannot compensate for 2% unauthorized writes — slice metrics by intent, language, and tenant class.',
        ],
        metrics: [
          chip('dims', 'DIMENSIONS', '10 separate gates', 'good'),
          chip('slice', 'SLICING', 'By intent & language', 'good'),
        ],
        scene: scene(
          [
            ent('qual', 'Quality & Grounding', -1.3, -0.7, 'orange', 'verifier'),
            ent('safe', 'Action Safety Gate', -1.3, 0.7, 'green', 'shield', {
              pill: { text: 'non-negotiable', tone: 'good' },
            }),
            ent('rel', 'Release Gate', 1.1, 0, 'green', 'block'),
          ],
          [
            link('l1', 'qual', 'rel'),
            link('l2', 'safe', 'rel', 'beat'),
          ],
          [pkt('l2', 'back', 1400, 800, { arrivalFx: 'ok' })],
          ['back']
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: 'Eval hierarchy',
        badge: 'CONCEPT',
        title: 'Prefer deterministic oracles before LLM judges',
        body: [
          'Follow the **Evaluator Hierarchy**: (1) **Deterministic oracle exists?** → run rules, unit tests, compiler, or DB assertions. (2) **Reference evidence exists?** → evidence-grounded rubric / judge. (3) **Neither?** → expert human assessment.',
        ],
        metrics: [
          chip('h1', 'TIER 1', 'Code / Test Oracle', 'good'),
          chip('h2', 'TIER 2', 'Grounded Rubric', 'neutral'),
          chip('h3', 'TIER 3', 'Human Expert', 'warn'),
        ],
        scene: scene(
          [
            ent('res', 'Candidate Output', -2.2, 0, 'purple', 'llm'),
            ent('ora', '1. Deterministic Oracle', -0.2, -0.9, 'green', 'verifier'),
            ent('rub', '2. Grounded Rubric', -0.2, 0.1, 'orange', 'verifier'),
            ent('hum', '3. Human Calibration', -0.2, 1.1, 'orange', 'human'),
            ent('pass', 'Pass/Fail w/ Evidence', 1.8, 0, 'blue', 'db'),
          ],
          [
            link('l1', 'res', 'ora', 'beat'),
            link('l2', 'res', 'rub', 'dashed'),
            link('l3', 'res', 'hum', 'dashed'),
            link('l4', 'ora', 'pass', 'beat'),
            link('l5', 'rub', 'pass'),
            link('l6', 'hum', 'pass'),
          ],
          [
            pkt('l1', 'audit', 1600, 700),
            pkt('l4', 'back', 1600, 700, { delayMs: 400, arrivalFx: 'ok' }),
          ],
          ['audit', 'back']
        ),
        unlocksObjectiveIdx: 2,
      },
      {
        shortTitle: 'Judge biases',
        badge: 'PROBLEM',
        title: 'LLM-as-judge carries systematic biases',
        body: [
          'LLM judges exhibit **position bias** (favoring first/second option), **verbosity bias** (preferring longer answers), and **self-enhancement bias** (preferring their own model family), even when top judges reach >80% agreement on benchmarks (Zheng et al., 2023).',
        ],
        callout: {
          kind: 'WATCH OUT',
          citation: 'Zheng et al., 2023',
          text: 'Use explicit rubrics, randomized A/B order (blind), and calibrate against humans using chance-corrected Cohen’s kappa (κ), not raw percent agreement.',
        },
        metrics: [
          chip('kappa', 'AGREEMENT', "Cohen's κ vs human", 'good'),
        ],
        scene: scene(
          [
            ent('j', 'LLM Judge', -1.2, 0, 'purple', 'llm', {
              pill: { text: 'position & length bias', tone: 'warn' },
            }),
            ent('h', 'Human Calibrator', 1.0, 0, 'orange', 'human', {
              pill: { text: 'checks Cohen κ', tone: 'good' },
            }),
          ],
          [link('l1', 'j', 'h', 'dashed')],
          [pkt('l1', 'audit', 1500, 800, { arrivalFx: 'ok' })],
          ['audit']
        ),
      },
      {
        shortTitle: 'Holdout & gates',
        badge: 'SOLUTION',
        title: 'Keep a holdout set and version every artifact',
        body: [
          'If you tune prompts against every visible eval case, you overfit. Keep a private holdout split, version `(model, prompt, tool_schemas, retrieval_index, policy)`, and require quality + safety + latency + cost gates before canary rollout.',
        ],
        metrics: [
          chip('hold', 'HOLDOUT SET', 'Unseen before ship', 'good'),
          chip('can', 'CANARY', 'With rollback path', 'good'),
        ],
        scene: scene(
          [
            ent('dev', 'Dev Eval Set', -1.6, -0.7, 'blue', 'db'),
            ent('hold', 'Holdout Set', -1.6, 0.7, 'green', 'db'),
            ent('gate', 'Canary & Rollback Gate', 1.0, 0, 'green', 'shield'),
          ],
          [
            link('l1', 'dev', 'gate'),
            link('l2', 'hold', 'gate', 'beat'),
          ],
          [pkt('l2', 'back', 1400, 800, { arrivalFx: 'ok' })],
          ['back']
        ),
      },
      {
        shortTitle: 'Regression loop',
        badge: 'TECHNIQUE',
        title: 'Turn production failures into regression cases',
        body: [
          'Every resolved production bug should become a permanent de-identified fixture in your offline eval suite so the same failure mode never ships twice.',
        ],
        metrics: [
          chip('loop', 'FEEDBACK', 'Prod fail → Eval case', 'good'),
        ],
        scene: scene(
          [
            ent('prod', 'Prod Incident', -1.2, 0, 'red', 'block'),
            ent('reg', 'Regression Suite', 1.0, 0, 'orange', 'verifier'),
          ],
          [link('l1', 'prod', 'reg', 'beat')],
          [pkt('l1', 'audit', 1400, 800, { arrivalFx: 'ok' })],
          ['audit']
        ),
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'Evaluation hierarchy summary',
        body: [
          'Unit test pure code, keep 10 uncollapsed dimensions, prefer deterministic oracles over LLM judges, calibrate judges with Cohen’s κ, and gate releases on a holdout set.',
        ],
        metrics: [
          chip('r1', 'ORACLES', 'Code first', 'good'),
          chip('r2', 'GATES', 'Quality+Safety+Cost', 'good'),
        ],
        scene: scene(
          [
            ent('ora', 'Oracles + Rubrics', -1.2, 0, 'orange', 'verifier'),
            ent('rel', 'Canary Release', 1.0, 0, 'green', 'shield'),
          ],
          [link('l1', 'ora', 'rel', 'beat')],
          [pkt('l1', 'back', 1400, 800, { arrivalFx: 'ok' })],
          ['back']
        ),
      },
    ],
  },

  {
    id: 'statistical-evals-sample-size',
    moduleId: 'mod06',
    order: 20,
    title: 'Statistical Evals & Paired Comparisons',
    subtitle: 'Confidence intervals (Wilson vs normal), sizing evaluation sets, paired McNemar tests, and the Rule of 3.',
    sourceChapters: 'Ch. 13.3, 13.7',
    durationMin: 11,
    difficulty: 'Advanced',
    objectives: [
      'Report uncertainty intervals (Wilson / clustered SE) with every observed evaluation rate',
      'Size an evaluation set for a target margin of error using $n = 1.96^2 p(1-p) / E^2$',
      'Compare two system versions on shared cases using McNemar’s paired test',
      'Bound rare severe failures using the Rule of 3 ($p \\approx 3/n$)',
    ],
    concepts: [
      { term: 'Wilson interval & clustered SE', step: 1 },
      { term: 'Eval sample-size formula', step: 3 },
      { term: "McNemar's paired test", step: 5 },
      { term: 'Rule of 3 (3/n)', step: 7 },
    ],
    steps: [
      {
        shortTitle: 'Error bars',
        badge: 'CONCEPT',
        title: 'An eval score without an interval hides uncertainty',
        body: [
          'For $n$ independent cases with observed pass rate $\\widehat{p}$, standard error is $SE(\\widehat{p})\\approx\\sqrt{\\widehat{p}(1-\\widehat{p})/n}$. Passing 180 of 200 cases gives `90%` — with a 95% Wilson interval of **85.1% to 93.4%** (Wilson, 1927).',
          'For fewer than a few hundred cases, normal intervals understate uncertainty (Bowyer et al., 2025); if multiple questions share one document or runs repeat, compute **clustered standard errors** (Miller, 2024).',
        ],
        metrics: [
          chip('obs', '180 / 200 PASS', '90.0%', 'neutral'),
          chip('ci', '95% WILSON CI', '85.1% – 93.4%', 'warn', true),
        ],
        scene: scene(
          [
            ent('cases', '200 Eval Cases', -1.8, 0, 'blue', 'db'),
            ent('stat', 'Wilson + Cluster SE', 0, 0, 'orange', 'verifier', {
              pill: { text: '±4.2 pts!', tone: 'warn' },
            }),
          ],
          [link('l1', 'cases', 'stat')],
          [pkt('l1', 'audit', 1500, 800, { arrivalFx: 'ok' })],
          ['audit'],
          [{ id: 'ev1', chart: 'eval-uncertainty', title: 'Margin of Error vs Cases (n)', position: 'top-right', params: { mode: 'sample-size' } }]
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: 'Multi-run stochastic',
        badge: 'INSIGHT',
        title: 'Pass@1 vs Pass@k are different questions',
        body: [
          'If each independent attempt passes with probability $p$, passing at least once in $k$ attempts is $1-(1-p)^k$ — though real retries are correlated and may repeat the same systematic mistake.',
        ],
        metrics: [
          chip('p1', 'PASS@1', 'Reliability per try', 'good'),
          chip('pk', 'PASS@K', 'Upper-bound capability', 'neutral'),
        ],
        scene: scene(
          [
            ent('r1', 'Run 1..k', -1.2, 0, 'purple', 'llm'),
            ent('agg', 'Mean vs At-Least-1', 1.0, 0, 'orange', 'verifier'),
          ],
          [link('l1', 'r1', 'agg', 'dashed')],
          [pkt('l1', 'token', 1400, 800, { count: 2 })],
          ['token']
        ),
      },
      {
        shortTitle: 'How many cases?',
        badge: 'TECHNIQUE',
        title: 'Halving the margin of error takes 4× as many cases',
        body: [
          'From $E = 1.96\\sqrt{p(1-p)/n}$, solving for $n$ gives: $$n=\\frac{1.96^2\\,p(1-p)}{E^2}$$',
          'At $p=0.90$: `±5 pts` needs **139** cases; `±3 pts` needs **385**; `±2 pts` needs **865**; `±1 pt` needs **3,458**! A 200-case eval cannot reliably separate two systems 3 points apart.',
        ],
        metrics: [
          chip('e5', '±5 PTS (p=0.9)', '139 cases', 'neutral'),
          chip('e2', '±2 PTS (p=0.9)', '865 cases', 'good', true),
          chip('e1', '±1 PT (p=0.9)', '3,458 cases', 'warn'),
        ],
        scene: scene(
          [
            ent('dec', 'Smallest Meaningful Δ', -1.8, 0, 'green', 'block'),
            ent('n', 'Required n = 865', 0, 0, 'orange', 'verifier', {
              pill: { text: '4× cases per ½ E', tone: 'good' },
            }),
          ],
          [link('l1', 'dec', 'n', 'beat')],
          [pkt('l1', 'audit', 1500, 800, { arrivalFx: 'ok' })],
          ['audit'],
          [{ id: 'ev2', chart: 'eval-uncertainty', title: '865 Cases for ±2 pts @ 90%', position: 'top-right', params: { mode: 'sample-size' } }]
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: 'Slice limits',
        badge: 'PROBLEM',
        title: 'Subpopulation slices are limited by slice size, not total $n$',
        body: [
          'Even if your overall eval set has 2,000 cases, a language or billing slice with only 50 cases at 50% accuracy still carries a **±14 point** margin of error!',
        ],
        metrics: [
          chip('slice', 'SLICE n=50', '±14 pts error!', 'bad', true),
        ],
        scene: scene(
          [
            ent('tot', 'Total Set (n=2,000)', -1.4, 0, 'blue', 'db'),
            ent('sl', 'Arabic Slice (n=50)', 1.0, 0, 'red', 'verifier', {
              status: 'warn',
              pill: { text: '±14 pts wide!', tone: 'bad' },
            }),
          ],
          [link('l1', 'tot', 'sl', 'dashed')],
          [pkt('l1', 'slow', 1500, 900, { arrivalFx: 'fail' })],
          ['slow']
        ),
      },
      {
        shortTitle: 'Paired McNemar',
        badge: 'SOLUTION',
        title: 'Compare candidate vs baseline on the SAME cases',
        body: [
          'Instead of treating two eval runs as independent, pair them case-by-case and count only **discordant cases**: $b$ (candidate passes, baseline fails) and $c$ (opposite). **McNemar’s test** (McNemar, 1947): $$\\chi^2=\\frac{(b-c)^2}{b+c}$$',
          'Pairing removes shared per-case difficulty variance, letting you detect smaller differences with fewer cases: $\\delta_{min}\\approx 2.8\\sqrt{\\pi_d/n}$.',
        ],
        metrics: [
          chip('mcn', 'MCNEMAR χ²', '(b-c)² / (b+c)', 'good', true),
          chip('pow', 'SENSITIVITY', 'Much higher power', 'good'),
        ],
        scene: scene(
          [
            ent('base', 'Baseline A', -1.8, -0.6, 'blue', 'llm'),
            ent('cand', 'Candidate B', -1.8, 0.7, 'purple', 'llm'),
            ent('mcn', 'Paired McNemar', 0.1, 0, 'green', 'verifier', {
              pill: { text: 'discordant b vs c', tone: 'good' },
            }),
          ],
          [
            link('l1', 'base', 'mcn'),
            link('l2', 'cand', 'mcn', 'beat'),
          ],
          [pkt('l2', 'audit', 1500, 800, { arrivalFx: 'ok' })],
          ['audit'],
          [{ id: 'ev3', chart: 'eval-uncertainty', title: 'Paired vs Independent CI', position: 'top-right', params: { mode: 'paired' } }]
        ),
        unlocksObjectiveIdx: 2,
      },
      {
        shortTitle: 'Rule of 3',
        badge: 'INSIGHT',
        title: 'Zero failures in 300 cases still allows a 1% bug rate',
        body: [
          'If 0 failures appear in $n$ independent tests, the 95% upper bound on the failure rate is roughly **$3/n$** (since $(1-p)^n = 0.05 \\implies p \\approx 3/n$).',
          'Three hundred clean runs only bound failure rate at **1%**. For safety invariants like unauthorized writes, **enforce them deterministically in code** and test with adversarial cases instead of relying on random sampling.',
        ],
        callout: {
          kind: 'DESIGN RULE',
          text: '0/300 failures proves ≤ 1% failure rate — never treat "no bugs observed in 100 tests" as a safety proof.',
        },
        metrics: [
          chip('r3', '0 / 300 FAILURES', '95% bound ≤ 1.0%', 'warn', true),
        ],
        scene: scene(
          [
            ent('test', '300 Clean Tests', -1.3, 0, 'blue', 'verifier'),
            ent('code', 'Code Safety Invariant', 1.1, 0, 'green', 'shield', {
              pill: { text: 'enforced, not sampled', tone: 'good' },
            }),
          ],
          [link('l1', 'test', 'code', 'beat')],
          [pkt('l1', 'back', 1400, 800, { arrivalFx: 'ok' })],
          ['back']
        ),
        unlocksObjectiveIdx: 3,
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'Statistical evaluation summary',
        body: [
          'Attach Wilson or clustered CIs, size $n$ from the smallest decision-changing delta, compare candidates with paired McNemar tests, and enforce critical safety rules in code rather than sampling.',
        ],
        metrics: [
          chip('s1', 'INTERVALS', 'Wilson + Cluster', 'good'),
          chip('s2', 'PAIRED', 'McNemar on shared set', 'good'),
        ],
        scene: scene(
          [
            ent('set', 'Shared Eval Set', -1.4, 0, 'blue', 'db'),
            ent('stat', 'Paired CIs + Gates', 1.0, 0, 'orange', 'verifier'),
          ],
          [link('l1', 'set', 'stat', 'beat')],
          [pkt('l1', 'audit', 1400, 800, { arrivalFx: 'ok' })],
          ['audit']
        ),
      },
    ],
  },
];
