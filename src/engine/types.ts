import type { Shape3DId } from './agentic3dLib';

export type ResponsibilityColor = 'purple' | 'green' | 'blue' | 'orange' | 'red' | 'slab';

export type StepBadge =
  | 'CONCEPT'
  | 'PROBLEM'
  | 'TECHNIQUE'
  | 'INSIGHT'
  | 'SOLUTION'
  | 'TRADE-OFF'
  | 'FAILURE';

export type CalloutKind = 'KEY IDEA' | 'GOOD TO KNOW' | 'WATCH OUT' | 'DESIGN RULE';

export type EntityKind =
  | 'block'
  | 'llm'
  | 'db'
  | 'crowd'
  | 'device'
  | 'shield'
  | 'context-bar'
  | 'sandbox'
  | 'human'
  | 'queue'
  | 'verifier';

export type PacketKind =
  | 'req'
  | 'prefill'
  | 'reason'
  | 'token'
  | 'retrieve'
  | 'tool'
  | 'back'
  | 'slow'
  | 'poison'
  | 'audit';

export type HudChartKind =
  | 'temp-sampling'
  | 'kv-cache-memory'
  | 'latency-timeline'
  | 'cost-scenarios'
  | 'kingman-queue'
  | 'tail-amplification'
  | 'exfiltration-trifecta'
  | 'context-budget'
  | 'rrf-fusion'
  | 'eval-uncertainty'
  | 'parallel-timeline'
  | 'agent-context-growth';

export interface IsoEntity {
  id: string;
  kind: EntityKind;
  shape3d?: Shape3DId;
  label: string;
  sublabel?: string;
  gx: number;
  gy: number;
  color: ResponsibilityColor;
  icon?: string;
  opacity?: number;
  status?: 'normal' | 'active' | 'warn' | 'error' | 'down' | 'dim';
  fillLevel?: number;
  segments?: { label: string; pct: number; color: ResponsibilityColor }[];
  pill?: {
    text: string;
    tone?: 'neutral' | 'good' | 'warn' | 'bad';
    meterPct?: number;
    position?: 'top' | 'bottom';
  };
  inspectInfo?: {
    role: string;
    sinceStage?: string;
    description: string;
    lessonLink?: { lessonId: string; step: number; label: string };
  };
}

export interface IsoZone {
  id: string;
  label: string;
  gx1: number;
  gy1: number;
  gx2: number;
  gy2: number;
  tone: 'neutral' | 'trusted' | 'untrusted' | 'sandbox' | 'offline' | 'online';
}

export interface IsoLink {
  id: string;
  from: string;
  to: string;
  style: 'solid' | 'dashed' | 'off' | 'beat' | 'cut';
  waypoints?: [number, number][];
  label?: string;
  arrow?: boolean;
}

export interface PacketEmitter {
  linkId: string;
  kind: PacketKind;
  count?: number;
  intervalMs: number;
  durationMs: number;
  reverse?: boolean;
  delayMs?: number;
  arrivalFx?: 'ok' | 'fail' | 'none';
}

export interface HudCardSpec {
  id: string;
  chart: HudChartKind;
  title: string;
  position: 'top-right' | 'bottom-right' | 'top-left';
  params: Record<string, number | string | boolean | number[]>;
}

export interface MetricChip {
  id: string;
  label: string;
  value: string;
  level?: 'neutral' | 'good' | 'warn' | 'bad';
  changed?: boolean;
}

export interface StageScene {
  zones?: IsoZone[];
  entities: IsoEntity[];
  links: IsoLink[];
  packets: PacketEmitter[];
  hud?: HudCardSpec[];
  legend: PacketKind[];
}

export interface LessonStep {
  shortTitle: string;
  badge: StepBadge;
  title: string;
  body: string[];
  callout?: { kind: CalloutKind; text: string; citation?: string };
  whatChanged?: { op: '+' | '~' | '-'; text: string }[];
  metrics: MetricChip[];
  scene: StageScene;
  unlocksObjectiveIdx?: number;
}

