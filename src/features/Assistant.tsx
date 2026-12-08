import { useState, type FormEvent } from 'react';
import { search } from '../engine/assistant';
import { evaluate } from '../engine/eligibility';
import type { Benefit, Profile } from '../engine/types';
import BenefitCard from './BenefitCard';

const SAMPLES = ['İşten çıkarıldım, ne yapabilirim?', 'Yeni bebeğimiz oldu', 'GSS borcum çıkıyor', 'Yatalak anneme bakıyorum'];

export default function Assistant({ profile, onPetition }: { profile: Profile; onPetition: (b: Benefit) => void }) {
  const [text, setText] = useState('');
  const [asked, setAsked] = useState('');
  const found = asked ? search(asked) : [];

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setAsked(text.trim());
  };

  return (
    <section>
      <h1>Sor</h1>
      <p>Durumunu kendi cümlelerinle yaz. Yanıtlar cihazında, anahtar kelime eşleştirmesiyle bulunur.</p>
      <form className="row" onSubmit={submit}>
        <input className="grow" value={text} onChange={(e) => setText(e.target.value)} aria-label="Sorun" placeholder="Örn. üniversite bursu var mı?" />
        <button className="primary">Ara</button>
      </form>
      <div className="row">
        {SAMPLES.map((s) => (
          <button key={s} className="chip" onClick={() => { setText(s); setAsked(s); }}>
            {s}
          </button>
        ))}
      </div>
      {asked && !found.length && <p>Eşleşen bir destek bulamadım. “burs”, “engelli”, “işsizlik” gibi kelimeler dene.</p>}
      {found.map((b) => (
        <BenefitCard key={asked + b.id} result={evaluate(b, profile)} profile={profile} onPetition={onPetition} open />
      ))}
    </section>
  );
}
