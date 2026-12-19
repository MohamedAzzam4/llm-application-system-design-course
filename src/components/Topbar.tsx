import React, { useEffect, useRef, useState } from 'react';
import { getDict } from '../i18n';
import { navigate, type Section } from '../state/router';
import { store, useAppStore } from '../state/store';

interface TopbarProps {
  section: Section;
  onOpenSearch: () => void;
  onToggleDrawer: () => void;
  showDrawerToggle: boolean;
}

export const Topbar: React.FC<TopbarProps> = ({
  section,
  onOpenSearch,
  onToggleDrawer,
  showDrawerToggle,
}) => {
  const { theme, lang } = useAppStore();
  const dict = getDict(lang);
  const [langOpen, setLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  const tabs: { id: Section; label: string; icon: string }[] = [
    { id: 'learn', label: dict.tabs.learn, icon: '📖' },
    { id: 'practice', label: dict.tabs.practice, icon: '⚙' },
    { id: 'blueprints', label: dict.tabs.blueprints, icon: '◫' },
    { id: 'cheatsheets', label: dict.tabs.cheatsheets, icon: '☷' },
  ];

  return (
    <header className="topbar">
      <div className="topbar__left">
        {showDrawerToggle && (
          <button
            type="button"
            className="drawer-toggle"
            aria-label={dict.openCourseMenu}
            onClick={onToggleDrawer}
          >
            ☰
          </button>
        )}

        <button
          type="button"
          className="brand"
          onClick={() => navigate({ section: 'learn' })}
        >
          <svg width="24" height="24" viewBox="0 0 32 32" aria-hidden="true">
            <path
              d="M16 3 28 9.5v13L16 29 4 22.5v-13Z"
              fill="var(--green)"
              stroke="var(--green-3)"
              strokeWidth="2"
            />
            <path d="M16 3 28 9.5 16 16 4 9.5Z" fill="var(--green-3)" fillOpacity="0.35" />
            <path d="M16 16v13" stroke="var(--green-3)" strokeWidth="1.6" />
          </svg>
          <span>
            <span className="brand__accent">LLM</span> System Design
          </span>
          <span className="brand__sub">{dict.brandSub}</span>
        </button>

        <nav className="nav-tabs" aria-label="Primary sections">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`nav-tab ${section === tab.id ? 'is-active' : ''}`}
              onClick={() => navigate({ section: tab.id })}
            >
              <span aria-hidden="true">{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      <div className="topbar__right">
        <button type="button" className="search-btn" onClick={onOpenSearch}>
          <span aria-hidden="true">⌕</span>
          <span className="search-btn__text">{dict.searchPlaceholder}</span>
          <kbd>Ctrl K</kbd>
        </button>

        <div className="lang-dropdown" ref={langRef}>
          <button
            type="button"
            className="icon-btn"
            aria-expanded={langOpen}
            onClick={() => setLangOpen((v) => !v)}
          >
            <span aria-hidden="true">🌐</span>
            <span>{lang.toUpperCase()}</span>
          </button>
          {langOpen && (
            <div className="lang-menu" role="menu">
              <button
                type="button"
                role="menuitemradio"
                aria-checked={lang === 'en'}
                className={`lang-option ${lang === 'en' ? 'is-active' : ''}`}
                onClick={() => {
                  store.setLang('en');
                  setLangOpen(false);
                }}
              >
                <span>English (EN)</span>
                <span>LTR</span>
              </button>
              <button
                type="button"
                role="menuitemradio"
                aria-checked={lang === 'ar'}
                className={`lang-option ${lang === 'ar' ? 'is-active' : ''}`}
                onClick={() => {
                  store.setLang('ar');
                  setLangOpen(false);
                }}
              >
                <span>العربية (AR)</span>
                <span>RTL</span>
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          className="icon-btn"
          title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          onClick={() => store.toggleTheme()}
        >
          {theme === 'dark' ? '☀' : '☾'}
        </button>

        <a
          className="credit"
          href="https://github.com/h9-tec/llm-application-system-design"
          target="_blank"
          rel="noreferrer"
        >
          <span>{dict.creditPrefix}</span>
          <strong>{dict.creditAuthor}</strong>
        </a>
      </div>
    </header>
  );
};
