import React, { useEffect, useState } from 'react';
import { NarrativeRail } from '../components/NarrativeRail';
import { Sidebar } from '../components/Sidebar';
import { StepTimeline } from '../components/StepTimeline';
import { getLessonById, LESSONS, MODULES } from '../data/registry';
import { StageSvg } from '../engine/StageSvg';
import { navigate } from '../state/router';
import { store, useAppStore } from '../state/store';

interface LearnPageProps {
  lessonId?: string;
  stepParam?: number;
  drawerOpen: boolean;
  onCloseDrawer: () => void;
}

export const LearnPage: React.FC<LearnPageProps> = ({
  lessonId,
  stepParam,
  drawerOpen,
  onCloseDrawer,
}) => {
  const { visitedSteps } = useAppStore();
  const lesson = getLessonById(lessonId);
  const mod = MODULES.find((m) => m.id === lesson.moduleId);
  const modLessons = LESSONS.filter((l) => l.moduleId === lesson.moduleId);
  const lessonIdxInMod = Math.max(0, modLessons.findIndex((l) => l.id === lesson.id));
  const globalIdx = LESSONS.findIndex((l) => l.id === lesson.id);
  const nextLesson = globalIdx >= 0 ? LESSONS[globalIdx + 1] : undefined;

  const totalSteps = lesson.steps.length;
  const stepNum = Math.min(totalSteps, Math.max(1, stepParam ?? 1));
  const step = lesson.steps[stepNum - 1];

  const [replaySignal, setReplaySignal] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    store.markStepVisited(lesson.id, stepNum, totalSteps);
    setPaused(false);
  }, [lesson.id, stepNum, totalSteps]);

  const goToStep = (next: number) => {
    const clamped = Math.min(totalSteps, Math.max(1, next));
    navigate({ section: 'learn', id: lesson.id, step: clamped });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (stepNum < totalSteps) goToStep(stepNum + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (stepNum > 1) goToStep(stepNum - 1);
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        setReplaySignal((s) => s + 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lesson.id, stepNum, totalSteps]);

  return (
    <>
      <Sidebar
        activeLessonId={lesson.id}
        drawerOpen={drawerOpen}
        onCloseDrawer={onCloseDrawer}
      />

      <main className="stage-shell learn-center">
        <div className="lesson-header">
          <div>
            <div className="lesson-breadcrumb">
              {mod?.title} / Lesson {lessonIdxInMod + 1} of {modLessons.length} · {lesson.sourceChapters}
            </div>
            <h1 className="lesson-title">{lesson.title}</h1>
            <p className="lesson-subtitle">{lesson.subtitle}</p>
          </div>

          <div className="lesson-badges">
            <span className="meta-pill meta-pill--time">⏱ {lesson.durationMin} min</span>
            <span className="meta-pill meta-pill--diff">📶 {lesson.difficulty}</span>
            <span className="meta-pill meta-pill--steps">◈ {totalSteps} steps</span>
          </div>
        </div>

        <StageSvg
          scene={step.scene}
          metrics={step.metrics}
          externalReplaySignal={replaySignal}
          paused={paused}
          onTogglePause={() => setPaused((p) => !p)}
        />

        <StepTimeline
          steps={lesson.steps}
          currentStep={stepNum}
          visitedSteps={visitedSteps[lesson.id] ?? []}
          onSelectStep={goToStep}
        />
      </main>

      <NarrativeRail
        lesson={lesson}
        step={step}
        stepNumber={stepNum}
        totalSteps={totalSteps}
        visitedSteps={visitedSteps[lesson.id] ?? []}
        nextLesson={nextLesson}
        onPrev={() => goToStep(stepNum - 1)}
        onNext={() => goToStep(stepNum + 1)}
        onGoNextLesson={() => {
          if (nextLesson) navigate({ section: 'learn', id: nextLesson.id, step: 1 });
        }}
      />
    </>
  );
};
