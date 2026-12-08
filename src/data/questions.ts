import type { Profile, ProfileKey } from '../engine/types';

export interface Question {
  key: ProfileKey;
  label: string;
  type: 'text' | 'number' | 'bool' | 'select';
  options?: [string, string][];
  max?: number;
  help?: string;
  showIf?: (p: Profile) => boolean;
}

export const STEPS: { title: string; questions: Question[] }[] = [
  {
    title: 'Sen',
    questions: [
      { key: 'yas', label: 'Yaşın', type: 'number', max: 120 },
      { key: 'cinsiyet', label: 'Cinsiyet', type: 'select', options: [['kadin', 'Kadın'], ['erkek', 'Erkek']] },
      { key: 'medeni', label: 'Medeni durum', type: 'select', options: [['bekar', 'Bekâr'], ['evli', 'Evli'], ['bosanmis', 'Boşanmış'], ['dul', 'Eşi vefat etmiş']] },
      { key: 'ogrenim', label: 'Öğrencilik', type: 'select', options: [['yok', 'Öğrenci değilim'], ['lisans', 'Ön lisans / Lisans'], ['yukseklisans', 'Yüksek lisans'], ['doktora', 'Doktora']] },
      { key: 'baskaKamuBursu', label: 'Başka bir kamu kurumundan burs alıyor musun?', type: 'bool', showIf: (p) => !!p.ogrenim && p.ogrenim !== 'yok' },
    ],
  },
  {
    title: 'Hane ve gelir',
    questions: [
      { key: 'haneKisi', label: 'Hanede kaç kişi yaşıyor?', type: 'number', max: 30 },
      { key: 'haneGelir', label: 'Hanenin toplam aylık net geliri (TL)', type: 'number', max: 10_000_000 },
      { key: 'sosyalGuvence', label: 'Kendi adına sosyal güvencen (SGK, Bağ-Kur) var mı?', type: 'bool' },
      { key: 'hanedeGuvenceli', label: 'Hanede sosyal güvencesi olan biri var mı?', type: 'bool', showIf: (p) => p.medeni === 'dul' || p.sosyalGuvence === false },
      { key: 'emekliAylik', label: 'Emekli, dul veya yetim aylığı alıyor musun?', type: 'bool' },
    ],
  },
  {
    title: 'Aile',
    questions: [
      { key: 'yeniBebek', label: '1 Ocak 2025 sonrası doğan çocuğun var mı?', type: 'bool' },
      { key: 'bebekSirasi', label: 'Bu çocuk kaçıncı çocuğun?', type: 'number', max: 20, showIf: (p) => !!p.yeniBebek },
      { key: 'primGun1Yil', label: 'Doğumdan önceki 1 yılda kaç gün primin yatmış?', type: 'number', max: 360, showIf: (p) => !!p.yeniBebek && !!p.sosyalGuvence },
      { key: 'cokluDogum', label: '0-2 yaşında ikiz veya üçüz çocuğun var mı?', type: 'bool' },
      { key: 'evlilikPlani', label: 'Yakında (2-6 ay içinde) evlenecek misin?', type: 'bool' },
      { key: 'esYas', label: 'Eş adayının yaşı', type: 'number', max: 120, showIf: (p) => !!p.evlilikPlani },
      { key: 'tasinmaz', label: 'Sen veya eş adayın ev, arsa gibi taşınmaz sahibi misiniz?', type: 'bool', showIf: (p) => !!p.evlilikPlani },
      { key: 'ilkEvlilik', label: 'İlk evliliğin mi?', type: 'bool', showIf: (p) => !!p.evlilikPlani },
      { key: 'askerYakini', label: 'Eşin veya çocuğun şu an askerde mi?', type: 'bool' },
    ],
  },
  {
    title: 'Sağlık ve iş',
    questions: [
      { key: 'engelOrani', label: 'Engel oranın (%) (yoksa 0)', type: 'number', max: 100 },
      { key: 'engelliCocuk', label: '18 yaş altı, en az %40 engelli bir çocuğa bakıyor musun?', type: 'bool' },
      { key: 'agirEngelliBakim', label: 'Evde bakıma muhtaç ağır engelli bir yakının var mı?', type: 'bool' },
      { key: 'istenDisiIssiz', label: 'Yakın zamanda isteğin dışında işten çıkarıldın mı?', type: 'bool' },
      { key: 'son120Gun', label: 'Çıkıştan önceki son 120 gün çalışıyor muydun?', type: 'bool', showIf: (p) => !!p.istenDisiIssiz },
      { key: 'primGun3Yil', label: 'Son 3 yılda kaç gün primin yatmış?', type: 'number', max: 1100, showIf: (p) => !!p.istenDisiIssiz },
      { key: 'ortalamaBrut', label: 'Son 4 aydaki ortalama brüt maaşın (TL)', type: 'number', max: 10_000_000, showIf: (p) => !!p.istenDisiIssiz },
    ],
  },
];

export const QUESTIONS: Question[] = STEPS.flatMap((s) => s.questions);

export const questionFor = (key: ProfileKey) => QUESTIONS.find((q) => q.key === key);

export function formatValue(key: ProfileKey, value: unknown): string {
  if (value === true) return 'Evet';
  if (value === false) return 'Hayır';
  const option = questionFor(key)?.options?.find(([v]) => v === value);
  return option ? option[1] : String(value);
}

export const DEMOS: { name: string; profile: Profile }[] = [
  {
    name: 'Üniversite öğrencisi',
    profile: { adSoyad: 'Deniz Örnek', il: 'Konya', yas: 21, cinsiyet: 'kadin', medeni: 'bekar', ogrenim: 'lisans', baskaKamuBursu: false, haneKisi: 4, haneGelir: 40000, sosyalGuvence: false, hanedeGuvenceli: false, emekliAylik: false, yeniBebek: false, cokluDogum: false, evlilikPlani: false, askerYakini: false, engelOrani: 0, engelliCocuk: false, agirEngelliBakim: false, istenDisiIssiz: false },
  },
  {
    name: 'Yeni bebekli aile',
    profile: { adSoyad: 'Umut Örnek', il: 'Gaziantep', yas: 29, cinsiyet: 'kadin', medeni: 'evli', ogrenim: 'yok', haneKisi: 4, haneGelir: 34000, sosyalGuvence: true, emekliAylik: false, yeniBebek: true, bebekSirasi: 2, primGun1Yil: 300, cokluDogum: false, evlilikPlani: false, askerYakini: false, engelOrani: 0, engelliCocuk: false, agirEngelliBakim: false, istenDisiIssiz: false },
  },
  {
    name: 'Bakım veren, işsiz kalan',
    profile: { adSoyad: 'Ekin Örnek', il: 'Samsun', yas: 44, cinsiyet: 'erkek', medeni: 'evli', ogrenim: 'yok', haneKisi: 3, haneGelir: 18000, sosyalGuvence: false, hanedeGuvenceli: false, emekliAylik: false, yeniBebek: false, cokluDogum: false, evlilikPlani: false, askerYakini: false, engelOrani: 0, engelliCocuk: false, agirEngelliBakim: true, istenDisiIssiz: true, son120Gun: true, primGun3Yil: 950, ortalamaBrut: 45000 },
  },
];
