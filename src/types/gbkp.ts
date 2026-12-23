import type { Timestamp } from 'firebase/firestore';

export type KategorialId = 'KAKR' | 'PERMATA' | 'Moria' | 'Mamre' | 'Saitun';
export type ScopeId = 'UMUM' | KategorialId;
export type PostCategory = 'Pengumuman' | 'Kegiatan' | 'Renungan' | 'Pokok Doa' | 'Warta';
export type MemberStatus = 'pending' | 'approved' | 'rejected';
export type FundType =
  | 'Kebaktian'
  | 'Persepuluhan'
  | 'Diakonia'
  | 'Pembangunan'
  | KategorialId;
export type OfferingMethod = 'Transfer Bank' | 'QRIS';
export type OfferingStatus = 'pending' | 'verified' | 'rejected';
export type TickerTag = 'Warta' | 'Jadwal' | 'Doa' | 'Ayat' | 'Penting';
export type TickerSpeed = 'very-slow' | 'slow' | 'medium';

export type AppPage =
  | 'home'
  | 'kategorial'
  | 'jadwal'
  | 'galeri'
  | 'persembahan'
  | 'call'
  | 'profil'
  | 'daftar'
  | 'admin';

export type CallTopic =
  | 'Kunjungan Pastoral'
  | 'Pokok Doa'
  | 'Konseling'
  | 'Informasi Ibadah'
  | 'Administrasi';

export type CallRequestStatus = 'pending' | 'contacted' | 'completed';

export interface CallContact {
  id: string;
  name: string;
  role: string;
  kategorial: ScopeId;
  phone: string;
  whatsapp: string;
  hours: string;
  order: number;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  isDemo?: boolean;
}

export interface CallRequest {
  id: string;
  requesterId: string;
  requesterName: string;
  phone: string;
  topic: CallTopic;
  preferredTime: string;
  notes: string;
  status: CallRequestStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Member {
  uid: string;
  displayName: string;
  kategorial: KategorialId;
  roleLabel: string;
  status: MemberStatus;
  bio: string;
  sectorBlock: string;
  avatarData: string;
  birthMonthDay: string;
  postsCount: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface MemberPrivateContact {
  uid: string;
  email: string;
  phone: string;
  fullAddress: string;
  updatedAt?: Timestamp;
}

export interface Post {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  authorKategorial: KategorialId;
  kategorial: ScopeId;
  category: PostCategory;
  title: string;
  body: string;
  mediaId: string;
  imageUrl: string;
  pinned: boolean;
  likesCount: number;
  commentsCount: number;
  visibility: 'public';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  isDemo?: boolean;
}

export interface PostComment {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  body: string;
  createdAt?: Timestamp;
}

export interface Schedule {
  id: string;
  title: string;
  kategorial: ScopeId;
  dateLabel: string;
  isoDate: string;
  timeLabel: string;
  location: string;
  hostFamily: string;
  preacher: string;
  liturgist: string;
  bibleReading: string;
  notes: string;
  rsvpCount: number;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  isDemo?: boolean;
}

export interface GalleryPhoto {
  id: string;
  title: string;
  caption: string;
  kategorial: ScopeId;
  eventDate: string;
  mediaId: string;
  imageUrl: string;
  photographerId: string;
  photographerName: string;
  createdAt?: Timestamp;
  isDemo?: boolean;
}

export interface Offering {
  id: string;
  donorId: string;
  donorName: string;
  isAnonymous: boolean;
  fundType: FundType;
  amount: number;
  transferDate: string;
  method: OfferingMethod;
  receiptMediaId: string;
  note: string;
  status: OfferingStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface TickerItem {
  id: string;
  text: string;
  tag: TickerTag;
  order: number;
  active: boolean;
  updatedBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ChurchSettings {
  tickerSpeed: TickerSpeed;
  dailyVerse: string;
  dailyVerseRef: string;
  bankPrimaryName: string;
  bankPrimaryNumber: string;
  bankPrimaryHolder: string;
  bankSecondaryName: string;
  bankSecondaryNumber: string;
  bankSecondaryHolder: string;
  qrisLabel: string;
  churchSubtitle: string;
  seeded: boolean;
  updatedAt?: Timestamp;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  kategorial: ScopeId;
  targetUid: string;
  createdBy: string;
  createdAt?: Timestamp;
}

export interface ActivityLog {
  id: string;
  userId: string;
  type: string;
  summary: string;
  kategorial: string;
  refId: string;
  createdAt?: Timestamp;
}

export interface KategorialMeta {
  id: KategorialId;
  name: string;
  fullName: string;
  shortDesc: string;
  motto: string;
  meetingSchedule: string;
  accentHex: string;
  softBgHex: string;
  coverImage?: string;
}

export const FIELD_LIMITS = {
  displayName: 80,
  bio: 240,
  sectorBlock: 80,
  phone: 30,
  fullAddress: 200,
  postTitle: 140,
  postBody: 2000,
  commentBody: 600,
  scheduleTitle: 120,
  scheduleLocation: 140,
  scheduleNotes: 400,
  galleryTitle: 120,
  galleryCaption: 400,
  offeringNote: 300,
  tickerText: 280,
  notifTitle: 100,
  notifBody: 300,
  callNotes: 400,
  avatarMaxChars: 80000,
  mediaMaxChars: 280000,
} as const;

export const BOOTSTRAPPED_ADMIN_EMAIL = 'pagintab@gmail.com';
