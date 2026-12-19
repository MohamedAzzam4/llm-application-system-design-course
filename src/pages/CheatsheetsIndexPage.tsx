import React from 'react';
import { CHEATSHEETS } from '../data/registry';
import { getDict } from '../i18n';
import { navigate } from '../state/router';
import { useAppStore } from '../state/store';

export const CheatsheetsIndexPage: React.FC = () => {
  const { lang } = useAppStore();
  const dict = getDict(lang);

  const byModule = CHEATSHEETS.filter((c) => c.category === 'module');
  const cross = CHEATSHEETS.filter((c) => c.category === 'cross-course');

  return (
    <main className="page-scroll">
      <div className="page-container">
        <div className="section-hero">
          <div>
            <h1>{dict.cheatsheetsTitle}</h1>
            <p>{dict.cheatsheetsSubtitle}</p>
          </div>
          <span className="meta-pill meta-pill--steps">{CHEATSHEETS.length} sheets</span>
        </div>

        <section style={{ marginBottom: 28 }}>
          <h2 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 800 }}>
            Across the course ({cross.length})
          </h2>
          <div className="card-grid">
            {cross.map((cs) => (
              <button
                key={cs.id}
                type="button"
                className="card-tile"
                onClick={() => navigate({ section: 'cheatsheets', id: cs.id })}
              >
                <div>
                  <span className="meta-pill meta-pill--diff" style={{ marginBottom: 8 }}>
                    Cross-cutting
                  </span>
                  <h3 className="card-tile__title">{cs.title}</h3>
                  <p className="card-tile__desc">{cs.subtitle}</p>
                </div>
                <div className="card-tile__meta">
                  <span>{cs.isChecklist ? '39 interactive items' : `${cs.cards.length} reference cards`}</span>
                  <span style={{ color: 'var(--green-3)', fontWeight: 700 }}>Open →</span>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section>
          <h2 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 800 }}>
            By module ({byModule.length})
          </h2>
          <div className="card-grid">
            {byModule.map((cs) => (
              <button
                key={cs.id}
                type="button"
                className="card-tile"
                onClick={() => navigate({ section: 'cheatsheets', id: cs.id })}
              >
                <div>
                  <span className="meta-pill" style={{ marginBottom: 8 }}>
                    Module Sheet
                  </span>
                  <h3 className="card-tile__title">{cs.title}</h3>
                  <p className="card-tile__desc">{cs.subtitle}</p>
                </div>
                <div className="card-tile__meta">
                  <span>{cs.cards.length} cards</span>
                  <span style={{ color: 'var(--green-3)', fontWeight: 700 }}>Open →</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
};
