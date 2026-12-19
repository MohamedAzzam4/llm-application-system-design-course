import type { Lesson } from '../../engine/types';
import { chip, ent, link, pkt, scene } from './helpers';

export const MOD02_LESSONS: Lesson[] = [
  {
    id: 'latency-reasoning',
    moduleId: 'mod02',
    order: 4,
    title: 'User-Perceived Latency & Reasoning',
    subtitle: 'TTFT, TPOT, measurement boundaries — and why hidden reasoning tokens shift first visible output by seconds.',
    sourceChapters: 'Ch. 3.1–3.2',
    durationMin: 11,
    difficulty: 'Beginner',
    objectives: [
      'Measure TTFT, TPOT, ITL, and Time to First Visible Content at explicit boundaries',
      'Decompose end-to-end latency using $T_{e2e} \\approx T_{ingress} + T_{retrieval} + T_{model,first} + (N_{out}-1)\\,TPOT + T_{post}$',
      'Model how hidden reasoning tokens ($N_{reason}$) delay first visible content',
    ],
    concepts: [
      { term: 'TTFT & TPOT', step: 1 },
      { term: 'Measurement boundary', step: 3 },
      { term: 'Hidden reasoning latency', step: 6 },
    ],
    steps: [
      {
        shortTitle: 'Key metrics',
        badge: 'CONCEPT',
        title: 'Two clocks: first token vs per-token decode',
        body: [
          '**Time to First Token (TTFT)** measures request arrival to the first generated token at your measurement boundary. **Time Per Output Token (TPOT)** is the average interval between subsequent tokens.',
          'Users actually care about **Time to First Visible Content** and **End-to-End Latency** — which can diverge sharply from provider TTFT.',
        ],
        metrics: [
          chip('ttft', 'PROVIDER TTFT', '420 ms', 'neutral'),
          chip('tpot', 'TPOT', '20 ms / tok', 'neutral'),
          chip('e2e', 'E2E (120 tok)', '3,150 ms', 'good'),
        ],
        scene: scene(
          [
            ent('user', 'User', -2.4, 0, 'slab', 'device'),
            ent('ing', 'Ingress + Auth', -1.0, 0, 'green', 'shield', { sublabel: '100 ms' }),
            ent('ret', 'Retrieval', 0.4, -0.8, 'blue', 'db', { sublabel: '180 ms' }),
            ent('llm', 'Model (Prefill+Decode)', 0.4, 0.8, 'purple', 'llm', { sublabel: '420 + 2,380 ms' }),
            ent('val', 'Validator', 2.0, 0, 'orange', 'verifier', { sublabel: '70 ms' }),
          ],
          [
            link('l1', 'user', 'ing'),
            link('l2', 'ing', 'ret'),
            link('l3', 'ret', 'llm'),
            link('l4', 'llm', 'val', 'beat'),
            link('l5', 'val', 'user', 'dashed', { waypoints: [[0, -1.6]] }),
          ],
          [
            pkt('l1', 'req', 2200, 700),
            pkt('l2', 'retrieve', 2200, 700, { delayMs: 300 }),
            pkt('l3', 'prefill', 2200, 700, { delayMs: 650 }),
            pkt('l4', 'token', 2200, 900, { delayMs: 1100, count: 3 }),
            pkt('l5', 'back', 2200, 900, { delayMs: 1500, arrivalFx: 'ok' }),
          ],
          ['req', 'retrieve', 'prefill', 'token', 'back']
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: 'Worked example',
        badge: 'TECHNIQUE',
        title: 'Walk through the 3.15s request timeline',
        body: [
          'Suppose Auth = 100 ms, Retrieval = 180 ms, Queue + Prefill + 1st token = 420 ms, remaining 119 tokens × 20 ms = 2,380 ms, and Final validation = 70 ms.',
          'First token arrives at **700 ms**, and full completion takes **3,150 ms**. Notice decode takes 75% of the entire request!',
        ],
        metrics: [
          chip('first', 'FIRST VISIBLE', '0.70 s', 'good', true),
          chip('e2e', 'END-TO-END', '3.15 s', 'good'),
          chip('dom', 'DOMINANT STAGE', 'Decode (75%)', 'warn'),
        ],
        scene: scene(
          [
            ent('ing', 'Ingress 100ms', -2.0, 0, 'green', 'block'),
            ent('ret', 'Retrieval 180ms', -0.6, 0, 'blue', 'db'),
            ent('llm', 'LLM 2,800ms', 0.8, 0, 'purple', 'llm'),
          ],
          [
            link('l1', 'ing', 'ret'),
            link('l2', 'ret', 'llm', 'beat'),
          ],
          [
            pkt('l1', 'req', 1600, 800),
            pkt('l2', 'token', 1400, 1000, { delayMs: 300, count: 2, arrivalFx: 'ok' }),
          ],
          ['req', 'token'],
          [{ id: 'lat1', chart: 'latency-timeline', title: 'Worked Latency Timeline', position: 'top-right', params: { reasoningTokens: 0 } }]
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: 'Boundaries',
        badge: 'INSIGHT',
        title: 'Watch your measurement boundaries',
        body: [
          'A model vendor dashboard reporting "300 ms TTFT" excludes your network hop, authentication, retrieval query, and any validation buffer.',
          'If you buffer JSON until closing brace `}` to validate syntax, user-perceived first content equals full E2E latency regardless of streaming.',
        ],
        callout: {
          kind: 'GOOD TO KNOW',
          text: 'Always state whether TTFT is measured at the model client or at the user browser.',
        },
        metrics: [
          chip('vnd', 'VENDOR TTFT', '420 ms', 'good'),
          chip('usr', 'USER FIRST BYTE', '700 ms (or 3.15s buffered)', 'warn', true),
        ],
        scene: scene(
          [
            ent('usr', 'Browser', -2.0, 0, 'slab', 'device'),
            ent('app', 'App + Buffer?', -0.2, 0, 'orange', 'verifier', {
              pill: { text: 'validation hold?', tone: 'warn' },
            }),
            ent('llm', 'Provider API', 1.6, 0, 'purple', 'llm', {
              pill: { text: 'vendor TTFT clock', tone: 'neutral' },
            }),
          ],
          [
            link('l1', 'usr', 'app'),
            link('l2', 'app', 'llm', 'beat'),
          ],
          [
            pkt('l1', 'req', 1700, 800),
            pkt('l2', 'token', 1400, 700, { reverse: true, count: 2 }),
          ],
          ['req', 'token']
        ),
      },
      {
        shortTitle: 'Output lever',
        badge: 'TECHNIQUE',
        title: 'Shortening output beats shaving prompts',
        body: [
          'In our worked example, cutting answer length from 120 to 60 tokens saves **1,200 ms** (`60 × 20 ms`). Eliminating the entire retrieval call only saves 180 ms.',
          'Output conciseness is often the single largest latency lever.',
        ],
        whatChanged: [
          { op: '~', text: 'Output length capped 120 → 60 tokens' },
          { op: '~', text: 'End-to-end latency drops 3.15 s → 1.95 s' },
        ],
        metrics: [
          chip('out', 'OUTPUT CAP', '60 tokens', 'good', true),
          chip('e2e', 'END-TO-END', '1.95 s (-38%)', 'good', true),
        ],
        scene: scene(
          [
            ent('prompt', 'Prompt', -1.8, 0, 'green', 'block'),
            ent('llm', 'Concise Model', 0.2, 0, 'purple', 'llm', {
              pill: { text: 'max 60 tokens', tone: 'good' },
            }),
            ent('user', 'User', 2.0, 0, 'slab', 'device'),
          ],
          [
            link('l1', 'prompt', 'llm'),
            link('l2', 'llm', 'user', 'beat'),
          ],
          [
            pkt('l1', 'prefill', 1400, 700),
            pkt('l2', 'token', 1400, 700, { delayMs: 300, arrivalFx: 'ok' }),
          ],
          ['prefill', 'token']
        ),
      },
      {
        shortTitle: 'Hidden reasoning',
        badge: 'PROBLEM',
        title: 'Hidden reasoning tokens delay the first visible word',
        body: [
          'Reasoning models emit $N_{reason}$ internal thought tokens before writing the answer. They are decoded sequentially at TPOT just like visible tokens: $$\\begin{aligned}T_{first\\ visible}\\approx\\ &T_{ingress}+T_{retrieval}\\\\ &+T_{model,first}+N_{reason}\\,TPOT\\end{aligned}$$',
          'Adding **300 hidden reasoning tokens** at 20 ms/token adds **6.0 seconds** before the user sees a single character!',
        ],
        whatChanged: [
          { op: '+', text: '300 hidden reasoning tokens precede visible answer' },
          { op: '~', text: 'First visible token jumps 0.70 s → 6.70 s' },
          { op: '~', text: 'End-to-end rises 3.15 s → 9.15 s' },
        ],
        metrics: [
          chip('first', 'FIRST VISIBLE', '6.70 s!', 'bad', true),
          chip('e2e', 'END-TO-END', '9.15 s', 'bad', true),
          chip('nreas', 'HIDDEN REASONING', '300 tok', 'warn', true),
        ],
        scene: scene(
          [
            ent('ing', 'Ingress+Ret', -2.0, 0, 'blue', 'block'),
            ent('llm', 'Reasoning Model', -0.2, 0, 'purple', 'llm', {
              pill: { text: 'thinking 6.0s...', tone: 'bad' },
            }),
          ],
          [link('l1', 'ing', 'llm')],
          [pkt('l1', 'reason', 1300, 1200, { count: 3 })],
          ['reason'],
          [{ id: 'lat2', chart: 'latency-timeline', title: '300 Hidden Reasoning Tokens', position: 'top-right', params: { reasoningTokens: 300 } }]
        ),
        unlocksObjectiveIdx: 2,
      },
      {
        shortTitle: 'Progress UX',
        badge: 'SOLUTION',
        title: 'Streaming alone will not hide reasoning wait',
        body: [
          'During hidden reasoning, SSE stays silent unless the UI displays progress events, step indicators, or a reasoning summary.',
          'Budget `reasoning_effort` explicitly per route: use non-reasoning fast models for classification/FAQ and reserve heavy reasoning for complex diagnostics.',
        ],
        metrics: [
          chip('ux', 'SSE EVENTS', 'Progress + Summary', 'good', true),
          chip('budget', 'REASONING CAP', 'Route-scoped', 'good', true),
        ],
        scene: scene(
          [
            ent('router', 'Intent Router', -1.8, 0, 'green', 'block'),
            ent('fast', 'Fast Model (N_reason=0)', 0.2, -0.8, 'purple', 'llm', {
              pill: { text: '0.70s first tok', tone: 'good' },
            }),
            ent('deep', 'Reasoning Model', 0.2, 0.8, 'purple', 'llm', {
              pill: { text: 'SSE progress', tone: 'warn' },
            }),
          ],
          [
            link('l1', 'router', 'fast', 'beat'),
            link('l2', 'router', 'deep', 'dashed'),
          ],
          [
            pkt('l1', 'token', 1400, 700, { arrivalFx: 'ok' }),
            pkt('l2', 'reason', 2000, 1300),
          ],
          ['token', 'reason']
        ),
      },
      {
        shortTitle: 'Variance',
        badge: 'INSIGHT',
        title: '$N_{reason}$ widens the latency tail',
        body: [
          'Because reasoning depth varies dynamically by prompt difficulty, $N_{reason}$ shifts not only the mean but also the **spread** ($c_s$) of service times — amplifying queueing delays downstream.',
        ],
        metrics: [
          chip('spread', 'SERVICE VAR', 'High c_s', 'warn'),
          chip('p95', 'P95 IMPACT', 'Disproportionate', 'warn'),
        ],
        scene: scene(
          [
            ent('easy', 'Easy Prompt (50 tok)', -1.4, -0.6, 'green', 'device'),
            ent('hard', 'Hard Prompt (800 tok)', -1.4, 0.7, 'orange', 'device'),
            ent('llm', 'Shared Serving Pool', 0.8, 0, 'purple', 'llm'),
          ],
          [
            link('l1', 'easy', 'llm'),
            link('l2', 'hard', 'llm', 'dashed'),
          ],
          [
            pkt('l1', 'token', 1600, 800),
            pkt('l2', 'slow', 1600, 1500, { count: 2 }),
          ],
          ['token', 'slow']
        ),
      },
      {
        shortTitle: 'Workflow sum',
        badge: 'CONCEPT',
        title: 'Multi-step workflows add sequential stages',
        body: [
          'For multi-call chains, sum sequential stage latencies and approximate parallel independent branches by `max(branch_1, ..., branch_k)` plus coordination overhead.',
        ],
        metrics: [
          chip('seq', 'SEQUENTIAL', 'Sum of stages', 'neutral'),
          chip('par', 'PARALLEL', 'Max + merge', 'good'),
        ],
        scene: scene(
          [
            ent('s1', 'Branch A (400ms)', -0.6, -0.7, 'blue', 'db'),
            ent('s2', 'Branch B (700ms)', -0.6, 0.7, 'blue', 'db'),
            ent('join', 'Join (max=700ms)', 1.2, 0, 'green', 'block'),
          ],
          [
            link('l1', 's1', 'join', 'beat'),
            link('l2', 's2', 'join', 'beat'),
          ],
          [
            pkt('l1', 'retrieve', 1600, 700, { arrivalFx: 'ok' }),
            pkt('l2', 'retrieve', 1600, 1100, { arrivalFx: 'ok' }),
          ],
          ['retrieve']
        ),
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'Latency budgeting rules',
        body: [
          'State exact measurement boundaries, include $N_{reason}$ in both latency and billing formulas, and cap output tokens before prematurely optimizing micro-hops.',
        ],
        metrics: [
          chip('k1', 'TTFT', 'Ingress+Ret+Prefill', 'good'),
          chip('k2', 'DECODE', '(N_out+N_reason)×TPOT', 'good'),
        ],
        scene: scene(
          [
            ent('user', 'User', -1.8, 0, 'slab', 'device'),
            ent('app', 'Bounded App', 0, 0, 'green', 'block'),
            ent('llm', 'Model', 1.8, 0, 'purple', 'llm'),
          ],
          [
            link('l1', 'user', 'app'),
            link('l2', 'app', 'llm', 'beat'),
          ],
          [
            pkt('l1', 'req', 1500, 800),
            pkt('l2', 'token', 1500, 800, { reverse: true, delayMs: 400, arrivalFx: 'ok' }),
          ],
          ['req', 'token']
        ),
      },
    ],
  },

  {
    id: 'token-economics-bounds',
    moduleId: 'mod02',
    order: 5,
    title: 'Token Economics & Bounded Paths',
    subtitle: 'Pricing input, output, and reasoning tokens — and enforcing hard per-request budgets in code.',
    sourceChapters: 'Ch. 3.3, 3.5–3.6',
    durationMin: 10,
    difficulty: 'Beginner',
    objectives: [
      'Compute call and request costs including hidden reasoning tokens and retries',
      'Design budget reservation and reconciliation around every expensive path',
      'Avoid the 6 classic LLM capacity and cost estimation mistakes',
    ],
    concepts: [
      { term: 'Reasoning token billing', step: 2 },
      { term: 'Cost per accepted task', step: 3 },
      { term: 'Reserve & reconcile budget', step: 5 },
    ],
    steps: [
      {
        shortTitle: 'Call cost formula',
        badge: 'CONCEPT',
        title: 'Pricing a single model call',
        body: [
          'With input price $p_{in}$ and output price $p_{out}$ per million tokens: $$C_{call}=\\frac{N_{in}p_{in}+(N_{out}+N_{reason})\\,p_{out}}{10^6}$$',
          'At illustrative prices of \\$2/1M input and \\$8/1M output, 3,000 input + 500 output tokens costs **\\$0.010** per call — or **\\$10,000** per million requests.',
        ],
        metrics: [
          chip('pin', 'INPUT ($2/1M)', '3,000 tok', 'neutral'),
          chip('pout', 'OUTPUT ($8/1M)', '500 tok', 'neutral'),
          chip('call', 'CALL COST', '$0.0100', 'good'),
        ],
        scene: scene(
          [
            ent('in', 'Prompt (3k tok)', -1.8, 0, 'blue', 'block'),
            ent('llm', 'Model Call', 0.0, 0, 'purple', 'llm', {
              pill: { text: '$0.010 / call', tone: 'good' },
            }),
          ],
          [link('l1', 'in', 'llm')],
          [pkt('l1', 'prefill', 1500, 900)],
          ['prefill'],
          [{ id: 'cost1', chart: 'cost-scenarios', title: 'Cost per 1,000 Requests ($)', position: 'top-right', params: {} }]
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: 'Reasoning bill',
        badge: 'INSIGHT',
        title: 'Hidden reasoning tokens are billed at the output rate',
        body: [
          'Providers typically bill $N_{reason}$ at $p_{out}$ (OpenRouter, n.d.). Because output tokens often cost 4× more than input tokens, adding 500 hidden reasoning tokens to our 500-token answer jumps cost from **\\$0.010 to \\$0.014 (+40%)** even though the visible reply is identical!',
        ],
        whatChanged: [
          { op: '+', text: '500 hidden reasoning tokens added at $8/1M output rate' },
          { op: '~', text: 'Call cost rises $0.010 → $0.014 (+40%)' },
        ],
        metrics: [
          chip('vis', 'VISIBLE OUT', '500 tok', 'neutral'),
          chip('reas', 'REASONING', '+500 tok', 'warn', true),
          chip('cost', 'CALL COST', '$0.014 (+40%)', 'warn', true),
        ],
        scene: scene(
          [
            ent('llm', 'Reasoning Model', -0.4, 0, 'purple', 'llm', {
              pill: { text: '$0.014 / call (+40%)', tone: 'warn' },
            }),
            ent('meter', 'Token Ledger', 1.5, 0, 'orange', 'verifier'),
          ],
          [link('l1', 'llm', 'meter', 'dashed')],
          [
            pkt('l1', 'reason', 1400, 900),
            pkt('l1', 'token', 1400, 900, { delayMs: 450 }),
          ],
          ['reason', 'token'],
          [{ id: 'cost2', chart: 'cost-scenarios', title: 'Reasoning Doubles Output Bill', position: 'top-right', params: {} }]
        ),
      },
      {
        shortTitle: 'Request total',
        badge: 'CONCEPT',
        title: 'Cost per accepted task beats cost per call',
        body: [
          'Full request cost sums all $K$ model calls, retrieval, tools, infra, retries, and human review: $$C_{request}=\\sum_{i=1}^K C_i+C_{retrieval}+C_{tools}+C_{infra}+C_{review}$$',
          'A cheap model that fails 30% of the time and triggers retries or human escalations often costs **more per accepted task** than a stronger model that passes on the first try.',
        ],
        metrics: [
          chip('metric', 'TRUE NORTH', '$/accepted task', 'good'),
          chip('hidden', 'RETRIES + ESCAL', 'Must include', 'warn'),
        ],
        scene: scene(
          [
            ent('m1', 'Model Calls ΣC_i', -1.8, -0.7, 'purple', 'llm'),
            ent('ret', 'Retrieval & Tools', -1.8, 0.7, 'blue', 'db'),
            ent('hum', 'Human Escalation', 0, 0.9, 'orange', 'human'),
            ent('sum', 'Accepted Task Ledger', 1.3, 0, 'green', 'verifier', {
              pill: { text: 'true unit cost', tone: 'good' },
            }),
          ],
          [
            link('l1', 'm1', 'sum'),
            link('l2', 'ret', 'sum'),
            link('l3', 'hum', 'sum', 'dashed'),
          ],
          [
            pkt('l1', 'token', 1600, 900),
            pkt('l2', 'retrieve', 1600, 900, { delayMs: 250 }),
            pkt('l3', 'audit', 1600, 900, { delayMs: 500, arrivalFx: 'ok' }),
          ],
          ['token', 'retrieve', 'audit']
        ),
      },
      {
        shortTitle: 'Unbounded risk',
        badge: 'PROBLEM',
        title: 'Unbounded loops turn bugs into billing incidents',
        body: [
          'Without hard deadlines, output limits, and iteration caps enforced in code, a single stuck agent loop or adversarial prompt can burn thousands of dollars in minutes.',
        ],
        metrics: [
          chip('cap', 'DEADLINE / CAP', 'Missing!', 'bad', true),
          chip('risk', 'RUNAWAY COST', 'Unbounded', 'bad', true),
        ],
        scene: scene(
          [
            ent('loop', 'Unbounded Loop', -0.8, 0, 'red', 'llm', {
              status: 'error',
              pill: { text: 'no budget cap!', tone: 'bad' },
            }),
            ent('tool', 'Tool', 1.2, 0, 'blue', 'db'),
          ],
          [
            link('l1', 'loop', 'tool', 'cut'),
            link('l2', 'tool', 'loop', 'cut', { waypoints: [[0.2, -1.0]] }),
          ],
          [
            pkt('l1', 'poison', 900, 700, { count: 2 }),
            pkt('l2', 'poison', 900, 700, { delayMs: 350, arrivalFx: 'fail' }),
          ],
          ['poison']
        ),
      },
      {
        shortTitle: 'Reserve & reconcile',
        badge: 'SOLUTION',
        title: 'Reserve capacity before work; reconcile afterward',
        body: [
          'Every production request should carry: (1) tenant quota check, (2) pre-call budget **reservation**, (3) deadline + `max_tokens` + iteration bounds, and (4) post-call **reconciliation** of actual token usage.',
          'Keep per-tenant quotas and per-request budgets as independent layers.',
        ],
        callout: {
          kind: 'DESIGN RULE',
          text: 'Bound every expensive path with deadlines, output limits, and token budgets enforced in code.',
        },
        whatChanged: [
          { op: '+', text: 'Tenant quota gate + per-request reservation' },
          { op: '+', text: 'Safe incomplete stop + usage reconciliation' },
        ],
        metrics: [
          chip('quota', 'TENANT QUOTA', 'Enforced', 'good', true),
          chip('res', 'RESERVATION', 'Atomic check', 'good', true),
          chip('rec', 'RECONCILE', 'Actual tokens', 'good'),
        ],
        scene: scene(
          [
            ent('req', 'Request', -2.2, 0, 'slab', 'device'),
            ent('q', 'Tenant Quota', -0.9, 0, 'green', 'shield'),
            ent('res', 'Budget Reserve', 0.5, 0, 'green', 'block'),
            ent('work', 'Bounded Work', 1.9, -0.7, 'purple', 'llm'),
            ent('rec', 'Reconcile Ledger', 1.9, 0.8, 'orange', 'verifier', {
              pill: { text: 'actual usage', tone: 'good' },
            }),
          ],
          [
            link('l1', 'req', 'q'),
            link('l2', 'q', 'res'),
            link('l3', 'res', 'work'),
            link('l4', 'work', 'rec', 'beat'),
          ],
          [
            pkt('l1', 'req', 1700, 700),
            pkt('l2', 'req', 1700, 700, { delayMs: 250 }),
            pkt('l3', 'prefill', 1700, 700, { delayMs: 550 }),
            pkt('l4', 'audit', 1700, 700, { delayMs: 900, arrivalFx: 'ok' }),
          ],
          ['req', 'prefill', 'audit']
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: 'Mistake 1–3',
        badge: 'INSIGHT',
        title: 'Classic estimation traps (Part 1)',
        body: [
          '1. **Quoting req/s without tokens:** two 10 req/s workloads can differ 10× in token volume. 2. **Peak benchmark tok/s ≠ usable capacity:** peak throughput happens at huge batch sizes with terrible latency. 3. **Planning to the mean:** users experience p95/p99 tails.',
        ],
        metrics: [
          chip('t1', 'SIZE BY', 'In + Out tok/s', 'good'),
          chip('t2', 'TARGET', 'p95/p99 @ SLO', 'good'),
        ],
        scene: scene(
          [
            ent('bad', 'Naive Mean RPS', -1.2, 0, 'red', 'block', { status: 'warn' }),
            ent('good', 'Token Rates @ SLO', 1.0, 0, 'green', 'verifier'),
          ],
          [link('l1', 'bad', 'good', 'dashed')],
          [pkt('l1', 'audit', 1500, 900, { arrivalFx: 'ok' })],
          ['audit']
        ),
        unlocksObjectiveIdx: 2,
      },
      {
        shortTitle: 'Mistake 4–6',
        badge: 'INSIGHT',
        title: 'Classic estimation traps (Part 2)',
        body: [
          '4. **Ignoring hidden output:** reasoning tokens and retries are billed. 5. **Assuming 100% cache hits:** prefix caches expire and miss on dynamic prefixes; budget the miss case. 6. **Linear agent cost:** resending history grows input tokens quadratically $O(K^2)$!',
        ],
        metrics: [
          chip('t4', 'CACHE', 'Budget miss case', 'warn'),
          chip('t6', 'AGENT COST', 'Quadratic in K', 'warn'),
        ],
        scene: scene(
          [
            ent('agent', 'K-Step Agent', -1.2, 0, 'purple', 'llm'),
            ent('miss', 'Cache Miss Fallback', 1.0, 0, 'orange', 'db'),
          ],
          [link('l1', 'agent', 'miss', 'dashed')],
          [pkt('l1', 'slow', 1500, 1000)],
          ['slow']
        ),
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'Economics & guardrails summary',
        body: [
          'Track cost per accepted task, include $N_{reason}$, budget for cache misses and quadratic agent growth, and enforce atomic quota + budget reservations in code.',
        ],
        metrics: [
          chip('econ', 'ECONOMICS', 'Bounded & tracked', 'good'),
        ],
        scene: scene(
          [
            ent('guard', 'Quota & Budget Gate', -0.8, 0, 'green', 'shield'),
            ent('llm', 'Inference', 1.0, 0, 'purple', 'llm'),
          ],
          [link('l1', 'guard', 'llm', 'beat')],
          [pkt('l1', 'back', 1400, 800, { arrivalFx: 'ok' })],
          ['back']
        ),
      },
    ],
  },

  {
    id: 'capacity-queueing-tails',
    moduleId: 'mod02',
    order: 6,
    title: 'Capacity, Queueing & Tail Amplification',
    subtitle: 'Little’s Law, Kingman’s utilization knee, separate prefill/decode sizing, and multi-call tail explosion.',
    sourceChapters: 'Ch. 3.4',
    durationMin: 12,
    difficulty: 'Intermediate',
    objectives: [
      'Compute in-flight concurrency ($L = \\lambda W$) and separate prefill/decode token rates',
      'Explain why queue wait explodes nonlinearly above 70–85% utilization using Kingman’s formula',
      'Calculate multi-step tail amplification $1 - (1 - p)^n$ across workflows and agents',
    ],
    concepts: [
      { term: "Little's Law (L = λW)", step: 1 },
      { term: 'Prefill vs decode rates', step: 2 },
      { term: "Kingman's utilization knee", step: 4 },
      { term: 'Tail amplification', step: 7 },
    ],
    steps: [
      {
        shortTitle: "Little's Law",
        badge: 'CONCEPT',
        title: 'Concurrency is arrival rate times completion time',
        body: [
          'For any stable system, **Little’s Law** (Little, 1961) relates average in-flight requests $L$, arrival rate $\\lambda$, and mean time in system $W$: $$L = \\lambda W$$',
          'At $\\lambda = 40$ req/s and $W = 3$ s mean completion time, your system holds **120 concurrent in-flight requests** on average.',
        ],
        metrics: [
          chip('lam', 'ARRIVAL (λ)', '40 req/s', 'neutral'),
          chip('w', 'MEAN TIME (W)', '3.0 s', 'neutral'),
          chip('l', 'IN-FLIGHT (L)', '120 requests', 'good', true),
        ],
        scene: scene(
          [
            ent('users', '40 req/s Stream', -2.0, 0, 'slab', 'crowd'),
            ent('srv', 'Serving Pool', 0.2, 0, 'purple', 'llm', {
              pill: { text: '120 in-flight (L=λW)', tone: 'good' },
            }),
          ],
          [link('l1', 'users', 'srv', 'beat')],
          [pkt('l1', 'req', 1100, 900, { count: 3 })],
          ['req']
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: 'Two token rates',
        badge: 'INSIGHT',
        title: 'Size prefill and decode token rates separately',
        body: [
          'If each of those 40 req/s carries 3,000 input tokens and generates 400 output tokens, the offered load is **120,000 input tokens/s (prefill)** and **16,000 output tokens/s (decode)** — a 7.5× asymmetry!',
          'RAG and agent workloads are heavily input-dominated; sizing on output tokens alone severely understates prefill compute.',
        ],
        whatChanged: [
          { op: '+', text: 'Separate capacity plans for 120k in-tok/s & 16k out-tok/s' },
        ],
        metrics: [
          chip('pre', 'PREFILL LOAD', '120,000 tok/s', 'warn', true),
          chip('dec', 'DECODE LOAD', '16,000 tok/s', 'neutral', true),
        ],
        scene: scene(
          [
            ent('in', '3k In / req', -1.8, -0.7, 'blue', 'block'),
            ent('out', '400 Out / req', -1.8, 0.7, 'purple', 'block'),
            ent('pool', 'Serving Cluster', 0.8, 0, 'purple', 'llm', {
              pill: { text: '7.5× input-heavy', tone: 'warn' },
            }),
          ],
          [
            link('l1', 'in', 'pool'),
            link('l2', 'out', 'pool', 'dashed'),
          ],
          [
            pkt('l1', 'prefill', 1100, 800, { count: 3 }),
            pkt('l2', 'token', 1400, 800),
          ],
          ['prefill', 'token']
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: '70% headroom',
        badge: 'CONCEPT',
        title: 'Little’s Law does not predict queue wait',
        body: [
          "Little's Law is a steady-state identity; it doesn't show how $W$ explodes as load nears capacity. For a single queue, **Kingman’s approximation** (Kingman, 1961) shows: $$W_q\\approx\\frac{\\rho}{1-\\rho}\\cdot\\frac{c_a^2+c_s^2}{2}\\cdot\\tau$$",
          'At $\\rho = 0.70$ (with $c_a=c_s=1$), mean wait is $2.3\\,\\tau$, leaving healthy burst headroom.',
        ],
        metrics: [
          chip('rho', 'UTILIZATION (ρ)', '70%', 'good'),
          chip('wq', 'MEAN WAIT (Wq)', '2.3 τ', 'good'),
        ],
        scene: scene(
          [
            ent('q', 'Request Queue', -1.8, 0, 'green', 'queue', { fillLevel: 0.4 }),
            ent('srv', 'Inference Engine', 0.0, 0, 'purple', 'llm', {
              pill: { text: '70%', tone: 'good', meterPct: 70 },
            }),
          ],
          [link('l1', 'q', 'srv', 'beat')],
          [pkt('l1', 'req', 1300, 800, { arrivalFx: 'ok' })],
          ['req'],
          [{ id: 'k70', chart: 'kingman-queue', title: 'Kingman Wait vs Utilization', position: 'top-right', params: { utilization: 70 } }]
        ),
      },
      {
        shortTitle: '90% knee',
        badge: 'PROBLEM',
        title: 'The last points of utilization cost the most',
        body: [
          'Push utilization from **70% to 90%**: you gain only 29% more throughput, yet mean queue wait **quadruples** from $2.3\\,\\tau$ to $9.0\\,\\tau$ (and $19.0\\,\\tau$ at 95%)!',
          'Worse, LLM output lengths vary dramatically, so service-time variability $c_s$ is high — shifting the hockey-stick knee even further left.',
        ],
        whatChanged: [
          { op: '~', text: 'Utilization pushed 70% → 90% (+29% throughput)' },
          { op: '~', text: 'Queue wait quadruples 2.3τ → 9.0τ' },
        ],
        metrics: [
          chip('rho', 'UTILIZATION (ρ)', '90%', 'bad', true),
          chip('wq', 'MEAN WAIT (Wq)', '9.0 τ (4×)', 'bad', true),
        ],
        scene: scene(
          [
            ent('q', 'Backlogged Queue', -1.8, 0, 'red', 'queue', { fillLevel: 0.92 }),
            ent('srv', 'Saturated Engine', 0.0, 0, 'purple', 'llm', {
              status: 'warn',
              pill: { text: '90%', tone: 'bad', meterPct: 90 },
            }),
          ],
          [link('l1', 'q', 'srv', 'cut')],
          [pkt('l1', 'slow', 900, 1400, { count: 3 })],
          ['slow'],
          [{ id: 'k90', chart: 'kingman-queue', title: 'Knee at 90% Utilization', position: 'top-right', params: { utilization: 90 } }]
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: 'Buy headroom',
        badge: 'SOLUTION',
        title: 'Scale capacity to stay below the knee',
        body: [
          'Real LLM servers use continuous batching and multiple replicas, so per-token speed also degrades as batch size climbs. Measure your actual latency-vs-load curve and pick a target utilization with burst headroom.',
        ],
        whatChanged: [
          { op: '+', text: 'Added replica capacity to pull ρ back to 65%' },
        ],
        metrics: [
          chip('rho', 'TARGET ρ', '65%', 'good', true),
          chip('wq', 'MEAN WAIT', '1.9 τ', 'good', true),
        ],
        scene: scene(
          [
            ent('lb', 'Load Balancer', -2.0, 0, 'green', 'block'),
            ent('s1', 'Replica 1', 0.0, -0.7, 'purple', 'llm', { pill: { text: '65%', tone: 'good', meterPct: 65 } }),
            ent('s2', 'Replica 2', 0.0, 0.7, 'purple', 'llm', { pill: { text: '65%', tone: 'good', meterPct: 65 } }),
          ],
          [
            link('l1', 'lb', 's1', 'beat'),
            link('l2', 'lb', 's2', 'beat'),
          ],
          [
            pkt('l1', 'req', 1300, 800, { arrivalFx: 'ok' }),
            pkt('l2', 'req', 1300, 800, { delayMs: 400, arrivalFx: 'ok' }),
          ],
          ['req'],
          [{ id: 'k65', chart: 'kingman-queue', title: 'Healthy Headroom @ 65%', position: 'top-right', params: { utilization: 65 } }]
        ),
      },
      {
        shortTitle: 'Fan-out tails',
        badge: 'PROBLEM',
        title: 'Multi-step calls amplify tail latency',
        body: [
          'Users feel p95 and p99. If one call exceeds its latency threshold with probability $p=1\\%$, then across $n$ independent calls the chance **at least one** is slow is $1 - (1 - p)^n$ (Dean & Barroso, 2013).',
          'At $p=1\\%$: 5 calls → **4.9%** slow; 10 calls → **9.6%** slow; 100 calls → **63%** slow!',
        ],
        callout: {
          kind: 'WATCH OUT',
          citation: 'Dean & Barroso, 2013',
          text: 'An agent making 10+ model/tool calls hits its per-call p99 latency nearly 10% of the time!',
        },
        metrics: [
          chip('p', 'PER-CALL P99', '1%', 'neutral'),
          chip('n10', '10-STEP AGENT', '9.6% slow!', 'bad', true),
          chip('n100', '100-STEP LOOP', '63% slow!', 'bad', true),
        ],
        scene: scene(
          [
            ent('orch', '10-Step Workflow', -1.8, 0, 'green', 'block'),
            ent('calls', 'Model & Tool Calls', -0.1, 0, 'purple', 'llm', {
              pill: { text: '1-(0.99)^10 = 9.6%', tone: 'bad' },
            }),
          ],
          [link('l1', 'orch', 'calls', 'dashed')],
          [pkt('l1', 'slow', 1100, 1100, { count: 2, arrivalFx: 'fail' })],
          ['slow'],
          [{ id: 'tail1', chart: 'tail-amplification', title: 'Tail Amplification 1-(1-p)^n', position: 'top-right', params: { calls: 10 } }]
        ),
        unlocksObjectiveIdx: 2,
      },
      {
        shortTitle: 'Hedge & reduce',
        badge: 'SOLUTION',
        title: 'Minimize sequential fan-out and target per-call p99.9',
        body: [
          'To keep a 10-call request under a 1% tail target, each individual call must meet its threshold at ~99.9% ($p \\approx 0.1\\%$). Prefer fewer sequential calls, parallelize independent reads, and enforce per-step timeouts.',
        ],
        metrics: [
          chip('target', 'PER-CALL SLO', 'p99.9', 'good', true),
          chip('reqslo', '10-CALL E2E', '~1.0% slow', 'good', true),
        ],
        scene: scene(
          [
            ent('orch', 'Parallel DAG', -1.8, 0, 'green', 'block'),
            ent('t1', 'Parallel Calls', -0.1, 0, 'blue', 'db', {
              pill: { text: 'fewer serial hops', tone: 'good' },
            }),
          ],
          [link('l1', 'orch', 't1', 'beat')],
          [pkt('l1', 'retrieve', 1300, 700, { arrivalFx: 'ok' })],
          ['retrieve'],
          [{ id: 'tail2', chart: 'tail-amplification', title: 'Fewer Calls + Faster Tail', position: 'top-right', params: { calls: 3 } }]
        ),
      },
      {
        shortTitle: 'Hosted vs self',
        badge: 'TECHNIQUE',
        title: 'Hosted vs self-hosted capacity planning',
        body: [
          'Self-hosted clusters require benchmarking realistic prompt/output distributions at your latency SLO. Hosted APIs require tracking RPM/TPM quotas, burst headroom, and compliant fallback providers.',
        ],
        metrics: [
          chip('self', 'SELF-HOSTED', 'Benchmark @ SLO', 'good'),
          chip('host', 'HOSTED API', 'TPM/RPM headroom', 'good'),
        ],
        scene: scene(
          [
            ent('gw', 'Model Gateway', -1.4, 0, 'green', 'block'),
            ent('self', 'Self-Hosted vLLM', 0.6, -0.7, 'purple', 'llm'),
            ent('host', 'Hosted Quota Pool', 0.6, 0.7, 'purple', 'llm'),
          ],
          [
            link('l1', 'gw', 'self', 'beat'),
            link('l2', 'gw', 'host', 'dashed'),
          ],
          [
            pkt('l1', 'prefill', 1500, 800, { arrivalFx: 'ok' }),
            pkt('l2', 'audit', 1800, 900),
          ],
          ['prefill', 'audit']
        ),
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'Capacity & tail checklist',
        body: [
          'Compute $L=\\lambda W$, size prefill and decode token rates separately, stay below the utilization knee (~65–70%), and account for tail amplification across multi-step calls.',
        ],
        metrics: [
          chip('c1', 'LITTLE', 'L = λW', 'good'),
          chip('c2', 'HEADROOM', 'Below knee', 'good'),
          chip('c3', 'TAIL', 'Plan p95/p99', 'good'),
        ],
        scene: scene(
          [
            ent('in', 'λ req/s', -1.8, 0, 'slab', 'crowd'),
            ent('gw', 'Admission + Headroom', 0, 0, 'green', 'shield'),
            ent('llm', 'Sized GPU Pool', 1.8, 0, 'purple', 'llm', { pill: { text: '65%', tone: 'good', meterPct: 65 } }),
          ],
          [
            link('l1', 'in', 'gw'),
            link('l2', 'gw', 'llm', 'beat'),
          ],
          [
            pkt('l1', 'req', 1400, 800),
            pkt('l2', 'token', 1400, 800, { reverse: true, delayMs: 400, arrivalFx: 'ok' }),
          ],
          ['req', 'token']
        ),
      },
    ],
  },
];