export interface ModuleMeta {
  id: string;
  order: number;
  title: string;
  color: string;
}

export interface Lesson {
  id: string;
  moduleId: string;
  order: number;
  title: string;
  subtitle: string;
  sourceChapters: string;
  durationMin: number;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  objectives: string[];
  concepts: { term: string; step: number }[];
  steps: LessonStep[];
}

/* Practice Types */
export interface IncidentOption {
  id: string;
  key: 'A' | 'B' | 'C' | 'D';
  title: string;
  description: string;
  outcome: 'best' | 'partial' | 'wrong';
  feedback: string;
  metrics: MetricChip[];
  scene: StageScene;
}

export interface IncidentDrill {
  id: string;
  kind: 'incident';
  title: string;
  topic: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  durationMin: number;
  prompt: string;
  initialMetrics: MetricChip[];
  initialScene: StageScene;
  options: IncidentOption[];
  lessonLink: { lessonId: string; step: number; label: string };
}

export interface WeakPointTarget {
  entityId: string;
  label: string;
  isVulnerability: boolean;
  feedback: string;
  metrics: MetricChip[];
  sceneOverlay?: Partial<StageScene>;
  lessonLink?: { lessonId: string; step: number; label: string };
}

export interface WeakPointDrill {
  id: string;
  kind: 'weak-point';
  title: string;
  topic: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  durationMin: number;
  prompt: string;
  requiredFinds: number;
  initialMetrics: MetricChip[];
  initialScene: StageScene;
  targets: WeakPointTarget[];
  lessonLink: { lessonId: string; step: number; label: string };
}

export interface MathQuestionTemplate {
  id: string;
  title: string;
  promptTemplate: string;
  unit: string;
  toleranceFactor: number;
  presets: {
    vars: Record<string, number>;
    answer: number;
    steps: string[];
  }[];
  lessonLink: { lessonId: string; step: number; label: string };
}

export interface MathDrill {
  id: string;
  kind: 'math';
  title: string;
  topic: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  durationMin: number;
  handyNumbers: { label: string; value: string }[];
  questions: MathQuestionTemplate[];
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  choices: { key: 'A' | 'B' | 'C' | 'D'; text: string }[];
  correctKey: 'A' | 'B' | 'C' | 'D';
  explanation: string;
  lessonLink: { lessonId: string; step: number; label: string };
}

export interface QuickCheckDrill {
  id: string;
  kind: 'quiz';
  moduleId: string;
  title: string;
  topic: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  durationMin: number;
  questions: QuizQuestion[];
}

export type PracticeDrill = IncidentDrill | WeakPointDrill | MathDrill | QuickCheckDrill;

/* Blueprint Types */
export interface BlueprintStage {
  stopLabel: string;
  title: string;
  subtitle: string;
  tags: string[];
  metrics: MetricChip[];
  whatYouRun: { title: string; detail: string; lessonLink?: { lessonId: string; step: number; label: string } }[];
  newAtStage: string[];
  deferForNow: string[];
  growWhen: string;
  scene: StageScene;
}

export interface Blueprint {
  id: string;
  title: string;
  rangeLabel: string;
  summary: string;
  sourceChapters: string;
  stages: BlueprintStage[];
}

/* Cheatsheet Types */
export interface CheatsheetCard {
  title: string;
  tone?: 'neutral' | 'good' | 'warn';
  seeIt?: { lessonId: string; step: number; label: string };
  bullets?: string[];
  callout?: { kind: CalloutKind; text: string };
  table?: { headers: string[]; rows: string[][] };
}

export interface Cheatsheet {
  id: string;
  category: 'module' | 'cross-course';
  moduleId?: string;
  title: string;
  subtitle: string;
  ribbonTitle?: string;
  ribbon?: { code: string; label: string; detail: string }[];
  cards: CheatsheetCard[];
  diagnostics?: { symptom: string; cause: string; check: string; fix: string }[];
  isChecklist?: boolean;
  isPlaybook?: boolean;
}
