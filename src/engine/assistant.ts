import { BENEFITS } from '../data/benefits';
import type { Benefit } from './types';

/** Türkçe karakterleri sadeleştirir: "İşsizlik" -> "issizlik" */
export function normalize(s: string): string {
  return s
    .toLocaleLowerCase('tr-TR')
    .replace(/[çğıöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[c]!)
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Anahtar kelime eşleştirmesi; kelime başından eşleşir, böylece Türkçe ekler sorun olmaz. */
export function search(question: string, limit = 3): Benefit[] {
  const q = ' ' + normalize(question);
  return BENEFITS.map((benefit) => ({
    benefit,
    score: benefit.keywords.reduce((s, k) => (q.includes(' ' + k) ? s + k.length : s), 0),
  }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.benefit);
}
