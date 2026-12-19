import { useEffect, useState } from 'react';

export type Section = 'learn' | 'practice' | 'blueprints' | 'cheatsheets';

export interface RouteState {
  section: Section;
  id?: string;
  step?: number;
}

export function parseHash(hash: string): RouteState {
  const clean = hash.replace(/^#\/?/, '').trim();
  if (!clean) return { section: 'learn' };
  const parts = clean.split('/').filter(Boolean);
  const head = parts[0];

  if (head === 'practice' || head === 'blueprints' || head === 'cheatsheets') {
    const step = parts[2] ? Math.max(1, Number.parseInt(parts[2], 10) || 1) : undefined;
    return { section: head, id: parts[1], step };
  }

  if (head === 'learn') {
    const step = parts[2] ? Math.max(1, Number.parseInt(parts[2], 10) || 1) : undefined;
    return { section: 'learn', id: parts[1], step };
  }

  // Fallback `#/<lessonId>/<step>` matching designed-to-scale
  const step = parts[1] ? Math.max(1, Number.parseInt(parts[1], 10) || 1) : undefined;
  return { section: 'learn', id: parts[0], step };
}

export function buildHash(route: RouteState): string {
  if (route.section === 'learn') {
    if (!route.id) return '#/learn';
    return route.step ? `#/learn/${route.id}/${route.step}` : `#/learn/${route.id}/1`;
  }
  if (!route.id) return `#/${route.section}`;
  return route.step ? `#/${route.section}/${route.id}/${route.step}` : `#/${route.section}/${route.id}`;
}

export function navigate(route: RouteState): void {
  const next = buildHash(route);
  if (window.location.hash !== next) {
    window.location.hash = next;
  }
}

export function useHashRoute(): RouteState {
  const [route, setRoute] = useState<RouteState>(() => parseHash(window.location.hash));

  useEffect(() => {
    const onHash = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  return route;
}
