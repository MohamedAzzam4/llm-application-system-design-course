import React from 'react';
import { getHudPlacement, type ViewBoxRect } from './isoMath';
import type { HudCardSpec } from './types';

interface HudChartsProps {
  cards?: HudCardSpec[];
  vb: ViewBoxRect;
  replayKey: number;
}

function renderChartBody(spec: HudCardSpec) {
  const p = spec.params;

  switch (spec.chart) {
    case 'temp-sampling': {
      const temp = Number(p.temperature ?? 1.0);
      const logits = [3.2, 2.4, 1.5, 0.9, 0.4, 0.1];
      const exps = logits.map((z) => Math.exp(z / Math.max(0.15, temp)));
      const sum = exps.reduce((a, b) => a + b, 0);
      const probs = exps.map((e) => e / sum);
      let cum = 0;
      const topP = Number(p.topP ?? 0.9);
      const labels = ['t1', 't2', 't3', 't4', 't5', 't6'];
      return (
        <g>
          <path d="M22,42 V120 H218" fill="none" stroke="var(--hud-axis)" strokeWidth="1.2" />
          {probs.map((prob, i) => {
            const inNucleus = cum < topP;
            cum += prob;
            const bh = Math.max(4, prob * 72);
            const bx = 30 + i * 31;
            const by = 120 - bh;
            return (
              <g key={i}>
                <rect
                  x={bx}
                  y={by}
                  width={20}
                  height={bh}
                  rx={3}
                  fill={inNucleus ? '#7c63d0' : 'var(--hud-axis)'}
                  opacity={inNucleus ? 0.95 : 0.45}
                />
                <text x={bx + 10} y={by - 3} textAnchor="middle" fill="var(--ink-2)" fontSize="8" fontWeight="700">
                  {Math.round(prob * 100)}%
                </text>
                <text x={bx + 10} y={132} textAnchor="middle" fill="var(--muted)" fontSize="8">
                  {labels[i]}
                </text>
              </g>
            );
          })}
          <text x={214} y={50} textAnchor="end" fill="#b7a6f8" fontSize="9" fontWeight="800">
            T={temp.toFixed(1)} · top-p={topP}
          </text>
        </g>
      );
    }

    case 'kv-cache-memory': {
      const seqCap = Number(p.highlightSeq ?? 32);
      const lines = [
        { n: 1, col: '#62d26f', d: 'M24,118 L212,112' },
        { n: 8, col: '#5eaee8', d: 'M24,116 L212,92' },
        { n: 16, col: '#e8a33a', d: 'M24,114 L212,66' },
        { n: 32, col: '#e5534b', d: 'M24,112 L145,42' },
      ];
      return (
        <g>
          <rect x={24} y={40} width={188} height={24} fill="#e5534b" opacity="0.1" />
          <path d="M24,42 V120 H214" fill="none" stroke="var(--hud-axis)" strokeWidth="1.2" />
          <line x1={24} y1={64} x2={214} y2={64} stroke="#e5534b" strokeDasharray="3 3" strokeWidth="1.2" />
          <text x={212} y={59} textAnchor="end" fill="#e5534b" fontSize="8" fontWeight="700">
            24 GiB limit
          </text>
          {lines.map((l) => (
            <path
              key={l.n}
              d={l.d}
              fill="none"
              stroke={l.col}
              strokeWidth={l.n === seqCap ? 2.4 : 1.5}
              opacity={l.n === seqCap ? 1 : 0.72}
            />
          ))}
          {seqCap === 32 && (
            <circle cx={108} cy={64} r={4.5} fill="#e5534b" stroke="var(--hud-curve)" strokeWidth="1.4" />
          )}
          <text x={118} y={136} textAnchor="middle" fill="var(--muted)" fontSize="8.5">
            cached tokens / seq → (6,144 hits OOM @ 32 seq)
          </text>
        </g>
      );
    }

    case 'latency-timeline': {
      const reasonTok = Number(p.reasoningTokens ?? 0);
      const scale = reasonTok > 0 ? 18 : 34;
      const stages = [
        { label: 'In+Ret', ms: 0.28, col: '#5eaee8' },
        { label: 'TTFT', ms: 0.42, col: '#e8834d' },
        ...(reasonTok > 0 ? [{ label: `Reason(${reasonTok})`, ms: reasonTok * 0.02, col: '#7c63d0' }] : []),
        { label: 'Decode', ms: 2.38, col: '#62d26f' },
        { label: 'Val', ms: 0.07, col: '#e8a33a' },
      ];
      let x = 22;
      const total = stages.reduce((a, s) => a + s.ms, 0);
      return (
        <g>
          <text x={22} y={52} fill="var(--muted)" fontSize="8.5" fontWeight="700">
            {reasonTok > 0 ? 'With 300 hidden reasoning tokens:' : 'Standard streaming (no reasoning):'}
          </text>
          {stages.map((st, idx) => {
            const w = Math.max(12, Math.min(194 - (x - 22), st.ms * scale));
            const curX = x;
            x += w + 2;
            return (
              <g key={idx}>
                <rect x={curX} y={64} width={w} height={24} rx={4} fill={st.col} />
                {w > 28 && (
                  <text x={curX + w / 2} y={79} textAnchor="middle" fill="#fff" fontSize="8" fontWeight="800">
                    {st.label}
                  </text>
                )}
              </g>
            );
          })}
          <text x={22} y={108} fill="var(--ink-2)" fontSize="9.5" fontWeight="700">
            First visible: {reasonTok > 0 ? '6.70 s' : '0.70 s'}
          </text>
          <text x={22} y={124} fill={reasonTok > 0 ? '#e8a33a' : '#62d26f'} fontSize="9.5" fontWeight="800">
            End-to-end: {total.toFixed(2)} s
          </text>
        </g>
      );
    }

    case 'cost-scenarios': {
      const bars = [
        { name: 'Clf', inC: 3, outC: 2, reasC: 0 },
        { name: 'RAG', inC: 18, outC: 14, reasC: 0 },
        { name: 'Reas', inC: 18, outC: 14, reasC: 14 },
        { name: 'Long', inC: 42, outC: 32, reasC: 0 },
        { name: '5xAg', inC: 48, outC: 40, reasC: 0 },
      ];
      return (
        <g>
          <path d="M22,42 V120 H218" fill="none" stroke="var(--hud-axis)" strokeWidth="1.2" />
          {bars.map((b, i) => {
            const bx = 32 + i * 37;
            const yReas = 120 - b.reasC;
            const yOut = yReas - b.outC;
            const yIn = yOut - b.inC;
            return (
              <g key={b.name}>
                <rect x={bx} y={yIn} width={22} height={b.inC} fill="#5eaee8" />
                <rect x={bx} y={yOut} width={22} height={b.outC} fill="#62d26f" />
                {b.reasC > 0 && <rect x={bx} y={yReas} width={22} height={b.reasC} fill="#7c63d0" />}
                <text x={bx + 11} y={133} textAnchor="middle" fill="var(--muted)" fontSize="8">
                  {b.name}
                </text>
              </g>
            );
          })}
          <text x={214} y={50} textAnchor="end" fill="var(--muted)" fontSize="8">
            ■ In  ■ Out  ■ Reason
          </text>
        </g>
      );
    }

    case 'kingman-queue': {
      const util = Number(p.utilization ?? 70);
      const dotX = 24 + ((util - 20) / 80) * 182;
      const rho = Math.min(0.95, util / 100);
      const wq = (rho / (1 - rho)) * 1.0;
      const dotY = Math.max(44, 120 - Math.min(76, wq * 8));
      return (
        <g>
          <rect x={160} y={42} width={54} height={78} fill="#e5534b" opacity="0.1" />
          <path d="M24,42 V120 H214" fill="none" stroke="var(--hud-axis)" strokeWidth="1.2" />
          <line x1={160} y1={42} x2={160} y2={120} stroke="#e5534b" strokeDasharray="3 3" strokeWidth="1.2" />
          <path
            d="M24,118 Q125,114 155,98 T196,44"
            fill="none"
            stroke="var(--hud-curve)"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <circle
            cx={dotX}
            cy={dotY}
            r={5}
            fill={util >= 85 ? '#e5534b' : util >= 65 ? '#e8a33a' : '#62d26f'}
            stroke="var(--hud-curve)"
            strokeWidth="1.5"
          />
          <text x={dotX} y={dotY - 9} textAnchor="middle" fill="var(--ink)" fontSize="9" fontWeight="800">
            {util}%
          </text>
          <text x={118} y={136} textAnchor="middle" fill="var(--muted)" fontSize="8.5">
            utilization ρ → (90% = 9τ wait!)
          </text>
        </g>
      );
    }

    case 'tail-amplification': {
      const stepsN = Number(p.calls ?? 10);
      const prob = 1 - Math.pow(0.99, stepsN);
      const mx = 24 + (Math.min(100, stepsN) / 100) * 186;
      const my = 120 - prob * 74;
      return (
        <g>
          <path d="M24,42 V120 H214" fill="none" stroke="var(--hud-axis)" strokeWidth="1.2" />
          <path d="M24,120 Q85,116 210,111" fill="none" stroke="#62d26f" strokeWidth="1.6" />
          <path d="M24,120 Q80,98 210,72" fill="none" stroke="#e8a33a" strokeWidth="2.1" />
          <path d="M24,120 Q55,58 210,45" fill="none" stroke="#e5534b" strokeWidth="1.6" />
          <circle cx={mx} cy={my} r={4.8} fill="#e8a33a" stroke="var(--hud-curve)" strokeWidth="1.4" />
          <text x={Math.min(190, mx + 6)} y={my - 7} fill="var(--ink)" fontSize="9" fontWeight="800">
            {stepsN} calls: {(prob * 100).toFixed(1)}%
          </text>
          <text x={118} y={136} textAnchor="middle" fill="var(--muted)" fontSize="8.5">
            1-(1-p)^n slow calls (p=0.1%, 1%, 5%)
          </text>
        </g>
      );
    }

    case 'exfiltration-trifecta': {
      const cutOutbound = Boolean(p.cutOutbound);
      const cutUntrusted = Boolean(p.cutUntrusted);
      return (
        <g>
          <circle cx={96} cy={78} r={34} fill="#2f86ce" fillOpacity="0.24" stroke="#2f86ce" strokeWidth="1.6" />
          <circle
            cx={140}
            cy={78}
            r={34}
            fill={cutUntrusted ? 'transparent' : '#e8a33a'}
            fillOpacity="0.22"
            stroke={cutUntrusted ? 'var(--muted)' : '#e8a33a'}
            strokeDasharray={cutUntrusted ? '3 3' : undefined}
            strokeWidth="1.6"
          />
          <circle
            cx={118}
            cy={106}
            r={32}
            fill={cutOutbound ? 'transparent' : '#e5534b'}
            fillOpacity="0.22"
            stroke={cutOutbound ? '#62d26f' : '#e5534b'}
            strokeDasharray={cutOutbound ? '4 3' : undefined}
            strokeWidth="1.6"
          />
          <text x={68} y={56} fill="#79b8ff" fontSize="8" fontWeight="800">Private</text>
          <text x={144} y={56} fill="#e8a33a" fontSize="8" fontWeight="800">Untrusted</text>
          <text x={118} y={145} textAnchor="middle" fill={cutOutbound ? '#62d26f' : '#e5534b'} fontSize="8" fontWeight="800">
            {cutOutbound ? 'Outbound Blocked ✓' : 'Outbound Channel'}
          </text>
          {!cutOutbound && !cutUntrusted && (
            <circle cx={118} cy={88} r={8} fill="#e5534b" opacity="0.85" />
          )}
        </g>
      );
    }

    case 'context-budget': {
      const segs = [
        { label: 'Sys', w: 12, col: '#62d26f' },
        { label: 'Tools', w: 18, col: '#e8834d' },
        { label: 'Hist', w: 30, col: '#7c63d0' },
        { label: 'RAG', w: 68, col: '#2f86ce' },
        { label: 'Out', w: 30, col: '#e8a33a' },
        { label: 'Safe', w: 32, col: '#5a5e69' },
      ];
      let sx = 22;
      return (
        <g>
          <text x={22} y={52} fill="var(--muted)" fontSize="8.5" fontWeight="700">
            16,384 token budget allocation
          </text>
          {segs.map((s) => {
            const cur = sx;
            sx += s.w;
            return (
              <g key={s.label}>
                <rect x={cur} y={60} width={s.w - 1} height={18} rx={2} fill={s.col} />
                {s.w >= 18 && (
                  <text x={cur + s.w / 2} y={72} textAnchor="middle" fill="#fff" fontSize="7.5" fontWeight="800">
                    {s.label}
                  </text>
                )}
              </g>
            );
          })}
          <text x={22} y={96} fill="var(--muted)" fontSize="8">Lost-in-the-middle recall curve:</text>
          <path d="M26,102 Q118,136 210,102" fill="none" stroke="#e8a33a" strokeWidth="2" />
          <text x={118} y={136} textAnchor="middle" fill="var(--ink-2)" fontSize="8">
            High at start & end · dips in middle
          </text>
        </g>
      );
    }

    case 'rrf-fusion': {
      const rows = [
        { doc: 'D1', d: '#2', l: '#1', score: 0.0325, w: 112, col: '#62d26f' },
        { doc: 'D3', d: '#1', l: '#3', score: 0.0323, w: 110, col: '#62d26f' },
        { doc: 'D9', d: '—', l: '#2', score: 0.0161, w: 56, col: '#5eaee8' },
        { doc: 'D7', d: '#3', l: '—', score: 0.0159, w: 54, col: '#7c63d0' },
      ];
      return (
        <g>
          {rows.map((r, i) => {
            const y = 52 + i * 22;
            return (
              <g key={r.doc}>
                <text x={20} y={y + 11} fill="var(--ink)" fontSize="9" fontWeight="800">{r.doc}</text>
                <rect x={44} y={y} width={r.w} height={14} rx={3} fill={r.col} opacity="0.88" />
                <text x={44 + r.w + 5} y={y + 10} fill="var(--muted)" fontSize="8">
                  {r.score.toFixed(4)} (D:{r.d} L:{r.l})
                </text>
              </g>
            );
          })}
          <text x={118} y={144} textAnchor="middle" fill="var(--muted)" fontSize="8">
            1 / (60 + rank) favors overlap across retrievers
          </text>
        </g>
      );
    }

    case 'eval-uncertainty': {
      const mode = String(p.mode ?? 'sample-size');
      if (mode === 'paired') {
        return (
          <g>
            <text x={22} y={54} fill="var(--muted)" fontSize="8.5">Workflow 87.0% vs Agent 93.0% (n=1,000)</text>
            <line x1={38} y1={74} x2={122} y2={74} stroke="#5eaee8" strokeWidth="2.5" />
            <circle cx={80} cy={74} r={4} fill="#5eaee8" />
            <text x={134} y={77} fill="var(--ink-2)" fontSize="8">Workflow 87% ±2.1</text>

            <line x1={82} y1={96} x2={154} y2={96} stroke="#7c63d0" strokeWidth="2.5" />
            <circle cx={118} cy={96} r={4} fill="#7c63d0" />
            <text x={160} y={99} fill="var(--ink-2)" fontSize="8">Agent 93% ±1.6</text>

            <line x1={68} y1={122} x2={148} y2={122} stroke="#62d26f" strokeWidth="3" />
            <circle cx={108} cy={122} r={4.5} fill="#62d26f" />
            <text x={118} y={140} textAnchor="middle" fill="#62d26f" fontSize="8.5" fontWeight="800">
              Paired Δ: +6.0 pts [4.0, 8.0] · McNemar χ²=32.7
            </text>
          </g>
        );
      }
      return (
        <g>
          <path d="M24,42 V120 H214" fill="none" stroke="var(--hud-axis)" strokeWidth="1.2" />
          <path d="M30,45 Q60,104 210,115" fill="none" stroke="#e5534b" strokeWidth="1.8" />
          <path d="M30,58 Q65,108 210,117" fill="none" stroke="#e8a33a" strokeWidth="1.8" />
          <path d="M30,74 Q70,112 210,118" fill="none" stroke="#62d26f" strokeWidth="2" />
          <circle cx={115} cy={112} r={4} fill="#62d26f" stroke="var(--hud-curve)" strokeWidth="1.4" />
          <text x={118} y={99} fill="#62d26f" fontSize="8.5" fontWeight="800">n=865 → ±2 pts @ 90%</text>
          <text x={118} y={136} textAnchor="middle" fill="var(--muted)" fontSize="8">
            Halving error E requires 4× cases
          </text>
        </g>
      );
    }

    case 'parallel-timeline': {
      return (
        <g>
          <text x={20} y={52} fill="var(--muted)" fontSize="8.5" fontWeight="700">Sequential: 1.70 s</text>
          <rect x={20} y={58} width={44} height={15} rx={3} fill="#5eaee8" />
          <rect x={66} y={58} width={78} height={15} rx={3} fill="#7c63d0" />
          <rect x={146} y={58} width={66} height={15} rx={3} fill="#e8a33a" />

          <text x={20} y={92} fill="#62d26f" fontSize="8.5" fontWeight="800">Parallel DAG: 0.70 s (same total work)</text>
          <rect x={20} y={98} width={44} height={10} rx={2.5} fill="#5eaee8" />
          <rect x={20} y={110} width={78} height={10} rx={2.5} fill="#7c63d0" />
          <rect x={20} y={122} width={66} height={10} rx={2.5} fill="#e8a33a" />
          <line x1={98} y1={96} x2={98} y2={135} stroke="#62d26f" strokeDasharray="3 2" strokeWidth="1.4" />
        </g>
      );
    }

    case 'agent-context-growth': {
      const compacted = Boolean(p.compacted);
      return (
        <g>
          <path d="M24,42 V120 H214" fill="none" stroke="var(--hud-axis)" strokeWidth="1.2" />
          <path d="M24,116 Q118,100 208,45" fill="none" stroke="#e5534b" strokeWidth="2.2" />
          <path
            d="M24,116 L74,98 L208,82"
            fill="none"
            stroke="#62d26f"
            strokeWidth={compacted ? 2.4 : 1.5}
            strokeDasharray={compacted ? undefined : '4 3'}
          />
          <text x={198} y={48} textAnchor="end" fill="#e5534b" fontSize="8" fontWeight="800">Full history O(K²)</text>
          <text x={206} y={77} textAnchor="end" fill="#62d26f" fontSize="8" fontWeight="800">Compacted 4k</text>
          <text x={118} y={136} textAnchor="middle" fill="var(--muted)" fontSize="8">
            K=10 (N0=2k, Δ=500) = 42,500 tokens
          </text>
        </g>
      );
    }
  }
}

export const HudCharts: React.FC<HudChartsProps> = ({ cards, vb, replayKey }) => {
  if (!cards || cards.length === 0) return null;

  return (
    <g className="layer-hud" key={replayKey}>
      {cards.map((spec) => {
        const place = getHudPlacement(spec.position, vb);
        return (
          <g
            key={spec.id}
            data-id={`__card_${spec.id}`}
            transform={`translate(${place.x.toFixed(1)}, ${place.y.toFixed(1)}) scale(${place.scale})`}
          >
            <rect x={0} y={2.5} width={236} height={158} rx={10} fill="var(--drop)" opacity="0.55" />
            <rect
              x={0}
              y={0}
              width={236}
              height={158}
              rx={10}
              fill="var(--hud-bg)"
              stroke="var(--hud-border)"
              strokeWidth="1.4"
            />
            <text
              x={12}
              y={20}
              fill="var(--ink)"
              fontSize="10"
              fontWeight="800"
              letterSpacing="0.9"
            >
              {spec.title.toUpperCase()}
            </text>
            <path d="M12,30 H224" stroke="var(--line-strong)" strokeWidth="1" />
            {renderChartBody(spec)}
          </g>
        );
      })}
    </g>
  );
};
