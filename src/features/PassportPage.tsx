import QRCode from 'qrcode';
import { useEffect, useState, type ChangeEvent } from 'react';
import { BENEFITS } from '../data/benefits';
import { formatValue, questionFor } from '../data/questions';
import { evaluateAll } from '../engine/eligibility';
import { createPassport, readPassport, type Passport } from '../engine/passport';
import type { Profile, ProfileKey } from '../engine/types';

const EXTRA: Partial<Record<ProfileKey, string>> = { adSoyad: 'Ad soyad', il: 'İl', ilce: 'İlçe' };
const label = (k: ProfileKey) => EXTRA[k] ?? questionFor(k)?.label ?? k;
const date = (s: string) => new Date(s).toLocaleDateString('tr-TR');

const encode = (s: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const decode = (s: string) =>
  new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));

export default function PassportPage({ profile }: { profile: Profile }) {
  const keys = Object.keys(profile) as ProfileKey[];
  const [consent, setConsent] = useState<ProfileKey[]>([]);
  const [alici, setAlici] = useState('');
  const [days, setDays] = useState(30);
  const [made, setMade] = useState<{ json: string; qr: string } | null>(null);
  const [opened, setOpened] = useState<Passport | null>(null);
  const [error, setError] = useState('');

  const open = async (text: string) => {
    try {
      setOpened(await readPassport(text));
      setError('');
    } catch (e) {
      setOpened(null);
      setError((e as Error).message);
    }
  };

  // Karekoddaki bağlantıyla gelindiyse pasaportu aç
  useEffect(() => {
    if (!location.hash.startsWith('#p=')) return;
    const raw = location.hash.slice(3);
    history.replaceState(null, '', location.pathname);
    try {
      open(decode(raw));
    } catch {
      setError('Bağlantı okunamadı.');
    }
  }, []);

  const create = async () => {
    const json = JSON.stringify(await createPassport(profile, consent, alici.trim() || 'Belirtilmedi', days));
    const url = `${location.origin}${location.pathname}#p=${encode(json)}`;
    try {
      setMade({ json, qr: await QRCode.toDataURL(url, { width: 320, margin: 1 }) });
    } catch {
      setMade({ json, qr: '' });
    }
  };

  const toggle = (k: ProfileKey) => {
    setMade(null);
    setConsent(consent.includes(k) ? consent.filter((x) => x !== k) : [...consent, k]);
  };

  const upload = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (file) await open(await file.text());
    input.value = '';
  };

  return (
    <section>
      <h1>Rızalı Hak Pasaportu</h1>
      <p>
        Bilgini bir kez gir, istediğin kuruma <b>yalnızca seçtiğin alanları</b> ver. Pasaport beyana dayanır;
        doğrulanmış resmî belge değildir.
      </p>
      <div className="split">
        <div className="card">
          <h3>1. Paylaşacaklarını seç</h3>
          {!keys.length && <p className="muted">Önce “Bilgilerim” bölümünü doldur.</p>}
          {keys.map((k) => (
            <label key={k} className="check">
              <input type="checkbox" checked={consent.includes(k)} onChange={() => toggle(k)} />
              <span>
                {label(k)}: <b>{formatValue(k, profile[k])}</b>
              </span>
            </label>
          ))}
          <label className="field">
            <span>Kime veriyorsun?</span>
            <input value={alici} placeholder="Örn. İlçe SYDV" onChange={(e) => { setAlici(e.target.value); setMade(null); }} />
          </label>
          <label className="field">
            <span>Geçerlilik</span>
            <select value={days} onChange={(e) => { setDays(Number(e.target.value)); setMade(null); }}>
              <option value={1}>1 gün</option>
              <option value={7}>7 gün</option>
              <option value={30}>30 gün</option>
            </select>
          </label>
          <button className="primary" disabled={!consent.length} onClick={create}>
            Pasaport oluştur
          </button>
          {made && (
            <div className="made">
              {made.qr ? <img src={made.qr} alt="Hak Pasaportu karekodu" width="240" height="240" /> : <p>Karekod için veri çok uzun.</p>}
              <a download="hak-pasaportu.json" href={`data:application/json;charset=utf-8,${encodeURIComponent(made.json)}`}>
                Dosya olarak indir
              </a>
            </div>
          )}
        </div>
        <div className="card">
          <h3>2. Kurum görünümü (demo)</h3>
          <p className="muted">Pasaport dosyasını yükle; paylaşılan bilgiye göre ön değerlendirme hemen görünsün.</p>
          <input type="file" accept=".json,application/json" onChange={upload} aria-label="Pasaport dosyası" />
          {made && <button onClick={() => open(made.json)}>Az önce oluşturduğumu aç</button>}
          {error && <p className="no" role="alert">{error}</p>}
          {opened && (
            <div>
              <p>
                <b>Alıcı:</b> {opened.alici} · <b>Son geçerlilik:</b> {date(opened.sonGecerlilik)}
              </p>
              <ul>
                {(Object.keys(opened.veri) as ProfileKey[]).map((k) => (
                  <li key={k}>
                    {label(k)}: <b>{formatValue(k, opened.veri[k])}</b>
                  </li>
                ))}
              </ul>
              <h4>Ön değerlendirme</h4>
              {evaluateAll(BENEFITS, opened.veri)
                .filter((r) => r.status === 'uygun' || (r.status === 'olasi' && r.met.length > 0))
                .map((r) => (
                  <p key={r.benefit.id} className={r.status === 'uygun' ? 'ok' : 'unk'}>
                    {r.status === 'uygun' ? '✓' : '?'} {r.benefit.name}
                    {r.status === 'olasi' && ' (paylaşılan bilgi yetersiz)'}
                  </p>
                ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
