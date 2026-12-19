import type {
  Blueprint,
  Cheatsheet,
  Lesson,
  ModuleMeta,
  PracticeDrill,
} from '../engine/types';

export const MODULES: ModuleMeta[] = [
  { id: 'mod01', order: 1, title: '01. Foundations & Mental Model', color: '#7c63d0' },
  { id: 'mod02', order: 2, title: '02. Latency, Capacity & Economics', color: '#e8a33a' },
  { id: 'mod03', order: 3, title: '03. Architecture, Security & Routing', color: '#62d26f' },
  { id: 'mod04', order: 4, title: '04. Context, Retrieval & Gateways', color: '#2f86ce' },
  { id: 'mod05', order: 5, title: '05. Tools, Validation & Streaming', color: '#e8834d' },
  { id: 'mod06', order: 6, title: '06. Reliability, Ops & Evaluation', color: '#58b4e3' },
  { id: 'mod07', order: 7, title: '07. Workflows, Agents & Autonomy', color: '#a584f3' },
  { id: 'mod08', order: 8, title: '08. Whole-System Case Studies', color: '#4caf50' },
];

// Registries populated from module files in Phases 3-7
import { MOD01_LESSONS } from './lessons/mod01';
import { MOD02_LESSONS } from './lessons/mod02';
import { MOD03_LESSONS } from './lessons/mod03';
import { MOD04_LESSONS } from './lessons/mod04';
import { MOD05_LESSONS } from './lessons/mod05';
import { MOD06_LESSONS } from './lessons/mod06';
import { MOD07_LESSONS } from './lessons/mod07';
import { MOD08_LESSONS } from './lessons/mod08';
import { ALL_BLUEPRINTS } from './blueprints';
import { ALL_PRACTICE } from './practice';
import { ALL_CHEATSHEETS } from './cheatsheets';

export const LESSONS: Lesson[] = [
  ...MOD01_LESSONS,
  ...MOD02_LESSONS,
  ...MOD03_LESSONS,
  ...MOD04_LESSONS,
  ...MOD05_LESSONS,
  ...MOD06_LESSONS,
  ...MOD07_LESSONS,
  ...MOD08_LESSONS,
];

export const BLUEPRINTS: Blueprint[] = ALL_BLUEPRINTS;
export const PRACTICE_DRILLS: PracticeDrill[] = ALL_PRACTICE;
export const CHEATSHEETS: Cheatsheet[] = ALL_CHEATSHEETS;

export function getLessonById(id?: string): Lesson {
  return LESSONS.find((l) => l.id === id) ?? LESSONS[0];
}
