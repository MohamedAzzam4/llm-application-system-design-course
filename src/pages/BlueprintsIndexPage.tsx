import React from 'react';
import { BLUEPRINTS } from '../data/registry';
import { getDict } from '../i18n';
import { navigate } from '../state/router';
import { useAppStore } from '../state/store';

export const BlueprintsIndexPage: React.FC = () => {
  const { lang } = useAppStore();
  const dict = getDict(lang);

  return (
    <main className="page-scroll">
      <div className="page-container">
        <div className="section-hero">
          <div>
            <h1>{dict.blueprintsTitle}</h1>
            <p>{dict.blueprintsSubtitle}</p>
          </div>
          <span className="meta-pill meta-pill--steps">{BLUEPRINTS.length} architectures</span>
        </div>

        <div className="card-grid">
          {BLUEPRINTS.map((bp) => (
            <button
              key={bp.id}
              type="button"
              className="card-tile"
              onClick={() => navigate({ section: 'blueprints', id: bp.id, step: 1 })}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                  <span className="meta-pill meta-pill--diff">{bp.rangeLabel}</span>
                  <span className="meta-pill">{bp.stages.length} stages</span>
                </div>
                <h2 className="card-tile__title">{bp.title}</h2>
                <p className="card-tile__desc">{bp.summary}</p>
              </div>
              <div className="card-tile__meta">
                <span>{bp.sourceChapters}</span>
                <span style={{ color: 'var(--green-3)', fontWeight: 700 }}>Inspect →</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </main>
  );
};
