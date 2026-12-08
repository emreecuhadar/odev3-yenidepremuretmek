import { useState } from 'react';
import type { Benefit, Profile, Result } from '../engine/types';

/** Yalnızca çevrimiçi başvurulan destekler: dilekçe gerekmez */
const ONLINE_ONLY = ['kyk', 'evlilik'];

const STATUS_LABEL = { uygun: 'Uygun görünüyorsun', olasi: 'Olabilir', uygunDegil: 'Şu an uygun değil' };

function speak(text: string) {
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'tr-TR';
  speechSynthesis.speak(u);
}

interface Props {
  result: Result;
  profile: Profile;
  onPetition: (b: Benefit) => void;
  open?: boolean;
}

export default function BenefitCard({ result: r, profile, onPetition, open = false }: Props) {
  const b = r.benefit;
  const amount = b.amount(profile);
  const [done, setDone] = useState<string[]>([]);

  return (
    <details className={`card ${r.status}`} open={open}>
      <summary>
        <span className="badge">{r.nearMiss ? 'Tek koşul eksik' : STATUS_LABEL[r.status]}</span>
        <strong>{b.name}</strong>
        <span className="amount">{amount}</span>
      </summary>
      <p>{b.summary}</p>
      {!b.firm && <p className="warn">Bu desteğin tutarı veya koşulu için güncel ve tutarlı kaynak bulunamadı.</p>}
      {b.note && <p className="warn">{b.note}</p>}
      <h4>Neden?</h4>
      <ul className="why">
        {r.met.map((c) => (
          <li key={c} className="ok">✓ {c}</li>
        ))}
        {r.failed.map((c) => (
          <li key={c} className="no">✗ {c}</li>
        ))}
        {r.unknown.map((c) => (
          <li key={c} className="unk">? {c} (bilgi eksik veya teyit gerekli)</li>
        ))}
      </ul>
      <h4>Belge listesi ({done.length}/{b.documents.length})</h4>
      {b.documents.map((d) => (
        <label key={d} className="check">
          <input
            type="checkbox"
            checked={done.includes(d)}
            onChange={() => setDone(done.includes(d) ? done.filter((x) => x !== d) : [...done, d])}
          />
          {d}
        </label>
      ))}
      <p>
        <b>Başvuru yeri:</b> {b.office} ·{' '}
        <a href={b.url} target="_blank" rel="noreferrer">
          Kurum sitesi
        </a>
      </p>
      <div className="row">
        {!ONLINE_ONLY.includes(b.id) && (
          <button className="primary" onClick={() => onPetition(b)}>
            Dilekçe hazırla
          </button>
        )}
        {'speechSynthesis' in window && (
          <button
            onClick={() =>
              speak(`${b.name}. ${STATUS_LABEL[r.status]}. ${b.summary} Tutar: ${amount}. Başvuru yeri: ${b.office}.`)
            }
          >
            🔊 Sesli oku
          </button>
        )}
      </div>
    </details>
  );
}
