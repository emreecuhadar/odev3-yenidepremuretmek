/** Kullanıcının beyan ettiği bilgiler. Tüm alanlar isteğe bağlıdır: boş alan "bilinmiyor" demektir. */
export interface Profile {
  adSoyad?: string;
  il?: string;
  ilce?: string;
  yas?: number;
  cinsiyet?: 'kadin' | 'erkek';
  medeni?: 'bekar' | 'evli' | 'bosanmis' | 'dul';
  haneKisi?: number;
  haneGelir?: number;
  sosyalGuvence?: boolean;
  hanedeGuvenceli?: boolean;
  emekliAylik?: boolean;
  ogrenim?: 'yok' | 'lisans' | 'yukseklisans' | 'doktora';
  baskaKamuBursu?: boolean;
  engelOrani?: number;
  engelliCocuk?: boolean;
  agirEngelliBakim?: boolean;
  yeniBebek?: boolean;
  bebekSirasi?: number;
  cokluDogum?: boolean;
  primGun1Yil?: number;
  istenDisiIssiz?: boolean;
  son120Gun?: boolean;
  primGun3Yil?: number;
  ortalamaBrut?: number;
  evlilikPlani?: boolean;
  esYas?: number;
  tasinmaz?: boolean;
  ilkEvlilik?: boolean;
  askerYakini?: boolean;
}

export type ProfileKey = keyof Profile;

/** true: sağlanıyor, false: sağlanmıyor, null: bilgi eksik veya resmî teyit gerekiyor */
export type Tri = boolean | null;

export interface Condition {
  label: string;
  fields: ProfileKey[];
  test: (p: Profile) => Tri;
}

export type Category = 'Aile' | 'Eğitim' | 'Sağlık' | 'Engelli ve bakım' | 'Yaşlılık' | 'İş';

export interface Benefit {
  id: string;
  name: string;
  category: Category;
  summary: string;
  amount: (p: Profile) => string;
  /** false ise tutar veya koşulda kaynaklar çelişiyor ya da güncel rakam bulunamadı */
  firm: boolean;
  conditions: Condition[];
  documents: string[];
  office: string;
  url: string;
  keywords: string[];
  note?: string;
}

export type Status = 'uygun' | 'olasi' | 'uygunDegil';

export interface Result {
  benefit: Benefit;
  status: Status;
  met: string[];
  failed: string[];
  unknown: string[];
  /** Yalnızca tek koşul yüzünden dışarıda kalınıyorsa true */
  nearMiss: boolean;
}
