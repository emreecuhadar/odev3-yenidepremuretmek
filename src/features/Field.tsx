import type { Question } from '../data/questions';
import type { Profile } from '../engine/types';

interface Props {
  question: Question;
  profile: Profile;
  onChange: (p: Profile) => void;
}

export default function Field({ question: q, profile, onChange }: Props) {
  const value = profile[q.key];
  const set = (v: unknown) => {
    const next: Record<string, unknown> = { ...profile, [q.key]: v };
    if (v === undefined) delete next[q.key];
    onChange(next as Profile);
  };

  if (q.type === 'bool') {
    return (
      <fieldset className="field">
        <legend>{q.label}</legend>
        <div className="row">
          {[true, false].map((v) => (
            <button
              type="button"
              key={String(v)}
              aria-pressed={value === v}
              className={value === v ? 'on' : ''}
              onClick={() => set(value === v ? undefined : v)}
            >
              {v ? 'Evet' : 'Hayır'}
            </button>
          ))}
        </div>
      </fieldset>
    );
  }

  return (
    <label className="field">
      <span>{q.label}</span>
      {q.type === 'select' ? (
        <select value={(value as string) ?? ''} onChange={(e) => set(e.target.value || undefined)}>
          <option value="">Seç…</option>
          {q.options!.map(([v, label]) => (
            <option key={v} value={v}>
              {label}
            </option>
          ))}
        </select>
      ) : (
        <input
          type={q.type}
          inputMode={q.type === 'number' ? 'numeric' : undefined}
          min={0}
          max={q.max}
          value={(value as string | number) ?? ''}
          onChange={(e) => {
            const raw = e.target.value;
            if (raw === '') set(undefined);
            else set(q.type === 'number' ? Math.min(Math.max(Number(raw), 0), q.max ?? Infinity) : raw);
          }}
        />
      )}
    </label>
  );
}
