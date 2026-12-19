import React, { useMemo, useState } from 'react';
import { RichText } from '../components/MathFormula';
import { PRACTICE_DRILLS } from '../data/registry';
import { StageSvg } from '../engine/StageSvg';
import type {
  IncidentDrill,
  IsoEntity,
  MathDrill,
  QuickCheckDrill,
  WeakPointDrill,
} from '../engine/types';
import { getDict } from '../i18n';
import { navigate } from '../state/router';
import { store, useAppStore } from '../state/store';

function parseNumericInput(raw: string): number {
  const s = raw.trim().toLowerCase().replace(/,/g, '').replace(/^\$/, '');
  const m = s.match(/^(-?\d+(?:\.\d+)?)\s*([kmb])?$/);
  if (!m) return Number.NaN;
  const base = Number.parseFloat(m[1]);
  const mult = m[2] === 'k' ? 1e3 : m[2] === 'm' ? 1e6 : m[2] === 'b' ? 1e9 : 1;
  return base * mult;
}

const IncidentRunner: React.FC<{ drill: IncidentDrill }> = ({ drill }) => {
  const { lang } = useAppStore();
  const dict = getDict(lang);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = drill.options.find((o) => o.id === selectedId);
  const activeMetrics = selected ? selected.metrics : drill.initialMetrics;
  const activeScene = selected ? selected.scene : drill.initialScene;

  const choose = (optId: string) => {
    setSelectedId(optId);
    const opt = drill.options.find((o) => o.id === optId);
    if (opt?.outcome === 'best') {
      store.markPracticeSolved(drill.id);
    }
  };

  return (
    <main className="detail-split">
      <div className="stage-shell">
        <div className="lesson-header">
          <div>
            <div className="lesson-breadcrumb">
              <button
                type="button"
                className="see-it-pill"
                style={{ marginInlineEnd: 8 }}
                onClick={() => navigate({ section: 'practice' })}
              >
                ← Practice
              </button>
              Fix the incident · {drill.topic}
            </div>
            <h1 className="lesson-title">{drill.title}</h1>
          </div>
          <span className="meta-pill meta-pill--diff">{drill.difficulty}</span>
        </div>

        <StageSvg scene={activeScene} metrics={activeMetrics} />
      </div>

      <aside className="rail">
        <div className="rail__scroll">
          <div className="step-meta">
            <span className="step-counter">INCIDENT BRIEF</span>
            <span className="step-badge step-badge--PROBLEM">INCIDENT</span>
          </div>

          <div className="guide-body">
            <p>
              <RichText text={drill.prompt} />
            </p>
          </div>

          <div style={{ marginTop: 14 }}>
            {drill.options.map((opt) => {
              const isChosen = selectedId === opt.id;
              const cls = isChosen
                ? opt.outcome === 'best'
                  ? 'is-correct'
                  : opt.outcome === 'partial'
                    ? 'is-partial'
                    : 'is-wrong'
                : '';
              return (
                <button
                  key={opt.id}
                  type="button"
                  className={`choice-btn ${cls}`}
                  onClick={() => choose(opt.id)}
                >
                  <span className="choice-key">{opt.key}</span>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 12.5 }}>{opt.title}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 2 }}>
                      <RichText text={opt.description} />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {selected && (
            <div
              className={`callout ${
                selected.outcome === 'best'
                  ? ''
                  : selected.outcome === 'partial'
                    ? 'callout--KEY_IDEA'
                    : 'callout--WATCH_OUT'
              }`}
            >
              <div className="callout__head" style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>
                  {selected.outcome === 'best'
                    ? "THAT'S THE FIX ✓"
                    : selected.outcome === 'partial'
                      ? 'WORKS PARTIALLY'
                      : 'STILL BROKEN'}
                </span>
                <button type="button" className="see-it-pill" onClick={() => setSelectedId(null)}>
                  {dict.undo}
                </button>
              </div>
              <div className="callout__body">
                <RichText text={selected.feedback} />
                <div style={{ marginTop: 8 }}>
                  <button
                    type="button"
                    className="see-it-pill"
                    onClick={() =>
                      navigate({
                        section: 'learn',
                        id: drill.lessonLink.lessonId,
                        step: drill.lessonLink.step,
                      })
                    }
                  >
                    {drill.lessonLink.label} →
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>
    </main>
  );
};

const WeakPointRunner: React.FC<{ drill: WeakPointDrill }> = ({ drill }) => {
  const { lang } = useAppStore();
  const dict = getDict(lang);
  const [foundIds, setFoundIds] = useState<string[]>([]);
  const [lastTargetId, setLastTargetId] = useState<string | null>(null);

  const lastTarget = drill.targets.find((t) => t.entityId === lastTargetId);

  const scene = useMemo(() => {
    if (!lastTarget?.sceneOverlay) return drill.initialScene;
    return {
      ...drill.initialScene,
      ...lastTarget.sceneOverlay,
    };
  }, [drill.initialScene, lastTarget]);

  const metrics = lastTarget ? lastTarget.metrics : drill.initialMetrics;

  const inspectTarget = (entityId: string) => {
    const t = drill.targets.find((x) => x.entityId === entityId);
    if (!t) return;
    setLastTargetId(entityId);
    if (t.isVulnerability && !foundIds.includes(entityId)) {
      const next = [...foundIds, entityId];
      setFoundIds(next);
      if (next.length >= drill.requiredFinds) {
        store.markPracticeSolved(drill.id);
      }
    }
  };

  return (
    <main className="detail-split">
      <div className="stage-shell">
        <div className="lesson-header">
          <div>
            <div className="lesson-breadcrumb">
              <button
                type="button"
                className="see-it-pill"
                style={{ marginInlineEnd: 8 }}
                onClick={() => navigate({ section: 'practice' })}
              >
                ← Practice
              </button>
              Spot the weak point · {drill.topic}
            </div>
            <h1 className="lesson-title">{drill.title}</h1>
          </div>
          <span className="meta-pill meta-pill--diff">
            Found {foundIds.length} of {drill.requiredFinds}
          </span>
        </div>

        <StageSvg
          scene={scene}
          metrics={metrics}
          interactiveEntities
          selectedEntityId={lastTargetId ?? undefined}
          onEntityClick={(ent: IsoEntity) => inspectTarget(ent.id)}
        />
      </div>

      <aside className="rail">
        <div className="rail__scroll">
          <div className="step-meta">
            <span className="step-counter">
              FOUND {foundIds.length} / {drill.requiredFinds}
            </span>
            <button
              type="button"
              className="see-it-pill"
              onClick={() => {
                setFoundIds([]);
                setLastTargetId(null);
              }}
            >
              {dict.reset}
            </button>
          </div>

          <div className="guide-body">
            <p>
              <RichText text={drill.prompt} />
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '12px 0' }}>
            {drill.targets.map((t) => {
              const isFound = foundIds.includes(t.entityId);
              const isLast = lastTargetId === t.entityId;
              return (
                <button
                  key={t.entityId}
                  type="button"
                  className={`nav-tab ${isFound ? 'is-active' : ''}`}
                  style={{
                    borderColor: isLast && !t.isVulnerability ? 'var(--amber)' : undefined,
                  }}
                  onClick={() => inspectTarget(t.entityId)}
                >
                  {isFound ? '✓ ' : ''}
                  {t.label}
                </button>
              );
            })}
          </div>

          {lastTarget && (
            <div className={`callout ${lastTarget.isVulnerability ? 'callout--WATCH_OUT' : ''}`}>
              <div className="callout__head">
                {lastTarget.isVulnerability ? 'VULNERABILITY EXPOSED' : 'RESILIENT COMPONENT'}
              </div>
              <div className="callout__body">
                <RichText text={lastTarget.feedback} />
                <div style={{ marginTop: 8 }}>
                  <button
                    type="button"
                    className="see-it-pill"
                    onClick={() =>
                      navigate({
                        section: 'learn',
                        id: (lastTarget.lessonLink ?? drill.lessonLink).lessonId,
                        step: (lastTarget.lessonLink ?? drill.lessonLink).step,
                      })
                    }
                  >
                    {(lastTarget.lessonLink ?? drill.lessonLink).label} →
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>
    </main>
  );
};

const MathSuiteRunner: React.FC<{ drill: MathDrill }> = ({ drill }) => {
  const [presetSeed, setPresetSeed] = useState(() => Math.floor(Math.random() * 100));
  const [qIdx, setQIdx] = useState(0);
  const [inputVal, setInputVal] = useState('');
  const [checked, setChecked] = useState<Record<number, { ok: boolean; userVal: number }>>({});

  const q = drill.questions[qIdx];
  const preset = q.presets[presetSeed % q.presets.length];

  const renderedPrompt = q.promptTemplate.replace(/\{(\w+)\}/g, (_, k) =>
    String(preset.vars[k] ?? '')
  );

  const checkAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseNumericInput(inputVal);
    if (Number.isNaN(val)) return;
    const ratio = Math.max(val / preset.answer, preset.answer / Math.max(1e-9, val));
    const ok = ratio <= q.toleranceFactor;
    const next = { ...checked, [qIdx]: { ok, userVal: val } };
    setChecked(next);
    if (Object.keys(next).length >= drill.questions.length && Object.values(next).every((r) => r.ok)) {
      store.markPracticeSolved(drill.id);
    }
  };

  const result = checked[qIdx];

  return (
    <main className="page-scroll">
      <div className="page-container" style={{ maxWidth: 940 }}>
        <div className="section-hero">
          <div>
            <button
              type="button"
              className="see-it-pill"
              style={{ marginBottom: 8 }}
              onClick={() => navigate({ section: 'practice' })}
            >
              ← Practice
            </button>
            <h1>{drill.title}</h1>
            <p>
              Supports shorthand like <code>2.5k</code>, <code>1.5M</code>, or plain numbers. Within{' '}
              {Math.round((q.toleranceFactor - 1) * 100)}% tolerance counts as correct.
            </p>
          </div>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setPresetSeed((s) => s + 1);
              setChecked({});
              setInputVal('');
            }}
          >
            ↻ New numbers
          </button>
        </div>

        <div className="cs-grid" style={{ gridTemplateColumns: '1fr 300px', alignItems: 'start' }}>
          <div className="cs-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="step-counter">
                PROBLEM {qIdx + 1} OF {drill.questions.length}
              </span>
              <div style={{ display: 'flex', gap: 5 }}>
                {drill.questions.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    className={`step-node__circle`}
                    style={{
                      borderColor:
                        i === qIdx
                          ? 'var(--green-3)'
                          : checked[i]?.ok
                            ? 'var(--green-2)'
                            : checked[i]
                              ? 'var(--red)'
                              : undefined,
                      background: i === qIdx ? 'var(--green)' : 'var(--card-2)',
                      cursor: 'pointer',
                    }}
                    onClick={() => {
                      setQIdx(i);
                      setInputVal('');
                    }}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
            </div>

            <h2 style={{ margin: '6px 0', fontSize: 16 }}>{q.title}</h2>
            <p style={{ margin: 0, lineHeight: 1.6, color: 'var(--ink-2)' }}>
              <RichText text={renderedPrompt} />
            </p>

            <form onSubmit={checkAnswer} style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
              <input
                className="search-input"
                style={{
                  border: '1px solid var(--line-strong)',
                  borderRadius: 8,
                  padding: '8px 12px',
                  background: 'var(--paper-2)',
                  minWidth: 160,
                }}
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                placeholder={`Answer (${q.unit})`}
              />
              <span className="meta-pill">{q.unit}</span>
              <button type="submit" className="btn btn--primary">
                Check
              </button>
            </form>

            {result && (
              <div className={`callout ${result.ok ? '' : 'callout--WATCH_OUT'}`}>
                <div className="callout__head">
                  {result.ok ? 'CLOSE ENOUGH / EXACT ✓' : 'NOT QUITE'} · Answer ≈{' '}
                  {preset.answer.toLocaleString()} {q.unit}
                </div>
                <div className="callout__body">
                  {preset.steps.map((s, idx) => (
                    <div key={idx} style={{ marginBottom: 4 }}>
                      • <RichText text={s} />
                    </div>
                  ))}
                  <div style={{ marginTop: 8 }}>
                    <button
                      type="button"
                      className="see-it-pill"
                      onClick={() =>
                        navigate({
                          section: 'learn',
                          id: q.lessonLink.lessonId,
                          step: q.lessonLink.step,
                        })
                      }
                    >
                      {q.lessonLink.label} →
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="guide-nav">
              <button
                type="button"
                className="btn"
                disabled={qIdx === 0}
                onClick={() => {
                  setQIdx((i) => i - 1);
                  setInputVal('');
                }}
              >
                ← Prev
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={qIdx >= drill.questions.length - 1}
                onClick={() => {
                  setQIdx((i) => i + 1);
                  setInputVal('');
                }}
              >
                Next problem →
              </button>
            </div>
          </div>

          <div className="cs-card">
            <h3 className="cs-card__title">Handy numbers & formulas</h3>
            <table className="cs-table">
              <tbody>
                {drill.handyNumbers.map((h, i) => (
                  <tr key={i}>
                    <td style={{ color: 'var(--muted)' }}>{h.label}</td>
                    <td style={{ fontWeight: 700, textAlign: 'end' }}>
                      <RichText text={h.value} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
};

const QuickCheckRunner: React.FC<{ drill: QuickCheckDrill }> = ({ drill }) => {
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, 'A' | 'B' | 'C' | 'D'>>({});

  const q = drill.questions[qIdx];
  const chosen = answers[qIdx];

  const pick = (key: 'A' | 'B' | 'C' | 'D') => {
    const next = { ...answers, [qIdx]: key };
    setAnswers(next);
    if (
      Object.keys(next).length === drill.questions.length &&
      drill.questions.every((item, i) => next[i] === item.correctKey)
    ) {
      store.markPracticeSolved(drill.id);
    }
  };

  return (
    <main className="page-scroll">
      <div className="page-container" style={{ maxWidth: 780 }}>
        <div className="section-hero">
          <div>
            <button
              type="button"
              className="see-it-pill"
              style={{ marginBottom: 8 }}
              onClick={() => navigate({ section: 'practice' })}
            >
              ← Practice
            </button>
            <h1>{drill.title}</h1>
            <p>{drill.topic}</p>
          </div>
          <span className="meta-pill">
            Question {qIdx + 1} of {drill.questions.length}
          </span>
        </div>

        <div className="cs-card">
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
            {drill.questions.map((item, i) => {
              const ans = answers[i];
              const ok = ans && ans === item.correctKey;
              return (
                <button
                  key={item.id}
                  type="button"
                  className="step-node__circle"
                  style={{
                    cursor: 'pointer',
                    background: i === qIdx ? 'var(--green)' : 'var(--card-2)',
                    borderColor: ok ? 'var(--green-3)' : ans ? 'var(--red)' : 'var(--line-strong)',
                  }}
                  onClick={() => setQIdx(i)}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>

          <h2 style={{ margin: '4px 0 12px', fontSize: 16, lineHeight: 1.45 }}>
            <RichText text={q.prompt} />
          </h2>

          {q.choices.map((c) => {
            const isPicked = chosen === c.key;
            const isCorrect = c.key === q.correctKey;
            const cls = chosen
              ? isCorrect
                ? 'is-correct'
                : isPicked
                  ? 'is-wrong'
                  : ''
              : '';
            return (
              <button
                key={c.key}
                type="button"
                className={`choice-btn ${cls}`}
                onClick={() => pick(c.key)}
              >
                <span className="choice-key">{c.key}</span>
                <span>
                  <RichText text={c.text} />
                </span>
              </button>
            );
          })}

          {chosen && (
            <div className={`callout ${chosen === q.correctKey ? '' : 'callout--WATCH_OUT'}`}>
              <div className="callout__head">
                {chosen === q.correctKey ? 'RIGHT ✓' : `NOT QUITE · CORRECT IS ${q.correctKey}`}
              </div>
              <div className="callout__body">
                <RichText text={q.explanation} />
                <div style={{ marginTop: 8 }}>
                  <button
                    type="button"
                    className="see-it-pill"
                    onClick={() =>
                      navigate({
                        section: 'learn',
                        id: q.lessonLink.lessonId,
                        step: q.lessonLink.step,
                      })
                    }
                  >
                    {q.lessonLink.label} →
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="guide-nav">
            <button
              type="button"
              className="btn"
              disabled={qIdx === 0}
              onClick={() => setQIdx((i) => i - 1)}
            >
              ← Prev
            </button>
            <button
              type="button"
              className="btn btn--primary"
              disabled={qIdx >= drill.questions.length - 1}
              onClick={() => setQIdx((i) => i + 1)}
            >
              Next question →
            </button>
          </div>
        </div>
      </div>
    </main>
  );
};

export const PracticeDetailPage: React.FC<{ drillId: string }> = ({ drillId }) => {
  const drill = PRACTICE_DRILLS.find((p) => p.id === drillId) ?? PRACTICE_DRILLS[0];
  if (drill.kind === 'incident') return <IncidentRunner drill={drill} />;
  if (drill.kind === 'weak-point') return <WeakPointRunner drill={drill} />;
  if (drill.kind === 'math') return <MathSuiteRunner drill={drill} />;
  return <QuickCheckRunner drill={drill} />;
};
