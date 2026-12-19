import React, { useEffect, useState } from 'react';
import { LESSONS, MODULES } from '../data/registry';
import { getDict } from '../i18n';
import { navigate } from '../state/router';
import { useAppStore } from '../state/store';

interface SidebarProps {
  activeLessonId: string;
  drawerOpen: boolean;
  onCloseDrawer: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeLessonId,
  drawerOpen,
  onCloseDrawer,
}) => {
  const { lang, completedLessons } = useAppStore();
  const dict = getDict(lang);

  const activeLesson = LESSONS.find((l) => l.id === activeLessonId) ?? LESSONS[0];
  const [openModuleId, setOpenModuleId] = useState<string>(activeLesson?.moduleId ?? 'mod01');
  const [progressModalOpen, setProgressModalOpen] = useState(false);

  useEffect(() => {
    if (activeLesson?.moduleId) {
      setOpenModuleId(activeLesson.moduleId);
    }
  }, [activeLesson?.moduleId]);

  const totalLessons = LESSONS.length;
  const doneCount = completedLessons.filter((id) => LESSONS.some((l) => l.id === id)).length;
  const pct = totalLessons > 0 ? Math.round((doneCount / totalLessons) * 100) : 0;

  return (
    <>
      <div
        className={`drawer-backdrop ${drawerOpen ? 'is-open' : ''}`}
        onClick={onCloseDrawer}
      />

      <aside className={`sidebar ${drawerOpen ? 'is-open' : ''}`} aria-label="Course curriculum">
        <div className="sidebar__head">
          <div className="sidebar__title">
            <span aria-hidden="true">▤</span>
            <span>{dict.courseTitle}</span>
          </div>
          <span className="sidebar__count">
            {totalLessons} {dict.lessonsCount}
          </span>
        </div>

        <div className="sidebar__scroll">
          {MODULES.map((mod) => {
            const modLessons = LESSONS.filter((l) => l.moduleId === mod.id);
            const modDone = modLessons.filter((l) => completedLessons.includes(l.id)).length;
            const isOpen = openModuleId === mod.id;

            return (
              <div key={mod.id} className="mod-group">
                <button
                  type="button"
                  className={`mod-btn ${isOpen ? 'is-open' : ''}`}
                  aria-expanded={isOpen}
                  onClick={() => setOpenModuleId(isOpen ? '' : mod.id)}
                >
                  <span className="mod-btn__left">
                    <span className="mod-dot" style={{ background: mod.color }} />
                    <span className="mod-btn__title">{mod.title}</span>
                  </span>
                  <span className="mod-btn__count">
                    {modDone}/{modLessons.length}
                  </span>
                </button>

                {isOpen && (
                  <div className="mod-lessons">
                    {modLessons.map((lesson) => {
                      const isDone = completedLessons.includes(lesson.id);
                      const isActive = lesson.id === activeLessonId;
                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          className={`lesson-link ${isActive ? 'is-active' : ''}`}
                          onClick={() => {
                            navigate({ section: 'learn', id: lesson.id, step: 1 });
                            onCloseDrawer();
                          }}
                        >
                          <span className={`lesson-check ${isDone ? 'is-done' : ''}`}>
                            {isDone ? '✓' : ''}
                          </span>
                          <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {lesson.title}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="sidebar__foot">
          <button
            type="button"
            className="progress-btn"
            onClick={() => setProgressModalOpen(true)}
          >
            <span>{dict.progress.toUpperCase()}</span>
            <span>
              {doneCount} / {totalLessons} ›
            </span>
          </button>
          <div className="progress-bar-track">
            <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </aside>

      {progressModalOpen && (
        <div className="modal-backdrop" onClick={() => setProgressModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="search-input-row" style={{ justifyContent: 'space-between' }}>
              <strong>Course Progress ({doneCount} / {totalLessons} lessons)</strong>
              <button type="button" className="icon-btn" onClick={() => setProgressModalOpen(false)}>
                {dict.close}
              </button>
            </div>
            <div className="search-results">
              {MODULES.map((mod) => {
                const modLessons = LESSONS.filter((l) => l.moduleId === mod.id);
                const modDone = modLessons.filter((l) => completedLessons.includes(l.id)).length;
                return (
                  <div key={mod.id} style={{ marginBottom: 12 }}>
                    <div className="search-group-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>{mod.title}</span>
                      <span>
                        {modDone}/{modLessons.length}
                      </span>
                    </div>
                    {modLessons.map((l) => {
                      const done = completedLessons.includes(l.id);
                      return (
                        <button
                          key={l.id}
                          type="button"
                          className="search-hit"
                          onClick={() => {
                            navigate({ section: 'learn', id: l.id, step: 1 });
                            setProgressModalOpen(false);
                            onCloseDrawer();
                          }}
                        >
                          <span>
                            <span style={{ color: done ? 'var(--green-3)' : 'var(--muted)', marginInlineEnd: 8 }}>
                              {done ? '☑' : '☐'}
                            </span>
                            {l.title}
                          </span>
                          <span style={{ fontSize: 11, color: 'var(--muted)' }}>{l.sourceChapters}</span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
