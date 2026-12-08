import type { Benefit, Condition, Profile, ProfileKey, Tri } from '../engine/types';

/** Rakamlar 7 Aralık 2026'da çoğunlukla haber ve ikincil kaynaklardan derlendi. */
export const CHECKED = '7 Aralık 2026';
export const NET_ASGARI = 28075.5;
export const BRUT_ASGARI = 33030;

const tl = (n: number) => n.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + ' TL';

const when = <K extends ProfileKey>(
  label: string,
  field: K,
  fn: (v: NonNullable<Profile[K]>) => boolean,
): Condition => ({
  label,
  fields: [field],
  test: (p) => (p[field] === undefined ? null : fn(p[field] as NonNullable<Profile[K]>)),
});

const perHead = (p: Profile) =>
  p.haneGelir === undefined || !p.haneKisi ? null : p.haneGelir / p.haneKisi;

const incomeBelow = (limit: number): Condition => ({
  label: `Hanede kişi başı aylık gelir ${tl(limit)} altında`,
  fields: ['haneGelir', 'haneKisi'],
  test: (p) => {
    const v = perHead(p);
    return v === null ? null : v < limit;
  },
});

const needy = incomeBelow(NET_ASGARI / 3);
const adult = when('18 yaşını doldurmuş olmak', 'yas', (v) => v >= 18);
const noInsurance = when('Kendi adına sosyal güvencesi olmamak', 'sosyalGuvence', (v) => !v);
const noPension = when('Emekli, dul veya yetim aylığı almamak', 'emekliAylik', (v) => !v);

/** Eşi veya (25 yaş altı öğrenciyse) ailesi üzerinden sağlık hakkı olan kişi GSS primi ödemez */
const noDependantCover: Condition = {
  label: 'Eş, anne veya baba üzerinden sağlık hakkı olmamak',
  fields: ['hanedeGuvenceli'],
  test: (p) => {
    if (p.hanedeGuvenceli === undefined) return null;
    if (!p.hanedeGuvenceli) return true;
    const student = !!p.ogrenim && p.ogrenim !== 'yok' && (p.yas ?? 99) < 25;
    return p.medeni === 'evli' || student ? false : null;
  },
};

const SYDV = 'İlçe Sosyal Yardımlaşma ve Dayanışma Vakfı (SYDV)';
const AILE = 'https://www.aile.gov.tr';
const EDEVLET = 'https://www.turkiye.gov.tr';
const SGK = 'https://www.sgk.gov.tr';

