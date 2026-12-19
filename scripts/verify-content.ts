import { BLUEPRINTS, CHEATSHEETS, LESSONS, MODULES, PRACTICE_DRILLS } from '../src/data/registry';
import type { StageScene } from '../src/engine/types';

const errors: string[] = [];

function checkScene(ctx: string, sc: StageScene) {
  const entIds = new Set(sc.entities.map((e) => e.id));
  if (entIds.size !== sc.entities.length) {
    errors.push(`${ctx}: duplicate entity IDs`);
  }
  const linkIds = new Set(sc.links.map((l) => l.id));
  for (const l of sc.links) {
    if (!entIds.has(l.from)) errors.push(`${ctx}: link ${l.id} unknown from=${l.from}`);
    if (!entIds.has(l.to)) errors.push(`${ctx}: link ${l.id} unknown to=${l.to}`);
  }
  for (const p of sc.packets) {
    if (!linkIds.has(p.linkId)) errors.push(`${ctx}: packet unknown linkId=${p.linkId}`);
  }
}

const lessonMap = new Map(LESSONS.map((l) => [l.id, l]));

function checkLessonLink(ctx: string, ll?: { lessonId: string; step: number }) {
  if (!ll) return;
  const lesson = lessonMap.get(ll.lessonId);
  if (!lesson) {
    errors.push(`${ctx}: broken lessonLink lessonId=${ll.lessonId}`);
    return;
  }
  if (ll.step < 1 || ll.step > lesson.steps.length) {
    errors.push(`${ctx}: broken lessonLink step=${ll.step} for ${ll.lessonId} (max ${lesson.steps.length})`);
  }
}

let totalSteps = 0;
for (const l of LESSONS) {
  if (!MODULES.some((m) => m.id === l.moduleId)) {
    errors.push(`Lesson ${l.id}: unknown moduleId=${l.moduleId}`);
  }
  if (l.steps.length === 0) errors.push(`Lesson ${l.id}: zero steps`);
  l.steps.forEach((s, i) => {
    totalSteps++;
    if (s.body.length === 0) errors.push(`Lesson ${l.id} step ${i + 1}: empty body`);
    if (s.metrics.length === 0) errors.push(`Lesson ${l.id} step ${i + 1}: empty metrics`);
    checkScene(`Lesson ${l.id}#${i + 1}`, s.scene);
  });
}

let totalBpStages = 0;
for (const bp of BLUEPRINTS) {
  bp.stages.forEach((st, i) => {
    totalBpStages++;
    checkScene(`Blueprint ${bp.id}#${i + 1}`, st.scene);
    st.whatYouRun.forEach((w) => checkLessonLink(`Blueprint ${bp.id}#${i + 1}`, w.lessonLink));
    st.scene.entities.forEach((e) => checkLessonLink(`Blueprint ${bp.id}#${i + 1}:${e.id}`, e.inspectInfo?.lessonLink));
  });
}

for (const p of PRACTICE_DRILLS) {
  if (p.kind === 'incident') {
    checkScene(`Incident ${p.id} initial`, p.initialScene);
    checkLessonLink(`Incident ${p.id}`, p.lessonLink);
    p.options.forEach((o) => checkScene(`Incident ${p.id}:${o.key}`, o.scene));
  } else if (p.kind === 'weak-point') {
    checkScene(`WeakPoint ${p.id}`, p.initialScene);
    checkLessonLink(`WeakPoint ${p.id}`, p.lessonLink);
    p.targets.forEach((t) => checkLessonLink(`WeakPoint ${p.id}:${t.entityId}`, t.lessonLink));
  } else if (p.kind === 'math') {
    p.questions.forEach((q) => checkLessonLink(`Math ${p.id}:${q.id}`, q.lessonLink));
  } else if (p.kind === 'quiz') {
    p.questions.forEach((q) => checkLessonLink(`Quiz ${p.id}:${q.id}`, q.lessonLink));
  }
}

for (const cs of CHEATSHEETS) {
  cs.cards.forEach((c) => checkLessonLink(`Cheatsheet ${cs.id}:${c.title}`, c.seeIt));
}

if (errors.length > 0) {
  console.error('CONTENT VERIFICATION FAILED:');
  errors.forEach((e) => console.error(' -', e));
  throw new Error(`Content verification failed with ${errors.length} error(s).`);
}

console.log(
  `VERIFIED OK: ${MODULES.length} modules, ${LESSONS.length} lessons, ${totalSteps} steps, ` +
    `${BLUEPRINTS.length} blueprints (${totalBpStages} stages), ${PRACTICE_DRILLS.length} practice drills, ` +
    `${CHEATSHEETS.length} cheatsheets.`
);
