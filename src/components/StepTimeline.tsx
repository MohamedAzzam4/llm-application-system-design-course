import React from 'react';
import type { LessonStep } from '../engine/types';
import { fmt, getDict } from '../i18n';
import { useAppStore } from '../state/store';

interface StepTimelineProps {
  steps: LessonStep[];
  currentStep: number; // 1-based
  visitedSteps: number[];
  onSelectStep: (step: number) => void;
}

export const StepTimeline: React.FC<StepTimelineProps> = ({
  steps,
  currentStep,
  visitedSteps,
  onSelectStep,
}) => {
  const { lang } = useAppStore();
  const dict = getDict(lang);

  return (
    <div className="timeline">
      <div className="timeline__head">
        <span>{dict.inThisLesson}</span>
        <span>{fmt(dict.stepOf, { x: currentStep, y: steps.length })}</span>
      </div>
      <div className="timeline__track">
        {steps.map((s, idx) => {
          const stepNum = idx + 1;
          const isActive = stepNum === currentStep;
          const isVisited = visitedSteps.includes(stepNum) || stepNum < currentStep;
          return (
            <button
              key={idx}
              type="button"
              className={`step-node ${isActive ? 'is-active' : ''} ${isVisited ? 'is-visited' : ''}`}
              onClick={() => onSelectStep(stepNum)}
              title={s.title}
            >
              <span className="step-node__circle">{stepNum}</span>
              <span className="step-node__label">{s.shortTitle}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
