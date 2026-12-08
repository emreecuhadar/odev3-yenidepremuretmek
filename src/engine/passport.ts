import { QUESTIONS } from '../data/questions';
import type { Profile, ProfileKey } from './types';

export interface Passport {
  v: 1;
  olusturma: string;
  sonGecerlilik: string;
  alici: string;
  /** Yalnızca kullanıcının rıza verdiği alanlar */
  veri: Profile;
  ozet: string;
}

const ALLOWED = new Set<string>(['adSoyad', 'il', 'ilce', ...QUESTIONS.map((q) => q.key)]);

async function digest(p: Omit<Passport, 'ozet'>): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify([p.v, p.olusturma, p.sonGecerlilik, p.alici, p.veri]));
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function createPassport(
  profile: Profile,
  consent: ProfileKey[],
  alici: string,
  days = 30,
  now = new Date(),
): Promise<Passport> {
  const veri = Object.fromEntries(
    consent.filter((k) => profile[k] !== undefined).map((k) => [k, profile[k]]),
  ) as Profile;
  const body = {
    v: 1 as const,
    olusturma: now.toISOString(),
    sonGecerlilik: new Date(now.getTime() + days * 86_400_000).toISOString(),
    alici,
    veri,
  };
  return { ...body, ozet: await digest(body) };
}

/**
 * Bozulma ve süre kontrolü. Özet bir dijital imza DEĞİLDİR: bilgilerin doğruluğunu
 * kanıtlamaz, yalnızca dosyanın kazara değişmediğini gösterir.
 */
export async function readPassport(text: string, now = new Date()): Promise<Passport> {
  let p: Passport;
  try {
    p = JSON.parse(text);
  } catch {
    throw new Error('Bu bir pasaport dosyası değil.');
  }
  if (p?.v !== 1 || typeof p.veri !== 'object' || p.veri === null || typeof p.ozet !== 'string') {
    throw new Error('Bu bir pasaport dosyası değil.');
  }
  if ((await digest(p)) !== p.ozet) throw new Error('Dosya değiştirilmiş: bütünlük kontrolü başarısız.');
  if (!(new Date(p.sonGecerlilik) >= now)) throw new Error('Pasaportun süresi dolmuş.');
  const veri = Object.fromEntries(Object.entries(p.veri).filter(([k]) => ALLOWED.has(k))) as Profile;
  return { ...p, veri };
}
