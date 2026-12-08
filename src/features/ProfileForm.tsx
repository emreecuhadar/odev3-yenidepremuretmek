import { useState } from 'react';
import { STEPS } from '../data/questions';
import type { Profile } from '../engine/types';
import Field from './Field';

interface Props {
  profile: Profile;
  setProfile: (p: Profile) => void;
  onDone: () => void;
  onWipe: () => void;
}

export default function ProfileForm({ profile, setProfile, onDone, onWipe }: Props) {
  const [step, setStep] = useState(0);
  const last = step === STEPS.length - 1;

  return (
    <section>
      <ol className="steps">
        {STEPS.map((s, i) => (
          <li key={s.title}>
            <button className={i === step ? 'on' : ''} onClick={() => setStep(i)}>
              {i + 1}. {s.title}
            </button>
          </li>
        ))}
      </ol>
      <p className="muted">Bilmediğin soruyu boş bırakabilirsin.</p>
      <div className="card grid">
        {STEPS[step].questions
          .filter((q) => !q.showIf || q.showIf(profile))
          .map((q) => (
            <Field key={q.key} question={q} profile={profile} onChange={setProfile} />
          ))}
      </div>
      <div className="row between">
        <button disabled={step === 0} onClick={() => setStep(step - 1)}>
          Geri
        </button>
        <button className="primary" onClick={() => (last ? onDone() : setStep(step + 1))}>
          {last ? 'Haklarımı göster' : 'İleri'}
        </button>
      </div>
      <button className="link danger" onClick={onWipe}>
        Tüm bilgilerimi sil
      </button>
    </section>
  );
}
