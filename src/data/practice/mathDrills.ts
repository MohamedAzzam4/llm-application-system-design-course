import type { MathDrill } from '../../engine/types';

export const MATH_DRILLS: MathDrill[] = [
  {
    id: 'math-kv-latency',
    kind: 'math',
    title: 'KV-Cache Memory & Reasoning Latency',
    topic: 'Inference & Latency',
    difficulty: 'Intermediate',
    durationMin: 7,
    handyNumbers: [
      { label: 'KV per seq', value: '$2 L S H_{KV} d_h b$' },
      { label: '1 GiB', value: '$1{,}073{,}741{,}824$ bytes' },
      { label: 'BF16 / FP16', value: '2 bytes / elem' },
      { label: 'First visible', value: '$T_{in}+T_{ret}+T_{1st}+N_{reas}\\cdot TPOT$' },
      { label: 'E2E time', value: '$+ (N_{out}-1)\\cdot TPOT + T_{post}$' },
    ],
    questions: [
      {
        id: 'kv-seq',
        title: 'Problem 1a: Concurrent KV-cache memory',
        promptTemplate:
          'A model has **{L} layers**, **{Hkv} KV heads**, head dim **128**, and **2-byte** BF16 elements. Each sequence caches **{S} tokens**. How many **GiB** of KV memory do **{N} concurrent sequences** require?',
        unit: 'GiB',
        toleranceFactor: 1.08,
        presets: [
          {
            vars: { L: 48, Hkv: 8, S: 8192, N: 24 },
            answer: 36,
            steps: [
              'Per sequence: $2 \\times 48 \\times 8192 \\times 8 \\times 128 \\times 2 = 1.5\\text{ GiB}$.',
              '24 sequences: $24 \\times 1.5 = 36\\text{ GiB}$.',
            ],
          },
          {
            vars: { L: 32, Hkv: 8, S: 4096, N: 32 },
            answer: 16,
            steps: [
              'Per sequence: $2 \\times 32 \\times 4096 \\times 8 \\times 128 \\times 2 = 512\\text{ MiB} = 0.5\\text{ GiB}$.',
              '32 sequences: $32 \\times 0.5 = 16\\text{ GiB}$.',
            ],
          },
        ],
        lessonLink: { lessonId: 'prefill-decode-kv-cache', step: 4, label: 'KV Cache · 4' },
      },
      {
        id: 'kv-fit',
        title: 'Problem 1b: Max concurrent sequences in VRAM',
        promptTemplate:
          'With **{avail} GiB** available strictly for the KV cache and each sequence needing **1.5 GiB** (8,192 tokens), how many full concurrent sequences fit before overhead?',
        unit: 'sequences',
        toleranceFactor: 1.04,
        presets: [
          {
            vars: { avail: 40 },
            answer: 26,
            steps: ['$\\lfloor 40 / 1.5 \\rfloor = \\lfloor 26.67 \\rfloor = 26$ sequences.'],
          },
          {
            vars: { avail: 24 },
            answer: 16,
            steps: ['$\\lfloor 24 / 1.5 \\rfloor = 16$ sequences.'],
          },
        ],
        lessonLink: { lessonId: 'prefill-decode-kv-cache', step: 5, label: 'KV Cache · 5' },
      },
      {
        id: 'lat-std',
        title: 'Problem 2a: End-to-end latency without reasoning',
        promptTemplate:
          'Ingress takes **{ing} ms**, retrieval **{ret} ms**, queue+prefill+1st token **{m1} ms**. TPOT is **{tpot} ms**, answer length is **{nout} tokens**, and final validation takes **{post} ms**. Find **end-to-end latency** in ms.',
        unit: 'ms',
        toleranceFactor: 1.05,
        presets: [
          {
            vars: { ing: 80, ret: 250, m1: 500, tpot: 25, nout: 200, post: 60 },
            answer: 5865,
            steps: [
              'First token: $80 + 250 + 500 = 830\\text{ ms}$.',
              'Remaining 199 tokens: $199 \\times 25 = 4{,}975\\text{ ms}$.',
              'Total: $830 + 4{,}975 + 60 = 5{,}865\\text{ ms}$.',
            ],
          },
          {
            vars: { ing: 100, ret: 180, m1: 420, tpot: 20, nout: 120, post: 70 },
            answer: 3150,
            steps: [
              'First token: $100 + 180 + 420 = 700\\text{ ms}$.',
              'Remaining 119 tokens: $119 \\times 20 = 2{,}380\\text{ ms}$.',
              'Total: $700 + 2{,}380 + 70 = 3{,}150\\text{ ms}$.',
            ],
          },
        ],
        lessonLink: { lessonId: 'latency-reasoning', step: 2, label: 'Latency · 2' },
      },
      {
        id: 'lat-reas',
        title: 'Problem 2b: First visible token with hidden reasoning',
        promptTemplate:
          'Using the baseline TTFT of **{ttft} ms** and TPOT of **{tpot} ms**, the model now emits **{nreas} hidden reasoning tokens** before the answer. When does the **first visible answer token** arrive (in ms)?',
        unit: 'ms',
        toleranceFactor: 1.05,
        presets: [
          {
            vars: { ttft: 830, tpot: 25, nreas: 150 },
            answer: 4580,
            steps: ['$830 + 150 \\times 25 = 830 + 3{,}750 = 4{,}580\\text{ ms}$.'],
          },
          {
            vars: { ttft: 700, tpot: 20, nreas: 300 },
            answer: 6700,
            steps: ['$700 + 300 \\times 20 = 700 + 6{,}000 = 6{,}700\\text{ ms}$.'],
          },
        ],
        lessonLink: { lessonId: 'latency-reasoning', step: 5, label: 'Latency · 5' },
      },
    ],
  },
  {
    id: 'math-token-economics',
    kind: 'math',
    title: 'Token Economics, Prefix Caching & Cascades',
    topic: 'Cost & Economics',
    difficulty: 'Beginner',
    durationMin: 6,
    handyNumbers: [
      { label: 'Call cost', value: '$(N_{in} p_{in} + (N_{out}+N_{reas}) p_{out})/10^6$' },
      { label: 'Cached input', value: 'Often 10% of $p_{in}$' },
      { label: 'Seconds/day', value: '$86{,}400$' },
      { label: 'Cost/success', value: '$E[Cost] / P(\\text{success})$' },
    ],
    questions: [
      {
        id: 'monthly-cost',
        title: 'Problem 3a: Monthly model bill with reasoning tokens',
        promptTemplate:
          'Each request has **{nin} input**, **{nout} visible output**, and **{nreas} reasoning** tokens. Prices are **${pin}/1M input** and **${pout}/1M output**. At **{vol} requests/month**, find the monthly cost in USD.',
        unit: 'USD',
        toleranceFactor: 1.05,
        presets: [
          {
            vars: { nin: 4000, nout: 600, nreas: 400, pin: 3, pout: 15, vol: 2000000 },
            answer: 54000,
            steps: [
              'Per request: $(4000 \\times 3 + (600+400) \\times 15) / 10^6 = \\$0.027$.',
              'Monthly: $2{,}000{,}000 \\times \\$0.027 = \\$54{,}000$.',
            ],
          },
          {
            vars: { nin: 3000, nout: 500, nreas: 500, pin: 2, pout: 8, vol: 1000000 },
            answer: 14000,
            steps: [
              'Per request: $(3000 \\times 2 + 1000 \\times 8) / 10^6 = \\$0.014$.',
              'Monthly: $1{,}000{,}000 \\times \\$0.014 = \\$14{,}000$.',
            ],
          },
        ],
        lessonLink: { lessonId: 'token-economics-bounds', step: 2, label: 'Economics · 2' },
      },
      {
        id: 'prefix-save',
        title: 'Problem 3b: Monthly bill with 50% prefix cache hit',
        promptTemplate:
          'In the **${orig} / month** workload above (`4,000 in`, `1,000 total out`, `$3/1M in`, `$15/1M out`, `2M reqs`), suppose **50% of input tokens** hit a prefix cache billed at **10%** of input price (`$0.30/1M`). What is the **new monthly cost** in USD?',
        unit: 'USD',
        toleranceFactor: 1.05,
        presets: [
          {
            vars: { orig: 54000 },
            answer: 43200,
            steps: [
              'Input cost/req drops from $12{,}000$ to $2000\\times 3 + 2000\\times 0.3 = 6{,}600$ millionths.',
              'Total/req: $(6{,}600 + 15{,}000)/10^6 = \\$0.0216$.',
              'Monthly: $2\\text{M} \\times 0.0216 = \\$43{,}200$ (20% saving — output tokens still dominate!).',
            ],
          },
        ],
        lessonLink: { lessonId: 'gateway-caching-cascades', step: 6, label: 'Prefix Cache · 6' },
      },
      {
        id: 'cascade-econ',
        title: 'Cascade cost per 1,000 requests',
        promptTemplate:
          'A small model costs **$0.002/req** (85% pass rate) and a large model costs **$0.020/req**. A perfect verifier escalates the remaining **{esc}%** to the large model. What is the **expected cost per 1,000 requests** in USD?',
        unit: 'USD',
        toleranceFactor: 1.05,
        presets: [
          {
            vars: { esc: 15 },
            answer: 5,
            steps: [
              'Per request: $0.002 + 0.15 \\times 0.020 = \\$0.005$.',
              'Per 1,000 requests: $1000 \\times 0.005 = \\$5$.',
            ],
          },
          {
            vars: { esc: 20 },
            answer: 6,
            steps: [
              'Per request: $0.002 + 0.20 \\times 0.020 = \\$0.006$.',
              'Per 1,000 requests: $\\$6$.',
            ],
          },
        ],
        lessonLink: { lessonId: 'gateway-caching-cascades', step: 7, label: 'Cascades · 7' },
      },
    ],
  },
  {
    id: 'math-capacity-queueing',
    kind: 'math',
    title: "Little's Law, Kingman's Knee & Tail Amplification",
    topic: 'Capacity & Queueing',
    difficulty: 'Intermediate',
    durationMin: 7,
    handyNumbers: [
      { label: "Little's Law", value: '$L = \\lambda W$' },
      { label: 'Kingman wait', value: '$W_q \\approx \\frac{\\rho}{1-\\rho} \\frac{c_a^2+c_s^2}{2} \\tau$' },
      { label: 'Tail amp', value: '$1 - (1 - p)^n$' },
    ],
    questions: [
      {
        id: 'littles-law',
        title: "Problem 4a: In-flight concurrency (Little's Law)",
        promptTemplate:
          'Traffic arrives at **{lam} requests/s** with mean completion time **{W} seconds**. Estimate the average number of **in-flight concurrent requests** $L$.',
        unit: 'requests',
        toleranceFactor: 1.05,
        presets: [
          { vars: { lam: 25, W: 4 }, answer: 100, steps: ['$L = \\lambda W = 25 \\times 4 = 100$ in-flight requests.'] },
          { vars: { lam: 40, W: 3 }, answer: 120, steps: ['$L = \\lambda W = 40 \\times 3 = 120$ in-flight requests.'] },
        ],
        lessonLink: { lessonId: 'capacity-queueing-tails', step: 1, label: "Little's Law · 1" },
      },
      {
        id: 'prefill-rate',
        title: 'Problem 4b: Offered prefill token rate',
        promptTemplate:
          'At **{lam} requests/s** carrying **{nin} input tokens/request**, what is the offered **prefill rate** in input tokens/second?',
        unit: 'tok/s',
        toleranceFactor: 1.05,
        presets: [
          { vars: { lam: 25, nin: 3000 }, answer: 75000, steps: ['$25 \\times 3{,}000 = 75{,}000$ input tokens/s.'] },
          { vars: { lam: 40, nin: 3000 }, answer: 120000, steps: ['$40 \\times 3{,}000 = 120{,}000$ input tokens/s.'] },
        ],
        lessonLink: { lessonId: 'capacity-queueing-tails', step: 2, label: 'Token Rates · 2' },
      },
      {
        id: 'kingman-wait',
        title: 'Problem 5: Kingman queue wait at 85% utilization',
        promptTemplate:
          'A server runs at **85% utilization** ($\\rho=0.85$) with mean service time **2 s**, $c_a=1$, and $c_s=1.5$. Estimate the mean queue wait $W_q$ in seconds.',
        unit: 's',
        toleranceFactor: 1.08,
        presets: [
          {
            vars: {},
            answer: 18.4,
            steps: [
              '$\\frac{0.85}{0.15} \\times \\frac{1 + 1.5^2}{2} \\times 2 = 5.667 \\times 1.625 \\times 2 \\approx 18.4\\text{ s}$.',
              'Dropping to 70% cuts wait to $7.6\\text{ s}$ (-59%!) for only +21% capacity.',
            ],
          },
        ],
        lessonLink: { lessonId: 'capacity-queueing-tails', step: 4, label: 'Kingman · 4' },
      },
      {
        id: 'tail-amp',
        title: 'Problem 6: Multi-call tail amplification',
        promptTemplate:
          'A request makes **{n} independent calls**, and each call exceeds its latency threshold **1% of the time** ($p=0.01$). What **percentage** of requests experience at least one slow call?',
        unit: '%',
        toleranceFactor: 1.08,
        presets: [
          { vars: { n: 8 }, answer: 7.7, steps: ['$1 - (1 - 0.01)^8 = 1 - 0.99^8 \\approx 7.7\\%$.'] },
          { vars: { n: 10 }, answer: 9.6, steps: ['$1 - 0.99^{10} \\approx 9.6\\%$.'] },
        ],
        lessonLink: { lessonId: 'capacity-queueing-tails', step: 6, label: 'Tail Amp · 6' },
      },
    ],
  },
  {
    id: 'math-evals-agents',
    kind: 'math',
    title: 'Eval Sample Sizing, McNemar & Agent Context Growth',
    topic: 'Evals & Agents',
    difficulty: 'Advanced',
    durationMin: 7,
    handyNumbers: [
      { label: 'Sample size', value: '$n = 1.96^2 p(1-p)/E^2$' },
      { label: "McNemar χ²", value: '$(b-c)^2 / (b+c)$ (3.84 @ 5%)' },
      { label: 'Agent tokens', value: '$K N_0 + \\Delta K(K-1)/2$' },
      { label: 'Rule of 3', value: '$0$ fails in $n \\implies p \\le 3/n$' },
    ],
    questions: [
      {
        id: 'eval-n',
        title: 'Problem 7: Sizing an eval set',
        promptTemplate:
          'At a 90% expected pass rate ($p=0.90$), roughly how many cases $n$ do you need for a **±{E} percentage point** margin of error ($E = 0.0{E}$) at 95% confidence?',
        unit: 'cases',
        toleranceFactor: 1.05,
        presets: [
          { vars: { E: 2 }, answer: 865, steps: ['$1.96^2 \\times 0.9 \\times 0.1 / 0.02^2 = 0.3457 / 0.0004 \\approx 865$ cases.'] },
          { vars: { E: 3 }, answer: 385, steps: ['$1.96^2 \\times 0.9 \\times 0.1 / 0.03^2 \\approx 385$ cases.'] },
        ],
        lessonLink: { lessonId: 'statistical-evals-sample-size', step: 3, label: 'Sample Size · 3' },
      },
      {
        id: 'mcnemar',
        title: 'Problem 8: Paired McNemar statistic',
        promptTemplate:
          'On 400 shared cases, **38 pass only on Candidate** ($b=38$) and **18 pass only on Baseline** ($c=18$). Compute McNemar’s $\\chi^2 = (b-c)^2 / (b+c)$.',
        unit: 'χ²',
        toleranceFactor: 1.06,
        presets: [
          {
            vars: {},
            answer: 7.14,
            steps: [
              '$(38 - 18)^2 / (38 + 18) = 400 / 56 = 7.14$.',
              'Since $7.14 > 3.84$, the +5.0 pt improvement is statistically significant at the 5% level.',
            ],
          },
        ],
        lessonLink: { lessonId: 'statistical-evals-sample-size', step: 5, label: 'McNemar · 5' },
      },
      {
        id: 'agent-growth',
        title: 'Problem 9: Cumulative agent input tokens',
        promptTemplate:
          'An agent starts with **$N_0 = {N0}$ tokens**, appends **$\\Delta = {D}$ tokens** per step, and resends full history across **$K = {K}$ model calls**. Calculate **total cumulative input tokens**.',
        unit: 'tokens',
        toleranceFactor: 1.05,
        presets: [
          {
            vars: { N0: 3000, D: 800, K: 12 },
            answer: 88800,
            steps: [
              '$12 \\times 3000 + 800 \\times (12 \\times 11 / 2) = 36{,}000 + 52{,}800 = 88{,}800$ tokens (vs naive 36,000!).',
            ],
          },
          {
            vars: { N0: 2000, D: 500, K: 10 },
            answer: 42500,
            steps: [
              '$10 \\times 2000 + 500 \\times (10 \\times 9 / 2) = 20{,}000 + 22{,}500 = 42{,}500$ tokens.',
            ],
          },
        ],
        lessonLink: { lessonId: 'bounded-agents-feedback', step: 5, label: 'Agent Growth · 5' },
      },
    ],
  },
];
