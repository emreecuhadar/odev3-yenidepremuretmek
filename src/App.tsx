import { useEffect, useMemo, useState } from 'react';
import { BENEFITS, CHECKED } from './data/benefits';
import { DEMOS } from './data/questions';
import { evaluateAll } from './engine/eligibility';
import type { Benefit, Profile } from './engine/types';
import Assistant from './features/Assistant';
import PassportPage from './features/PassportPage';
import Petition from './features/Petition';
import ProfileForm from './features/ProfileForm';
import Results from './features/Results';
import Simulator from './features/Simulator';

const TABS = [
  ['ana', 'Ana sayfa'],
  ['profil', 'Bilgilerim'],
  ['haklar', 'Haklarım'],
  ['simulasyon', 'Ya şöyle olsaydı?'],
  ['pasaport', 'Hak Pasaportu'],
  ['sor', 'Sor'],
] as const;
type Tab = (typeof TABS)[number][0];

const KEY = 'hakrehberi.profil';

function load(): Profile {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

export default function App() {
  const [profile, setProfile] = useState<Profile>(load);
  const [tab, setTab] = useState<Tab>(location.hash.startsWith('#p=') ? 'pasaport' : 'ana');
  const [petition, setPetition] = useState<Benefit | null>(null);
  const results = useMemo(() => evaluateAll(BENEFITS, profile), [profile]);
  const filled = Object.keys(profile).length > 0;

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(profile));
  }, [profile]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab, petition]);

  const go = (t: Tab) => {
    setPetition(null);
    setTab(t);
  };
  const wipe = () => {
    if (confirm('Bu cihazdaki tüm bilgilerin silinsin mi?')) {
      setProfile({});
      go('ana');
    }
  };

  return (
    <>
      <header>
        <button className="brand" onClick={() => go('ana')}>
          <img src="./icon.svg" alt="" width="28" height="28" /> HakRehberi
        </button>
        <nav>
          {TABS.map(([id, label]) => (
            <button key={id} className={tab === id && !petition ? 'on' : ''} onClick={() => go(id)}>
              {label}
            </button>
          ))}
        </nav>
      </header>
      <main>
        {petition ? (
          <Petition benefit={petition} profile={profile} setProfile={setProfile} onBack={() => setPetition(null)} />
        ) : tab === 'ana' ? (
          <section>
            <h1>Hangi desteklere hakkın var?</h1>
            <p>
              Bilgilerini <b>bir kez</b> gir; {BENEFITS.length} desteği aynı anda kontrol et. Nedenini gör, belgeni
              hazırla, dilekçeni yazdır.
            </p>
            <p>Üyelik yok, sunucu yok: bilgilerin yalnızca bu cihazda kalır.</p>
            <button className="primary" onClick={() => go('profil')}>
              {filled ? 'Bilgilerime devam et' : 'Başla'}
            </button>
            {filled && <button onClick={() => go('haklar')}>Sonuçlarımı gör</button>}
            <h2>Örnek profille dene</h2>
            <div className="row">
              {DEMOS.map((d) => (
                <button
                  key={d.name}
                  onClick={() => {
                    if (filled && !confirm('Girdiğin bilgiler örnek profille değiştirilsin mi?')) return;
                    setProfile(d.profile);
                    go('haklar');
                  }}
                >
                  {d.name}
                </button>
              ))}
            </div>
          </section>
        ) : tab === 'profil' ? (
          <ProfileForm profile={profile} setProfile={setProfile} onDone={() => go('haklar')} onWipe={wipe} />
        ) : tab === 'haklar' ? (
          <Results results={results} profile={profile} onPetition={setPetition} onEdit={() => go('profil')} />
        ) : tab === 'simulasyon' ? (
          <Simulator profile={profile} />
        ) : tab === 'pasaport' ? (
          <PassportPage profile={profile} />
        ) : (
          <Assistant profile={profile} onPetition={setPetition} />
        )}
      </main>
      <footer>
        Bilgilendirme amaçlıdır, resmî sonuç değildir; hiçbir kamu kurumuyla bağlantılı değildir. Koşul ve tutarlar{' '}
        {CHECKED} tarihinde çoğunlukla ikincil kaynaklardan derlendi. Başvurudan önce kurumdan teyit edin.
      </footer>
    </>
  );
}
