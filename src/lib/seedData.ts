import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  CallContact,
  ChurchSettings,
  GalleryPhoto,
  KategorialId,
  KategorialMeta,
  Post,
  Schedule,
  TickerItem,
} from '../types/gbkp';

export const HERO_CHURCH_IMG = '/src/assets/images/gbkp_hero_church_1798020311220.jpg';
export const UIS_BANNER_IMG = '/src/assets/images/gbkp_uis_banner_1798020311359.jpg';
export const MORIA_MAMRE_IMG = '/src/assets/images/gbkp_moria_mamre_1798020313698.jpg';
export const SAITUN_IMG = '/src/assets/images/gbkp_saitun_seniors_1798020314069.jpg';

export const KATEGORIAL_LIST: KategorialMeta[] = [
  {
    id: 'KAKR',
    name: 'KAKR',
    fullName: 'Kebaktian Anak dan Remaja',
    shortDesc: 'Pembinaan iman sejak dini bagi anak dan remaja Sektor Nazaret melalui pujian, cerita Alkitab, dan kreativitas bersama.',
    motto: 'Arahkenlah anak i bas dalan si benar',
    meetingSchedule: 'Minggu · 08:30 WIB',
    accentHex: '#B08021',
    softBgHex: '#FAF3E3',
  },
  {
    id: 'PERMATA',
    name: 'PERMATA',
    fullName: 'Persadaan Man Anak Gereja Tuhan',
    shortDesc: 'Ruang persekutuan pemuda dan pemudi GBKP Sektor Nazaret untuk bertumbuh dalam firman, pelayanan, musik, dan solidaritas.',
    motto: 'Ersada, Ermulia, Erlajar ras Erdiakonia',
    meetingSchedule: 'Sabtu · 18:30 WIB',
    accentHex: '#9B1C22',
    softBgHex: '#F7ECEC',
  },
  {
    id: 'Moria',
    name: 'Moria',
    fullName: 'Kategorial Kaum Ibu',
    shortDesc: 'Persekutuan kaum ibu yang menopang kehidupan keluarga, doa syafaat, pelayanan diakonia, dan kehangatan kasih persaudaraan.',
    motto: 'Diberu si erkemalangen man Tuhan',
    meetingSchedule: 'Rabu · 16:30 WIB',
    accentHex: '#8E2335',
    softBgHex: '#F6ECEE',
    coverImage: MORIA_MAMRE_IMG,
  },
  {
    id: 'Mamre',
    name: 'Mamre',
    fullName: 'Kategorial Kaum Bapa',
    shortDesc: 'Persekutuan kaum bapa yang membangun keteladanan iman, tanggung jawab keluarga, dan semangat gotong royong di gereja.',
    motto: 'Mamre si erdiate, erbina, ras erdalan ras Tuhan',
    meetingSchedule: 'Jumat · 19:30 WIB',
    accentHex: '#191413',
    softBgHex: '#EFECE8',
    coverImage: MORIA_MAMRE_IMG,
  },
  {
    id: 'Saitun',
    name: 'Saitun',
    fullName: 'Kategorial Lanjut Usia',
    shortDesc: 'Persekutuan para orang tua dan lansia yang menjadi teladan doa, kebijaksanaan, dan sukacita yang tak pernah pudar.',
    motto: 'Metua i bas kuasa ras pasu-pasu Tuhan',
    meetingSchedule: 'Kamis · 10:00 WIB',
    accentHex: '#6F4E1E',
    softBgHex: '#F5EFE4',
    coverImage: SAITUN_IMG,
  },
];

export const KATEGORIAL_MAP: Record<KategorialId, KategorialMeta> = KATEGORIAL_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<KategorialId, KategorialMeta>
);

