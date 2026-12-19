import type { Lesson } from '../../engine/types';
import { chip, ent, link, pkt, scene } from './helpers';

export const MOD04_LESSONS: Lesson[] = [
  {
    id: 'state-vs-context',
    moduleId: 'mod04',
    order: 10,
    title: 'State vs Context Engineering',
    subtitle: 'Why the context window is an ephemeral per-call view, how to budget 16K tokens, and compaction ordering.',
    sourceChapters: 'Ch. 7.1–7.5',
    durationMin: 11,
    difficulty: 'Intermediate',
    objectives: [
      'Separate authoritative persistent state (6 stores) from the per-call context window',
      'Budget every context segment including reserved output and safety headroom',
      'Mitigate "Lost in the Middle" and order the 4 long-task context management techniques',
    ],
    concepts: [
      { term: 'State vs context window', step: 1 },
      { term: 'Context token budget', step: 3 },
      { term: 'Lost in the Middle', step: 5 },
      { term: 'Compaction vs typed state', step: 7 },
    ],
    steps: [
      {
        shortTitle: '6 state types',
        badge: 'CONCEPT',
        title: 'State is not the context window',
        body: [
          'Even if a provider gives you a conversation ID, your application owns authoritative state across six stores: **Conversation store**, **Task/Workflow DB**, **Authoritative Business Systems**, **User Profile store**, **Runtime Budget state**, and the ephemeral **Per-Call Model Input**.',
        ],
        metrics: [
          chip('auth', 'SYSTEM OF RECORD', 'Application DBs', 'good'),
          chip('win', 'CONTEXT WINDOW', 'Per-call view', 'neutral'),
        ],
        scene: scene(
          [
            ent('conv', 'Conversation DB', -2.0, -1.0, 'blue', 'db'),
            ent('task', 'Task State DB', -2.0, 0.2, 'blue', 'db'),
            ent('biz', 'Business Systems', -2.0, 1.3, 'blue', 'db'),
            ent('cb', 'Context Builder', 0.0, 0.1, 'green', 'context-bar'),
            ent('llm', 'LLM Window', 1.9, 0.1, 'purple', 'llm'),
          ],
          [
            link('l1', 'conv', 'cb'),
            link('l2', 'task', 'cb'),
            link('l3', 'biz', 'cb'),
            link('l4', 'cb', 'llm', 'beat'),
          ],
          [
            pkt('l1', 'retrieve', 1700, 700),
            pkt('l2', 'retrieve', 1700, 700, { delayMs: 200 }),
            pkt('l4', 'prefill', 1700, 800, { delayMs: 650, arrivalFx: 'ok' }),
          ],
          ['retrieve', 'prefill']
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: 'Request envelope',
        badge: 'TECHNIQUE',
        title: 'Populate trusted bounds in the request envelope',
        body: [
          'Infrastructure builds a trusted envelope (`request_id`, `tenant_id`, `principal_id`, `deadline_ms`, `max_model_calls`, `max_output_tokens`, `policy_version`). The model receives only the slice required for its semantic task.',
        ],
        metrics: [
          chip('env', 'ENVELOPE', 'Tenant + Deadlines', 'good'),
        ],
        scene: scene(
          [
            ent('gw', 'Trusted Envelope', -1.4, 0, 'green', 'shield', {
              pill: { text: 'req_001 · 8000ms', tone: 'good' },
            }),
            ent('cb', 'Context Builder', 0.4, 0, 'green', 'context-bar'),
            ent('llm', 'Minimal Model View', 2.0, 0, 'purple', 'llm'),
          ],
          [
            link('l1', 'gw', 'cb'),
            link('l2', 'cb', 'llm', 'beat'),
          ],
          [
            pkt('l1', 'req', 1500, 700),
            pkt('l2', 'prefill', 1500, 700, { delayMs: 350, arrivalFx: 'ok' }),
          ],
          ['req', 'prefill']
        ),
      },
      {
        shortTitle: 'Budget formula',
        badge: 'CONCEPT',
        title: 'Budget the window and reserve output room',
        body: [
          'For window capacity $C$: $$N_{system}+N_{tools}+N_{history}+N_{retrieval}+N_{request}+N_{reserved\\ output}\\leq C$$',
          'Never fill 100% of $C$ with input tokens — reserve explicit space for `reserved_output` (e.g., 2,500 tok) plus safety headroom (2,584 tok) inside a 16,384-token budget.',
        ],
        metrics: [
          chip('cap', 'WINDOW C', '16,384 tok', 'neutral'),
          chip('out', 'RESERVED OUT', '2,500 tok', 'good', true),
          chip('head', 'HEADROOM', '2,584 tok', 'good', true),
        ],
        scene: scene(
          [
            ent('cb', 'Context Budget', -1.5, 0, 'green', 'context-bar', {
              segments: [
                { label: 'Sys', pct: 8, color: 'green' },
                { label: 'Tools', pct: 12, color: 'orange' },
                { label: 'Hist', pct: 18, color: 'purple' },
                { label: 'RAG', pct: 37, color: 'blue' },
                { label: 'Out', pct: 25, color: 'slab' },
              ],
            }),
          ],
          [],
          [],
          [],
          [{ id: 'cb1', chart: 'context-budget', title: '16,384-Token Context Budget', position: 'top-right', params: {} }]
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: 'Truncation fail',
        badge: 'PROBLEM',
        title: 'Filling the window squeezes out output or drops rules',
        body: [
          'If retrieval balloons to 14,000 tokens without a strict segment cap, either the output gets cut off mid-JSON or silent truncation drops system policies or recent turns.',
        ],
        metrics: [
          chip('rag', 'RETRIEVAL BLOAT', '14,000 tok!', 'bad', true),
          chip('out', 'AVAILABLE OUT', 'Truncated', 'bad', true),
        ],
        scene: scene(
          [
            ent('cb', 'Overflowed Context', -1.2, 0, 'red', 'context-bar', {
              status: 'error',
              segments: [
                { label: 'RAG Overflow', pct: 88, color: 'red' },
                { label: 'Out?', pct: 12, color: 'slab' },
              ],
              pill: { text: 'output squeezed!', tone: 'bad' },
            }),
            ent('llm', 'LLM', 1.2, 0, 'purple', 'llm', { status: 'warn' }),
          ],
          [link('l1', 'cb', 'llm', 'cut')],
          [pkt('l1', 'poison', 1400, 800, { arrivalFx: 'fail' })],
          ['poison']
        ),
      },
      {
        shortTitle: 'Lost in middle',
        badge: 'INSIGHT',
        title: 'Context quality beats context volume',
        body: [
          'Even in long-context models, controlled multi-document QA tests show accuracy is highest when key facts sit at the **beginning or end** of the prompt and drops sharply in the **middle** (Liu et al., 2024).',
          'Stuffing irrelevant chunks raises cost, increases latency, and actively degrades reasoning accuracy.',
        ],
        callout: {
          kind: 'KEY IDEA',
          citation: 'Liu et al., 2024',
          text: 'More tokens can lower answer quality as well as raise cost. Select for the task, do not dump everything.',
        },
        metrics: [
          chip('pos', 'EVIDENCE PLACEMENT', 'Start / End best', 'warn'),
        ],
        scene: scene(
          [
            ent('cb', 'Long Context', -1.5, 0, 'orange', 'context-bar'),
          ],
          [],
          [],
          [],
          [{ id: 'cb2', chart: 'context-budget', title: 'Lost-in-the-Middle Effect', position: 'top-right', params: {} }]
        ),
        unlocksObjectiveIdx: 2,
      },
      {
        shortTitle: '4 long-task tools',
        badge: 'TECHNIQUE',
        title: 'Managing context over long conversations',
        body: [
          'Four tools manage overflow, each with a trade-off: **1. Sliding window** (drops early constraints), **2. Summarization/compaction** (lossy; repeated re-summarization compounds drift), **3. Retrieval memory** (scoped by tenant/expiry), and **4. Artifact references** (store huge tool outputs externally with a handle + slice-read tool).',
        ],
        metrics: [
          chip('t1', 'TYPED STATE', 'Exact facts', 'good'),
          chip('t2', 'ARTIFACTS', 'Handle + slice', 'good'),
        ],
        scene: scene(
          [
            ent('state', '1. Typed Task State', -1.8, -0.8, 'blue', 'db'),
            ent('art', '2. Artifact Store', -1.8, 0.8, 'blue', 'db'),
            ent('ret', '3. Retrieval Memory', 0.2, -0.8, 'green', 'block'),
            ent('sum', '4. Source Summary', 0.2, 0.8, 'orange', 'block'),
            ent('cb', 'Context Builder', 2.0, 0, 'green', 'context-bar'),
          ],
          [
            link('l1', 'state', 'cb', 'beat'),
            link('l2', 'art', 'cb'),
            link('l3', 'ret', 'cb'),
            link('l4', 'sum', 'cb', 'dashed'),
          ],
          [
            pkt('l1', 'retrieve', 1600, 800, { arrivalFx: 'ok' }),
            pkt('l2', 'retrieve', 1600, 800, { delayMs: 300 }),
          ],
          ['retrieve']
        ),
      },
      {
        shortTitle: 'Practical order',
        badge: 'SOLUTION',
        title: 'Use typed state first, lossy compaction last',
        body: [
          'Follow a strict priority order: **typed task state first** (exact IDs, amounts, constraints), **artifact references** for large payloads, **retrieval** for long-tail history, and **summarization last** — always summarizing from source records rather than summarizing prior summaries.',
          'Never let a free-text summary become the system of record for money or permissions.',
        ],
        metrics: [
          chip('order', 'PRIORITY', 'Typed → Artifact → Ret → Sum', 'good', true),
        ],
        scene: scene(
          [
            ent('typed', 'Exact Typed Facts', -1.4, 0, 'blue', 'db', {
              pill: { text: 'never summarized away', tone: 'good' },
            }),
            ent('cb', 'Bounded Window', 1.0, 0, 'green', 'context-bar'),
          ],
          [link('l1', 'typed', 'cb', 'beat')],
          [pkt('l1', 'retrieve', 1400, 800, { arrivalFx: 'ok' })],
          ['retrieve']
        ),
      },
      {
        shortTitle: 'Measure compaction',
        badge: 'INSIGHT',
        title: 'Token savings must survive task evaluation',
        body: [
          'Compaction that cuts 40% of input tokens is a net loss if task completion drops 10 points. Measure end-to-end success with and without each compaction rule on your eval dataset.',
        ],
        metrics: [
          chip('eval', 'EVAL CHECK', 'Quality vs Tokens', 'good'),
        ],
        scene: scene(
          [
            ent('c', 'Compactor', -1.0, 0, 'green', 'block'),
            ent('ev', 'Task Eval Suite', 1.0, 0, 'orange', 'verifier'),
          ],
          [link('l1', 'c', 'ev', 'beat')],
          [pkt('l1', 'audit', 1500, 800, { arrivalFx: 'ok' })],
          ['audit']
        ),
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'Context engineering summary',
        body: [
          'Keep authoritative state in code-owned stores, reserve output tokens explicitly, place high-value facts outside the middle, and prioritize typed state + artifact handles over lossy summaries.',
        ],
        metrics: [
          chip('r1', 'STATE', 'DB-owned', 'good'),
          chip('r2', 'BUDGET', 'Output reserved', 'good'),
        ],
        scene: scene(
          [
            ent('db', 'Authoritative Stores', -1.4, 0, 'blue', 'db'),
            ent('cb', 'Context Builder', 0.2, 0, 'green', 'context-bar'),
            ent('llm', 'LLM', 1.8, 0, 'purple', 'llm'),
          ],
          [
            link('l1', 'db', 'cb'),
            link('l2', 'cb', 'llm', 'beat'),
          ],
          [
            pkt('l1', 'retrieve', 1500, 700),
            pkt('l2', 'prefill', 1500, 700, { delayMs: 350, arrivalFx: 'ok' }),
          ],
          ['retrieve', 'prefill']
        ),
      },
    ],
  },

  {
    id: 'retrieval-grounding-rag',
    moduleId: 'mod04',
    order: 11,
    title: 'Retrieval & Grounding (RAG)',
    subtitle: 'Offline ingestion vs online retrieval, choosing sources of truth, pre-retrieval ACLs, and hybrid RRF.',
    sourceChapters: 'Ch. 8.1–8.5',
    durationMin: 12,
    difficulty: 'Intermediate',
    objectives: [
      'Design separate offline ingestion and online access-scoped retrieval pipelines',
      'Pick the right source of truth (policy docs vs live transactional APIs vs codebase)',
      'Fuse dense and lexical rankings cleanly using Reciprocal Rank Fusion ($k=60$)',
      'Evaluate retrieval (Recall@k, MRR, nDCG) separately from generation (faithfulness)',
    ],
    concepts: [
      { term: 'Offline vs online RAG', step: 1 },
      { term: 'Sources of truth', step: 3 },
      { term: 'Pre-retrieval ACL filtering', step: 4 },
      { term: 'Reciprocal Rank Fusion (RRF)', step: 6 },
      { term: 'nDCG & RAGAS metrics', step: 8 },
    ],
    steps: [
      {
        shortTitle: 'Offline ingestion',
        badge: 'CONCEPT',
        title: 'Retrieval quality is decided largely at ingestion time',
        body: [
          'RAG (Lewis et al., 2020) splits into **Offline Ingestion** and **Online Request**. Offline: parse & normalize documents, split along structural boundaries (headings, tables, code), attach metadata (`source_id`, `version`, `access_scope`, `timestamp`), and populate both **Vector** and **Lexical** indexes.',
        ],
        metrics: [
          chip('chunk', 'CHUNKING', 'Structure-aware', 'good'),
          chip('meta', 'METADATA', 'Scope + Version', 'good'),
        ],
        scene: scene(
          [
            ent('docs', 'Raw Docs', -2.3, 0, 'slab', 'db'),
            ent('parse', 'Parse & Chunk', -0.9, 0, 'green', 'block'),
            ent('emb', 'Embedder', 0.6, -0.7, 'purple', 'block'),
            ent('vdb', 'Vector Index', 2.0, -0.7, 'blue', 'db'),
            ent('bm25', 'Lexical Index', 2.0, 0.7, 'blue', 'db'),
          ],
          [
            link('l1', 'docs', 'parse'),
            link('l2', 'parse', 'emb'),
            link('l3', 'emb', 'vdb'),
            link('l4', 'parse', 'bm25'),
          ],
          [
            pkt('l1', 'retrieve', 1600, 700),
            pkt('l2', 'prefill', 1600, 700, { delayMs: 300 }),
            pkt('l3', 'audit', 1600, 700, { delayMs: 650, arrivalFx: 'ok' }),
            pkt('l4', 'audit', 1600, 700, { delayMs: 450, arrivalFx: 'ok' }),
          ],
          ['retrieve', 'prefill', 'audit'],
          undefined,
          [{ id: 'zoff', label: 'Offline Ingestion Pipeline', gx1: -2.6, gy1: -1.3, gx2: 2.4, gy2: 1.3, tone: 'offline' }]
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: 'Online path',
        badge: 'TECHNIQUE',
        title: 'Online retrieval, reranking, and citation check',
        body: [
          'Online: prepare query, run **access-scoped** vector + lexical lookups, fuse & rerank candidates, inject bounded chunks with source IDs into the LLM, and validate citations/grounding on exit.',
        ],
        metrics: [
          chip('rerank', 'RERANKING', 'Top-k precision', 'good'),
          chip('cite', 'GROUNDING', 'Source-checked', 'good'),
        ],
        scene: scene(
          [
            ent('q', 'Query + ACL', -2.3, 0, 'green', 'shield'),
            ent('vdb', 'Vector DB', -0.7, -0.8, 'blue', 'db'),
            ent('bm25', 'Lexical DB', -0.7, 0.8, 'blue', 'db'),
            ent('rr', 'Fuse & Rerank', 0.8, 0, 'green', 'block'),
            ent('llm', 'LLM + Citations', 2.3, 0, 'purple', 'llm'),
          ],
          [
            link('l1', 'q', 'vdb'),
            link('l2', 'q', 'bm25'),
            link('l3', 'vdb', 'rr'),
            link('l4', 'bm25', 'rr'),
            link('l5', 'rr', 'llm', 'beat'),
          ],
          [
            pkt('l1', 'req', 1800, 700),
            pkt('l2', 'req', 1800, 700),
            pkt('l3', 'retrieve', 1800, 700, { delayMs: 400 }),
            pkt('l4', 'retrieve', 1800, 700, { delayMs: 400 }),
            pkt('l5', 'prefill', 1800, 700, { delayMs: 850, arrivalFx: 'ok' }),
          ],
          ['req', 'retrieve', 'prefill']
        ),
      },
      {
        shortTitle: 'Sources of truth',
        badge: 'INSIGHT',
        title: 'RAG is NOT a substitute for live transactional APIs',
        body: [
          'Match the evidence source to the question: **"What is our refund policy?"** → versioned policy docs. **"What was I charged?"** → live authorized billing API. **"Why did CI fail?"** → codebase, logs, test output. **"What did I ask earlier?"** → conversation store.',
        ],
        metrics: [
          chip('pol', 'POLICY Q', 'Versioned docs', 'good'),
          chip('tx', 'CHARGES Q', 'Live Billing API', 'good', true),
        ],
        scene: scene(
          [
            ent('rt', 'Source Router', -1.5, 0, 'green', 'block'),
            ent('docs', 'Policy Docs (RAG)', 0.9, -0.9, 'blue', 'db'),
            ent('api', 'Live Billing API', 0.9, 0.9, 'blue', 'block', {
              pill: { text: 'exact current state', tone: 'good' },
            }),
          ],
          [
            link('l1', 'rt', 'docs', 'beat'),
            link('l2', 'rt', 'api', 'beat'),
          ],
          [
            pkt('l1', 'retrieve', 1500, 800, { arrivalFx: 'ok' }),
            pkt('l2', 'tool', 1500, 800, { delayMs: 350, arrivalFx: 'ok' }),
          ],
          ['retrieve', 'tool']
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: 'Pre-retrieval ACL',
        badge: 'SOLUTION',
        title: 'Filter authorization INSIDE the retrieval query',
        body: [
          'Never retrieve top-10 chunks globally and filter tenant permissions afterward — unauthorized snippets can still leak into context or starve the user of valid top-k slots. Enforce `tenant_id` and `access_scope` inside the index query itself.',
        ],
        callout: {
          kind: 'DESIGN RULE',
          text: 'Filter by access scope before evidence ever reaches the reranker or model context.',
        },
        metrics: [
          chip('acl', 'ACL FILTER', 'Pre-retrieval', 'good', true),
          chip('leak', 'TENANT LEAK', 'Zero', 'good'),
        ],
        scene: scene(
          [
            ent('u', 'User (tenant_a)', -2.0, 0, 'slab', 'device'),
            ent('acl', 'ACL Scope Filter', -0.3, 0, 'green', 'shield', {
              pill: { text: 'WHERE tenant=a', tone: 'good' },
            }),
            ent('vdb', 'Multi-Tenant Index', 1.5, 0, 'blue', 'db'),
          ],
          [
            link('l1', 'u', 'acl'),
            link('l2', 'acl', 'vdb', 'beat'),
          ],
          [
            pkt('l1', 'req', 1500, 700),
            pkt('l2', 'req', 1500, 750, { delayMs: 200 }),
            pkt('l2', 'retrieve', 1500, 800, { reverse: true, delayMs: 550, arrivalFx: 'ok' }),
          ],
          ['req', 'retrieve']
        ),
      },
      {
        shortTitle: 'Hybrid search',
        badge: 'TECHNIQUE',
        title: 'Why combine dense and lexical retrieval?',
        body: [
          'Dense embeddings excel at semantic paraphrases; lexical BM25 excels at exact error codes, invoice IDs, SKUs, and uncommon names. Combining both avoids blind spots in either.',
        ],
        metrics: [
          chip('dense', 'DENSE', 'Semantic match', 'good'),
          chip('bm25', 'LEXICAL (BM25)', 'Exact IDs & terms', 'good'),
        ],
        scene: scene(
          [
            ent('d', 'Dense Vector', -1.2, -0.7, 'purple', 'db'),
            ent('l', 'Lexical BM25', -1.2, 0.7, 'blue', 'db'),
            ent('f', 'Rank Fusion', 1.0, 0, 'green', 'block'),
          ],
          [
            link('l1', 'd', 'f', 'beat'),
            link('l2', 'l', 'f', 'beat'),
          ],
          [
            pkt('l1', 'retrieve', 1400, 800),
            pkt('l2', 'retrieve', 1400, 800, { delayMs: 250 }),
          ],
          ['retrieve']
        ),
      },
      {
        shortTitle: 'RRF fusion',
        badge: 'CONCEPT',
        title: 'Worked example: Reciprocal Rank Fusion ($k=60$)',
        body: [
          'Cosine similarity and BM25 scores live on incompatible scales. **RRF** (Cormack et al., 2009) fuses ranks cleanly without score normalization: $$RRF(d)=\\sum_{r\\in R}\\frac{1}{k+rank_r(d)}$$',
          'Dense `[D3, D1, D7, D2]` + Lexical `[D1, D9, D3, D4]` with $k=60$ puts **D1 (#1, 0.0325)** and **D3 (#2, 0.0323)** ahead of single-retriever D9 (0.0161).',
        ],
        metrics: [
          chip('k', 'RRF k', '60', 'neutral'),
          chip('top', 'FUSED #1', 'D1 (0.0325)', 'good', true),
          chip('tie', 'TIEBREAK', 'Deterministic', 'good'),
        ],
        scene: scene(
          [
            ent('d', 'Dense [D3,D1,D7]', -2.0, -0.6, 'purple', 'db'),
            ent('l', 'BM25 [D1,D9,D3]', -2.0, 0.6, 'blue', 'db'),
            ent('rrf', 'RRF Merger', -0.2, 0, 'green', 'block', {
              pill: { text: '1/(60+rank)', tone: 'good' },
            }),
          ],
          [
            link('l1', 'd', 'rrf'),
            link('l2', 'l', 'rrf'),
          ],
          [pkt('l1', 'retrieve', 1400, 800, { arrivalFx: 'ok' })],
          ['retrieve'],
          [{ id: 'rrf1', chart: 'rrf-fusion', title: 'RRF Rank Fusion (k=60)', position: 'top-right', params: {} }]
        ),
        unlocksObjectiveIdx: 2,
      },
      {
        shortTitle: 'Chunking knobs',
        badge: 'TRADE-OFF',
        title: 'Chunk size, overlap, parent retrieval & re-embedding',
        body: [
          'Small chunks match precisely but lose context; large chunks keep context but dilute embeddings. **Parent retrieval** matches on small chunks and passes the enclosing section to the LLM.',
          'Never mix two different embedding model versions in one vector index — re-embed the full corpus on upgrade.',
        ],
        metrics: [
          chip('par', 'PARENT RET', 'Match small, pass parent', 'good'),
          chip('emb', 'EMBED VERSION', 'Never mix!', 'warn'),
        ],
        scene: scene(
          [
            ent('sm', 'Small Child Chunk', -1.2, 0, 'blue', 'db'),
            ent('p', 'Enclosing Parent Section', 1.0, 0, 'green', 'context-bar'),
          ],
          [link('l1', 'sm', 'p', 'beat')],
          [pkt('l1', 'retrieve', 1400, 800, { arrivalFx: 'ok' })],
          ['retrieve']
        ),
      },
      {
        shortTitle: 'Retrieval evals',
        badge: 'CONCEPT',
        title: 'Measure Recall@k, MRR, and nDCG separately',
        body: [
          '$Recall@k$ checks if relevant evidence was found; **MRR** averages $1/r_q$ for the first hit; **nDCG@k** (Järvelin & Kekäläinen, 2002) rewards putting higher-graded hits earlier: $DCG@k=\\sum_{i=1}^k \\frac{rel_i}{\\log_2(i+1)}$.',
        ],
        metrics: [
          chip('rec', 'RECALL@K', 'Found?', 'good'),
          chip('ndcg', 'nDCG@3', '0.94 (order)', 'good'),
        ],
        scene: scene(
          [
            ent('ret', 'Top-k Candidates', -1.2, 0, 'blue', 'db'),
            ent('ev', 'Retrieval Metrics', 1.0, 0, 'orange', 'verifier', {
              pill: { text: 'Recall@k · MRR · nDCG', tone: 'good' },
            }),
          ],
          [link('l1', 'ret', 'ev', 'beat')],
          [pkt('l1', 'audit', 1500, 800, { arrivalFx: 'ok' })],
          ['audit']
        ),
        unlocksObjectiveIdx: 3,
      },
      {
        shortTitle: 'Generation evals',
        badge: 'INSIGHT',
        title: 'Evaluate faithfulness and relevance independently',
        body: [
          'A system can achieve `Recall@5 = 0.96` and still hallucinate claims, or have weak retrieval and guess from pretraining weights. Track **Faithfulness** (claims supported by context), **Answer Relevance**, and **Context Relevance** (Es et al., 2024).',
        ],
        metrics: [
          chip('faith', 'FAITHFULNESS', 'Supported claims', 'good'),
          chip('abst', 'ABSTENTION', 'When missing', 'good'),
        ],
        scene: scene(
          [
            ent('ctx', 'Evidence Chunks', -1.4, -0.6, 'blue', 'db'),
            ent('ans', 'Generated Answer', -1.4, 0.7, 'purple', 'llm'),
            ent('ragas', 'Faithfulness Check', 1.0, 0, 'orange', 'verifier'),
          ],
          [
            link('l1', 'ctx', 'ragas'),
            link('l2', 'ans', 'ragas'),
          ],
          [pkt('l2', 'audit', 1500, 800, { arrivalFx: 'ok' })],
          ['audit']
        ),
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'Retrieval & grounding takeaways',
        body: [
          'Use docs for policy and live APIs for transactions, enforce ACLs inside the retrieval query, fuse dense + lexical via RRF, and evaluate retrieval separately from generation.',
        ],
        metrics: [
          chip('r1', 'HYBRID', 'Dense + BM25 + RRF', 'good'),
          chip('r2', 'ACL', 'Pre-retrieval', 'good'),
        ],
        scene: scene(
          [
            ent('acl', 'Scoped Query', -1.6, 0, 'green', 'shield'),
            ent('hyb', 'Hybrid + RRF', 0, 0, 'blue', 'db'),
            ent('val', 'Grounded Answer', 1.6, 0, 'orange', 'verifier'),
          ],
          [
            link('l1', 'acl', 'hyb'),
            link('l2', 'hyb', 'val', 'beat'),
          ],
          [
            pkt('l1', 'req', 1500, 700),
            pkt('l2', 'back', 1500, 700, { delayMs: 400, arrivalFx: 'ok' }),
          ],
          ['req', 'back']
        ),
      },
    ],
  },

  {
    id: 'rag-diagnostics',
    moduleId: 'mod04',
    order: 12,
    title: 'RAG Failure Modes & Diagnostics',
    subtitle: 'Isolate and fix all 6 RAG production failure modes — from retrieval misses to buried evidence and stale indexes.',
    sourceChapters: 'Ch. 8.3, 8.6',
    durationMin: 9,
    difficulty: 'Intermediate',
    objectives: [
      'Separate retrieval misses from ranking/context-position failures and ungrounded generation',
      'Diagnose stale indexes, cross-tenant leakage, and offline-vs-production query drift',
    ],
    concepts: [
      { term: 'Retrieval miss vs buried evidence', step: 2 },
      { term: 'Ungrounded parametric answer', step: 4 },
      { term: 'Stale index & query drift', step: 6 },
    ],
    steps: [
      {
        shortTitle: 'Diagnostic map',
        badge: 'CONCEPT',
        title: 'Don’t tune the prompt for a retrieval bug',
        body: [
          'When a RAG answer is wrong, the fault sits in one of three places: **Retrieval** (never found the doc), **Ranking/Context** (found it but buried it), or **Generation** (ignored evidence or leaked across scopes).',
        ],
        metrics: [
          chip('step1', 'CHECK 1', 'Recall@k', 'neutral'),
          chip('step2', 'CHECK 2', 'nDCG & Rank', 'neutral'),
          chip('step3', 'CHECK 3', 'Faithfulness', 'neutral'),
        ],
        scene: scene(
          [
            ent('ret', '1. Retrieval', -1.8, 0, 'blue', 'db'),
            ent('rnk', '2. Reranker/Ctx', 0, 0, 'green', 'context-bar'),
            ent('gen', '3. Generator', 1.8, 0, 'purple', 'llm'),
          ],
          [
            link('l1', 'ret', 'rnk'),
            link('l2', 'rnk', 'gen'),
          ],
          [pkt('l1', 'retrieve', 1500, 800)],
          ['retrieve']
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: 'Mode 1: Miss',
        badge: 'FAILURE',
        title: 'Symptom: Answer ignores a document that exists',
        body: [
          '**Likely cause:** Retrieval miss (vocabulary mismatch on an ID/jargon, or chunk split an answer). **Check:** `Recall@k` on labeled queries. **Fix:** Hybrid dense+lexical search, query rewriting, or better structural chunking.',
        ],
        metrics: [
          chip('rec', 'RECALL@10', '0.42 (Miss!)', 'bad', true),
          chip('fix', 'FIX', 'Hybrid + Chunking', 'good'),
        ],
        scene: scene(
          [
            ent('q', 'Query "ERR-4092"', -1.8, 0, 'slab', 'device'),
            ent('vdb', 'Dense-Only Index', 0, 0, 'red', 'db', {
              status: 'error',
              pill: { text: 'missed exact code!', tone: 'bad' },
            }),
            ent('llm', 'LLM (No Evidence)', 1.8, 0, 'purple', 'llm'),
          ],
          [
            link('l1', 'q', 'vdb', 'cut'),
            link('l2', 'vdb', 'llm', 'off'),
          ],
          [pkt('l1', 'poison', 1400, 800, { arrivalFx: 'fail' })],
          ['poison']
        ),
      },
      {
        shortTitle: 'Mode 2: Buried',
        badge: 'FAILURE',
        title: 'Symptom: Doc was retrieved, yet answer is wrong',
        body: [
          '**Likely cause:** Evidence ranked low (#18 of 20) or buried in the middle of a bloated context. **Check:** `nDCG` and evidence position in prompt. **Fix:** Cross-encoder reranking and passing fewer, higher-signal passages.',
        ],
        metrics: [
          chip('rec', 'RECALL@20', '1.00', 'good'),
          chip('ndcg', 'nDCG@5', '0.31 (Buried!)', 'bad', true),
        ],
        scene: scene(
          [
            ent('vdb', '20 Noisy Chunks', -1.8, 0, 'blue', 'db'),
            ent('ctx', 'Middle-Buried Truth', 0, 0, 'orange', 'context-bar', {
              status: 'warn',
              pill: { text: 'lost in middle', tone: 'warn' },
            }),
            ent('rr', 'Add Reranker', 1.8, 0, 'green', 'verifier', {
              pill: { text: 'top-3 focused', tone: 'good' },
            }),
          ],
          [
            link('l1', 'vdb', 'ctx', 'dashed'),
            link('l2', 'ctx', 'rr', 'beat'),
          ],
          [pkt('l1', 'slow', 1500, 900)],
          ['slow']
        ),
      },
      {
        shortTitle: 'Mode 3: Confident',
        badge: 'FAILURE',
        title: 'Symptom: Confident answer with no supporting passage',
        body: [
          '**Likely cause:** The model ignored empty/weak retrieval and answered from parametric pretraining memory. **Check:** Per-claim faithfulness. **Fix:** Require inline citations to `source_id` and enforce abstention when support is missing.',
        ],
        metrics: [
          chip('faith', 'FAITHFULNESS', '0.20 (Hallucinated)', 'bad', true),
          chip('fix', 'FIX', 'Citations + Abstain', 'good'),
        ],
        scene: scene(
          [
            ent('llm', 'LLM Parametric Guess', -1.2, 0, 'purple', 'llm', { status: 'warn' }),
            ent('val', 'Citation Verifier', 1.0, 0, 'orange', 'verifier', {
              pill: { text: 'abstain if unsupported', tone: 'good' },
            }),
          ],
          [link('l1', 'llm', 'val', 'cut')],
          [pkt('l1', 'poison', 1400, 800, { arrivalFx: 'fail' })],
          ['poison']
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: 'Mode 4: Stale',
        badge: 'FAILURE',
        title: 'Symptom: Correct yesterday, wrong today',
        body: [
          '**Likely cause:** Stale vector index or un-invalidated response/retrieval cache after a policy update. **Check:** Index freshness and `doc_version` in traces. **Fix:** Incremental CDC ingestion and version-keyed cache invalidation.',
        ],
        metrics: [
          chip('ver', 'INDEX VERSION', 'v1 (Stale!)', 'bad', true),
          chip('live', 'POLICY SOURCE', 'v2', 'good'),
        ],
        scene: scene(
          [
            ent('src', 'Policy Doc v2', -1.8, 0, 'blue', 'db'),
            ent('idx', 'Stale Index v1', 0, 0, 'red', 'db', {
              status: 'warn',
              pill: { text: 'CDC lag', tone: 'bad' },
            }),
            ent('cdc', 'Incremental Sync', 1.8, 0, 'green', 'block'),
          ],
          [
            link('l1', 'src', 'idx', 'off'),
            link('l2', 'src', 'cdc', 'beat'),
          ],
          [pkt('l2', 'retrieve', 1400, 800, { arrivalFx: 'ok' })],
          ['retrieve']
        ),
      },
      {
        shortTitle: 'Mode 5: Leak',
        badge: 'FAILURE',
        title: 'Symptom: User sees another tenant’s content',
        body: [
          '**Likely cause:** Authorization checked after retrieval (or missing on semantic/retrieval cache keys). **Check:** Cross-tenant automated test cases. **Fix:** Push tenant/role predicates inside every index and cache lookup.',
        ],
        metrics: [
          chip('iso', 'TENANT ACL', 'Post-filter BUG!', 'bad', true),
          chip('fix', 'FIX', 'In-query filter', 'good'),
        ],
        scene: scene(
          [
            ent('u', 'Tenant A', -1.8, 0, 'slab', 'device'),
            ent('vdb', 'Unscoped Index', 0, 0, 'red', 'db', { status: 'error' }),
            ent('b', 'Tenant B Doc!', 1.8, 0, 'red', 'shield', { status: 'error', shape3d: 'poisoned-doc' }),
          ],
          [
            link('l1', 'u', 'vdb', 'cut'),
            link('l2', 'b', 'vdb', 'cut'),
          ],
          [pkt('l1', 'poison', 1300, 800, { reverse: true, arrivalFx: 'fail' })],
          ['poison']
        ),
      },
      {
        shortTitle: 'Mode 6: Drift',
        badge: 'FAILURE',
        title: 'Symptom: Great offline scores, poor production quality',
        body: [
          '**Likely cause:** Synthetic eval queries don’t match real messy user phrasing, typos, or multi-lingual queries. **Check:** Compare embedding/length distributions. **Fix:** Sample consented, de-identified production traces into your eval set.',
        ],
        metrics: [
          chip('off', 'OFFLINE EVAL', '94% (Synthetic)', 'warn'),
          chip('prod', 'PROD REALITY', '71% (Shifted)', 'bad', true),
        ],
        scene: scene(
          [
            ent('prod', 'Real Prod Traces', -1.5, 0, 'slab', 'crowd'),
            ent('anon', 'De-Identify & Sample', 0.2, 0, 'green', 'shield'),
            ent('eval', 'Updated Eval Set', 1.9, 0, 'orange', 'verifier'),
          ],
          [
            link('l1', 'prod', 'anon'),
            link('l2', 'anon', 'eval', 'beat'),
          ],
          [pkt('l2', 'audit', 1500, 800, { arrivalFx: 'ok' })],
          ['audit']
        ),
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'RAG triage decision loop',
        body: [
          'Always attach `doc_version`, retrieved chunk ranks, and `source_id` citations to every trace so you can pinpoint miss vs rank vs faithfulness in seconds.',
        ],
        metrics: [
          chip('trace', 'TRACEABILITY', 'Chunks + Versions', 'good'),
        ],
        scene: scene(
          [
            ent('ret', 'Hybrid + ACL', -1.4, 0, 'blue', 'db'),
            ent('rr', 'Rerank', 0, 0, 'green', 'block'),
            ent('val', 'Citations', 1.4, 0, 'orange', 'verifier'),
          ],
          [
            link('l1', 'ret', 'rr', 'beat'),
            link('l2', 'rr', 'val', 'beat'),
          ],
          [
            pkt('l1', 'retrieve', 1400, 700),
            pkt('l2', 'back', 1400, 700, { delayMs: 350, arrivalFx: 'ok' }),
          ],
          ['retrieve', 'back']
        ),
      },
    ],
  },

  {
    id: 'gateway-caching-cascades',
    moduleId: 'mod04',
    order: 13,
    title: 'Model Gateway, Caching & Cascades',
    subtitle: 'Normalize providers, distinguish 5 cache layers, and size model cascades around verifier recall.',
    sourceChapters: 'Ch. 9.1–9.3',
    durationMin: 12,
    difficulty: 'Intermediate',
    objectives: [
      'Design a Model Gateway for routing, token accounting, and policy-compliant fallback',
      'Distinguish all 5 caching layers (Exact, Semantic, Retrieval, Prefix/KV, Business-data)',
      'Evaluate a small→large model cascade and prove why verifier recall governs both cost and accuracy',
    ],
    concepts: [
      { term: 'Model gateway contract', step: 1 },
      { term: 'Five caching layers', step: 4 },
      { term: 'Prefix vs semantic cache', step: 6 },
      { term: 'Model cascade & verifier recall', step: 8 },
    ],
    steps: [
      {
        shortTitle: 'Model gateway',
        badge: 'CONCEPT',
        title: 'Centralize the model contract without hiding differences',
        body: [
          'A **Model Gateway** (a small library before it needs to be a microservice) normalizes provider APIs, enforces per-request budgets and rate limits, emits token/latency telemetry, and selects approved models.',
          'Crucially, fallback must preserve privacy, residency, and tool-calling constraints — never silently fail over confidential traffic to an unapproved endpoint.',
        ],
        metrics: [
          chip('gw', 'GATEWAY', 'Library → Service', 'good'),
          chip('fb', 'FALLBACK', 'Policy-compliant', 'good'),
        ],
        scene: scene(
          [
            ent('orch', 'Orchestrator', -2.2, 0, 'green', 'block'),
            ent('gw', 'Model Gateway', -0.5, 0, 'green', 'shield', {
              pill: { text: 'budgets + routing', tone: 'good' },
            }),
            ent('sm', 'Small Model', 1.4, -1.0, 'purple', 'llm'),
            ent('lg', 'Large Model', 1.4, 0, 'purple', 'llm'),
            ent('pv', 'Private Endpoint', 1.4, 1.0, 'blue', 'llm'),
          ],
          [
            link('l1', 'orch', 'gw'),
            link('l2', 'gw', 'sm', 'beat'),
            link('l3', 'gw', 'lg', 'dashed'),
            link('l4', 'gw', 'pv', 'dashed'),
          ],
          [
            pkt('l1', 'prefill', 1600, 700),
            pkt('l2', 'token', 1600, 700, { delayMs: 350, arrivalFx: 'ok' }),
            pkt('l3', 'audit', 1600, 700, { delayMs: 500 }),
          ],
          ['prefill', 'token', 'audit']
        ),
        unlocksObjectiveIdx: 0,
      },
      {
        shortTitle: 'Routing objective',
        badge: 'INSIGHT',
        title: 'Minimize expected cost per accepted task',
        body: [
          'Routing optimizes $\\min_m\\;\\mathbb{E}[C_m + C_{retry,m} + C_{escalation,m}]$ subject to quality, latency, and security constraints.',
          'A model with half the token price can be more expensive if frequent schema failures double retry rates.',
        ],
        metrics: [
          chip('obj', 'OBJECTIVE', 'E[C + C_retry + C_esc]', 'good'),
        ],
        scene: scene(
          [
            ent('rt', 'Cost-Aware Router', -1.2, 0, 'green', 'block'),
            ent('m', 'Selected Model m*', 1.0, 0, 'purple', 'llm'),
          ],
          [link('l1', 'rt', 'm', 'beat')],
          [pkt('l1', 'prefill', 1500, 800, { arrivalFx: 'ok' })],
          ['prefill']
        ),
      },
      {
        shortTitle: 'Cache check order',
        badge: 'TECHNIQUE',
        title: 'Check authorization before reading any cache',
        body: [
          'Only check Exact or Semantic caches after verifying cacheability and tenant/authorization scope (`tenant_id + auth_scope + policy_version + data_version`).',
        ],
        metrics: [
          chip('key', 'CACHE KEY', 'Tenant + Policy + Data ver', 'good'),
        ],
        scene: scene(
          [
            ent('req', 'Request', -2.0, 0, 'slab', 'device'),
            ent('auth', 'Auth & Cache Key', -0.4, 0, 'green', 'shield'),
            ent('c', 'Exact Cache', 1.4, -0.7, 'blue', 'db'),
            ent('m', 'Model Path', 1.4, 0.7, 'purple', 'llm'),
          ],
          [
            link('l1', 'req', 'auth'),
            link('l2', 'auth', 'c', 'beat'),
            link('l3', 'auth', 'm', 'dashed'),
          ],
          [
            pkt('l1', 'req', 1500, 700),
            pkt('l2', 'back', 1500, 700, { reverse: true, delayMs: 400, arrivalFx: 'ok' }),
          ],
          ['req', 'back']
        ),
      },
      {
        shortTitle: 'Exact & Retrieval',
        badge: 'CONCEPT',
        title: 'Layers 1–3: Exact, Retrieval, and Business caches',
        body: [
          '**1. Exact response cache:** reuses validated answers for identical normalized keys. **2. Retrieval cache:** caches candidate docs (invalidate on ACL or doc edits). **3. Business-data cache:** standard TTL/invalidation for authorized records.',
        ],
        metrics: [
          chip('l1', 'EXACT', 'Safe if key scoped', 'good'),
          chip('l2', 'RETRIEVAL', 'Invalidate on ACL/edit', 'good'),
        ],
        scene: scene(
          [
            ent('ex', 'Exact Response Cache', -1.5, -0.7, 'blue', 'db'),
            ent('rc', 'Retrieval Cache', -1.5, 0.7, 'blue', 'db'),
            ent('bc', 'Business Data Cache', 0.8, 0, 'blue', 'db'),
          ],
          [
            link('l1', 'ex', 'bc', 'dashed'),
            link('l2', 'rc', 'bc', 'dashed'),
          ],
          [pkt('l1', 'retrieve', 1500, 800, { arrivalFx: 'ok' })],
          ['retrieve']
        ),
        unlocksObjectiveIdx: 1,
      },
      {
        shortTitle: 'Semantic cache',
        badge: 'TRADE-OFF',
        title: 'Layer 4: Semantic caching changes answer selection',
        body: [
          'A **semantic cache** matches incoming queries by embedding similarity. Because *similarity is not equivalence* ("cancel my plan" vs "explain cancellation policy"), **avoid semantic caching for personalized, transactional, or time-sensitive queries** — restrict it to versioned public FAQs.',
        ],
        callout: {
          kind: 'WATCH OUT',
          text: 'Never serve another customer’s cached answer or a stale account status from an embedding similarity match!',
        },
        metrics: [
          chip('sem', 'SEMANTIC CACHE', 'Public FAQ only', 'warn', true),
          chip('tx', 'TRANSACTIONAL', 'Never cache!', 'bad'),
        ],
        scene: scene(
          [
            ent('q', 'Similar Query', -1.8, 0, 'slab', 'device'),
            ent('sem', 'Semantic Cache', 0, 0, 'orange', 'db', {
              pill: { text: 'similarity ≠ equivalence', tone: 'warn' },
            }),
            ent('faq', 'Public FAQ Allowed', 1.8, 0, 'green', 'verifier'),
          ],
          [
            link('l1', 'q', 'sem'),
            link('l2', 'sem', 'faq', 'beat'),
          ],
          [pkt('l1', 'retrieve', 1500, 800)],
          ['retrieve']
        ),
      },
      {
        shortTitle: 'Prefix KV cache',
        badge: 'SOLUTION',
        title: 'Layer 5: Prefix / KV cache reuses computation, not answers',
        body: [
          'A **Prefix/KV cache** reuses prefill attention tensors for identical leading token prefixes. Unlike semantic caching, the model still generates a fresh answer tailored to the current question.',
          'Place **stable** system instructions and tool schemas at the start of the prompt before variable user context so prefixes match reliably.',
        ],
        whatChanged: [
          { op: '+', text: 'Static system prompt + tool schemas pinned at prompt prefix' },
          { op: '~', text: 'Prefix KV tensors reused safely across requests' },
        ],
        metrics: [
          chip('pfx', 'PREFIX CACHE', 'Reuses compute only', 'good', true),
          chip('order', 'PROMPT ORDER', 'Static first, var last', 'good'),
        ],
        scene: scene(
          [
            ent('cb', 'Static Prefix First', -1.6, 0, 'green', 'context-bar'),
            ent('kv', 'Provider Prefix KV', 0.2, 0, 'purple', 'db', {
              fillLevel: 0.6,
              pill: { text: 'cache hit on prefix', tone: 'good' },
            }),
            ent('llm', 'Fresh Decode', 1.8, 0, 'purple', 'llm'),
          ],
          [
            link('l1', 'cb', 'kv'),
            link('l2', 'kv', 'llm', 'beat'),
          ],
          [
            pkt('l1', 'prefill', 1500, 700),
            pkt('l2', 'token', 1500, 700, { delayMs: 350, arrivalFx: 'ok' }),
          ],
          ['prefill', 'token']
        ),
      },
      {
        shortTitle: 'Cascade setup',
        badge: 'TECHNIQUE',
        title: 'Model cascade: small model first, escalate on failure',
        body: [
          'Suppose a small model costs **\\$0.002** (85% success) and a large model costs **\\$0.020** (97% success). Large-only costs **\\$0.0206** per correct task.',
          'With a perfect verifier catching all 15% failures and escalating them, expected cost drops to `$0.002 + 0.15 × $0.020 = $0.0050` — **4× cheaper** AND **99.55% accurate**!',
        ],
        metrics: [
          chip('lg', 'LARGE ONLY', '$0.0206 · 97.0%', 'neutral'),
          chip('cas', 'IDEAL CASCADE', '$0.0050 · 99.55%', 'good', true),
        ],
        scene: scene(
          [
            ent('sm', 'Small ($0.002, 85%)', -1.8, 0, 'purple', 'llm'),
            ent('ver', 'Verifier (100% recall)', 0, 0, 'orange', 'verifier', {
              pill: { text: 'catches all 15% fails', tone: 'good' },
            }),
            ent('lg', 'Large ($0.020, 97%)', 1.8, -0.7, 'purple', 'llm'),
            ent('ok', 'Accepted (85%)', 1.8, 0.7, 'green', 'block'),
          ],
          [
            link('l1', 'sm', 'ver'),
            link('l2', 'ver', 'lg', 'dashed'),
            link('l3', 'ver', 'ok', 'beat'),
          ],
          [
            pkt('l1', 'token', 1500, 700),
            pkt('l3', 'back', 1500, 700, { delayMs: 350, arrivalFx: 'ok' }),
            pkt('l2', 'slow', 2600, 900, { delayMs: 450 }),
          ],
          ['token', 'back', 'slow']
        ),
        unlocksObjectiveIdx: 2,
      },
      {
        shortTitle: 'Verifier recall',
        badge: 'INSIGHT',
        title: 'Cascade economics live or die on verifier recall',
        body: [
          'If the verifier only catches **80%** of small-model failures, 3% of all requests slip out silently as **unflagged wrong answers** (overall accuracy drops to 96.64%, worse than large-only), and false-positive rejections add uncounted escalations.',
          'Measure verifier recall and false-positive rate on real failures before trusting cascade savings.',
        ],
        whatChanged: [
          { op: '~', text: 'Verifier recall drops 100% → 80%' },
          { op: '~', text: '3% silent wrong answers leak to users' },
        ],
        metrics: [
          chip('rec', 'VERIFIER RECALL', '80%', 'warn', true),
          chip('leak', 'SILENT ERRORS', '3.0% leaked!', 'bad', true),
        ],
        scene: scene(
          [
            ent('sm', 'Small Model', -1.8, 0, 'purple', 'llm'),
            ent('ver', 'Leaky Verifier (80%)', 0, 0, 'orange', 'verifier', {
              status: 'warn',
              pill: { text: 'misses 1 in 5 fails', tone: 'bad' },
            }),
            ent('out', 'User (3% wrong!)', 1.8, 0, 'red', 'device', { status: 'error' }),
          ],
          [
            link('l1', 'sm', 'ver'),
            link('l2', 'ver', 'out', 'cut'),
          ],
          [pkt('l2', 'poison', 1500, 800, { arrivalFx: 'fail' })],
          ['poison']
        ),
      },
      {
        shortTitle: 'Compare models',
        badge: 'TRADE-OFF',
        title: 'Compare alternatives against the same eval set',
        body: [
          'Always test cascades, quantized self-hosted models, and smaller models on the same representative eval set for task success, latency, and cost per accepted task.',
        ],
        metrics: [
          chip('eval', 'BENCHMARK', 'Same eval set', 'good'),
        ],
        scene: scene(
          [
            ent('gw', 'Gateway A/B', -1.2, 0, 'green', 'block'),
            ent('ev', 'Task Eval Ledger', 1.2, 0, 'orange', 'verifier'),
          ],
          [link('l1', 'gw', 'ev', 'beat')],
          [pkt('l1', 'audit', 1500, 800, { arrivalFx: 'ok' })],
          ['audit']
        ),
      },
      {
        shortTitle: 'Recap',
        badge: 'CONCEPT',
        title: 'Gateway & caching summary',
        body: [
          'Normalize providers in a Model Gateway, respect authorization scopes in every cache key, keep semantic caches off transactional paths, and validate verifier recall in cascades.',
        ],
        metrics: [
          chip('r1', 'PREFIX', 'Static first', 'good'),
          chip('r2', 'CASCADE', 'Needs strong verifier', 'good'),
        ],
        scene: scene(
          [
            ent('gw', 'Model Gateway', -1.4, 0, 'green', 'shield'),
            ent('pfx', 'Prefix KV + Models', 0.4, 0, 'purple', 'llm'),
            ent('ver', 'Verifier', 1.9, 0, 'orange', 'verifier'),
          ],
          [
            link('l1', 'gw', 'pfx'),
            link('l2', 'pfx', 'ver', 'beat'),
          ],
          [
            pkt('l1', 'prefill', 1500, 700),
            pkt('l2', 'back', 1500, 700, { delayMs: 350, arrivalFx: 'ok' }),
          ],
          ['prefill', 'back']
        ),
      },
    ],
  },
];
