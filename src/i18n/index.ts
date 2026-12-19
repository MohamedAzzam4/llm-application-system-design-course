import type { LangCode } from '../state/store';
import { ar } from './ar';
import { en, type TranslationDict } from './en';

const DICTS: Record<LangCode, TranslationDict> = { en, ar };

export function getDict(lang: LangCode): TranslationDict {
  return DICTS[lang] ?? en;
}

export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
}