export const DEFAULT_SETTINGS: ChurchSettings = {
  tickerSpeed: 'very-slow',
  dailyVerse:
    '“Sebab di mana dua atau tiga orang berkumpul dalam nama-Ku, di situ Aku ada di tengah-tengah mereka.”',
  dailyVerseRef: 'Matius 18:20',
  bankPrimaryName: 'BRI',
  bankPrimaryNumber: '0000-01-000000-50-1',
  bankPrimaryHolder: 'GBKP Sektor Nazaret (Kas Umum)',
  bankSecondaryName: 'BNI',
  bankSecondaryNumber: '0000000000',
  bankSecondaryHolder: 'GBKP Sektor Nazaret (Diakonia & Pembangunan)',
  qrisLabel: 'GBKP Sektor Nazaret — Perbarui melalui Dashboard Admin',
  churchSubtitle: 'Gereja Batak Karo Protestan · Persekutuan Jemaat Sektor Nazaret',
  seeded: false,
};

export const PREVIEW_TICKER_ITEMS: Omit<TickerItem, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'preview_t1',
    text: 'Mejuah-juah! Selamat datang di media sosial & warta digital GBKP Sektor Nazaret — mari saling menyapa, mendoakan, dan berbagi sukacita pelayanan.',
    tag: 'Warta',
    order: 1,
    active: true,
    updatedBy: 'system',
  },
  {
    id: 'preview_t2',
    text: 'Kebaktian Minggu dilaksanakan pukul 09:00 WIB di gedung gereja. PJJ Sektor Nazaret dilaksanakan setiap Selasa malam pukul 19:30 WIB.',
    tag: 'Jadwal',
    order: 2,
    active: true,
    updatedBy: 'system',
  },
  {
    id: 'preview_t3',
    text: 'Jemaat baru dipersilakan mengisi Lembar Pendaftaran Anggota untuk bergabung dalam 5 kategorial: KAKR, PERMATA, Moria, Mamre, dan Saitun.',
    tag: 'Penting',
    order: 3,
    active: true,
    updatedBy: 'system',
  },
  {
    id: 'preview_t4',
    text: 'Pokok Doa Bersama: Mari kita doakan kesehatan para lansia Saitun, studi anak-anak KAKR & PERMATA, serta kesatuan pelayanan seluruh keluarga di Sektor Nazaret.',
    tag: 'Doa',
    order: 4,
    active: true,
    updatedBy: 'system',
  },
  {
    id: 'preview_t5',
    text: 'Nats Minggu Ini (Matius 18:20): “Sebab di mana dua atau tiga orang berkumpul dalam nama-Ku, di situ Aku ada di tengah-tengah mereka.”',
    tag: 'Ayat',
    order: 5,
    active: true,
    updatedBy: 'system',
  },
];

export const PREVIEW_POSTS: Post[] = [
  {
    id: 'demo_post_1',
    authorId: 'sektor_nazaret',
    authorName: 'Pengurus Sektor Nazaret',
    authorAvatar: '',
    authorKategorial: 'Mamre',
    kategorial: 'UMUM',
    category: 'Warta',
    title: 'Mejuah-juah — Ibadah Minggu & Persekutuan Syukur Akhir Tahun',
    body: 'Dengan penuh sukacita kami mengundang seluruh keluarga besar GBKP Sektor Nazaret untuk hadir dalam Ibadah Minggu serta persekutuan ramah tamah bersama seluruh kategorial (KAKR, PERMATA, Moria, Mamre, dan Saitun). Mari kita bawa hati yang bersyukur dan saling menguatkan dalam kasih Tuhan.',
    mediaId: '',
    imageUrl: HERO_CHURCH_IMG,
    pinned: true,
    likesCount: 24,
    commentsCount: 0,
    visibility: 'public',
    isDemo: true,
  },
  {
    id: 'demo_post_2',
    authorId: 'sektor_nazaret',
    authorName: 'Pengurus Moria & Mamre',
    authorAvatar: '',
    authorKategorial: 'Moria',
    kategorial: 'Moria',
    category: 'Kegiatan',
    title: 'Latihan Koor & PA Gabungan Moria–Mamre Sektor Nazaret',
    body: 'Terima kasih atas kehadiran seluruh kaum ibu Moria dan kaum bapa Mamre yang telah mengambil bagian dalam latihan pujian dan pendalaman Alkitab minggu ini. Kiranya kebersamaan kita menjadi berkat bagi jemaat dan lingkungan sekitar.',
    mediaId: '',
    imageUrl: MORIA_MAMRE_IMG,
    pinned: false,
    likesCount: 18,
    commentsCount: 0,
    visibility: 'public',
    isDemo: true,
  },
  {
    id: 'demo_post_3',
    authorId: 'sektor_nazaret',
    authorName: 'Tim Diakonia Saitun',
    authorAvatar: '',
    authorKategorial: 'Saitun',
    kategorial: 'Saitun',
    category: 'Pokok Doa',
    title: 'Sukacita Kebersamaan & Kunjungan Kasih Lansia Saitun',
    body: 'Mari kita terus mendukung dalam doa para orang tua terkasih di kategorial Saitun agar senantiasa dikaruniai kesehatan, damai sejahtera, dan kekuatan dari Tuhan dalam setiap langkah kehidupan.',
    mediaId: '',
    imageUrl: SAITUN_IMG,
    pinned: false,
    likesCount: 31,
    commentsCount: 0,
    visibility: 'public',
    isDemo: true,
  },
];

