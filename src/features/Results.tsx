import { questionFor } from '../data/questions';
import { missingFields } from '../engine/eligibility';
import type { Benefit, Profile, Result, Status } from '../engine/types';
import BenefitCard from './BenefitCard';

interface Props {
  results: Result[];
  profile: Profile;
  onPetition: (b: Benefit) => void;
  onEdit: () => void;
}

const GROUPS: [Status, string][] = [
  ['uygun', 'Uygun görünenler'],
  ['olasi', 'Netleştirilmesi gerekenler'],
  ['uygunDegil', 'Şu an uygun olmayanlar'],
];

export default function Results({ results, profile, onPetition, onEdit }: Props) {
  const missing = missingFields(results, profile)
    .map((k) => questionFor(k)?.label)
    .filter(Boolean)
    .slice(0, 3);

  return (
    <section>
      <h1>Haklarım</h1>
      <div className="stats">
        {GROUPS.map(([s, title]) => (
          <div key={s} className={`stat ${s}`}>
            <b>{results.filter((r) => r.status === s).length}</b>
            {title}
          </div>
        ))}
      </div>
      {missing.length > 0 && (
        <div className="card hint">
          Sonuçları netleştirmek için şunları yanıtla: <i>{missing.join(' · ')}</i>
          <button className="link" onClick={onEdit}>
            Bilgilerime git
          </button>
        </div>
      )}
      {GROUPS.map(([s, title]) => {
        const list = results.filter((r) => r.status === s);
        return list.length ? (
          <div key={s}>
            <h2>{title}</h2>
            {list.map((r) => (
              <BenefitCard key={r.benefit.id} result={r} profile={profile} onPetition={onPetition} />
            ))}
          </div>
        ) : null;
      })}
    </section>
  );
}
