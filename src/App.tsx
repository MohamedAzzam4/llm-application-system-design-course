import React, { useEffect, useState } from 'react';
import { SearchModal } from './components/SearchModal';
import { Topbar } from './components/Topbar';
import { BlueprintDetailPage } from './pages/BlueprintDetailPage';
import { BlueprintsIndexPage } from './pages/BlueprintsIndexPage';
import { CheatsheetDetailPage } from './pages/CheatsheetDetailPage';
import { CheatsheetsIndexPage } from './pages/CheatsheetsIndexPage';
import { LearnPage } from './pages/LearnPage';
import { PracticeDetailPage } from './pages/PracticeDetailPage';
import { PracticeIndexPage } from './pages/PracticeIndexPage';
import { useHashRoute } from './state/router';
import { useAppStore } from './state/store';

export const App: React.FC = () => {
  useAppStore();
  const route = useHashRoute();
  const [searchOpen, setSearchOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const isLearn = route.section === 'learn';

  return (
    <div className="window">
      <Topbar
        section={route.section}
        onOpenSearch={() => setSearchOpen(true)}
        onToggleDrawer={() => setDrawerOpen((v) => !v)}
        showDrawerToggle={isLearn}
      />

      <div className={`body ${isLearn ? '' : 'is-fullpage'}`}>
        {route.section === 'learn' && (
          <LearnPage
            lessonId={route.id}
            stepParam={route.step}
            drawerOpen={drawerOpen}
            onCloseDrawer={() => setDrawerOpen(false)}
          />
        )}

        {route.section === 'practice' &&
          (route.id ? (
            <PracticeDetailPage drillId={route.id} />
          ) : (
            <PracticeIndexPage />
          ))}

        {route.section === 'blueprints' &&
          (route.id ? (
            <BlueprintDetailPage blueprintId={route.id} stageParam={route.step} />
          ) : (
            <BlueprintsIndexPage />
          ))}

        {route.section === 'cheatsheets' &&
          (route.id ? (
            <CheatsheetDetailPage cheatsheetId={route.id} />
          ) : (
            <CheatsheetsIndexPage />
          ))}
      </div>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
};
