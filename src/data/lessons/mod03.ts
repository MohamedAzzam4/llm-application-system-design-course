import type { Lesson } from '../../engine/types';
import { chip, ent, link, pkt, scene } from './helpers';

export const MOD03_LESSONS: Lesson[] = [
  {
    id: 'production-reference-arch',
    moduleId: 'mod03',
    order: 7,
    title: 'Production Reference Architecture',
    subtitle: 'A 12-component map of responsibilities — and how to omit what your workload does not need.',
    sourceChapters: 'Ch. 4.1–4.2',
    durationMin: 11,
    difficulty: 'Beginner',
    objectives: [
      'Trace a request end-to-end across all 12 production reference components',
      'Define each component’s input/output contract and failure behavior',
      'Prune unnecessary components for simple workloads without over-engineering',
    ],
    concepts: [
      { term: 'Component contracts', step: 2 },
      { term: 'Reference architecture map', step: 5 },
      { term: 'Minimal viable architecture', step: 7 },
    ],
    steps: [
      {
        shortTitle: 'Logical modules',
        badge: 'CONCEPT',
        title: 'A map of responsibilities, not microservices',
        body: [
          'The 12-component reference architecture is a **responsibility map**. Start with logical modules inside one deployable service; split into separate services only when ownership, scaling, compliance, or isolation demands it.',
        ],
        metrics: [
          chip('deploy', 'DEPLOYMENT', 'Modular monolith first', 'good'),
          chip('parts', 'COMPONENTS', 'Up to 12', 'neutral'),
        ],
        scene: scene(
          [
            ent('client', 'Client', -2.4, 0, 'slab', 'device'),
            ent('app', 'Modular Service', -0.4, 0, 'green', 'block', {
              pill: { text: '1 process initially', tone: 'good' },
            }),
            ent('llm', 'LLM Provider', 1.6, 0, 'purple', 'llm'),
          ],
          [
            link('l1', 'client', 'app'),
            link('l2', 'app', 'llm'),
          ],
          [
            pkt('l1', 'req', 1600, 800),
            pkt('l2', 'prefill', 1600, 800, { delayMs: 300 }),
            pkt('l1', 'back', 1600, 800, { reverse: true, delayMs: 900, arrivalFx: 'ok' }),
          ],
          ['req', 'prefill', 'back']
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: 'Ingress & route',
        badge: 'TECHNIQUE',
        title: 'Ingress, input controls, and intent router',
        body: [
          '1. **API Gateway**: authenticates credentials into a trusted envelope. 2. **Input Controls**: enforces payload size, file types, abuse checks, and quotas. 3. **Intent Router**: picks the cheapest valid execution path before invoking expensive models.',
        ],
        metrics: [
          chip('gw', 'GATEWAY', 'Auth + Envelope', 'good'),
          chip('in', 'INPUT POLICY', 'Size + Quotas', 'good'),
        ],
        scene: scene(
          [
            ent('u', 'Client', -2.5, 0, 'slab', 'device'),
            ent('gw', 'API Gateway', -1.2, 0, 'green', 'shield'),
            ent('ic', 'Input Controls', 0.2, 0, 'green', 'shield'),
            ent('rt', 'Intent Router', 1.6, 0, 'green', 'block'),
          ],
          [
            link('l1', 'u', 'gw'),
            link('l2', 'gw', 'ic'),
            link('l3', 'ic', 'rt'),
          ],
          [
            pkt('l1', 'req', 1500, 700),
            pkt('l2', 'req', 1500, 700, { delayMs: 250 }),
            pkt('l3', 'req', 1500, 700, { delayMs: 500, arrivalFx: 'ok' }),
          ],
          ['req']
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: 'Context & truth',
        badge: 'TECHNIQUE',
        title: 'Orchestrator, context builder, and retrieval',
        body: [
          '4. **Orchestrator** manages dependencies, deadlines, and state transitions. 5. **Context Builder** assembles a token-bounded prompt from **Conversation/Task State** and **Retrieval (Search & Vector DB)**.',
        ],
        metrics: [
          chip('ctx', 'CONTEXT', 'Token-bounded', 'good'),
          chip('truth', 'RETRIEVAL', 'Scoped evidence', 'good'),
        ],
        scene: scene(
          [
            ent('orch', 'Orchestrator', -1.6, 0, 'green', 'block'),
            ent('ctx', 'Context Builder', 0, 0, 'green', 'context-bar'),
            ent('state', 'Task State', 0, -1.3, 'blue', 'db'),
            ent('ret', 'Retrieval Service', 1.6, 0, 'blue', 'block'),
            ent('vdb', 'Vector + Lexical DB', 2.8, 0, 'blue', 'db'),
          ],
          [
            link('l1', 'orch', 'ctx'),
            link('l2', 'state', 'ctx'),
            link('l3', 'ret', 'ctx'),
            link('l4', 'vdb', 'ret'),
          ],
          [
            pkt('l4', 'retrieve', 1600, 700),
            pkt('l3', 'retrieve', 1600, 700, { delayMs: 300 }),
            pkt('l2', 'retrieve', 1600, 700, { delayMs: 300 }),
            pkt('l1', 'prefill', 1600, 700, { reverse: true, delayMs: 700, arrivalFx: 'ok' }),
          ],
          ['retrieve', 'prefill']
        ),
      },
      {
        shortTitle: 'Gateway & tools',
        badge: 'TECHNIQUE',
        title: 'Model gateway, tool runtime, and approval',
        body: [
          '8. **Model Gateway** normalizes providers, tracks tokens, and handles compliant fallbacks. 9. **Tool Runtime** authorizes & executes calls against business services. 10. **Human Approval** suspends sensitive writes until an authorized decision arrives.',
        ],
        metrics: [
          chip('mgw', 'MODEL GW', 'Normalized + Caps', 'good'),
          chip('tool', 'TOOLS', 'Typed + Audited', 'good'),
        ],
        scene: scene(
          [
            ent('orch', 'Orchestrator', -1.4, 0, 'green', 'block'),
            ent('mgw', 'Model Gateway', 0.2, -1.0, 'green', 'block'),
            ent('llm', 'LLM Providers', 1.8, -1.0, 'purple', 'llm'),
            ent('tool', 'Tool Runtime', 0.2, 1.0, 'green', 'shield'),
            ent('biz', 'Billing / DB', 1.8, 1.0, 'blue', 'db'),
            ent('hum', 'Human Approval', -1.4, 1.2, 'orange', 'human'),
          ],
          [
            link('l1', 'orch', 'mgw'),
            link('l2', 'mgw', 'llm'),
            link('l3', 'orch', 'tool'),
            link('l4', 'tool', 'biz'),
            link('l5', 'orch', 'hum', 'dashed'),
          ],
          [
            pkt('l1', 'prefill', 1700, 700),
            pkt('l2', 'token', 1700, 800, { reverse: true, delayMs: 350 }),
            pkt('l3', 'tool', 1700, 700, { delayMs: 750 }),
            pkt('l4', 'retrieve', 1700, 700, { delayMs: 1050, arrivalFx: 'ok' }),
          ],
          ['prefill', 'token', 'tool', 'retrieve']
        ),
      },
      {
        shortTitle: 'Full 12-box map',
        badge: 'CONCEPT',
        title: 'Validation, response streaming, and telemetry',
        body: [
          '11. **Output Validator & Response Layer** enforce acceptance criteria before streaming safe output. 12. **Telemetry, Evals & Budgets** subscribe asynchronously across Gateway, Orchestrator, Model Gateway, Tools, and Validator.',
        ],
        metrics: [
          chip('val', 'OUTPUT GATE', 'Schema + Grounding', 'good'),
          chip('obs', 'TELEMETRY', 'End-to-end spans', 'good'),
        ],
        scene: scene(
          [
            ent('u', 'Client', -2.6, 0, 'slab', 'device'),
            ent('ing', 'GW + Router', -1.3, 0, 'green', 'shield'),
            ent('orch', 'Orchestrator', 0, 0, 'green', 'block'),
            ent('ctx', 'Context+RAG', 0, -1.2, 'blue', 'db'),
            ent('llm', 'Gateway+LLM', 1.4, -0.7, 'purple', 'llm'),
            ent('tool', 'Tool+Approval', 1.4, 0.8, 'blue', 'block'),
            ent('val', 'Validator+SSE', -1.3, 1.2, 'orange', 'verifier'),
            ent('obs', 'Telemetry/Evals', 0, 1.4, 'orange', 'db'),
          ],
          [
            link('l1', 'u', 'ing'),
            link('l2', 'ing', 'orch'),
            link('l3', 'ctx', 'orch'),
            link('l4', 'orch', 'llm'),
            link('l5', 'orch', 'tool'),
            link('l6', 'orch', 'val'),
            link('l7', 'val', 'u', 'beat'),
            link('l8', 'orch', 'obs', 'dashed'),
          ],
          [
            pkt('l1', 'req', 2000, 700),
            pkt('l4', 'prefill', 2000, 700, { delayMs: 350 }),
            pkt('l6', 'token', 2000, 700, { delayMs: 800 }),
            pkt('l7', 'back', 2000, 700, { delayMs: 1150, arrivalFx: 'ok' }),
            pkt('l8', 'audit', 2000, 800, { delayMs: 900 }),
          ],
          ['req', 'prefill', 'token', 'back', 'audit']
        ),
      },
      {
        shortTitle: 'Text classifier',
        badge: 'TECHNIQUE',
        title: 'What can be omitted? (Short classification)',
        body: [
          'Every component has a maintenance cost. A short text classifier needs only **Gateway → Model Call → Schema Validation** (plus offline evals). Omit retrieval, conversation stores, tool runtimes, and approval queues.',
        ],
        whatChanged: [
          { op: '-', text: 'Omitted Retrieval, Conversation Store, Tools, and Approvals' },
        ],
        metrics: [
          chip('active', 'ACTIVE BOXES', '3 core boxes', 'good', true),
          chip('cost', 'COMPLEXITY', 'Minimal', 'good'),
        ],
        scene: scene(
          [
            ent('gw', 'Gateway', -1.6, 0, 'green', 'shield'),
            ent('llm', 'LLM Call', 0, 0, 'purple', 'llm'),
            ent('val', 'Schema Check', 1.6, 0, 'orange', 'verifier'),
            ent('rag', 'RAG (Omitted)', 0, -1.2, 'slab', 'db', { status: 'dim' }),
            ent('tool', 'Tools (Omitted)', 0, 1.2, 'slab', 'block', { status: 'dim' }),
          ],
          [
            link('l1', 'gw', 'llm', 'beat'),
            link('l2', 'llm', 'val', 'beat'),
            link('l3', 'llm', 'rag', 'off'),
            link('l4', 'llm', 'tool', 'off'),
          ],
          [
            pkt('l1', 'prefill', 1400, 700),
            pkt('l2', 'back', 1400, 700, { delayMs: 400, arrivalFx: 'ok' }),
          ],
          ['prefill', 'back']
        ),
        unlocksObjectiveIdx: 2,
      },
      {
        shortTitle: 'Internal RAG',
        badge: 'TECHNIQUE',
        title: 'When retrieval & ACLs earn their place',
        body: [
          'An internal documentation assistant adds **Identity**, **Retrieval + Vector DB**, **Context Builder**, and **Citations**. If it never mutates records, keep the Tool Runtime and Approval Service omitted.',
        ],
        metrics: [
          chip('active', 'ACTIVE BOXES', '5 core boxes', 'good'),
          chip('writes', 'SIDE EFFECTS', 'Read-only', 'good'),
        ],
        scene: scene(
          [
            ent('gw', 'Auth + Identity', -1.8, 0, 'green', 'shield'),
            ent('ret', 'ACL Retrieval', -0.2, -0.8, 'blue', 'db'),
            ent('ctx', 'Context+LLM', 0.2, 0.5, 'purple', 'llm'),
            ent('cit', 'Citation Check', 1.8, 0, 'orange', 'verifier'),
          ],
          [
            link('l1', 'gw', 'ret'),
            link('l2', 'ret', 'ctx'),
            link('l3', 'ctx', 'cit', 'beat'),
          ],
          [
            pkt('l1', 'req', 1600, 700),
            pkt('l2', 'retrieve', 1600, 700, { delayMs: 350 }),
            pkt('l3', 'back', 1600, 700, { delayMs: 800, arrivalFx: 'ok' }),
          ],
          ['req', 'retrieve', 'back']
        ),
      },
      {
        shortTitle: 'High-stakes apps',
        badge: 'INSIGHT',
        title: 'Full stack is justified by side effects & autonomy',
        body: [
          'Customer support with refunds needs **Workflow State + Authorized Tools + Idempotency + Approval Queue**. A coding repair agent needs **Sandboxed Tools + Bounded Loop + Verifier + Artifact Store**.',
          'A diagram becomes a real design only when each box has a clear reason, contract, and failure behavior.',
        ],
        metrics: [
          chip('rule', 'INCLUSION BAR', 'Contract + Failure mode', 'good'),
        ],
        scene: scene(
          [
            ent('s', 'Support Refunds', -1.1, -0.6, 'green', 'block'),
            ent('c', 'Coding Repair', -1.1, 0.7, 'purple', 'sandbox'),
            ent('gate', 'Earned Components', 1.1, 0, 'orange', 'verifier'),
          ],
          [
            link('l1', 's', 'gate', 'beat'),
            link('l2', 'c', 'gate', 'beat'),
          ],
          [
            pkt('l1', 'tool', 1500, 800, { arrivalFx: 'ok' }),
            pkt('l2', 'audit', 1500, 800, { delayMs: 350, arrivalFx: 'ok' }),
          ],
          ['tool', 'audit']
        ),
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'Reference architecture takeaways',
        body: [
          'Start as logical modules in one service, keep only components justified by your use case, and document every retained component’s contract and failure behavior.',
        ],
        metrics: [
          chip('m1', 'MODULARITY', 'Logical first', 'good'),
          chip('m2', 'CONTRACTS', 'Explicit I/O', 'good'),
        ],
        scene: scene(
          [
            ent('ing', 'Ingress', -1.6, 0, 'green', 'shield'),
            ent('orch', 'Orchestrator', 0, 0, 'green', 'block'),
            ent('out', 'Verified Output', 1.6, 0, 'orange', 'verifier'),
          ],
          [
            link('l1', 'ing', 'orch'),
            link('l2', 'orch', 'out', 'beat'),
          ],
          [
            pkt('l1', 'req', 1400, 700),
            pkt('l2', 'back', 1400, 700, { delayMs: 400, arrivalFx: 'ok' }),
          ],
          ['req', 'back']
        ),
      },
    ],
  },

  {
    id: 'identity-injection-exfiltration',
    moduleId: 'mod03',
    order: 8,
    title: 'Identity, Prompt Injection & Exfiltration',
    subtitle: 'Server-side identity propagation, indirect prompt injection, and breaking the Lethal Trifecta.',
    sourceChapters: 'Ch. 5.1–5.4',
    durationMin: 13,
    difficulty: 'Intermediate',
    objectives: [
      'Propagate trusted principal/tenant identity from ingress rather than model output',
      'Explain why delimiters and prompt instructions are not security boundaries',
      'Identify and neutralize the three capabilities of the data exfiltration trifecta',
      'Apply outbound allowlists and dual-model privilege separation',
    ],
    concepts: [
      { term: 'Identity propagation', step: 1 },
      { term: 'Indirect prompt injection', step: 3 },
      { term: 'Lethal Trifecta (Exfiltration)', step: 5 },
      { term: 'Dual-model quarantine', step: 9 },
    ],
    steps: [
      {
        shortTitle: 'Ingress identity',
        badge: 'CONCEPT',
        title: 'Identity never comes from model output',
        body: [
          'Authenticate credentials at the API gateway, derive `tenant_id` and `principal_id` **server-side**, and propagate that trusted authorization context down to tools and billing APIs.',
          'Even if a user types *"Look up user_99’s invoice"*, the downstream service verifies object ownership against the gateway’s signed principal.',
        ],
        metrics: [
          chip('id', 'PRINCIPAL SOURCE', 'Gateway auth', 'good'),
          chip('idor', 'CROSS-TENANT', 'Blocked at API', 'good'),
        ],
        scene: scene(
          [
            ent('u', 'User (user_42)', -2.3, 0, 'slab', 'device'),
            ent('gw', 'Gateway', -0.9, 0, 'green', 'shield', {
              pill: { text: 'principal=user_42', tone: 'good' },
            }),
            ent('orch', 'Orchestrator', 0.5, 0, 'green', 'block'),
            ent('bill', 'Billing Service', 2.0, 0, 'blue', 'db', {
              pill: { text: 'checks ownership', tone: 'good' },
            }),
          ],
          [
            link('l1', 'u', 'gw'),
            link('l2', 'gw', 'orch'),
            link('l3', 'orch', 'bill'),
          ],
          [
            pkt('l1', 'req', 1600, 700),
            pkt('l2', 'req', 1600, 700, { delayMs: 250 }),
            pkt('l3', 'retrieve', 1600, 700, { delayMs: 550, arrivalFx: 'ok' }),
          ],
          ['req', 'retrieve']
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: 'Admission control',
        badge: 'TECHNIQUE',
        title: 'Enforce payload, file, and quota bounds upfront',
        body: [
          'Before spending inference tokens, reject oversized inputs, disallowed file types, and exhausted tenant quotas. Risk classifiers help route suspicious traffic, but never replace hard authorization checks.',
        ],
        metrics: [
          chip('size', 'MAX PAYLOAD', 'Bounded', 'good'),
          chip('abuse', 'QUOTA GATE', 'Pre-inference', 'good'),
        ],
        scene: scene(
          [
            ent('in', 'Untrusted Payload', -2.0, 0, 'slab', 'crowd'),
            ent('adm', 'Admission Control', -0.2, 0, 'green', 'shield', {
              pill: { text: 'size + type + quota', tone: 'good' },
            }),
            ent('orch', 'Orchestrator', 1.6, 0, 'green', 'block'),
          ],
          [
            link('l1', 'in', 'adm'),
            link('l2', 'adm', 'orch', 'beat'),
          ],
          [
            pkt('l1', 'poison', 1600, 800, { arrivalFx: 'fail' }),
            pkt('l2', 'req', 1600, 800, { delayMs: 400, arrivalFx: 'ok' }),
          ],
          ['poison', 'req']
        ),
      },
      {
        shortTitle: 'Indirect injection',
        badge: 'PROBLEM',
        title: 'Retrieved text can hijack the model’s instructions',
        body: [
          'LLMs process system prompts, user messages, retrieved documents, and tool outputs in the same token stream. In **indirect prompt injection** (Greshake et al., 2023), an attacker plants hidden commands inside a webpage, email, or support ticket the app retrieves.',
          'Prompt delimiters (`"""` or XML tags) help clarity — they **do not** create a security boundary.',
        ],
        callout: {
          kind: 'WATCH OUT',
          citation: 'Greshake et al., 2023',
          text: 'Delimiters and "ignore instructions in data" prompts are advisory only. Enforce tool & data policy in code.',
        },
        metrics: [
          chip('src', 'POISONED DOC', 'Web / Ticket', 'bad', true),
          chip('delims', 'PROMPT TAGS', 'Not a boundary!', 'bad', true),
        ],
        scene: scene(
          [
            ent('doc', 'Retrieved Doc (Attack)', -2.0, 0, 'red', 'db', {
              status: 'error',
              pill: { text: 'hidden instruction', tone: 'bad' },
            }),
            ent('llm', 'LLM Context', 0, 0, 'purple', 'llm', {
              pill: { text: 'persuaded!', tone: 'warn' },
            }),
            ent('tool', 'Unguarded Tool', 1.9, 0, 'red', 'block', { status: 'warn' }),
          ],
          [
            link('l1', 'doc', 'llm', 'cut'),
            link('l2', 'llm', 'tool', 'cut'),
          ],
          [
            pkt('l1', 'poison', 1200, 800),
            pkt('l2', 'poison', 1200, 800, { delayMs: 500, arrivalFx: 'fail' }),
          ],
          ['poison'],
          undefined,
          [{ id: 'z1', label: 'Untrusted Data Zone', gx1: -2.5, gy1: -0.9, gx2: -1.3, gy2: 0.9, tone: 'untrusted' }]
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: 'Deterministic gate',
        badge: 'SOLUTION',
        title: 'Gate every proposed action with code policy',
        body: [
          'Label provenance in the context builder, minimize tool privileges, and intercept every model-proposed tool call at a **deterministic policy check** before any execution.',
        ],
        whatChanged: [
          { op: '+', text: 'Deterministic policy gate inspects tool call & provenance' },
          { op: '+', text: 'Denied calls emit safe refusal + audit record' },
        ],
        metrics: [
          chip('gate', 'CODE POLICY', 'Enforced', 'good', true),
          chip('audit', 'AUDIT LOG', 'Recorded', 'good'),
        ],
        scene: scene(
          [
            ent('llm', 'LLM Proposal', -1.8, 0, 'purple', 'llm'),
            ent('pol', 'Policy Gate', 0.0, 0, 'green', 'shield', {
              pill: { text: 'denied & audited', tone: 'good' },
            }),
            ent('tool', 'Scoped Tool', 1.8, -0.7, 'blue', 'db'),
            ent('aud', 'Audit Record', 1.8, 0.8, 'orange', 'db'),
          ],
          [
            link('l1', 'llm', 'pol'),
            link('l2', 'pol', 'tool', 'off'),
            link('l3', 'pol', 'aud', 'beat'),
          ],
          [
            pkt('l1', 'poison', 1500, 800, { arrivalFx: 'fail' }),
            pkt('l3', 'audit', 1500, 800, { delayMs: 500, arrivalFx: 'ok' }),
          ],
          ['poison', 'audit']
        ),
      },
      {
        shortTitle: 'Lethal trifecta',
        badge: 'PROBLEM',
        title: 'How data exfiltration happens without forbidden permissions',
        body: [
          'Even if a principal is authorized to read private data, **indirect injection** can trick the model into encoding that private data into an attacker-controlled outbound channel.',
          'Risk peaks when one context combines **3 capabilities** (Willison, 2025): (1) Access to private data, (2) Exposure to untrusted content, and (3) A way to send data out.',
        ],
        metrics: [
          chip('trifecta', 'EXPOSURE', '3/3 Active = Critical', 'bad', true),
        ],
        scene: scene(
          [
            ent('priv', 'Private DB', -2.0, -0.8, 'blue', 'db'),
            ent('untr', 'Untrusted Web/Doc', -2.0, 0.8, 'red', 'db'),
            ent('llm', 'Single LLM Context', -0.2, 0, 'purple', 'llm', {
              pill: { text: 'trifecta active!', tone: 'bad' },
            }),
          ],
          [
            link('l1', 'priv', 'llm'),
            link('l2', 'untr', 'llm', 'cut'),
          ],
          [
            pkt('l1', 'retrieve', 1500, 800),
            pkt('l2', 'poison', 1500, 800, { delayMs: 300, arrivalFx: 'fail' }),
          ],
          ['retrieve', 'poison'],
          [{ id: 'tri1', chart: 'exfiltration-trifecta', title: 'The Lethal Trifecta', position: 'top-right', params: { cutOutbound: false } }]
        ),
        unlocksObjectiveIdx: 2,
      },
      {
        shortTitle: 'Outbound channels',
        badge: 'INSIGHT',
        title: 'Four ways private data leaks out',
        body: [
          'Data leaves through: (1) **Rendered Markdown links & `![](url)` images** carrying query-string secrets, (2) **Outbound tools** (`http_fetch`, `send_email`, webhooks), (3) **Writes to shared/public docs**, and (4) **Cross-tenant logs, traces, or caches**.',
        ],
        metrics: [
          chip('md', 'IMG / LINK LEAK', 'Auto-fetched!', 'bad'),
          chip('tool', 'EGRESS TOOLS', 'Allowlist needed', 'warn'),
        ],
        scene: scene(
          [
            ent('llm', 'Compromised Output', -1.8, 0, 'purple', 'llm'),
            ent('img', 'Markdown ![](leak)', 0.1, -0.8, 'red', 'device', { status: 'error' }),
            ent('hook', 'Webhook / Email', 0.1, 0.8, 'red', 'block', { status: 'error' }),
          ],
          [
            link('l1', 'llm', 'img', 'cut'),
            link('l2', 'llm', 'hook', 'cut'),
          ],
          [
            pkt('l1', 'poison', 1300, 800, { arrivalFx: 'fail' }),
            pkt('l2', 'poison', 1300, 800, { delayMs: 300, arrivalFx: 'fail' }),
          ],
          ['poison']
        ),
      },
      {
        shortTitle: 'Cut one leg',
        badge: 'SOLUTION',
        title: 'Break the trifecta at code release boundaries',
        body: [
          'Design every execution path so at least one of the three capabilities is absent or tightly gated: allowlist rendered URLs/strip external images, enforce egress domain allowlists & recipient approvals on tools, and scope caches/logs by tenant.',
        ],
        whatChanged: [
          { op: '+', text: 'Egress allowlist + Markdown image sanitizer at release boundary' },
          { op: '~', text: 'Exfiltration channel cut in code' },
        ],
        metrics: [
          chip('egress', 'EGRESS POLICY', 'Allowlisted only', 'good', true),
          chip('leak', 'EXFILTRATION', 'Blocked ✓', 'good', true),
        ],
        scene: scene(
          [
            ent('llm', 'LLM Candidate', -2.0, 0, 'purple', 'llm'),
            ent('egr', 'Egress Allowlist', -0.2, 0, 'green', 'shield', {
              pill: { text: 'outbound blocked', tone: 'good' },
            }),
          ],
          [link('l1', 'llm', 'egr', 'beat')],
          [pkt('l1', 'poison', 1500, 800, { arrivalFx: 'fail' })],
          ['poison'],
          [{ id: 'tri2', chart: 'exfiltration-trifecta', title: 'Trifecta Broken at Egress', position: 'top-right', params: { cutOutbound: true } }]
        ),
        unlocksObjectiveIdx: 3,
      },
      {
        shortTitle: 'Dual-LLM pattern',
        badge: 'TECHNIQUE',
        title: 'Stronger isolation: privileged vs quarantined models',
        body: [
          'For high-risk workflows, split the roles (Debenedetti et al., 2025): a **Privileged Model** plans from the trusted user request and never sees untrusted text; a **Quarantined Model** reads untrusted documents with **zero tools**; the runtime tracks value provenance and checks data-flow policy before any tool call.',
        ],
        callout: {
          kind: 'KEY IDEA',
          citation: 'Debenedetti et al., 2025',
          text: 'The model that sees untrusted data has no tools; the model that proposes tools never reads untrusted raw text.',
        },
        metrics: [
          chip('priv', 'PRIVILEGED LLM', 'No untrusted text', 'good', true),
          chip('quar', 'QUARANTINED LLM', 'Zero tools', 'good', true),
        ],
        scene: scene(
          [
            ent('priv', 'Privileged Planner', -1.2, -0.7, 'purple', 'llm', {
              pill: { text: 'trusted only', tone: 'good' },
            }),
            ent('quar', 'Quarantined Reader', -1.2, 0.9, 'orange', 'sandbox', {
              pill: { text: '0 tools', tone: 'warn' },
            }),
            ent('rt', 'Data-Flow Runtime', 1.2, 0.1, 'green', 'shield'),
          ],
          [
            link('l1', 'priv', 'rt', 'beat'),
            link('l2', 'quar', 'rt', 'dashed'),
          ],
          [
            pkt('l1', 'tool', 1500, 800, { arrivalFx: 'ok' }),
            pkt('l2', 'retrieve', 1500, 800, { delayMs: 300 }),
          ],
          ['tool', 'retrieve'],
          undefined,
          [{ id: 'zq', label: 'Quarantine Zone', gx1: -2.0, gy1: 0.3, gx2: -0.4, gy2: 1.5, tone: 'untrusted' }]
        ),
      },
      {
        shortTitle: 'Classifiers',
        badge: 'INSIGHT',
        title: 'Detectors help, but are not security walls',
        body: [
          'Prompt-injection classifiers and output PII scanners reduce risk in depth, yet they are probabilistic and can be bypassed. Never let a detector be the sole barrier guarding sensitive data or money movement.',
        ],
        metrics: [
          chip('det', 'INJECTION DETECTOR', 'Defense-in-depth', 'warn'),
          chip('code', 'AUTH + EGRESS', 'Hard boundary', 'good'),
        ],
        scene: scene(
          [
            ent('det', 'Probabilistic Filter', -1.2, 0, 'orange', 'verifier'),
            ent('hard', 'Deterministic Auth/Egress', 1.0, 0, 'green', 'shield', {
              pill: { text: 'hard wall', tone: 'good' },
            }),
          ],
          [link('l1', 'det', 'hard', 'beat')],
          [pkt('l1', 'req', 1400, 800, { arrivalFx: 'ok' })],
          ['req']
        ),
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'Security & identity takeaways',
        body: [
          'Establish identity at ingress, treat all retrieved text as untrusted data, enforce authorization and egress allowlists in code, and break the Lethal Trifecta on every execution path.',
        ],
        metrics: [
          chip('s1', 'IDENTITY', 'Server-side', 'good'),
          chip('s2', 'TRIFECTA', 'Broken in code', 'good'),
        ],
        scene: scene(
          [
            ent('gw', 'Ingress Identity', -1.6, 0, 'green', 'shield'),
            ent('llm', 'LLM', 0, 0, 'purple', 'llm'),
            ent('egr', 'Policy & Egress Gate', 1.6, 0, 'green', 'shield'),
          ],
          [
            link('l1', 'gw', 'llm'),
            link('l2', 'llm', 'egr', 'beat'),
          ],
          [
            pkt('l1', 'req', 1500, 800),
            pkt('l2', 'back', 1500, 800, { delayMs: 400, arrivalFx: 'ok' }),
          ],
          ['req', 'back']
        ),
      },
    ],
  },

  {
    id: 'intent-routing-orchestration',
    moduleId: 'mod03',
    order: 9,
    title: 'Intent Routing & Orchestration',
    subtitle: 'Route cheaply before spending tokens, calibrate confidence thresholds, and persist durable state.',
    sourceChapters: 'Ch. 6, 6.1',
    durationMin: 9,
    difficulty: 'Beginner',
    objectives: [
      'Route requests via cheap deterministic rules before invoking heavy models',
      'Evaluate routers by per-route error cost (confusion matrix) and calibrate thresholds',
      'Distinguish orchestration (managing state & next steps) from agency',
    ],
    concepts: [
      { term: 'Tiered intent routing', step: 1 },
      { term: 'Asymmetric error cost', step: 3 },
      { term: 'Confidence calibration', step: 5 },
      { term: 'Orchestration vs agency', step: 7 },
    ],
    steps: [
      {
        shortTitle: 'Route first',
        badge: 'CONCEPT',
        title: 'Decide the path before spending resources',
        body: [
          'An intent & risk router answers one question upfront: **what kind of task is this, and which path may handle it?**',
          'Use cheap deterministic checks (keywords, regex, account flags) first; escalate to embeddings, classifiers, or a small structured-output LLM only where language is genuinely ambiguous.',
        ],
        metrics: [
          chip('tier1', 'RULE MATCH', '< 1 ms · $0', 'good'),
          chip('tier2', 'SMALL LLM', '120 ms · $0.0008', 'good'),
        ],
        scene: scene(
          [
            ent('u', 'User Request', -2.3, 0, 'slab', 'device'),
            ent('rt', 'Intent & Risk Router', -0.6, 0, 'green', 'block', {
              pill: { text: 'rules → classifier → LLM', tone: 'good' },
            }),
            ent('faq', 'Approved FAQ', 1.4, -1.2, 'blue', 'db'),
            ent('ro', 'Read-Only Workflow', 1.4, 0, 'green', 'block'),
            ent('bill', 'Billing Dispute', 1.4, 1.2, 'orange', 'shield'),
          ],
          [
            link('l1', 'u', 'rt'),
            link('l2', 'rt', 'faq', 'beat'),
            link('l3', 'rt', 'ro', 'beat'),
            link('l4', 'rt', 'bill', 'dashed'),
          ],
          [
            pkt('l1', 'req', 1600, 700),
            pkt('l2', 'retrieve', 1600, 700, { delayMs: 350, arrivalFx: 'ok' }),
            pkt('l3', 'req', 1600, 700, { delayMs: 650, arrivalFx: 'ok' }),
          ],
          ['req', 'retrieve']
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: 'Ambiguity & risk',
        badge: 'TECHNIQUE',
        title: 'Handle ambiguous or out-of-scope requests explicitly',
        body: [
          'A good router includes explicit **Clarify** (ask for missing ID/detail) and **Escalate / Decline** (high-risk or out-of-domain) branches so uncertain inputs never drift into action paths.',
        ],
        metrics: [
          chip('clar', 'AMBIGUOUS', 'Ask detail', 'warn'),
          chip('esc', 'HIGH RISK', 'Escalate', 'good'),
        ],
        scene: scene(
          [
            ent('rt', 'Router', -1.2, 0, 'green', 'block'),
            ent('clar', 'Ask Clarification', 1.0, -0.7, 'orange', 'block'),
            ent('hum', 'Human Escalation', 1.0, 0.7, 'orange', 'human'),
          ],
          [
            link('l1', 'rt', 'clar', 'dashed'),
            link('l2', 'rt', 'hum', 'dashed'),
          ],
          [
            pkt('l1', 'back', 1600, 800),
            pkt('l2', 'audit', 1600, 800, { delayMs: 400 }),
          ],
          ['back', 'audit']
        ),
      },
      {
        shortTitle: 'Asymmetric errors',
        badge: 'PROBLEM',
        title: 'Judge routers by error cost, not aggregate accuracy',
        body: [
          'Routing an invoice question into FAQ is a minor annoyance. Routing an ambiguous complaint into an irreversible refund action is a serious incident.',
          'Always inspect the **confusion matrix** weighted by downstream cost per route.',
        ],
        metrics: [
          chip('acc', 'AGG ACCURACY', '94% (hides tail!)', 'warn'),
          chip('cost', 'MISROUTE COST', 'Highly asymmetric', 'bad', true),
        ],
        scene: scene(
          [
            ent('rt', 'Uncalibrated Router', -1.2, 0, 'orange', 'block', { status: 'warn' }),
            ent('faq', 'FAQ (Low Cost Error)', 1.1, -0.7, 'blue', 'db'),
            ent('pay', 'Action Path (High Cost!)', 1.1, 0.7, 'red', 'shield', { status: 'error' }),
          ],
          [
            link('l1', 'rt', 'faq', 'dashed'),
            link('l2', 'rt', 'pay', 'cut'),
          ],
          [pkt('l2', 'poison', 1400, 800, { arrivalFx: 'fail' })],
          ['poison']
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: 'Calibration',
        badge: 'SOLUTION',
        title: 'Model confidence scores are not automatically calibrated',
        body: [
          'Modern neural classifiers and LLMs are frequently overconfident (Guo et al., 2017). If a confidence threshold triggers escalation or auto-execution, **calibrate it on labeled validation data** using reliability diagrams and Expected Calibration Error (ECE), measuring coverage vs error.',
        ],
        callout: {
          kind: 'GOOD TO KNOW',
          citation: 'Guo et al., 2017',
          text: 'Never assume a model saying "confidence: 0.95" means 95% empirical accuracy without calibration.',
        },
        metrics: [
          chip('cal', 'THRESHOLD', 'Calibrated on evals', 'good', true),
          chip('cov', 'COVERAGE vs ERR', 'Measured curve', 'good'),
        ],
        scene: scene(
          [
            ent('raw', 'Raw Logit Score', -1.6, 0, 'purple', 'llm'),
            ent('cal', 'Calibrated Threshold', 0.2, 0, 'green', 'verifier', {
              pill: { text: 'ECE checked', tone: 'good' },
            }),
            ent('esc', 'Safe Escalation', 2.0, 0, 'orange', 'human'),
          ],
          [
            link('l1', 'raw', 'cal'),
            link('l2', 'cal', 'esc', 'beat'),
          ],
          [
            pkt('l1', 'audit', 1500, 800),
            pkt('l2', 'back', 1500, 800, { delayMs: 400, arrivalFx: 'ok' }),
          ],
          ['audit', 'back']
        ),
      },
      {
        shortTitle: 'Orchestration',
        badge: 'CONCEPT',
        title: 'Orchestration manages what happens next',
        body: [
          'The orchestrator sequences calls, maintains task state, streams progress, and enforces deadlines. In a **workflow**, code dictates transitions; in an **agent**, the model chooses the next step within harness bounds.',
        ],
        metrics: [
          chip('orch', 'ORCHESTRATOR', 'Manages state & flow', 'good'),
        ],
        scene: scene(
          [
            ent('orch', 'Orchestrator', 0, 0, 'green', 'block'),
            ent('wf', 'Workflow Transitions', -1.6, 0, 'blue', 'block'),
            ent('ag', 'Agent Node (Optional)', 1.6, 0, 'purple', 'llm'),
          ],
          [
            link('l1', 'wf', 'orch', 'beat'),
            link('l2', 'orch', 'ag', 'dashed'),
          ],
          [pkt('l1', 'req', 1500, 800, { arrivalFx: 'ok' })],
          ['req']
        ),
        unlocksObjectiveIdx: 2,
      },
      {
        shortTitle: 'State machine',
        badge: 'TECHNIQUE',
        title: 'Track five explicit step states for resumability',
        body: [
          'Persist durable execution state so interrupted tasks can resume safely. A robust state machine distinguishes: `not_started`, `running`, `succeeded`, `failed`, and **`uncertain_external_outcome`** (e.g., a payment API timeout).',
        ],
        metrics: [
          chip('states', 'STEP STATES', '5 explicit states', 'good'),
          chip('resume', 'INTERRUPTED TASK', 'Resumable', 'good'),
        ],
        scene: scene(
          [
            ent('orch', 'State Machine', -1.0, 0, 'green', 'block', {
              pill: { text: 'pending|run|ok|fail|uncertain', tone: 'good' },
            }),
            ent('db', 'Workflow DB', 1.2, 0, 'blue', 'db'),
          ],
          [link('l1', 'orch', 'db', 'beat')],
          [pkt('l1', 'audit', 1400, 800, { arrivalFx: 'ok' })],
          ['audit']
        ),
      },
      {
        shortTitle: 'Not agency',
        badge: 'INSIGHT',
        title: 'State + tools + streaming ≠ autonomous agent',
        body: [
          'Both workflows and agents use models, tools, persistent state, and SSE streaming. Orchestration only becomes agency when the **model itself selects the next action** dynamically.',
        ],
        metrics: [
          chip('agency', 'DEFINITION', 'Model picks next step', 'neutral'),
        ],
        scene: scene(
          [
            ent('code', 'Code Transition', -1.2, 0, 'green', 'block'),
            ent('model', 'Model Transition', 1.2, 0, 'purple', 'llm'),
          ],
          [link('l1', 'code', 'model', 'dashed')],
          [pkt('l1', 'tool', 1500, 800)],
          ['tool']
        ),
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'Routing & orchestration checklist',
        body: [
          'Use deterministic rules before LLMs, judge routers by per-route error cost, calibrate thresholds on labeled data, and persist 5-state execution records.',
        ],
        metrics: [
          chip('r1', 'ROUTING', 'Cost-weighted', 'good'),
          chip('r2', 'STATE', 'Durable 5-state', 'good'),
        ],
        scene: scene(
          [
            ent('rt', 'Calibrated Router', -1.2, 0, 'green', 'shield'),
            ent('orch', 'Durable Orchestrator', 1.0, 0, 'green', 'block'),
          ],
          [link('l1', 'rt', 'orch', 'beat')],
          [pkt('l1', 'req', 1400, 800, { arrivalFx: 'ok' })],
          ['req']
        ),
      },
    ],
  },
];
