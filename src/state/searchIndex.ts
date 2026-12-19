import { BLUEPRINTS, CHEATSHEETS, LESSONS, MODULES, PRACTICE_DRILLS } from '../data/registry';
import type { Section } from './router';

export interface SearchHit {
  kind: 'concept' | 'step' | 'lesson' | 'blueprint' | 'practice' | 'cheatsheet';
  title: string;
  subtitle: string;
  badge?: string;
  route: { section: Section; id: string; step?: number };
}

export function searchCorpus(rawQuery: string): SearchHit[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [];

  const hits: SearchHit[] = [];

  for (const lesson of LESSONS) {
    for (const c of lesson.concepts) {
      if (c.term.toLowerCase().includes(q)) {
        hits.push({
          kind: 'concept',
          title: c.term,
          subtitle: `${lesson.title} · Step ${c.step}`,
          badge: 'CONCEPT',
          route: { section: 'learn', id: lesson.id, step: c.step },
        });
      }
    }

    if (
      lesson.title.toLowerCase().includes(q) ||
      lesson.subtitle.toLowerCase().includes(q) ||
      lesson.sourceChapters.toLowerCase().includes(q)
    ) {
      const mod = MODULES.find((m) => m.id === lesson.moduleId);
      hits.push({
        kind: 'lesson',
        title: lesson.title,
        subtitle: `${mod?.title ?? ''} · ${lesson.sourceChapters}`,
        badge: `${lesson.steps.length} steps`,
        route: { section: 'learn', id: lesson.id, step: 1 },
      });
    }

    lesson.steps.forEach((step, idx) => {
      const hay = `${step.title} ${step.shortTitle} ${step.body.join(' ')} ${step.callout?.text ?? ''}`.toLowerCase();
      if (hay.includes(q)) {
        hits.push({
          kind: 'step',
          title: step.title,
          subtitle: `${lesson.title} · Step ${idx + 1}`,
          badge: step.badge,
          route: { section: 'learn', id: lesson.id, step: idx + 1 },
        });
      }
    });
  }

  for (const bp of BLUEPRINTS) {
    if (`${bp.title} ${bp.summary} ${bp.sourceChapters}`.toLowerCase().includes(q)) {
      hits.push({
        kind: 'blueprint',
        title: bp.title,
        subtitle: `Blueprint · ${bp.rangeLabel}`,
        badge: `${bp.stages.length} stages`,
        route: { section: 'blueprints', id: bp.id, step: 1 },
      });
    }
  }

  for (const p of PRACTICE_DRILLS) {
    if (`${p.title} ${p.topic}`.toLowerCase().includes(q)) {
      hits.push({
        kind: 'practice',
        title: p.title,
        subtitle: `Practice · ${p.topic}`,
        badge: p.kind.toUpperCase(),
        route: { section: 'practice', id: p.id },
      });
    }
  }

  for (const cs of CHEATSHEETS) {
    if (`${cs.title} ${cs.subtitle}`.toLowerCase().includes(q)) {
      hits.push({
        kind: 'cheatsheet',
        title: cs.title,
        subtitle: cs.subtitle,
        badge: 'CHEATSHEET',
        route: { section: 'cheatsheets', id: cs.id },
      });
    }
  }

  return hits.slice(0, 48);
}
