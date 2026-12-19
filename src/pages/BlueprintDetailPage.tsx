import React, { useEffect, useState } from 'react';
import { RichText } from '../components/MathFormula';
import { BLUEPRINTS } from '../data/registry';
import { StageSvg } from '../engine/StageSvg';
import type { IsoEntity } from '../engine/types';
import { getDict } from '../i18n';
import { navigate } from '../state/router';
import { useAppStore } from '../state/store';

interface BlueprintDetailPageProps {
  blueprintId: string;
  stageParam?: number;
}

export const BlueprintDetailPage: React.FC<BlueprintDetailPageProps> = ({
  blueprintId,
  stageParam,
}) => {
  const { lang } = useAppStore();
  const dict = getDict(lang);

  const bp = BLUEPRINTS.find((b) => b.id === blueprintId) ?? BLUEPRINTS[0];
  const stageIdx = Math.min(bp.stages.length - 1, Math.max(0, (stageParam ?? 1) - 1));
  const stage = bp.stages[stageIdx];

  const [inspectedEntity, setInspectedEntity] = useState<IsoEntity | null>(null);

  useEffect(() => {
    setInspectedEntity(null);
  }, [bp.id, stageIdx]);

  const setStage = (idx: number) => {
    const clamped = Math.min(bp.stages.length, Math.max(1, idx));
    navigate({ section: 'blueprints', id: bp.id, step: clamped });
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
                onClick={() => navigate({ section: 'blueprints' })}
              >
                ← All Blueprints
              </button>
              {bp.title} · {bp.sourceChapters}
            </div>
            <h1 className="lesson-title">{stage.title}</h1>
            <p className="lesson-subtitle">{stage.subtitle}</p>
          </div>
          <div className="lesson-badges">
            <span className="meta-pill meta-pill--steps">
              Stage {stageIdx + 1} of {bp.stages.length}
            </span>
          </div>
        </div>

        <StageSvg
          scene={stage.scene}
          metrics={stage.metrics}
          interactiveEntities
          selectedEntityId={inspectedEntity?.id}
          onEntityClick={(ent) => setInspectedEntity(ent)}
        />

        <div className="timeline">
          <div className="timeline__head">
            <span>Architecture Evolution</span>
            <span>{stage.stopLabel}</span>
          </div>
          <div className="timeline__track">
            {bp.stages.map((st, i) => (
              <button
                key={i}
                type="button"
                className={`step-node ${i === stageIdx ? 'is-active' : i < stageIdx ? 'is-visited' : ''}`}
                onClick={() => setStage(i + 1)}
              >
                <span className="step-node__circle">{i + 1}</span>
                <span className="step-node__label">{st.stopLabel}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <aside className="rail">
        <div className="rail__scroll">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
            {stage.tags.map((t) => (
              <span key={t} className="meta-pill">
                {t}
              </span>
            ))}
          </div>

          <p style={{ fontSize: 11, color: 'var(--muted)', margin: '0 0 12px' }}>
            {dict.clickEntityHint}
          </p>

          {inspectedEntity && (
            <div className="callout callout--KEY_IDEA" style={{ marginBottom: 14 }}>
              <div className="callout__head" style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>
                  {inspectedEntity.inspectInfo?.role ?? inspectedEntity.label}
                  {inspectedEntity.inspectInfo?.sinceStage
                    ? ` · since ${inspectedEntity.inspectInfo.sinceStage}`
                    : ''}
                </span>
                <button
                  type="button"
                  className="see-it-pill"
                  onClick={() => setInspectedEntity(null)}
                >
                  {dict.close}
                </button>
              </div>
              <div className="callout__body">
                <RichText
                  text={
                    inspectedEntity.inspectInfo?.description ??
                    `${inspectedEntity.label} component in the ${stage.stopLabel} topology.`
                  }
                />
                {inspectedEntity.inspectInfo?.lessonLink && (
                  <div style={{ marginTop: 8 }}>
                    <button
                      type="button"
                      className="see-it-pill"
                      onClick={() =>
                        navigate({
                          section: 'learn',
                          id: inspectedEntity.inspectInfo!.lessonLink!.lessonId,
                          step: inspectedEntity.inspectInfo!.lessonLink!.step,
                        })
                      }
                    >
                      {inspectedEntity.inspectInfo.lessonLink.label} →
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="what-changed__title">{dict.whatYouRun}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
            {stage.whatYouRun.map((item, i) => (
              <div key={i} className="cs-card" style={{ padding: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <strong style={{ fontSize: 12 }}>{item.title}</strong>
                  {item.lessonLink && (
                    <button
                      type="button"
                      className="see-it-pill"
                      onClick={() =>
                        navigate({
                          section: 'learn',
                          id: item.lessonLink!.lessonId,
                          step: item.lessonLink!.step,
                        })
                      }
                    >
                      {item.lessonLink.label}
                    </button>
                  )}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--ink-2)' }}>
                  <RichText text={item.detail} />
                </div>
              </div>
            ))}
          </div>

          {stage.newAtStage.length > 0 && (
            <div className="what-changed">
              <div className="what-changed__title">{dict.newAtStage}</div>
              <ul className="what-changed__list">
                {stage.newAtStage.map((n, i) => (
                  <li key={i} className="what-changed__item">
                    <span className="diff-op diff-op--plus">+</span>
                    <span>
                      <RichText text={n} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {stage.deferForNow.length > 0 && (
            <div className="what-changed">
              <div className="what-changed__title">{dict.deferForNow}</div>
              <ul className="what-changed__list">
                {stage.deferForNow.map((d, i) => (
                  <li key={i} className="what-changed__item">
                    <span className="diff-op diff-op--minus">−</span>
                    <span>
                      <RichText text={d} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="callout">
            <div className="callout__head">{dict.growWhen}</div>
            <div className="callout__body">
              <RichText text={stage.growWhen} />
            </div>
          </div>

          <div className="guide-nav">
            <button
              type="button"
              className="btn"
              disabled={stageIdx <= 0}
              onClick={() => setStage(stageIdx)}
            >
              ← {dict.smaller}
            </button>
            <button
              type="button"
              className="btn btn--primary"
              disabled={stageIdx >= bp.stages.length - 1}
              onClick={() => setStage(stageIdx + 2)}
            >
              {dict.larger} →
            </button>
          </div>
        </div>
      </aside>
    </main>
  );
};