export const PREVIEW_SCHEDULES: Schedule[] = [
  {
    id: 'demo_sch_1',
    title: 'Kebaktian Minggu Umum',
    kategorial: 'UMUM',
    dateLabel: 'Minggu, 27 Des 2026',
    isoDate: '2026-12-27',
    timeLabel: '09:00 WIB',
    location: 'Gedung Gereja GBKP',
    hostFamily: 'Majelis Sektor Nazaret',
    preacher: 'Pdt. (Disesuaikan Admin)',
    liturgist: 'Pt. / Dk. Sektor Nazaret',
    bibleReading: 'Mazmur 148:1–14',
    notes: 'Mohon jemaat hadir 15 menit sebelum kebaktian dimulai.',
    rsvpCount: 14,
    createdBy: 'system',
    isDemo: true,
  },
  {
    id: 'demo_sch_2',
    title: 'PJJ Sektor Nazaret',
    kategorial: 'UMUM',
    dateLabel: 'Selasa, 29 Des 2026',
    isoDate: '2026-12-29',
    timeLabel: '19:30 WIB',
    location: 'Rumah Keluarga Tuan Rumah',
    hostFamily: 'Diumumkan melalui Admin',
    preacher: 'Pt. Sektor Nazaret',
    liturgist: 'Pengurus PJJ',
    bibleReading: 'Kolose 3:12–17',
    notes: 'Dilanjutkan dengan doa syafaat bersama keluarga sektor.',
    rsvpCount: 9,
    createdBy: 'system',
    isDemo: true,
  },
  {
    id: 'demo_sch_3',
    title: 'Kebaktian Anak & Remaja (KAKR)',
    kategorial: 'KAKR',
    dateLabel: 'Minggu, 27 Des 2026',
    isoDate: '2026-12-27',
    timeLabel: '08:30 WIB',
    location: 'Ruang Kelas KAKR',
    hostFamily: 'Guru KAKR Sektor Nazaret',
    preacher: 'Kakak Pembina KAKR',
    liturgist: 'Tim Musik KAKR',
    bibleReading: 'Lukas 2:40–52',
    notes: 'Anak-anak membawa Alkitab dan buku pujian.',
    rsvpCount: 11,
    createdBy: 'system',
    isDemo: true,
  },
  {
    id: 'demo_sch_4',
    title: 'PA PERMATA Sektor Nazaret',
    kategorial: 'PERMATA',
    dateLabel: 'Sabtu, 26 Des 2026',
    isoDate: '2026-12-26',
    timeLabel: '18:30 WIB',
    location: 'Aula Persekutuan Gereja',
    hostFamily: 'Pengurus PERMATA',
    preacher: 'Pembina PERMATA',
    liturgist: 'Sie. Kebaktian PERMATA',
    bibleReading: '1 Timotius 4:12',
    notes: 'Sesi sharing pemuda dan latihan pujian.',
    rsvpCount: 16,
    createdBy: 'system',
    isDemo: true,
  },
  {
    id: 'demo_sch_5',
    title: 'PA Moria Sektor Nazaret',
    kategorial: 'Moria',
    dateLabel: 'Rabu, 30 Des 2026',
    isoDate: '2026-12-30',
    timeLabel: '16:30 WIB',
    location: 'Ruang Serbaguna Gereja',
    hostFamily: 'Pengurus Moria',
    preacher: 'Pendeta / Pt. Pendamping',
    liturgist: 'Pengurus Moria',
    bibleReading: 'Amsal 31:25–30',
    notes: 'Ramah tamah sore bersama ibu-ibu Moria.',
    rsvpCount: 12,
    createdBy: 'system',
    isDemo: true,
  },
  {
    id: 'demo_sch_6',
    title: 'PA Mamre & Kunjungan Saitun',
    kategorial: 'Mamre',
    dateLabel: 'Jumat, 1 Jan 2027',
    isoDate: '2027-01-01',
    timeLabel: '19:30 WIB',
    location: 'Aula Persekutuan Gereja',
    hostFamily: 'Pengurus Mamre & Saitun',
    preacher: 'Pt. Pendamping Mamre',
    liturgist: 'Pengurus Mamre',
    bibleReading: 'Yosua 24:15',
    notes: 'Doa syukur membuka tahun yang baru bersama.',
    rsvpCount: 10,
    createdBy: 'system',
    isDemo: true,
  },
];

