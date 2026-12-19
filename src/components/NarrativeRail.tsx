import React from 'react';
import type { Lesson, LessonStep } from '../engine/types';
import { fmt, getDict } from '../i18n';
import { useAppStore } from '../state/store';
import { RichText } from './MathFormula';

interface NarrativeRailProps {
  lesson: Lesson;
  step: LessonStep;
  stepNumber: number; // 1-based
  totalSteps: number;
  visitedSteps: number[];
  nextLesson?: Lesson;
  onPrev: () => void;
  onNext: () => void;
  onGoNextLesson: () => void;
}

export const NarrativeRail: React.FC<NarrativeRailProps> = ({
  lesson,
  step,
  stepNumber,
  totalSteps,
  visitedSteps,
  nextLesson,
  onPrev,
  onNext,
  onGoNextLesson,
}) => {
  const { lang } = useAppStore();
  const dict = getDict(lang);

  const isLastStep = stepNumber >= totalSteps;
  const nextStepTitle = !isLastStep ? lesson.steps[stepNumber]?.shortTitle : undefined;

  // Determine unlocked objectives based on visited steps
  const maxUnlocked = lesson.steps.reduce((acc, s, idx) => {
    const sNum = idx + 1;
    if ((visitedSteps.includes(sNum) || sNum <= stepNumber) && s.unlocksObjectiveIdx !== undefined) {
      return Math.max(acc, s.unlocksObjectiveIdx);
    }
    return acc;
  }, -1);

  return (
    <aside className="rail" aria-label="Lesson narrative">
      <div className="rail__scroll">
        <div className="step-meta">
          <span className="step-counter">{fmt(dict.stepHeader, { x: stepNumber, y: totalSteps })}</span>
          <span className={`step-badge step-badge--${step.badge}`}>{step.badge}</span>
        </div>

        <h2 className="guide-title">{step.title}</h2>

        <div className="guide-body">
          {step.body.map((para, i) => (
            <p key={i}>
              <RichText text={para} />
            </p>
          ))}
        </div>

        {step.callout && (
          <div className={`callout callout--${step.callout.kind.replace(/\s+/g, '_')}`}>
            <div className="callout__head">
              {step.callout.kind}
              {step.callout.citation ? ` · ${step.callout.citation}` : ''}
            </div>
            <div className="callout__body">
              <RichText text={step.callout.text} />
            </div>
          </div>
        )}

        {step.whatChanged && step.whatChanged.length > 0 && (
          <div className="what-changed">
            <div className="what-changed__title">{dict.whatChanged}</div>
            <ul className="what-changed__list">
              {step.whatChanged.map((d, i) => {
                const cls =
                  d.op === '+' ? 'diff-op--plus' : d.op === '-' ? 'diff-op--minus' : 'diff-op--tilde';
                return (
                  <li key={i} className="what-changed__item">
                    <span className={`diff-op ${cls}`}>{d.op}</span>
                    <span>
                      <RichText text={d.text} />
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="guide-nav">
          <button type="button" className="btn" disabled={stepNumber <= 1} onClick={onPrev}>
            ← {dict.back}
          </button>

          {!isLastStep ? (
            <button type="button" className="btn btn--primary" onClick={onNext}>
              <span>
                {dict.next}: {nextStepTitle} →
              </span>
            </button>
          ) : nextLesson ? (
            <button type="button" className="btn btn--primary" onClick={onGoNextLesson}>
              <span>
                {dict.nextLesson}: {nextLesson.title} →
              </span>
            </button>
          ) : (
            <button type="button" className="btn btn--primary" disabled>
              <span>Course Complete ✓</span>
            </button>
          )}
        </div>

        <div className="guide__hint">{dict.shortcutsHint}</div>
      </div>

      <div className="rail__learn">
        <div className="rail__learn-title">{dict.youllLearn}</div>
        <ul className="obj-list">
          {lesson.objectives.map((obj, idx) => {
            const done = idx <= maxUnlocked || isLastStep;
            return (
              <li key={idx} className={`obj-item ${done ? 'is-done' : ''}`}>
                <span className={`lesson-check ${done ? 'is-done' : ''}`}>{done ? '✓' : ''}</span>
                <span>
                  <RichText text={obj} />
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </aside>
  );
};
