import React from 'react';
import { RichText } from '../components/MathFormula';
import { READINESS_CHECKLIST } from '../data/cheatsheets/checklistData';
import { CHEATSHEETS } from '../data/registry';
import { getDict } from '../i18n';
import { navigate } from '../state/router';
import { store, useAppStore } from '../state/store';

export const CheatsheetDetailPage: React.FC<{ cheatsheetId: string }> = ({ cheatsheetId }) => {
  const { lang, checkedReadiness } = useAppStore();
  const dict = getDict(lang);

  const cs = CHEATSHEETS.find((c) => c.id === cheatsheetId) ?? CHEATSHEETS[0];

  const totalChecklistItems = READINESS_CHECKLIST.reduce((a, g) => a + g.items.length, 0);
  const checkedCount = checkedReadiness.length;

  return (
    <main className="page-scroll">
      <div className="page-container">
        <div className="section-hero">
          <div>
            <button
              type="button"
              className="see-it-pill"
              style={{ marginBottom: 8 }}
              onClick={() => navigate({ section: 'cheatsheets' })}
            >
              ← All Cheatsheets
            </button>
            <h1>{cs.title}</h1>
            <p>{cs.subtitle}</p>
          </div>
          {cs.isChecklist && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="meta-pill meta-pill--diff">
                {checkedCount} / {totalChecklistItems} verified
              </span>
              <button type="button" className="btn" onClick={() => store.resetReadiness()}>
                {dict.reset}
              </button>
            </div>
          )}
        </div>

        {cs.ribbon && cs.ribbon.length > 0 && (
          <div style={{ marginBottom: 18 }}>
            {cs.ribbonTitle && (
              <div className="what-changed__title" style={{ marginBottom: 6 }}>
                {cs.ribbonTitle}
              </div>
            )}
            <div className="cs-ribbon">
              {cs.ribbon.map((item) => (
                <div key={item.code} className="cs-ribbon__item">
                  <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--green-3)' }}>
                    {item.code}
                  </div>
                  <div style={{ fontWeight: 800, fontSize: 12.5, margin: '2px 0' }}>
                    {item.label}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                    <RichText text={item.detail} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {cs.isChecklist ? (
          <div className="cs-grid">
            {READINESS_CHECKLIST.map((group) => {
              const groupDone = group.items.filter((i) => checkedReadiness.includes(i.id)).length;
              return (
                <div key={group.section} className="cs-card">
                  <div className="cs-card__head">
                    <h2 className="cs-card__title">{group.section}</h2>
                    <span className="meta-pill">
                      {groupDone}/{group.items.length}
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {group.items.map((item) => {
                      const checked = checkedReadiness.includes(item.id);
                      return (
                        <label
                          key={item.id}
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: 9,
                            cursor: 'pointer',
                            fontSize: 12,
                            color: checked ? 'var(--ink)' : 'var(--ink-2)',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => store.toggleReadinessItem(item.id)}
                            style={{ marginTop: 3, accentColor: 'var(--green-3)' }}
                          />
                          <span style={{ textDecoration: checked ? 'line-through' : 'none', opacity: checked ? 0.72 : 1 }}>
                            <RichText text={item.text} />
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="cs-grid">
            {cs.cards.map((card, i) => (
              <div
                key={i}
                className="cs-card"
                style={{
                  borderColor:
                    card.tone === 'good'
                      ? 'var(--green-2)'
                      : card.tone === 'warn'
                        ? 'var(--rust)'
                        : undefined,
                }}
              >
                <div className="cs-card__head">
                  <h2 className="cs-card__title">{card.title}</h2>
                  {card.seeIt && (
                    <button
                      type="button"
                      className="see-it-pill"
                      onClick={() =>
                        navigate({
                          section: 'learn',
                          id: card.seeIt!.lessonId,
                          step: card.seeIt!.step,
                        })
                      }
                    >
                      {dict.seeIt} · {card.seeIt.label}
                    </button>
                  )}
                </div>

                {card.bullets && (
                  <ul style={{ margin: 0, paddingInlineStart: 18, display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, color: 'var(--ink-2)' }}>
                    {card.bullets.map((b, bi) => (
                      <li key={bi}>
                        <RichText text={b} />
                      </li>
                    ))}
                  </ul>
                )}

                {card.table && (
                  <div style={{ overflowX: 'auto' }}>
                    <table className="cs-table">
                      <thead>
                        <tr>
                          {card.table.headers.map((h, hi) => (
                            <th key={hi}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {card.table.rows.map((row, ri) => (
                          <tr key={ri}>
                            {row.map((cell, ci) => (
                              <td key={ci}>
                                <RichText text={cell} />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {card.callout && (
                  <div className={`callout callout--${card.callout.kind.replace(/\s+/g, '_')}`} style={{ margin: '4px 0 0' }}>
                    <div className="callout__head">{card.callout.kind}</div>
                    <div className="callout__body">
                      <RichText text={card.callout.text} />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {cs.diagnostics && cs.diagnostics.length > 0 && (
          <div className="cs-card" style={{ marginTop: 12 }}>
            <h2 className="cs-card__title">If you see this (Diagnostics)</h2>
            <div style={{ overflowX: 'auto' }}>
              <table className="cs-table">
                <thead>
                  <tr>
                    <th>Symptom</th>
                    <th>Likely cause</th>
                    <th>Check</th>
                    <th>Fix</th>
                  </tr>
                </thead>
                <tbody>
                  {cs.diagnostics.map((d, i) => (
                    <tr key={i}>
                      <td style={{ fontWeight: 700 }}><RichText text={d.symptom} /></td>
                      <td><RichText text={d.cause} /></td>
                      <td><RichText text={d.check} /></td>
                      <td style={{ color: 'var(--green-3)' }}><RichText text={d.fix} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </main>
  );
};