export const PREVIEW_GALLERY: GalleryPhoto[] = [
  {
    id: 'demo_gal_1',
    title: 'Gedung Gereja di Pagi Cerah',
    caption: 'Suasana halaman gereja yang asri menyambut kedatangan jemaat pada pagi hari Minggu.',
    kategorial: 'UMUM',
    eventDate: 'Desember 2026',
    mediaId: '',
    imageUrl: HERO_CHURCH_IMG,
    photographerId: 'system',
    photographerName: 'Tim Dokumentasi',
    isDemo: true,
  },
  {
    id: 'demo_gal_2',
    title: 'Persekutuan Moria & Mamre',
    caption: 'Kehangatan bernyanyi bersama dengan balutan uis tradisional Karo di ruang persekutuan.',
    kategorial: 'Moria',
    eventDate: 'Desember 2026',
    mediaId: '',
    imageUrl: MORIA_MAMRE_IMG,
    photographerId: 'system',
    photographerName: 'Tim Dokumentasi',
    isDemo: true,
  },
  {
    id: 'demo_gal_3',
    title: 'Teladan Sukacita Saitun',
    caption: 'Potret para orang tua terkasih di kategorial Saitun seusai kebaktian pagi.',
    kategorial: 'Saitun',
    eventDate: 'Desember 2026',
    mediaId: '',
    imageUrl: SAITUN_IMG,
    photographerId: 'system',
    photographerName: 'Tim Dokumentasi',
    isDemo: true,
  },
  {
    id: 'demo_gal_4',
    title: 'Wastra Uis Gara Karo',
    caption: 'Simbol identitas budaya Batak Karo — merah keberanian, hitam keteguhan, dan emas kemuliaan.',
    kategorial: 'UMUM',
    eventDate: 'Warisan Budaya',
    mediaId: '',
    imageUrl: UIS_BANNER_IMG,
    photographerId: 'system',
    photographerName: 'Arsip Sektor Nazaret',
    isDemo: true,
  },
];