export const BENEFITS: Benefit[] = [
  {
    id: 'dogum',
    name: 'Doğum yardımı',
    category: 'Aile',
    summary: '1 Ocak 2025 ve sonrasında doğan çocuklar için. Gelir şartı yoktur.',
    amount: (p) =>
      p.bebekSirasi === 1 ? '5.000 TL (bir kez)'
      : p.bebekSirasi === 2 ? 'Ayda 1.500 TL (5 yaşına kadar)'
      : (p.bebekSirasi ?? 0) >= 3 ? 'Ayda 5.000 TL (5 yaşına kadar)'
      : 'Çocuk sırasına göre 5.000 TL (bir kez) ile ayda 5.000 TL arası',
    firm: true,
    conditions: [when('1 Ocak 2025 sonrası doğan çocuk', 'yeniBebek', (v) => v)],
    documents: ['Kimlik kartı', 'Çocuğun nüfus kaydı', 'Hesap (IBAN) bilgisi'],
    office: 'e-Devlet veya Aile ve Sosyal Hizmetler İl Müdürlüğü',
    url: AILE,
    keywords: ['dogum', 'bebek', 'cocuk', 'yeni dogan'],
  },
  {
    id: 'coklu',
    name: 'Çoklu doğum yardımı',
    category: 'Aile',
    summary: 'İhtiyaç sahibi hanelerde 0-2 yaş ikiz, üçüz ve daha fazlası için.',
    amount: () => 'Çocuk başına düzenli ödeme (tutarı SYDV\'den teyit edin)',
    firm: false,
    conditions: [when('0-2 yaşında ikiz veya üçüz çocuk', 'cokluDogum', (v) => v), needy],
    documents: ['Kimlik kartları', 'Gelir durumunu gösteren belgeler'],
    office: SYDV,
    url: AILE,
    keywords: ['ikiz', 'ucuz', 'coklu'],
  },
  {
    id: 'emzirme',
    name: 'Emzirme ödeneği (süt parası)',
    category: 'Aile',
    summary: 'Sigortalı anne veya babaya, canlı doğan çocuk için bir kez.',
    amount: () => 'Tek seferlik (güncel tutarı SGK\'dan teyit edin)',
    firm: false,
    conditions: [
      when('Yeni doğan çocuk', 'yeniBebek', (v) => v),
      when('Sigortalı olmak', 'sosyalGuvence', (v) => v),
      when('Doğumdan önceki 1 yılda en az 120 gün prim', 'primGun1Yil', (v) => v >= 120),
    ],
    documents: ['Doğum raporu veya nüfus kaydı', 'Hesap (IBAN) bilgisi'],
    office: 'SGK il veya merkez müdürlüğü',
    url: SGK,
    keywords: ['sut parasi', 'emzirme', 'dogum', 'sgk'],
  },
  {
    id: 'evlilik',
    name: 'Faizsiz evlilik kredisi',
    category: 'Aile',
    summary: 'Aile ve Gençlik Fonu: 48 ay vade, ilk 24 ay ödemesiz.',
    amount: (p) =>
      p.yas === undefined || p.esYas === undefined ? '200.000 - 250.000 TL'
      : p.yas <= 25 && p.esYas <= 25 ? '250.000 TL' : '200.000 TL',
    firm: false,
    conditions: [
      when('Evlilik hazırlığında olmak (nikâha 2-6 ay)', 'evlilikPlani', (v) => v),
      when('Yaşın 18-29 arasında olması', 'yas', (v) => v >= 18 && v <= 29),
      when('Eş adayının yaşının 18-29 arasında olması', 'esYas', (v) => v >= 18 && v <= 29),
      {
        label: 'Gelirin asgari ücretin 2,5 katını aşmaması',
        fields: ['haneGelir'],
        // Kaynaklar sınırın net mi brüt mü olduğunda net değil: aradaki bölge "teyit gerekli"
        test: (p): Tri =>
          p.haneGelir === undefined ? null
          : p.haneGelir <= NET_ASGARI * 2.5 ? true
          : p.haneGelir > BRUT_ASGARI * 2.5 ? false : null,
      },
      when('Üzerinde taşınmaz olmaması', 'tasinmaz', (v) => !v),
      when('İlk evlilik olması', 'ilkEvlilik', (v) => v),
    ],
    documents: ['Kimlik kartları', 'Gelir belgeleri (son 6 ay)', 'Nikâh başvurusu bilgisi'],
    office: 'e-Devlet veya Aile ve Gençlik Fonu',
    url: 'https://ailegenclikfonu.aile.gov.tr',
    keywords: ['evlilik', 'dugun', 'nikah', 'kredi'],
  },
  {
    id: 'kyk',
    name: 'KYK burs veya öğrenim kredisi',
    category: 'Eğitim',
    summary: 'Yükseköğrenim öğrencilerine aylık burs ya da geri ödemeli kredi.',
    amount: (p) =>
      p.ogrenim === 'doktora' ? 'Ayda 12.000 TL'
      : p.ogrenim === 'yukseklisans' ? 'Ayda 8.000 TL'
      : 'Ayda 4.000 TL',
    firm: true,
    conditions: [
      when('Yükseköğrenim öğrencisi olmak', 'ogrenim', (v) => v !== 'yok'),
      when('Başka bir kamu kurumundan burs veya kredi almamak', 'baskaKamuBursu', (v) => !v),
    ],
    documents: ['Öğrenci belgesi', 'Kimlik kartı'],
    office: 'e-Devlet (Gençlik ve Spor Bakanlığı)',
    url: 'https://kygm.gsb.gov.tr',
    keywords: ['kyk', 'burs', 'kredi', 'ogrenci', 'universite'],
    note: '2026-2027 başvuruları Ekim 2026\'da kapandı. Bir sonraki dönemi takip edin.',
  },
  {
    id: 'gss',
    name: 'GSS priminin devletçe ödenmesi',
    category: 'Sağlık',
    summary: 'Gelir testi sonucunda genel sağlık sigortası primi devletçe karşılanır.',
    amount: () => 'Ayda yaklaşık 1.981,80 TL prim ödemezsiniz',
    firm: true,
    conditions: [adult, noInsurance, noDependantCover, incomeBelow(BRUT_ASGARI / 3)],
    documents: ['Kimlik kartı', 'Hane gelir ve mal varlığı beyanı'],
    office: SYDV,
    url: SGK,
    keywords: ['gss', 'saglik', 'sigorta', 'prim', 'borc', 'gelir testi'],
  },
  {
    id: 'yasli',
    name: '65 yaş aylığı',
    category: 'Yaşlılık',
    summary: '65 yaş üstü, güvencesiz ve ihtiyaç sahibi kişilere.',
    amount: () => 'Ayda yaklaşık 7.257 TL (Temmuz-Aralık 2026)',
    firm: true,
    conditions: [when('65 yaşını doldurmuş olmak', 'yas', (v) => v >= 65), noPension, noInsurance, needy],
    documents: ['Kimlik kartı', 'Başvuru dilekçesi'],
    office: SYDV,
    url: AILE,
    keywords: ['65', 'yasli', 'yaslilik', 'ayligi'],
  },
  {
    id: 'engelli40',
    name: 'Engelli aylığı (%40-69)',
    category: 'Engelli ve bakım',
    summary: '18 yaş üstü, çalışmayan ve ihtiyaç sahibi engelli bireylere.',
    amount: () => 'Ayda yaklaşık 5.793 TL (Temmuz-Aralık 2026)',
    firm: true,
    conditions: [
      adult,
      when('Engel oranı %40-69', 'engelOrani', (v) => v >= 40 && v < 70),
      noInsurance, noPension, needy,
    ],
    documents: ['Engelli sağlık kurulu raporu', 'Kimlik kartı'],
    office: SYDV,
    url: AILE,
    keywords: ['engelli', 'engel', 'maas', 'rapor'],
  },
  {
    id: 'engelli70',
    name: 'Engelli aylığı (%70 ve üzeri)',
    category: 'Engelli ve bakım',
    summary: '18 yaş üstü, güvencesiz ve ihtiyaç sahibi ağır engelli bireylere.',
    amount: () => 'Ayda yaklaşık 8.690 TL (Temmuz-Aralık 2026)',
    firm: true,
    conditions: [
      adult,
      when('Engel oranı %70 ve üzeri', 'engelOrani', (v) => v >= 70),
      noInsurance, noPension, needy,
    ],
    documents: ['Engelli sağlık kurulu raporu', 'Kimlik kartı'],
    office: SYDV,
    url: AILE,
    keywords: ['engelli', 'engel', 'agir', 'maas'],
  },
  {
    id: 'engelliYakini',
    name: 'Engelli yakını aylığı',
    category: 'Engelli ve bakım',
    summary: '18 yaş altı engelli çocuğa bakan ihtiyaç sahibi yakınlara.',
    amount: () => 'Aylık ödeme (güncel tutarı SYDV\'den teyit edin)',
    firm: false,
    conditions: [when('18 yaş altı, en az %40 engelli çocuğa bakmak', 'engelliCocuk', (v) => v), needy],
    documents: ['Çocuğun sağlık kurulu raporu', 'Kimlik kartları'],
    office: SYDV,
    url: AILE,
    keywords: ['engelli cocuk', 'yakini', 'engelli'],
  },
  {
    id: 'evdeBakim',
    name: 'Evde bakım yardımı',
    category: 'Engelli ve bakım',
    summary: 'Ağır engelli ve bakıma muhtaç yakınına evde bakan kişiye.',
    amount: () => 'Ayda yaklaşık 15.755 TL (Temmuz-Aralık 2026)',
    firm: true,
    conditions: [
      when('Evde bakıma muhtaç ağır engelli yakın', 'agirEngelliBakim', (v) => v),
      incomeBelow((NET_ASGARI * 2) / 3),
    ],
    documents: ['"Tam bağımlı / ağır engelli" ibareli sağlık kurulu raporu', 'Hane gelir belgeleri'],
    office: 'Aile ve Sosyal Hizmetler İl Müdürlüğü veya Sosyal Hizmet Merkezi',
    url: AILE,
    keywords: ['evde bakim', 'bakim', 'yatalak', 'engelli'],
  },
  {
    id: 'issizlik',
    name: 'İşsizlik ödeneği',
    category: 'İş',
    summary: 'Kendi isteği dışında işini kaybeden sigortalılara.',
    amount: (p) => {
      const gun = p.primGun3Yil ?? 0;
      const sure = gun >= 1080 ? 10 : gun >= 900 ? 8 : gun >= 600 ? 6 : null;
      // Ortalama brüt kazancın %40'ı; üst sınır brüt asgari ücretin %80'i (damga vergisi hariç)
      const aylik = p.ortalamaBrut ? tl(Math.min(p.ortalamaBrut * 0.4, BRUT_ASGARI * 0.8)) : "brüt kazancın %40'ı";
      return `Ayda ${aylik}${sure ? `, ${sure} ay` : ''} (damga vergisi öncesi)`;
    },
    firm: true,
    conditions: [
      when('İşten kendi isteği dışında ayrılmak', 'istenDisiIssiz', (v) => v),
      when('Ayrılmadan önceki son 120 gün hizmet akdine tabi olmak', 'son120Gun', (v) => v),
      when('Son 3 yılda en az 600 gün prim', 'primGun3Yil', (v) => v >= 600),
    ],
    documents: ['Kimlik kartı', 'İşten ayrılış bildirgesi (SGK çıkış kodu)'],
    office: 'İŞKUR (e-Devlet üzerinden de yapılabilir)',
    url: 'https://www.iskur.gov.tr',
    keywords: ['issizlik', 'issiz', 'isten cikarildim', 'iskur', 'maas'],
    note: 'İşten ayrıldıktan sonra 30 gün içinde başvurun.',
  },
  {
    id: 'vefat',
    name: 'Eşi vefat eden kadınlara yardım',
    category: 'Aile',
    summary: 'Hanede sosyal güvencesi olan kimse bulunmayan, eşini kaybetmiş kadınlara.',
    amount: () => 'Düzenli ödeme (kaynaklarda ayda 1.500-2.000 TL, teyit edin)',
    firm: false,
    conditions: [
      when('Kadın olmak', 'cinsiyet', (v) => v === 'kadin'),
      when('Resmî nikâhlı eşi vefat etmiş olmak', 'medeni', (v) => v === 'dul'),
      when('Hanede sosyal güvenceli kimse olmaması', 'hanedeGuvenceli', (v) => !v),
      needy,
    ],
    documents: ['Kimlik kartı', 'Vukuatlı nüfus kayıt örneği'],
    office: SYDV,
    url: AILE,
    keywords: ['dul', 'vefat', 'esim oldu', 'kadin'],
  },
  {
    id: 'asker',
    name: 'Asker ailesi yardımı',
    category: 'Aile',
    summary: 'Askerlik yapan kişinin ihtiyaç sahibi eşi veya anne babasına.',
    amount: () => 'Askerlik süresince düzenli ödeme (tutarı teyit edin)',
    firm: false,
    conditions: [when('Eşi veya çocuğu askerde olmak', 'askerYakini', (v) => v), needy],
    documents: ['Kimlik kartı', 'Askerlik durum belgesi'],
    office: SYDV,
    url: AILE,
    keywords: ['asker', 'askerlik'],
  },
  {
    id: 'elektrik',
    name: 'Elektrik tüketim desteği',
    category: 'Aile',
    summary: 'Sosyal yardım kapsamındaki hanelere elektrik faturası desteği.',
    amount: (p) => {
      const n = p.haneKisi;
      if (!n) return 'Ayda 75-150 kWh karşılığı';
      return `Ayda ${n <= 2 ? 75 : n === 3 ? 100 : n === 4 ? 125 : 150} kWh karşılığı`;
    },
    firm: false,
    conditions: [
      needy,
      {
        label: 'SYDV\'nin düzenli sosyal yardım kaydında olmak',
        fields: [],
        test: () => null,
      },
    ],
    documents: ['Kimlik kartı', 'Elektrik aboneliği faturası'],
    office: SYDV,
    url: EDEVLET,
    keywords: ['elektrik', 'fatura'],
  },
];
