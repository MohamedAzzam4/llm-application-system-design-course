import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LESSONS, MODULES } from '../data/registry';
import { getDict } from '../i18n';
import { navigate } from '../state/router';
import { searchCorpus, type SearchHit } from '../state/searchIndex';
import { useAppStore } from '../state/store';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({ open, onClose }) => {
  const { lang, completedLessons } = useAppStore();
  const dict = getDict(lang);
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setSelectedIdx(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    } else {
      setQuery('');
    }
  }, [open]);

  const hits = useMemo(() => searchCorpus(query), [query]);

  const defaultModules = useMemo(
    () =>
      MODULES.map((m) => {
        const modLessons = LESSONS.filter((l) => l.moduleId === m.id);
        const done = modLessons.filter((l) => completedLessons.includes(l.id)).length;
        return { mod: m, lessons: modLessons, done };
      }),
    [completedLessons]
  );

  const openHit = (hit: SearchHit) => {
    navigate(hit.route);
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown' && hits.length > 0) {
        e.preventDefault();
        setSelectedIdx((i) => (i + 1) % hits.length);
      } else if (e.key === 'ArrowUp' && hits.length > 0) {
        e.preventDefault();
        setSelectedIdx((i) => (i - 1 + hits.length) % hits.length);
      } else if (e.key === 'Enter' && hits[selectedIdx]) {
        e.preventDefault();
        openHit(hits[selectedIdx]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, hits, selectedIdx]);

  if (!open) return null;

  const grouped: { label: string; items: { hit: SearchHit; flatIdx: number }[] }[] = [];
  const order: SearchHit['kind'][] = ['concept', 'lesson', 'step', 'blueprint', 'practice', 'cheatsheet'];
  const labels: Record<SearchHit['kind'], string> = {
    concept: 'Concepts',
    lesson: 'Lessons',
    step: 'Steps',
    blueprint: 'Blueprints',
    practice: 'Practice Drills',
    cheatsheet: 'Cheatsheets',
  };

  let runningIdx = 0;
  for (const k of order) {
    const matching = hits.filter((h) => h.kind === k);
    if (matching.length > 0) {
      grouped.push({
        label: labels[k],
        items: matching.map((hit) => ({ hit, flatIdx: runningIdx++ })),
      });
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="search-input-row">
          <span aria-hidden="true">⌕</span>
          <input
            ref={inputRef}
            className="search-input"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIdx(0);
            }}
            placeholder={dict.searchModalPlaceholder}
          />
          {query && (
            <button type="button" className="icon-btn" onClick={() => setQuery('')}>
              {dict.clear}
            </button>
          )}
        </div>

        <div className="search-results">
          {!query.trim() ? (
            defaultModules.map(({ mod, lessons, done }) => (
              <div key={mod.id} style={{ marginBottom: 10 }}>
                <div className="search-group-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>{mod.title}</span>
                  <span>
                    {done}/{lessons.length} done
                  </span>
                </div>
                {lessons.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    className="search-hit"
                    onClick={() => {
                      navigate({ section: 'learn', id: l.id, step: 1 });
                      onClose();
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700 }}>{l.title}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>{l.subtitle}</div>
                    </div>
                    <span className="meta-pill">{l.steps.length} steps</span>
                  </button>
                ))}
              </div>
            ))
          ) : grouped.length === 0 ? (
            <div style={{ padding: '24px 12px', textAlign: 'center', color: 'var(--muted)' }}>
              No matches for "{query}". Try terms like <code>kv cache</code>, <code>idempotency</code>, <code>rag</code>, or <code>mcnemar</code>.
            </div>
          ) : (
            grouped.map((g) => (
              <div key={g.label} style={{ marginBottom: 8 }}>
                <div className="search-group-label">{g.label}</div>
                {g.items.map(({ hit, flatIdx }) => (
                  <button
                    key={`${hit.kind}-${hit.route.id}-${hit.route.step ?? 0}-${flatIdx}`}
                    type="button"
                    className={`search-hit ${flatIdx === selectedIdx ? 'is-selected' : ''}`}
                    onClick={() => openHit(hit)}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700 }}>{hit.title}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>{hit.subtitle}</div>
                    </div>
                    {hit.badge && <span className="meta-pill">{hit.badge}</span>}
                  </button>
                ))}
              </div>
            ))
          )}
        </div>

        <div className="search-modal__foot">
          <span>{dict.searchHint}</span>
          <span>{LESSONS.length} lessons · {LESSONS.reduce((a, l) => a + l.steps.length, 0)} steps</span>
        </div>
      </div>
    </div>
  );
};
