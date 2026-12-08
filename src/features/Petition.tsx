import { useState } from 'react';
import type { Benefit, Profile } from '../engine/types';

interface Props {
  benefit: Benefit;
  profile: Profile;
  setProfile: (p: Profile) => void;
  onBack: () => void;
}

const upper = (s: string) => s.toLocaleUpperCase('tr-TR');

const MAKAM: Record<string, string> = {
  dogum: 'AİLE VE SOSYAL HİZMETLER İL MÜDÜRLÜĞÜNE',
  evdeBakim: 'AİLE VE SOSYAL HİZMETLER İL MÜDÜRLÜĞÜNE',
  emzirme: 'SOSYAL GÜVENLİK İL MÜDÜRLÜĞÜNE',
  issizlik: 'TÜRKİYE İŞ KURUMU İL MÜDÜRLÜĞÜNE',
};

export default function Petition({ benefit, profile, setProfile, onBack }: Props) {
  const [adres, setAdres] = useState('');
  const [telefon, setTelefon] = useState('');
  const field = (key: 'adSoyad' | 'il' | 'ilce', label: string) => (
    <label className="field">
      <span>{label}</span>
      <input value={profile[key] ?? ''} onChange={(e) => setProfile({ ...profile, [key]: e.target.value || undefined })} />
    </label>
  );
  const makam = benefit.office.includes('SYDV')
    ? `${upper(profile.ilce || '……')} SOSYAL YARDIMLAŞMA VE DAYANIŞMA VAKFI BAŞKANLIĞINA`
    : (MAKAM[benefit.id] ?? 'İLGİLİ MAKAMA');

  return (
    <section>
      <div className="noprint">
        <button onClick={onBack}>← Geri</button>
        <h1>Dilekçe: {benefit.name}</h1>
        <div className="card grid">
          {field('adSoyad', 'Ad soyad')}
          {field('il', 'İl')}
          {field('ilce', 'İlçe')}
          <label className="field">
            <span>Adres (kaydedilmez)</span>
            <input value={adres} onChange={(e) => setAdres(e.target.value)} />
          </label>
          <label className="field">
            <span>Telefon (kaydedilmez)</span>
            <input value={telefon} onChange={(e) => setTelefon(e.target.value)} />
          </label>
        </div>
        <button className="primary" onClick={() => window.print()}>
          Yazdır veya PDF olarak kaydet
        </button>
      </div>
      <article className="paper">
        <p className="right">{new Date().toLocaleDateString('tr-TR')}</p>
        <h3>{makam}</h3>
        <p className="right">{upper(profile.il || '……')}</p>
        <p>
          <b>Konu:</b> {benefit.name} başvurusu
        </p>
        <p>
          “{benefit.name}” desteğinden yararlanmak istiyorum. Durumumun incelenerek başvurumun değerlendirilmesini ve
          sonucun tarafıma bildirilmesini arz ederim.
        </p>
        <p className="right">
          {profile.adSoyad || 'Ad Soyad: ……………'}
          <br />
          İmza: ……………
        </p>
        <p>
          <b>T.C. Kimlik No:</b> ……………………… (elle doldurunuz)
          <br />
          <b>Adres:</b> {adres || '………………………'}
          <br />
          <b>Telefon:</b> {telefon || '………………………'}
        </p>
        <p>
          <b>Ekler:</b>
        </p>
        <ol>
          {benefit.documents.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ol>
      </article>
    </section>
  );
}
