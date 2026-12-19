import React from 'react';
import { PRACTICE_DRILLS } from '../data/registry';
import type { PracticeDrill } from '../engine/types';
import { fmt, getDict } from '../i18n';
import { navigate } from '../state/router';
import { useAppStore } from '../state/store';

export const PracticeIndexPage: React.FC = () => {
  const { lang, solvedPractice } = useAppStore();
  const dict = getDict(lang);

  const solvedCount = solvedPractice.filter((id) => PRACTICE_DRILLS.some((p) => p.id === id)).length;

  const groups: { kind: PracticeDrill['kind']; title: string; subtitle: string }[] = [
    {
      kind: 'incident',
      title: 'Fix the incident',
      subtitle: 'Diagnose live production failures on the isometric diagram and pick the sound architectural fix.',
    },
    {
      kind: 'weak-point',
      title: 'Spot the weak point',
      subtitle: 'Click directly on SVG nodes to expose security boundaries, SPOFs, and latency bombs.',
    },
    {
      kind: 'math',
      title: 'Do the math',
      subtitle: 'Back-of-the-envelope capacity, KV memory, token cost, queueing, and eval CI drills with fresh numbers.',
    },
    {
      kind: 'quiz',
      title: 'Quick check',
      subtitle: 'Conceptual quizzes across all 8 modules weaving in system design interview scenarios.',
    },
  ];

  return (
    <main className="page-scroll">
      <div className="page-container">
        <div className="section-hero">
          <div>
            <h1>{dict.practiceTitle}</h1>
            <p>
              {dict.practiceSubtitle} <span style={{ color: 'var(--ink-2)' }}>{dict.resultsKeptLocally}</span>
            </p>
          </div>
          <span className="meta-pill meta-pill--diff">
            {fmt(dict.doneCount, { n: solvedCount, total: PRACTICE_DRILLS.length })}
          </span>
        </div>

        {groups.map((g) => {
          const items = PRACTICE_DRILLS.filter((p) => p.kind === g.kind);
          return (
            <section key={g.kind} style={{ marginBottom: 28 }}>
              <h2 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 800 }}>
                {g.title} ({items.length})
              </h2>
              <p style={{ margin: '0 0 12px', fontSize: 12, color: 'var(--muted)' }}>{g.subtitle}</p>

              <div className="card-grid">
                {items.map((item) => {
                  const isSolved = solvedPractice.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className="card-tile"
                      onClick={() => navigate({ section: 'practice', id: item.id })}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                          <span className="meta-pill">{item.topic}</span>
                          {isSolved && <span className="solved-tag">✓ {dict.solved}</span>}
                        </div>
                        <h3 className="card-tile__title">{item.title}</h3>
                      </div>
                      <div className="card-tile__meta">
                        <span>
                          {item.difficulty} · {item.durationMin} min
                        </span>
                        <span style={{ color: 'var(--green-3)', fontWeight: 700 }}>Start →</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
};
