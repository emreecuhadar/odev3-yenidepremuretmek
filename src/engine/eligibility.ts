import type { Benefit, Profile, ProfileKey, Result, Status } from './types';

export function evaluate(benefit: Benefit, profile: Profile): Result {
  const met: string[] = [];
  const failed: string[] = [];
  const unknown: string[] = [];
  for (const c of benefit.conditions) {
    const r = c.test(profile);
    (r === true ? met : r === false ? failed : unknown).push(c.label);
  }
  const status: Status = failed.length ? 'uygunDegil' : unknown.length ? 'olasi' : 'uygun';
  return { benefit, status, met, failed, unknown, nearMiss: failed.length === 1 && met.length > 0 };
}

const ORDER: Record<Status, number> = { uygun: 0, olasi: 1, uygunDegil: 2 };

export function evaluateAll(benefits: Benefit[], profile: Profile): Result[] {
  return benefits
    .map((b) => evaluate(b, profile))
    .sort((a, b) => ORDER[a.status] - ORDER[b.status] || a.unknown.length - b.unknown.length);
}

/** "Olası" sonuçları netleştirmek için en çok işe yarayacak boş alanlar */
export function missingFields(results: Result[], profile: Profile): ProfileKey[] {
  const count = new Map<ProfileKey, number>();
  for (const r of results) {
    if (r.status !== 'olasi') continue;
    for (const c of r.benefit.conditions) {
      if (c.test(profile) !== null) continue;
      for (const f of c.fields) {
        if (profile[f] === undefined) count.set(f, (count.get(f) ?? 0) + 1);
      }
    }
  }
  return [...count].sort((a, b) => b[1] - a[1]).map(([f]) => f);
}
