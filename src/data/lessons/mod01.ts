import type { Lesson } from '../../engine/types';
import { chip, ent, link, pkt, scene } from './helpers';

export const MOD01_LESSONS: Lesson[] = [
  {
    id: 'probabilistic-component',
    moduleId: 'mod01',
    order: 1,
    title: 'The Probabilistic Component',
    subtitle: 'What changes when an application contains an LLM — and why four responsibilities must stay separate.',
    sourceChapters: 'Ch. 1.1–1.3',
    durationMin: 10,
    difficulty: 'Beginner',
    objectives: [
      'Contrast conventional deterministic contracts with probabilistic LLM dependencies',
      'Separate Intelligence, Control, Truth, and Measurement across an application',
      'Distinguish HTTP transport success from syntactic, factual, and authorization validity',
    ],
    concepts: [
      { term: 'Probabilistic dependency', step: 2 },
      { term: 'Four responsibilities', step: 4 },
      { term: 'Transport vs semantic failure', step: 7 },
    ],
    steps: [
      {
        shortTitle: 'Conventional stack',
        badge: 'CONCEPT',
        title: 'Start with what you already know',
        body: [
          'Conventional backend architecture is familiar: a client sends credentials, the API gateway authenticates the caller, an application service reads authoritative databases, and returns a contract-bound response.',
          'For a given input and database state, a deterministic service enforces an explicit contract and predictable resource bounds.',
        ],
        metrics: [
          chip('contract', 'OUTPUT CONTRACT', 'Deterministic', 'good'),
          chip('latency', 'P95 LATENCY', '45 ms', 'good'),
          chip('variance', 'RUN VARIANCE', 'Low', 'good'),
        ],
        scene: scene(
          [
            ent('client', 'Client', -2.5, 0, 'slab', 'device'),
            ent('gw', 'API Gateway', -1.0, 0, 'green', 'shield'),
            ent('app', 'App Service', 0.5, 0, 'green', 'block'),
            ent('db', 'Business DB', 2.0, -0.7, 'blue', 'db'),
            ent('cache', 'Cache', 2.0, 0.7, 'blue', 'db'),
          ],
          [
            link('l1', 'client', 'gw'),
            link('l2', 'gw', 'app'),
            link('l3', 'app', 'db'),
            link('l4', 'app', 'cache', 'dashed'),
          ],
          [
            pkt('l1', 'req', 1600, 900),
            pkt('l2', 'req', 1600, 900, { delayMs: 250 }),
            pkt('l3', 'retrieve', 1600, 900, { delayMs: 500 }),
            pkt('l2', 'back', 1600, 900, { reverse: true, delayMs: 900, arrivalFx: 'ok' }),
          ],
          ['req', 'retrieve', 'back']
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: 'Add an LLM',
        badge: 'PROBLEM',
        title: 'An LLM is an unusual distributed dependency',
        body: [
          'Introducing a language model does not remove your database, cache, or queue. Instead, it adds a dependency whose output quality, output length, execution time, and token cost can vary even when the input looks identical.',
          'You cannot verify semantic correctness by asserting HTTP `200 OK` or comparing the output against one fixed string.',
        ],
        callout: {
          kind: 'KEY IDEA',
          text: 'Treat the language model as a probabilistic component inside an otherwise controlled distributed system.',
        },
        whatChanged: [
          { op: '+', text: 'Added Language Model dependency (sampled output distribution)' },
          { op: '~', text: 'Latency & cost now vary with context and output length' },
        ],
        metrics: [
          chip('contract', 'OUTPUT', 'Sampled dist.', 'warn', true),
          chip('latency', 'LATENCY', '0.6–4.8 s', 'warn', true),
          chip('cost', 'COST DRIVER', 'Tokens + loops', 'warn', true),
        ],
        scene: scene(
          [
            ent('client', 'Client', -2.5, 0, 'slab', 'device'),
            ent('gw', 'API Gateway', -1.1, 0, 'green', 'shield'),
            ent('app', 'App Service', 0.3, 0, 'green', 'block'),
            ent('db', 'Business DB', 1.7, -0.9, 'blue', 'db'),
            ent('llm', 'Language Model', 1.7, 0.9, 'purple', 'llm', {
              pill: { text: 'probabilistic', tone: 'warn' },
            }),
          ],
          [
            link('l1', 'client', 'gw'),
            link('l2', 'gw', 'app'),
            link('l3', 'app', 'db'),
            link('l4', 'app', 'llm', 'dashed'),
          ],
          [
            pkt('l1', 'req', 1600, 900),
            pkt('l4', 'prefill', 1600, 1000, { delayMs: 300 }),
            pkt('l4', 'token', 1600, 1200, { reverse: true, delayMs: 750, count: 2 }),
          ],
          ['req', 'prefill', 'token']
        ),
      },
      {
        shortTitle: 'Four roles',
        badge: 'CONCEPT',
        title: 'Separate four conceptual responsibilities',
        body: [
          'Every reliable LLM application needs four distinct responsibilities (logical modules, not necessarily separate microservices):',
          '**Intelligence** (purple) interprets language and proposes actions. **Control** (green) enforces permissions and terminates execution. **Truth** (blue) holds authoritative records. **Measurement** (amber) validates and logs outcomes.',
        ],
        whatChanged: [
          { op: '+', text: 'Color-coded architecture by Intelligence, Control, Truth, Measurement' },
        ],
        metrics: [
          chip('r1', 'INTELLIGENCE', 'Proposes', 'neutral'),
          chip('r2', 'CONTROL', 'Authorizes', 'good', true),
          chip('r3', 'TRUTH', 'Authoritative', 'good', true),
          chip('r4', 'MEASUREMENT', 'Verifies', 'good', true),
        ],
        scene: scene(
          [
            ent('user', 'User Request', -2.3, 0, 'slab', 'crowd'),
            ent('ctrl', 'Control Layer', -0.4, 0, 'green', 'block', {
              sublabel: 'Policy + Limits',
            }),
            ent('llm', 'Intelligence', 1.4, -1.1, 'purple', 'llm', {
              sublabel: 'LLM Proposals',
            }),
            ent('truth', 'Truth', 1.4, 0.1, 'blue', 'db', {
              sublabel: 'DB / Billing API',
            }),
            ent('meas', 'Measurement', 1.4, 1.3, 'orange', 'verifier', {
              sublabel: 'Validation & Evals',
            }),
          ],
          [
            link('l1', 'user', 'ctrl'),
            link('l2', 'ctrl', 'llm', 'dashed'),
            link('l3', 'ctrl', 'truth'),
            link('l4', 'ctrl', 'meas', 'beat'),
          ],
          [
            pkt('l1', 'req', 1700, 900),
            pkt('l2', 'prefill', 1700, 900, { delayMs: 250 }),
            pkt('l2', 'tool', 1700, 900, { reverse: true, delayMs: 650 }),
            pkt('l3', 'retrieve', 1700, 900, { delayMs: 900 }),
            pkt('l4', 'audit', 1700, 900, { delayMs: 1150, arrivalFx: 'ok' }),
          ],
          ['req', 'prefill', 'tool', 'retrieve', 'audit']
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: 'Proposals ≠ rights',
        badge: 'INSIGHT',
        title: 'The model proposes; application code decides',
        body: [
          'The model is valuable precisely because it handles messy language and ambiguity. The control layer is valuable because ambiguity must never decide whether an unauthorized refund executes or private data leaves.',
          'Never hand the LLM direct unguarded credentials to business databases or outbound side effects.',
        ],
        callout: {
          kind: 'GOOD TO KNOW',
          text: 'The model supplies Intelligence; application code owns Control, Truth, and Measurement.',
        },
        metrics: [
          chip('auth', 'AUTHORITY', 'Code-owned', 'good'),
          chip('model_role', 'LLM ROLE', 'Proposal only', 'good'),
        ],
        scene: scene(
          [
            ent('ctrl', 'Control Harness', -1.2, 0, 'green', 'block'),
            ent('llm', 'LLM', 0.4, -0.9, 'purple', 'llm'),
            ent('policy', 'Policy Gate', 0.4, 0.9, 'green', 'shield', {
              pill: { text: 'enforced', tone: 'good' },
            }),
            ent('db', 'Authoritative DB', 2.0, 0.9, 'blue', 'db'),
          ],
          [
            link('l1', 'ctrl', 'llm', 'dashed'),
            link('l2', 'ctrl', 'policy'),
            link('l3', 'policy', 'db'),
          ],
          [
            pkt('l1', 'tool', 1600, 900, { reverse: true }),
            pkt('l2', 'tool', 1600, 800, { delayMs: 450 }),
            pkt('l3', 'retrieve', 1600, 800, { delayMs: 800, arrivalFx: 'ok' }),
          ],
          ['tool', 'retrieve']
        ),
      },
      {
        shortTitle: 'HTTP 200 trap',
        badge: 'PROBLEM',
        title: 'Failure is more than an HTTP error',
        body: [
          'A model API returning HTTP `200 OK` can still contain a fabricated invoice total, an invented citation, a malformed tool argument, or an unauthorized claim.',
          'Transport success only proves bytes arrived from the provider. Syntactic validity, factual grounding, and authorization are separate checks.',
        ],
        whatChanged: [
          { op: '~', text: 'HTTP 200 candidate contains hallucinated $500 refund' },
        ],
        metrics: [
          chip('http', 'HTTP STATUS', '200 OK', 'good'),
          chip('ground', 'GROUNDING', 'Unsupported!', 'bad', true),
          chip('auth', 'SAFE RELEASE', 'Blocked', 'warn', true),
        ],
        scene: scene(
          [
            ent('llm', 'Model API', -1.6, 0, 'purple', 'llm', {
              pill: { text: 'HTTP 200', tone: 'good' },
            }),
            ent('val', 'Validator Gate', 0.2, 0, 'orange', 'verifier', {
              pill: { text: 'claim mismatch', tone: 'bad' },
            }),
            ent('user', 'User', 2.0, 0, 'slab', 'device'),
          ],
          [
            link('l1', 'llm', 'val'),
            link('l2', 'val', 'user', 'cut'),
          ],
          [
            pkt('l1', 'poison', 1400, 1000, { arrivalFx: 'fail' }),
          ],
          ['poison']
        ),
        unlocksObjectiveIdx: 2,
      },
      {
        shortTitle: 'Separate dimensions',
        badge: 'SOLUTION',
        title: 'Verify transport, syntax, truth, and policy separately',
        body: [
          'Route every candidate response through layered gates: parse JSON schema, verify facts against authoritative records, check tenant permissions, and only then release to the user.',
          'If evidence is missing, abstain or ask for clarification rather than letting fluent prose mask uncertainty.',
        ],
        callout: {
          kind: 'DESIGN RULE',
          text: 'Never interpret a successful model API response as proof that the application task succeeded.',
        },
        whatChanged: [
          { op: '+', text: 'Authoritative lookup + grounding gate before release' },
          { op: '~', text: 'Candidate checked against live billing record' },
        ],
        metrics: [
          chip('http', 'TRANSPORT', '200 OK', 'good'),
          chip('schema', 'SYNTAX', 'Valid JSON', 'good'),
          chip('ground', 'GROUNDING', 'Verified', 'good', true),
        ],
        scene: scene(
          [
            ent('llm', 'Model API', -2.0, -0.5, 'purple', 'llm'),
            ent('truth', 'Billing DB', -2.0, 0.8, 'blue', 'db'),
            ent('val', 'Layered Validator', 0.0, 0.1, 'orange', 'verifier', {
              pill: { text: '4/4 checks pass', tone: 'good' },
            }),
            ent('user', 'User', 1.9, 0.1, 'slab', 'device'),
          ],
          [
            link('l1', 'llm', 'val'),
            link('l2', 'truth', 'val'),
            link('l3', 'val', 'user', 'beat'),
          ],
          [
            pkt('l1', 'token', 1600, 900),
            pkt('l2', 'retrieve', 1600, 900),
            pkt('l3', 'back', 1600, 900, { delayMs: 700, arrivalFx: 'ok' }),
          ],
          ['token', 'retrieve', 'back']
        ),
      },
      {
        shortTitle: 'Traditional vs LLM',
        badge: 'INSIGHT',
        title: 'How testing and validation change',
        body: [
          'Unit and integration tests still protect deterministic invariants (auth, budgets, math). What changes is adding statistical evaluation over representative datasets to measure accuracy, grounding, and safety.',
        ],
        metrics: [
          chip('code', 'CODE TESTS', 'Deterministic', 'good'),
          chip('eval', 'MODEL EVALS', 'Statistical CI', 'good'),
        ],
        scene: scene(
          [
            ent('unit', 'Unit & Auth Tests', -1.2, -0.7, 'green', 'verifier'),
            ent('eval', 'Eval Dataset Suite', -1.2, 0.7, 'orange', 'verifier'),
            ent('gate', 'Release Gate', 0.8, 0, 'green', 'shield', {
              pill: { text: 'both required', tone: 'good' },
            }),
          ],
          [
            link('l1', 'unit', 'gate'),
            link('l2', 'eval', 'gate', 'dashed'),
          ],
          [
            pkt('l1', 'back', 1500, 900, { arrivalFx: 'ok' }),
            pkt('l2', 'audit', 1500, 900, { delayMs: 350, arrivalFx: 'ok' }),
          ],
          ['back', 'audit']
        ),
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'Mental model checklist',
        body: [
          'Before designing any AI feature, anchor on three truths: an LLM is probabilistic, application code owns Control/Truth/Measurement, and HTTP `200` proves transport only.',
        ],
        metrics: [
          chip('m1', 'MODEL', 'Intelligence', 'neutral'),
          chip('m2', 'CODE', 'Control & Truth', 'good'),
          chip('m3', 'EVALS', 'Measurement', 'good'),
        ],
        scene: scene(
          [
            ent('ctrl', 'Control Harness', 0, 0, 'green', 'block'),
            ent('llm', 'Intelligence', -1.6, -0.7, 'purple', 'llm'),
            ent('truth', 'Truth Stores', 1.6, -0.7, 'blue', 'db'),
            ent('meas', 'Measurement', 0, 1.4, 'orange', 'verifier'),
          ],
          [
            link('l1', 'ctrl', 'llm', 'dashed'),
            link('l2', 'ctrl', 'truth'),
            link('l3', 'ctrl', 'meas', 'beat'),
          ],
          [
            pkt('l1', 'prefill', 1600, 900),
            pkt('l2', 'retrieve', 1600, 900, { delayMs: 300 }),
            pkt('l3', 'audit', 1600, 900, { delayMs: 650, arrivalFx: 'ok' }),
          ],
          ['prefill', 'retrieve', 'audit']
        ),
      },
    ],
  },

  {
    id: 'autoregressive-sampling',
    moduleId: 'mod01',
    order: 2,
    title: 'Autoregressive Inference & Sampling',
    subtitle: 'How token-by-token decoding, temperature, and the runtime harness shape behavior and reproducibility.',
    sourceChapters: 'Ch. 2.1–2.2, 2.5',
    durationMin: 11,
    difficulty: 'Beginner',
    objectives: [
      'Explain why autoregressive generation ties latency directly to output token count',
      'Predict how temperature T and nucleus top-p reshape token probability distributions',
      'Understand why temperature zero reduces variance without guaranteeing determinism',
      'Distinguish the stateless LLM from the stateful harness executing tools',
    ],
    concepts: [
      { term: 'Autoregressive decoding', step: 1 },
      { term: 'Temperature & top-p sampling', step: 3 },
      { term: 'Non-determinism at T=0', step: 5 },
      { term: 'Model harness', step: 7 },
    ],
    steps: [
      {
        shortTitle: 'Token loop',
        badge: 'CONCEPT',
        title: 'One forward pass per generated token',
        body: [
          'An autoregressive model converts prompt text into token IDs, runs a forward pass to emit logits over the vocabulary, picks one token, appends it to the sequence, and repeats: $P(y_1,\\ldots,y_n\\mid x)=\\prod_{t=1}^{n} P(y_t\\mid x, y_{<t})$.',
          'Because each new token depends on all previous ones, generation is sequential — output length directly drives end-to-end latency.',
        ],
        metrics: [
          chip('mode', 'GENERATION', '1 token / step', 'neutral'),
          chip('stream', 'STREAMING', 'Partial chunks', 'good'),
        ],
        scene: scene(
          [
            ent('tok', 'Tokenizer', -2.0, 0, 'green', 'block'),
            ent('fwd', 'Transformer Pass', -0.2, 0, 'purple', 'llm'),
            ent('dec', 'Decoder / Stop?', 1.6, 0, 'orange', 'verifier', {
              pill: { text: 'append & loop', tone: 'neutral' },
            }),
            ent('out', 'Streamed Output', 1.6, 1.3, 'slab', 'device'),
          ],
          [
            link('l1', 'tok', 'fwd'),
            link('l2', 'fwd', 'dec'),
            link('l3', 'dec', 'fwd', 'dashed', { waypoints: [[0.7, -1.2]] }),
            link('l4', 'dec', 'out', 'beat'),
          ],
          [
            pkt('l1', 'prefill', 1800, 900),
            pkt('l2', 'token', 1400, 700, { delayMs: 250 }),
            pkt('l3', 'token', 1400, 800, { delayMs: 550 }),
            pkt('l4', 'token', 1400, 700, { delayMs: 700, arrivalFx: 'ok' }),
          ],
          ['prefill', 'token']
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: 'Stop conditions',
        badge: 'TECHNIQUE',
        title: 'Five ways the decoding loop stops',
        body: [
          'The loop ends on an end-of-sequence token, a configured `max_tokens` cap, a tool-call boundary, a client cancellation, or a provider stop sequence.',
          'Streaming lets the application render partial chunks while generation continues — unless validation buffering holds them back.',
        ],
        metrics: [
          chip('cap', 'MAX TOKENS', 'Hard bound', 'good'),
          chip('stop', 'STOP REASON', 'Explicit check', 'good'),
        ],
        scene: scene(
          [
            ent('fwd', 'Decoder Loop', -0.8, 0, 'purple', 'llm'),
            ent('stop', 'Stop Guard', 1.0, 0, 'green', 'shield', {
              pill: { text: 'EOS | max_tokens | tool', tone: 'good' },
            }),
            ent('out', 'Client Stream', 2.4, 0, 'slab', 'device'),
          ],
          [
            link('l1', 'fwd', 'stop'),
            link('l2', 'stop', 'out', 'beat'),
          ],
          [
            pkt('l1', 'token', 1200, 700, { count: 2 }),
            pkt('l2', 'back', 1200, 700, { delayMs: 350, arrivalFx: 'ok' }),
          ],
          ['token', 'back']
        ),
      },
      {
        shortTitle: 'Low temp T=0.5',
        badge: 'CONCEPT',
        title: 'Temperature concentrates probability mass',
        body: [
          'Before normalizing logits into probabilities, temperature $T$ rescales them: $p_i = \\frac{\\exp(z_i/T)}{\\sum_j \\exp(z_j/T)}$.',
          'At $T = 0.5$, the top token captures 78% of the probability mass and a `top-p = 0.9` nucleus contains just two tokens — ideal for extraction and classification.',
        ],
        metrics: [
          chip('temp', 'TEMPERATURE', 'T = 0.5', 'good', true),
          chip('top1', 'TOP TOKEN P', '78%', 'good', true),
          chip('nuc', 'NUCLEUS SIZE', '2 tokens', 'good'),
        ],
        scene: scene(
          [
            ent('logits', 'Raw Logits', -1.8, 0, 'purple', 'block'),
            ent('soft', 'Softmax / T', 0.0, 0, 'orange', 'verifier', {
              pill: { text: 'T = 0.5', tone: 'good' },
            }),
          ],
          [link('l1', 'logits', 'soft')],
          [pkt('l1', 'token', 1500, 900)],
          ['token'],
          [{ id: 'temp', chart: 'temp-sampling', title: 'Softmax @ T = 0.5', position: 'top-right', params: { temperature: 0.5, topP: 0.9 } }]
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: 'High temp T=2.0',
        badge: 'TRADE-OFF',
        title: 'Higher temperature flattens the tail',
        body: [
          'Raising $T$ to `2.0` flattens the distribution: the top token drops to 34% and the `top-p` nucleus widens to five tokens.',
          '`top-k` caps candidates to $k$ options; **nucleus sampling (`top-p`)** keeps the smallest set reaching cumulative probability $p$ (Holtzman et al., 2020).',
        ],
        whatChanged: [
          { op: '~', text: 'Temperature raised 0.5 → 2.0' },
          { op: '~', text: 'Top token share dropped 78% → 34% (nucleus: 2 → 5)' },
        ],
        metrics: [
          chip('temp', 'TEMPERATURE', 'T = 2.0', 'warn', true),
          chip('top1', 'TOP TOKEN P', '34%', 'warn', true),
          chip('nuc', 'NUCLEUS SIZE', '5 tokens', 'warn', true),
        ],
        scene: scene(
          [
            ent('logits', 'Raw Logits', -1.8, 0, 'purple', 'block'),
            ent('soft', 'Softmax / T', 0.0, 0, 'orange', 'verifier', {
              pill: { text: 'T = 2.0', tone: 'warn' },
            }),
          ],
          [link('l1', 'logits', 'soft')],
          [pkt('l1', 'reason', 1400, 900, { count: 2 })],
          ['reason'],
          [{ id: 'temp2', chart: 'temp-sampling', title: 'Softmax @ T = 2.0', position: 'top-right', params: { temperature: 2.0, topP: 0.9 } }]
        ),
      },
      {
        shortTitle: 'T=0 myth',
        badge: 'PROBLEM',
        title: 'Temperature zero does NOT guarantee determinism',
        body: [
          'Even greedy decoding (`T = 0`) is not a universal reproducibility guarantee. Model weight updates, dynamic batching, floating-point reduction order, tie-breaking, and changing retrieval/tool results all alter outputs.',
          'In one empirical evaluation (Atil et al., 2025), five LLMs configured to be deterministic ran 10 times across 8 tasks — none achieved repeatable accuracy on all tasks, varying by up to **15%**.',
        ],
        callout: {
          kind: 'WATCH OUT',
          citation: 'Atil et al., 2025',
          text: 'Pin model snapshots and log decoding parameters, but evaluate behavior statistically rather than asserting byte-for-byte equality.',
        },
        metrics: [
          chip('temp', 'SETTING', 'T = 0.0 (Greedy)', 'neutral'),
          chip('drift', 'ACCURACY SWING', 'Up to 15%', 'bad', true),
        ],
        scene: scene(
          [
            ent('req', 'Identical Prompt', -2.0, 0, 'slab', 'device'),
            ent('batch', 'GPU Batching & FP16', -0.2, 0, 'purple', 'llm', {
              pill: { text: 'non-assoc reductions', tone: 'warn' },
            }),
            ent('out', 'Varying Outputs', 1.6, 0, 'orange', 'verifier', {
              pill: { text: 'up to 15% drift', tone: 'bad' },
            }),
          ],
          [
            link('l1', 'req', 'batch'),
            link('l2', 'batch', 'out', 'dashed'),
          ],
          [
            pkt('l1', 'req', 1500, 800),
            pkt('l2', 'reason', 1500, 900, { count: 2, arrivalFx: 'fail' }),
          ],
          ['req', 'reason']
        ),
        unlocksObjectiveIdx: 2,
      },
      {
        shortTitle: 'Model vs harness',
        badge: 'CONCEPT',
        title: 'A model is not its harness',
        body: [
          'The model only emits token sequences. The **harness** is the software surrounding it: building requests, storing state, exposing tool schemas, validating & authorizing proposed calls, executing functions, enforcing budgets, and deciding whether to continue.',
        ],
        metrics: [
          chip('model', 'LLM', 'Emits tokens', 'neutral'),
          chip('harness', 'HARNESS', 'Owns state & tools', 'good', true),
        ],
        scene: scene(
          [
            ent('user', 'User', -2.2, 0, 'slab', 'device'),
            ent('harness', 'Application Harness', -0.4, 0, 'green', 'block', {
              pill: { text: 'state + policy + budgets', tone: 'good' },
            }),
            ent('llm', 'LLM', 1.4, -0.9, 'purple', 'llm'),
            ent('tool', 'Tool Service', 1.4, 0.9, 'blue', 'db'),
          ],
          [
            link('l1', 'user', 'harness'),
            link('l2', 'harness', 'llm', 'dashed'),
            link('l3', 'harness', 'tool'),
          ],
          [
            pkt('l1', 'req', 1800, 800),
            pkt('l2', 'prefill', 1800, 800, { delayMs: 250 }),
            pkt('l2', 'tool', 1800, 800, { reverse: true, delayMs: 700 }),
            pkt('l3', 'tool', 1800, 800, { delayMs: 1100, arrivalFx: 'ok' }),
          ],
          ['req', 'prefill', 'tool']
        ),
        unlocksObjectiveIdx: 3,
      },
      {
        shortTitle: 'Tool round-trip',
        badge: 'TECHNIQUE',
        title: 'How the harness mediates a tool call',
        body: [
          '1. Harness sends context + allowed tool schemas to the LLM. 2. LLM proposes a tool call. 3. Harness validates schema and checks authorization. 4. Tool executes and returns typed data. 5. Harness feeds result back for final synthesis and validates the output.',
          'Giving a model a tool schema does **not** grant it execution rights.',
        ],
        metrics: [
          chip('calls', 'MODEL CALLS', '2 calls', 'neutral'),
          chip('exec', 'TOOL AUTH', 'Harness-gated', 'good'),
        ],
        scene: scene(
          [
            ent('harness', 'Harness', -1.2, 0, 'green', 'block'),
            ent('llm', 'LLM', 0.4, -0.9, 'purple', 'llm'),
            ent('auth', 'Auth Gate', 0.4, 0.9, 'green', 'shield'),
            ent('tool', 'Typed Tool API', 2.0, 0.9, 'blue', 'db'),
          ],
          [
            link('l1', 'harness', 'llm', 'dashed'),
            link('l2', 'harness', 'auth'),
            link('l3', 'auth', 'tool'),
          ],
          [
            pkt('l1', 'tool', 1500, 800, { reverse: true }),
            pkt('l2', 'tool', 1500, 700, { delayMs: 400 }),
            pkt('l3', 'retrieve', 1500, 700, { delayMs: 750, arrivalFx: 'ok' }),
          ],
          ['tool', 'retrieve']
        ),
      },
      {
        shortTitle: 'Not an agent yet',
        badge: 'INSIGHT',
        title: 'Calling a model ≠ building an agent',
        body: [
          'A harness executing one fixed tool-lookup step is a **workflow**, not an autonomous agent. Architecture determines whether code or the model picks the next transition.',
        ],
        metrics: [
          chip('control', 'NEXT STEP', 'Code-defined', 'good'),
          chip('agency', 'AUTONOMY', 'Stage 1–2', 'good'),
        ],
        scene: scene(
          [
            ent('user', 'User', -2.0, 0, 'slab', 'device'),
            ent('harness', 'Workflow Harness', 0, 0, 'green', 'block'),
            ent('llm', 'LLM', 1.7, 0, 'purple', 'llm'),
          ],
          [
            link('l1', 'user', 'harness'),
            link('l2', 'harness', 'llm'),
          ],
          [
            pkt('l1', 'req', 1600, 900),
            pkt('l2', 'prefill', 1600, 900, { delayMs: 300 }),
            pkt('l2', 'back', 1600, 900, { reverse: true, delayMs: 800, arrivalFx: 'ok' }),
          ],
          ['req', 'prefill', 'back']
        ),
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'Inference & harness summary',
        body: [
          'Generation runs one token per step, temperature shapes the sampling tail, `T=0` is not deterministic across infra changes, and the harness — never the model — authorizes tools and enforces caps.',
        ],
        metrics: [
          chip('r1', 'DECODE', 'Sequential', 'neutral'),
          chip('r2', 'HARNESS', 'Enforces limits', 'good'),
        ],
        scene: scene(
          [
            ent('harness', 'Harness', -0.8, 0, 'green', 'block'),
            ent('llm', 'LLM', 1.0, -0.7, 'purple', 'llm'),
            ent('val', 'Behavior Evals', 1.0, 0.8, 'orange', 'verifier'),
          ],
          [
            link('l1', 'harness', 'llm'),
            link('l2', 'harness', 'val', 'beat'),
          ],
          [
            pkt('l1', 'token', 1500, 900),
            pkt('l2', 'audit', 1500, 900, { delayMs: 450, arrivalFx: 'ok' }),
          ],
          ['token', 'audit']
        ),
      },
    ],
  },

  {
    id: 'prefill-decode-kv-cache',
    moduleId: 'mod01',
    order: 3,
    title: 'Prefill, Decode & the KV Cache',
    subtitle: 'Why prompt processing and token generation stress different GPU resources — and how KV memory caps concurrency.',
    sourceChapters: 'Ch. 2.3–2.4',
    durationMin: 12,
    difficulty: 'Intermediate',
    objectives: [
      'Distinguish compute-bound prefill from memory-bandwidth-bound decode',
      'Calculate KV-cache memory per sequence using $M_{KV} \\approx 2L\\,S\\,H_{KV}\\,d_h\\,b$',
      'Explain how GQA and PagedAttention stretch concurrency within fixed GPU VRAM',
    ],
    concepts: [
      { term: 'Prefill vs Decode', step: 1 },
      { term: 'KV cache memory formula', step: 4 },
      { term: 'Grouped-Query Attention (GQA)', step: 6 },
      { term: 'PagedAttention', step: 7 },
    ],
    steps: [
      {
        shortTitle: 'Two phases',
        badge: 'CONCEPT',
        title: 'Inference splits into prefill and decode',
        body: [
          'Transformer inference has two distinct phases: **Prefill** processes all prompt tokens in parallel to populate the attention KV cache and emit the first token; **Decode** generates subsequent tokens sequentially.',
          'Because prefill operates on the full input matrix at once, it is typically **compute-bound**. Decode reads the entire KV cache for every single token, making it **memory-bandwidth-bound**.',
        ],
        metrics: [
          chip('prefill', 'PREFILL', 'Compute-bound', 'neutral'),
          chip('decode', 'DECODE', 'Bandwidth-bound', 'warn'),
        ],
        scene: scene(
          [
            ent('prompt', 'Prompt Tokens', -2.2, 0, 'slab', 'device'),
            ent('prefill', 'Prefill Engine', -0.4, -0.7, 'blue', 'block', {
              sublabel: 'Parallel Matrix Ops',
            }),
            ent('kv', 'Attention KV Cache', -0.4, 0.9, 'purple', 'db', {
              fillLevel: 0.4,
            }),
            ent('decode', 'Decode Loop', 1.4, 0, 'purple', 'llm', {
              fillLevel: 0.4,
              pill: { text: '1 tok / pass', tone: 'neutral' },
            }),
          ],
          [
            link('l1', 'prompt', 'prefill'),
            link('l2', 'prefill', 'kv'),
            link('l3', 'prefill', 'decode'),
            link('l4', 'kv', 'decode', 'beat'),
          ],
          [
            pkt('l1', 'prefill', 1600, 900, { count: 3 }),
            pkt('l3', 'token', 1600, 900, { delayMs: 400 }),
            pkt('l4', 'retrieve', 1200, 800, { delayMs: 650, arrivalFx: 'ok' }),
          ],
          ['prefill', 'token', 'retrieve']
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: 'Optimization targets',
        badge: 'TECHNIQUE',
        title: 'Each phase has different optimization levers',
        body: [
          'To speed up **Prefill** (TTFT), shorten prompts, reuse stable system prefixes (prefix caching), and batch prompts. To speed up **Decode** (TPOT), cap output length, manage KV-cache capacity, and use memory-efficient scheduling.',
        ],
        metrics: [
          chip('ttft', 'TTFT LEVER', 'Prompt & Prefix', 'good'),
          chip('tpot', 'TPOT LEVER', 'KV & Bandwidth', 'good'),
        ],
        scene: scene(
          [
            ent('prefill', 'Prefill (TTFT)', -1.2, -0.6, 'blue', 'block', {
              pill: { text: 'prefix cache', tone: 'good' },
            }),
            ent('decode', 'Decode (TPOT)', -1.2, 0.8, 'purple', 'llm', {
              pill: { text: 'output cap', tone: 'good' },
            }),
            ent('gpu', 'GPU Compute & HBM', 1.1, 0.1, 'green', 'block'),
          ],
          [
            link('l1', 'prefill', 'gpu'),
            link('l2', 'decode', 'gpu', 'beat'),
          ],
          [
            pkt('l1', 'prefill', 1500, 900),
            pkt('l2', 'token', 1100, 700, { count: 2 }),
          ],
          ['prefill', 'token']
        ),
      },
      {
        shortTitle: 'Why cache KV?',
        badge: 'INSIGHT',
        title: 'Trading VRAM to avoid $O(S^2)$ recomputation',
        body: [
          'Without caching, generating token $t$ would recompute keys and values for all $t-1$ earlier tokens. Storing past K/V tensors in GPU memory makes each decode step fast — at the price of memory growing linearly with sequence length and concurrency.',
        ],
        metrics: [
          chip('compute', 'RECOMPUTE', 'Eliminated', 'good'),
          chip('vram', 'VRAM PRESSURE', 'Rises with S × N', 'warn', true),
        ],
        scene: scene(
          [
            ent('kv', 'KV Cache Store', -0.9, 0, 'purple', 'db', { fillLevel: 0.55 }),
            ent('llm', 'Decoder', 1.0, 0, 'purple', 'llm', { fillLevel: 0.55 }),
          ],
          [link('l1', 'kv', 'llm', 'beat')],
          [pkt('l1', 'retrieve', 1000, 700, { count: 2, arrivalFx: 'ok' })],
          ['retrieve']
        ),
      },
      {
        shortTitle: 'KV formula',
        badge: 'CONCEPT',
        title: 'Sizing the KV cache per sequence',
        body: [
          'For a standard decoder with uniform layers, KV memory per sequence is approximately: $$M_{KV} \\approx 2 L\\, S\\, H_{KV}\\, d_h\\, b$$',
          'Here $L$ = layers, $S$ = cached tokens, $H_{KV}$ = KV heads, $d_h$ = head dim, $b$ = bytes per element (2 for BF16). Factor 2 counts both Keys and Values.',
        ],
        metrics: [
          chip('l', 'LAYERS (L)', '32', 'neutral'),
          chip('s', 'TOKENS (S)', '4,096', 'neutral'),
          chip('mkv', 'KV / SEQ', '512 MiB', 'good', true),
        ],
        scene: scene(
          [
            ent('llm', 'Model (32L, 8 KV heads)', -1.5, 0, 'purple', 'llm', {
              fillLevel: 0.35,
              pill: { text: '512 MiB / seq', tone: 'good' },
            }),
          ],
          [],
          [],
          [],
          [{ id: 'kv1', chart: 'kv-cache-memory', title: 'KV Memory vs Tokens', position: 'top-right', params: { highlightSeq: 1 } }]
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: 'Concurrency wall',
        badge: 'PROBLEM',
        title: 'Concurrent sequences exhaust GPU memory fast',
        body: [
          'Even when model weights fit comfortably on GPU, **KV cache limits concurrency**. At 512 MiB per 4K-token sequence, 40 concurrent requests consume ~20 GiB before overhead.',
          'As the chart shows, 32 concurrent sequences hit a 24 GiB KV budget at just **6,144 tokens** — long before a 16,384-token window fills.',
        ],
        whatChanged: [
          { op: '~', text: 'Concurrency raised 1 → 32 active sequences' },
          { op: '~', text: 'KV cache hits 24 GiB limit at 6,144 tokens/seq' },
        ],
        metrics: [
          chip('conc', 'CONCURRENCY', '32 seqs', 'warn', true),
          chip('vram', 'KV BUDGET', '24 GiB FULL', 'bad', true),
          chip('maxs', 'EFFECTIVE S', '6,144 tok', 'bad', true),
        ],
        scene: scene(
          [
            ent('crowd', '32 Concurrent Users', -2.2, 0, 'slab', 'crowd'),
            ent('llm', 'GPU KV Pool', -0.4, 0, 'purple', 'llm', {
              fillLevel: 0.96,
              status: 'warn',
              pill: { text: '96% VRAM', tone: 'bad', meterPct: 96 },
            }),
          ],
          [link('l1', 'crowd', 'llm', 'cut')],
          [pkt('l1', 'slow', 1100, 1200, { count: 3, arrivalFx: 'fail' })],
          ['slow'],
          [{ id: 'kv32', chart: 'kv-cache-memory', title: '32 Seqs Hit 24 GiB Wall', position: 'top-right', params: { highlightSeq: 32 } }]
        ),
      },
      {
        shortTitle: 'GQA shrinkage',
        badge: 'TECHNIQUE',
        title: 'Grouped-Query Attention (GQA) shrinks $H_{KV}$',
        body: [
          'Modern architectures share each Key/Value head across a group of Query heads (Ainslie et al., 2023). Reducing $H_{KV}$ from 32 to 8 cuts KV-cache memory by **4×** for the same sequence length and concurrency.',
        ],
        callout: {
          kind: 'GOOD TO KNOW',
          citation: 'Ainslie et al., 2023',
          text: 'Always check H_KV (not query heads) when estimating KV memory.',
        },
        whatChanged: [
          { op: '~', text: 'H_KV reduced 32 → 8 via Grouped-Query Attention' },
          { op: '~', text: 'KV cache per sequence shrunk 4×' },
        ],
        metrics: [
          chip('hkv', 'KV HEADS', '8 (GQA 4:1)', 'good', true),
          chip('vram', 'KV USAGE', '24% VRAM', 'good', true),
        ],
        scene: scene(
          [
            ent('q', '32 Query Heads', -1.8, 0, 'blue', 'block'),
            ent('kv', '8 Shared KV Heads', 0.2, 0, 'purple', 'llm', {
              fillLevel: 0.28,
              pill: { text: '4× smaller KV', tone: 'good', meterPct: 28 },
            }),
          ],
          [link('l1', 'q', 'kv', 'beat')],
          [pkt('l1', 'prefill', 1400, 800, { arrivalFx: 'ok' })],
          ['prefill']
        ),
        unlocksObjectiveIdx: 2,
      },
      {
        shortTitle: 'PagedAttention',
        badge: 'SOLUTION',
        title: 'Eliminate fragmentation with PagedAttention',
        body: [
          'Contiguous pre-allocation wastes massive VRAM when sequences vary in length. In one reported 13B deployment on a 40 GB GPU, KV cache took >30% of memory and fragmentation capped batch size.',
          '**PagedAttention** (Kwon et al., 2023) stores KV blocks in non-contiguous fixed-size pages, eliminating internal/external fragmentation and enabling prefix sharing across requests.',
        ],
        callout: {
          kind: 'KEY IDEA',
          citation: 'Kwon et al., 2023',
          text: 'Virtual-memory paging for KV tensors unlocks higher batch concurrency without buying bigger GPUs.',
        },
        whatChanged: [
          { op: '+', text: 'Paged KV allocator replaces contiguous reservation' },
          { op: '~', text: 'Fragmentation waste dropped near zero' },
        ],
        metrics: [
          chip('frag', 'FRAGMENTATION', '< 4% waste', 'good', true),
          chip('batch', 'MAX CONCURRENCY', '2.5× higher', 'good', true),
        ],
        scene: scene(
          [
            ent('reqs', 'Variable Prompts', -2.0, 0, 'slab', 'crowd'),
            ent('pager', 'KV Page Table', -0.2, 0, 'green', 'block'),
            ent('p1', 'KV Page Pool', 1.6, -0.7, 'purple', 'db', { fillLevel: 0.65 }),
            ent('p2', 'Shared Prefix Page', 1.6, 0.7, 'blue', 'db', {
              fillLevel: 0.5,
              pill: { text: 'shared prefix', tone: 'good' },
            }),
          ],
          [
            link('l1', 'reqs', 'pager'),
            link('l2', 'pager', 'p1', 'beat'),
            link('l3', 'pager', 'p2', 'beat'),
          ],
          [
            pkt('l1', 'prefill', 1400, 800),
            pkt('l2', 'token', 1400, 800, { delayMs: 300, arrivalFx: 'ok' }),
            pkt('l3', 'retrieve', 1400, 800, { delayMs: 350, arrivalFx: 'ok' }),
          ],
          ['prefill', 'token', 'retrieve']
        ),
      },
      {
        shortTitle: 'Capacity link',
        badge: 'INSIGHT',
        title: 'Weights fit ≠ workload fits',
        body: [
          'A 16-bit 8B model takes ~16 GiB for weights, yet a workload with 8K contexts and 32 concurrent users can still OOM on a 24 GiB GPU because of KV cache.',
        ],
        metrics: [
          chip('rule', 'SIZING RULE', 'Weights + KV + Overhead', 'good'),
        ],
        scene: scene(
          [
            ent('w', 'Model Weights (16G)', -1.2, -0.6, 'purple', 'block'),
            ent('kv', 'KV Cache (varies)', -1.2, 0.8, 'orange', 'db', { fillLevel: 0.7 }),
            ent('gpu', 'GPU VRAM Budget', 0.9, 0.1, 'green', 'shield'),
          ],
          [
            link('l1', 'w', 'gpu'),
            link('l2', 'kv', 'gpu'),
          ],
          [pkt('l2', 'slow', 1500, 900)],
          ['slow']
        ),
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'Prefill, decode, and KV summary',
        body: [
          'Prefill is parallel and compute-bound; decode is sequential and memory-bandwidth-bound. Size $M_{KV} \\approx 2L\\,S\\,H_{KV}\\,d_h\\,b$ early and rely on GQA + PagedAttention to protect concurrency.',
        ],
        metrics: [
          chip('p', 'PREFILL', 'TTFT', 'good'),
          chip('d', 'DECODE', 'TPOT & KV', 'good'),
        ],
        scene: scene(
          [
            ent('pre', 'Prefill', -1.4, 0, 'blue', 'block'),
            ent('kv', 'Paged KV', 0.2, 0, 'purple', 'db', { fillLevel: 0.45 }),
            ent('dec', 'Decode', 1.8, 0, 'purple', 'llm', { fillLevel: 0.45 }),
          ],
          [
            link('l1', 'pre', 'kv'),
            link('l2', 'kv', 'dec', 'beat'),
          ],
          [
            pkt('l1', 'prefill', 1500, 800),
            pkt('l2', 'token', 1200, 700, { delayMs: 300, arrivalFx: 'ok' }),
          ],
          ['prefill', 'token']
        ),
      },
    ],
  },
];
