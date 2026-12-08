import { useMemo, useState } from 'react';
import { BENEFITS } from '../data/benefits';
import { questionFor } from '../data/questions';
import { evaluateAll } from '../engine/eligibility';
import type { Profile, ProfileKey } from '../engine/types';
import Field from './Field';

const KEYS: ProfileKey[] = ['yas', 'haneKisi', 'haneGelir', 'sosyalGuvence', 'engelOrani', 'yeniBebek', 'agirEngelliBakim', 'ogrenim'];

const eligible = (p: Profile) =>
  evaluateAll(BENEFITS, p).filter((r) => r.status === 'uygun').map((r) => r.benefit);

export default function Simulator({ profile }: { profile: Profile }) {
  const [sim, setSim] = useState<Profile>(profile);
  const before = useMemo(() => eligible(profile), [profile]);
  const after = useMemo(() => eligible(sim), [sim]);
  const gained = after.filter((b) => !before.includes(b));
  const lost = before.filter((b) => !after.includes(b));

  return (
    <section>
      <h1>Ya şöyle olsaydı?</h1>
      <p>Değerleri değiştir, sonucun nasıl etkilendiğini gör. Kayıtlı bilgilerin değişmez.</p>
      <div className="split">
        <div className="card">
          {KEYS.map((k) => (
            <Field key={k} question={questionFor(k)!} profile={sim} onChange={setSim} />
          ))}
          <button className="link" onClick={() => setSim(profile)}>
            Gerçek bilgilerime dön
          </button>
        </div>
        <div className="card sticky" aria-live="polite">
          <h3>
            Uygun destek: {before.length} → {after.length}
          </h3>
          {gained.map((b) => (
            <p key={b.id} className="ok">+ {b.name}: {b.amount(sim)}</p>
          ))}
          {lost.map((b) => (
            <p key={b.id} className="no">− {b.name}</p>
          ))}
          {!gained.length && !lost.length && <p className="muted">Henüz bir değişiklik yok.</p>}
          <h4>Bu senaryoda uygun olanlar</h4>
          <ul>
            {after.map((b) => (
              <li key={b.id}>{b.name}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
