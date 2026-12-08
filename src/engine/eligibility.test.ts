import { describe, expect, it } from 'vitest';
import { BENEFITS, BRUT_ASGARI, NET_ASGARI } from '../data/benefits';
import { DEMOS } from '../data/questions';
import { search } from './assistant';
import { evaluate, evaluateAll, missingFields } from './eligibility';
import { createPassport, readPassport } from './passport';
import type { Profile, Status } from './types';

const get = (id: string) => BENEFITS.find((b) => b.id === id)!;
const status = (id: string, p: Profile): Status => evaluate(get(id), p).status;
const poor: Profile = { haneKisi: 4, haneGelir: 20000 };

// Her destek için tam uygun bir profil ve onu bozan tek bir değişiklik
const CASES: [string, Profile, Profile, Status?][] = [
  ['dogum', { yeniBebek: true }, { yeniBebek: false }],
  ['coklu', { ...poor, cokluDogum: true }, { haneGelir: 200000 }],
  ['emzirme', { yeniBebek: true, sosyalGuvence: true, primGun1Yil: 120 }, { primGun1Yil: 119 }],
  ['evlilik', { evlilikPlani: true, yas: 24, esYas: 25, haneGelir: 50000, tasinmaz: false, ilkEvlilik: true }, { yas: 30 }],
  ['kyk', { ogrenim: 'lisans', baskaKamuBursu: false }, { ogrenim: 'yok' }],
  ['gss', { ...poor, yas: 18, sosyalGuvence: false, hanedeGuvenceli: false }, { yas: 17 }],
  ['yasli', { ...poor, yas: 65, sosyalGuvence: false, emekliAylik: false }, { yas: 64 }],
  ['engelli40', { ...poor, yas: 30, engelOrani: 40, sosyalGuvence: false, emekliAylik: false }, { engelOrani: 39 }],
  ['engelli70', { ...poor, yas: 30, engelOrani: 70, sosyalGuvence: false, emekliAylik: false }, { engelOrani: 69 }],
  ['engelliYakini', { ...poor, engelliCocuk: true }, { engelliCocuk: false }],
  ['evdeBakim', { ...poor, agirEngelliBakim: true }, { haneGelir: 90000 }],
  ['issizlik', { istenDisiIssiz: true, son120Gun: true, primGun3Yil: 600 }, { primGun3Yil: 599 }],
  ['vefat', { ...poor, cinsiyet: 'kadin', medeni: 'dul', hanedeGuvenceli: false }, { medeni: 'evli' }],
  ['asker', { ...poor, askerYakini: true }, { askerYakini: false }],
  // Resmî kayıt koşulu beyanla bilinemez: en iyi sonuç "olası"
  ['elektrik', poor, { haneGelir: 200000 }, 'olasi'],
];

describe('kural motoru', () => {
  it('her destek test ediliyor', () => {
    expect(CASES.map((c) => c[0]).sort()).toEqual(BENEFITS.map((b) => b.id).sort());
  });

  it.each(CASES)('%s: uygun, uygun değil ve bilgi eksik', (id, ok, change, best = 'uygun') => {
    expect(status(id, ok)).toBe(best);
    expect(status(id, { ...ok, ...change })).toBe('uygunDegil');
    expect(status(id, {})).toBe('olasi');
  });

  it('gelir sınırı: eşiğe eşit gelir uygun sayılmaz', () => {
    const base: Profile = { yas: 40, sosyalGuvence: false, hanedeGuvenceli: false, haneKisi: 3 };
    expect(status('gss', { ...base, haneGelir: BRUT_ASGARI - 1 })).toBe('uygun');
    expect(status('gss', { ...base, haneGelir: BRUT_ASGARI })).toBe('uygunDegil');
  });

  it('ailesi sigortalı öğrenciye GSS gösterilmez', () => {
    const p: Profile = { ...poor, yas: 21, ogrenim: 'lisans', sosyalGuvence: false, hanedeGuvenceli: true };
    expect(status('gss', p)).toBe('uygunDegil');
    expect(status('gss', { ...p, yas: 30 })).toBe('olasi');
  });

  it('evlilik kredisi: net ile brüt sınır arası teyit gerektirir', () => {
    const p: Profile = { ...CASES[3][1], haneGelir: NET_ASGARI * 2.5 + 1 };
    expect(status('evlilik', p)).toBe('olasi');
  });

  it('tutarlar profile göre hesaplanır', () => {
    expect(get('dogum').amount({ bebekSirasi: 3 })).toContain('5.000');
    expect(get('issizlik').amount({ ortalamaBrut: 45000, primGun3Yil: 950 })).toContain('18.000 TL, 8 ay');
    expect(get('issizlik').amount({ ortalamaBrut: 200000, primGun3Yil: 1080 })).toContain('26.424 TL, 10 ay');
  });

  it('uygun olanlar önce gelir ve eksik alanlar önerilir', () => {
    const results = evaluateAll(BENEFITS, { ogrenim: 'lisans', baskaKamuBursu: false });
    expect(results[0].benefit.id).toBe('kyk');
    expect(missingFields(results, {})).toContain('haneGelir');
  });

  it('örnek profiller beklenen destekleri bulur', () => {
    const eligible = (i: number) =>
      evaluateAll(BENEFITS, DEMOS[i].profile).filter((r) => r.status === 'uygun').map((r) => r.benefit.id);
    expect(eligible(0)).toEqual(expect.arrayContaining(['kyk', 'gss']));
    expect(eligible(1)).toEqual(expect.arrayContaining(['dogum', 'emzirme']));
    expect(eligible(2)).toEqual(expect.arrayContaining(['evdeBakim', 'issizlik', 'gss']));
  });
});

describe('hak pasaportu', () => {
  const profile: Profile = { adSoyad: 'Deniz', yas: 21, haneGelir: 40000 };

  it('yalnızca rıza verilen alanları taşır', async () => {
    const p = await createPassport(profile, ['yas'], 'Vakıf');
    expect(p.veri).toEqual({ yas: 21 });
    expect(JSON.stringify(p)).not.toContain('40000');
    await expect(readPassport(JSON.stringify(p))).resolves.toMatchObject({ veri: { yas: 21 } });
  });

  it('değiştirilmiş, süresi dolmuş ve bozuk dosyayı reddeder', async () => {
    const p = await createPassport(profile, ['yas'], 'Vakıf', 1);
    await expect(readPassport(JSON.stringify({ ...p, veri: { yas: 70 } }))).rejects.toThrow('değiştirilmiş');
    await expect(readPassport(JSON.stringify(p), new Date(Date.now() + 2 * 86_400_000))).rejects.toThrow('süresi');
    await expect(readPassport('merhaba')).rejects.toThrow('pasaport');
  });
});

describe('yardımcı', () => {
  it('Türkçe ekli soruları eşleştirir', () => {
    expect(search('İşsizlik maaşı alabilir miyim?')[0].id).toBe('issizlik');
    expect(search('Öğrenciyim, bursum olacak mı')[0].id).toBe('kyk');
    expect(search('hava nasıl')).toEqual([]);
  });
});
