// tr('English text') → the text in the chosen language. The English text is the key, so screens stay
// readable in code and anything not translated yet simply shows in English. {name} marks a value.
import type { Language } from '../types';
import { AM } from './am';

let language: Language = 'en';
export const setTrLanguage = (l: Language) => {
  language = l;
};

export function tr(en: string, vars?: Record<string, string | number>): string {
  const text = (language === 'am' && AM[en]) || en;
  return vars ? text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : text;
}
