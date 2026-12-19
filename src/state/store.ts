import { useEffect, useSyncExternalStore } from 'react';

export type ThemeMode = 'dark' | 'light';
export type LangCode = 'en' | 'ar';

export interface PersistedState {
  theme: ThemeMode;
  lang: LangCode;
  visitedSteps: Record<string, number[]>; // lessonId -> 1-based steps visited
  completedLessons: string[];
  solvedPractice: string[];
  checkedReadiness: string[];
}

const STORAGE_KEY = 'llm-sd:v1';

const DEFAULT_STATE: PersistedState = {
  theme: 'dark',
  lang: 'en',
  visitedSteps: {},
  completedLessons: [],
  solvedPractice: [],
  checkedReadiness: [],
};

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      lang: parsed.lang === 'ar' ? 'ar' : 'en',
      visitedSteps: parsed.visitedSteps ?? {},
      completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
      solvedPractice: Array.isArray(parsed.solvedPractice) ? parsed.solvedPractice : [],
      checkedReadiness: Array.isArray(parsed.checkedReadiness) ? parsed.checkedReadiness : [],
    };
  } catch {
    return DEFAULT_STATE;
  }
}

let state: PersistedState = loadState();
const listeners = new Set<() => void>();

function emit(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
  listeners.forEach((fn) => fn());
}

export const store = {
  getState: () => state,
  subscribe: (fn: () => void) => {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  setTheme: (theme: ThemeMode) => {
    state = { ...state, theme };
    emit();
  },
  toggleTheme: () => {
    state = { ...state, theme: state.theme === 'dark' ? 'light' : 'dark' };
    emit();
  },
  setLang: (lang: LangCode) => {
    state = { ...state, lang };
    emit();
  },
  markStepVisited: (lessonId: string, step: number, totalSteps: number) => {
    const prev = state.visitedSteps[lessonId] ?? [];
    const nextSteps = prev.includes(step) ? prev : [...prev, step];
    const isNowComplete =
      step >= totalSteps || nextSteps.length >= totalSteps;
    const completedLessons =
      isNowComplete && !state.completedLessons.includes(lessonId)
        ? [...state.completedLessons, lessonId]
        : state.completedLessons;

    if (nextSteps === prev && completedLessons === state.completedLessons) return;
    state = {
      ...state,
      visitedSteps: { ...state.visitedSteps, [lessonId]: nextSteps },
      completedLessons,
    };
    emit();
  },
  markPracticeSolved: (drillId: string) => {
    if (state.solvedPractice.includes(drillId)) return;
    state = {
      ...state,
      solvedPractice: [...state.solvedPractice, drillId],
    };
    emit();
  },
  toggleReadinessItem: (itemId: string) => {
    const exists = state.checkedReadiness.includes(itemId);
    state = {
      ...state,
      checkedReadiness: exists
        ? state.checkedReadiness.filter((x) => x !== itemId)
        : [...state.checkedReadiness, itemId],
    };
    emit();
  },
  resetReadiness: () => {
    state = { ...state, checkedReadiness: [] };
    emit();
  },
};

export function useAppStore(): PersistedState {
  const snapshot = useSyncExternalStore(store.subscribe, store.getState);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', snapshot.theme);
    root.setAttribute('lang', snapshot.lang);
    root.setAttribute('dir', snapshot.lang === 'ar' ? 'rtl' : 'ltr');
  }, [snapshot.theme, snapshot.lang]);

  return snapshot;
}