export const PREVIEW_CALL_CONTACTS: CallContact[] = [
  {
    id: 'demo_call_1',
    name: 'Ketua Sektor Nazaret',
    role: 'Koordinator Pastoral & PJJ',
    kategorial: 'UMUM',
    phone: '0812-0000-0001',
    whatsapp: '6281200000001',
    hours: 'Setiap hari · 08:00–21:00 WIB',
    order: 1,
    createdBy: 'system',
    isDemo: true,
  },
  {
    id: 'demo_call_2',
    name: 'Layanan Doa & Kunjungan',
    role: 'Majelis / Pertua / Diaken',
    kategorial: 'UMUM',
    phone: '0812-0000-0002',
    whatsapp: '6281200000002',
    hours: 'Siaga Doa & Darurat',
    order: 2,
    createdBy: 'system',
    isDemo: true,
  },
  {
    id: 'demo_call_3',
    name: 'Pengurus KAKR',
    role: 'Pembina Anak & Remaja',
    kategorial: 'KAKR',
    phone: '0812-0000-0003',
    whatsapp: '6281200000003',
    hours: 'Senin–Minggu · 09:00–19:00 WIB',
    order: 3,
    createdBy: 'system',
    isDemo: true,
  },
  {
    id: 'demo_call_4',
    name: 'Pengurus PERMATA',
    role: 'Ketua Pemuda/i',
    kategorial: 'PERMATA',
    phone: '0812-0000-0004',
    whatsapp: '6281200000004',
    hours: 'Senin–Minggu · 10:00–21:00 WIB',
    order: 4,
    createdBy: 'system',
    isDemo: true,
  },
  {
    id: 'demo_call_5',
    name: 'Pengurus Moria',
    role: 'Koordinator Kaum Ibu',
    kategorial: 'Moria',
    phone: '0812-0000-0005',
    whatsapp: '6281200000005',
    hours: 'Senin–Sabtu · 09:00–20:00 WIB',
    order: 5,
    createdBy: 'system',
    isDemo: true,
  },
  {
    id: 'demo_call_6',
    name: 'Pengurus Mamre',
    role: 'Koordinator Kaum Bapa',
    kategorial: 'Mamre',
    phone: '0812-0000-0006',
    whatsapp: '6281200000006',
    hours: 'Senin–Sabtu · 09:00–21:00 WIB',
    order: 6,
    createdBy: 'system',
    isDemo: true,
  },
  {
    id: 'demo_call_7',
    name: 'Pendamping Saitun',
    role: 'Pelayanan Lansia',
    kategorial: 'Saitun',
    phone: '0812-0000-0007',
    whatsapp: '6281200000007',
    hours: 'Setiap hari · 08:00–18:00 WIB',
    order: 7,
    createdBy: 'system',
    isDemo: true,
  },
];

/**
 * Explicit admin-triggered seed function (<= 10 core documents in a single batch).
 * Never called automatically on mount or empty snapshots.
 */
export async function seedInitialChurchData(adminUid: string, adminName: string): Promise<void> {
  try {
    const batch = writeBatch(db);

    batch.set(doc(db, 'settings', 'church'), {
      ...DEFAULT_SETTINGS,
      seeded: true,
      updatedAt: serverTimestamp(),
    });

    PREVIEW_TICKER_ITEMS.slice(0, 3).forEach((item, idx) => {
      batch.set(doc(db, 'tickerItems', `seed_ticker_${idx + 1}`), {
        text: item.text,
        tag: item.tag,
        order: item.order,
        active: true,
        updatedBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    PREVIEW_POSTS.forEach((p, idx) => {
      batch.set(doc(db, 'posts', `seed_post_${idx + 1}`), {
        authorId: adminUid,
        authorName: adminName || p.authorName,
        authorAvatar: '',
        authorKategorial: p.authorKategorial,
        kategorial: p.kategorial,
        category: p.category,
        title: p.title,
        body: p.body,
        mediaId: '',
        imageUrl: p.imageUrl,
        pinned: p.pinned,
        likesCount: 0,
        commentsCount: 0,
        visibility: 'public',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    PREVIEW_SCHEDULES.slice(0, 3).forEach((s, idx) => {
      batch.set(doc(db, 'schedules', `seed_sch_${idx + 1}`), {
        title: s.title,
        kategorial: s.kategorial,
        dateLabel: s.dateLabel,
        isoDate: s.isoDate,
        timeLabel: s.timeLabel,
        location: s.location,
        hostFamily: s.hostFamily,
        preacher: s.preacher,
        liturgist: s.liturgist,
        bibleReading: s.bibleReading,
        notes: s.notes,
        rsvpCount: 0,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedInitialChurchData');
  }
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatRelativeDate(timestamp?: { toDate?: () => Date } | null): string {
  if (!timestamp || typeof timestamp.toDate !== 'function') return 'Baru saja';
  const date = timestamp.toDate();
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Baru saja';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay} hari lalu`;
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}
