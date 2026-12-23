import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Bell,
  LogOut,
  History,
  UserCog,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { compressAvatarFile } from '../lib/mediaUtils';
import { getPushPermission, requestPushPermission } from '../lib/pushNotifications';
import { formatRelativeDate, KATEGORIAL_LIST } from '../lib/seedData';
import { useChurch } from '../context/ChurchContext';
import { PWAInstallButton } from '../components/PWAInstallButton';
import {
  FIELD_LIMITS,
  type ActivityLog,
  type AppPage,
  type KategorialId,
} from '../types/gbkp';

interface ProfilPageProps {
  onNavigate: (page: AppPage) => void;
}

const STATUS_DESC: Record<string, string> = {
  approved: 'Jemaat Terverifikasi',
  pending: 'Menunggu Persetujuan Admin',
  rejected: 'Perlu Peninjauan Ulang Admin',
};

export const ProfilPage: React.FC<ProfilPageProps> = ({ onNavigate }) => {
  const {
    user,
    member,
    privateContact,
    isAdmin,
    signInWithGoogle,
    logout,
    refreshMember,
    logActivity,
    showToast,
  } = useChurch();

  const [tab, setTab] = useState<'activity' | 'edit'>('activity');
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [pushState, setPushState] = useState<string>(() => getPushPermission());

  const [displayName, setDisplayName] = useState('');
  const [kategorial, setKategorial] = useState<KategorialId>('PERMATA');
  const [sectorBlock, setSectorBlock] = useState('');
  const [bio, setBio] = useState('');
  const [phone, setPhone] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [saving, setSaving] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (member) {
      setDisplayName(member.displayName);
      setKategorial(member.kategorial);
      setSectorBlock(member.sectorBlock || '');
      setBio(member.bio || '');
    }
    if (privateContact) {
      setPhone(privateContact.phone || '');
      setFullAddress(privateContact.fullAddress || '');
    }
  }, [member, privateContact]);

  useEffect(() => {
    if (!user) {
      setActivities([]);
      return;
    }
    const q = query(
      collection(db, 'activities'),
      where('userId', '==', user.uid),
      limit(40)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ActivityLog, 'id'>),
        }));
        list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setActivities(list);
      },
      (err) => console.warn('Activities listener:', err.message)
    );
    return unsub;
  }, [user?.uid]);

  const handleEnablePush = async () => {
    const res = await requestPushPermission();
    setPushState(res);
    if (res === 'granted') {
      showToast('Notifikasi push diaktifkan pada perangkat ini.', 'success');
    } else if (res === 'denied') {
      showToast('Izin notifikasi ditolak di pengaturan browser.', 'error');
    } else if (res === 'unsupported') {
      showToast('Browser ini tidak mendukung notifikasi push.', 'info');
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f || !user || !member) return;
    setAvatarBusy(true);
    try {
      const dataUrl = await compressAvatarFile(f);
      await updateDoc(doc(db, 'members', user.uid), {
        avatarData: dataUrl,
        updatedAt: serverTimestamp(),
      });
      await logActivity('PROFILE_UPDATED', 'Memperbarui foto profil', member.kategorial, user.uid);
      await refreshMember();
      showToast('Foto profil berhasil diperbarui.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `members/${user.uid}`);
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !member) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, 'members', user.uid), {
        displayName: displayName.trim().slice(0, FIELD_LIMITS.displayName),
        kategorial,
        sectorBlock: sectorBlock.trim().slice(0, FIELD_LIMITS.sectorBlock),
        bio: bio.trim().slice(0, FIELD_LIMITS.bio),
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'members', user.uid, 'private', 'contact'), {
        uid: user.uid,
        email: (user.email || '').slice(0, 160),
        phone: phone.trim().slice(0, FIELD_LIMITS.phone),
        fullAddress: fullAddress.trim().slice(0, FIELD_LIMITS.fullAddress),
        updatedAt: serverTimestamp(),
      });

      await logActivity('PROFILE_UPDATED', 'Memperbarui data profil jemaat', kategorial, user.uid);
      await refreshMember();
      showToast('Perubahan profil berhasil disimpan.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `members/${user.uid}`);
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-lg mx-auto bg-white border border-[#E5DDD2] rounded-2xl p-8 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#191413]">Profil Jemaat</h1>
        <p className="text-sm text-[#665B55]">
          Masuk untuk melihat profil Anda, mengunggah foto profil, mengaktifkan notifikasi push, dan
          memantau riwayat aktivitas pelayanan.
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={signInWithGoogle}
            className="px-5 py-2.5 rounded-lg bg-[#9B1C22] text-white text-sm font-semibold hover:bg-[#7A1419] transition-colors"
          >
            Masuk dengan Google
          </button>
          <button
            type="button"
            onClick={() => onNavigate('daftar')}
            className="px-5 py-2.5 rounded-lg border border-[#E5DDD2] text-[#191413] text-sm font-semibold hover:bg-[#F3EFE9] transition-colors"
          >
            Daftar Baru
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Profile Header Card */}
      <div className="bg-white border border-[#E5DDD2] rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              <div className="w-20 h-20 rounded-full bg-[#F7ECEC] border border-[#E5DDD2] overflow-hidden flex items-center justify-center text-2xl font-display font-bold text-[#9B1C22]">
                {member?.avatarData ? (
                  <img
                    src={member.avatarData}
                    alt={member.displayName}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  (member?.displayName || user.displayName || 'J').charAt(0).toUpperCase()
                )}
              </div>
              {member && (
                <>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAvatarUpload}
                  />
                  <button
                    type="button"
                    disabled={avatarBusy}
                    onClick={() => fileRef.current?.click()}
                    className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#191413] text-white border-2 border-white flex items-center justify-center hover:bg-[#9B1C22] transition-colors"
                    title="Ganti foto profil"
                    aria-label="Ganti foto profil"
                  >
                    {avatarBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Camera className="w-3.5 h-3.5" />
                    )}
                  </button>
                </>
              )}
            </div>

            <div>
              <h1 className="font-display text-2xl font-bold text-[#191413] leading-tight">
                {member?.displayName || user.displayName || 'Jemaat Baru'}
              </h1>
              <p className="text-xs text-[#665B55] mt-1">
                {member ? (
                  <>
                    <span>{member.kategorial}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{member.roleLabel}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-semibold text-[#9B1C22]">
                      {STATUS_DESC[member.status] || member.status}
                    </span>
                  </>
                ) : (
                  'Belum melengkapi Lembar Pendaftaran Jemaat'
                )}
              </p>
              {member?.bio && (
                <p className="text-sm text-[#4A413D] mt-2 max-w-md">{member.bio}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#191413] text-white text-xs font-semibold hover:bg-[#9B1C22] transition-colors"
              >
                <ShieldCheck className="w-4 h-4 text-[#D4A138]" />
                <span>Admin</span>
              </button>
            )}
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E5DDD2] text-[#191413] text-xs font-semibold hover:bg-[#F3EFE9] transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar</span>
            </button>
          </div>
        </div>

        {/* Device Controls: Push Notifications & PWA Install */}
        <div className="mt-5 pt-4 border-t border-[#E5DDD2] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs text-[#4A413D]">
            <Bell className="w-4 h-4 text-[#9B1C22]" />
            <span>
              Notifikasi Push:{' '}
              <strong>
                {pushState === 'granted'
                  ? 'Aktif'
                  : pushState === 'denied'
                  ? 'Ditolak di Browser'
                  : pushState === 'unsupported'
                  ? 'Tidak Didukung'
                  : 'Belum Diaktifkan'}
              </strong>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {pushState !== 'granted' && pushState !== 'unsupported' && (
              <button
                type="button"
                onClick={handleEnablePush}
                className="px-3.5 py-2 rounded-lg bg-[#F7ECEC] text-[#9B1C22] text-xs font-semibold hover:bg-[#9B1C22] hover:text-white transition-colors"
              >
                Aktifkan Notifikasi
              </button>
            )}
            <PWAInstallButton compact />
          </div>
        </div>
      </div>

      {!member ? (
        <div className="bg-[#FAF3E3] border border-[#D4A138]/50 rounded-2xl p-6 text-center space-y-3">
          <p className="font-semibold text-sm text-[#191413]">
            Lengkapi pendaftaran jemaat Anda untuk memilih kategorial dan mengunggah foto profil.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('daftar')}
            className="px-5 py-2.5 rounded-lg bg-[#9B1C22] text-white text-sm font-semibold hover:bg-[#7A1419] transition-colors"
          >
            Buka Lembar Pendaftaran
          </button>
        </div>
      ) : (
        <>
          {/* Tabs */}
          <div className="flex items-center gap-1 p-1 bg-[#EFECE8] rounded-xl w-fit">
            <button
              type="button"
              onClick={() => setTab('activity')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                tab === 'activity'
                  ? 'bg-white text-[#191413] shadow-sm'
                  : 'text-[#665B55] hover:text-[#191413]'
              }`}
            >
              <History className="w-4 h-4" />
              <span>Riwayat Aktivitas</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('edit')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                tab === 'edit'
                  ? 'bg-white text-[#191413] shadow-sm'
                  : 'text-[#665B55] hover:text-[#191413]'
              }`}
            >
              <UserCog className="w-4 h-4" />
              <span>Edit Profil</span>
            </button>
          </div>

          {tab === 'activity' ? (
            <div className="bg-white border border-[#E5DDD2] rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display text-lg font-bold text-[#191413]">
                  Riwayat Aktivitas Saya
                </h2>
                <span className="text-xs text-[#665B55] tabular-nums">
                  {activities.length} aktivitas
                </span>
              </div>

              {activities.length === 0 ? (
                <p className="text-sm text-[#665B55] py-6 text-center">
                  Belum ada aktivitas tercatat. Mulai berinteraksi dengan postingan, galeri, jadwal,
                  atau persembahan online.
                </p>
              ) : (
                <div className="divide-y divide-[#E5DDD2]">
                  {activities.map((act) => (
                    <div
                      key={act.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-sm"
                    >
                      <div>
                        <p className="text-[#191413] font-medium">{act.summary}</p>
                        <p className="text-xs text-[#665B55] mt-0.5">
                          {act.kategorial || 'Sektor Nazaret'}
                        </p>
                      </div>
                      <span className="text-xs text-[#8E827A] tabular-nums shrink-0">
                        {formatRelativeDate(act.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <form
              onSubmit={handleSaveProfile}
              className="bg-white border border-[#E5DDD2] rounded-2xl p-5 sm:p-6 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#191413] mb-1">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    maxLength={FIELD_LIMITS.displayName}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#9B1C22]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#191413] mb-1">
                    Kategorial
                  </label>
                  <select
                    value={kategorial}
                    onChange={(e) => setKategorial(e.target.value as KategorialId)}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#9B1C22]"
                  >
                    {KATEGORIAL_LIST.map((kat) => (
                      <option key={kat.id} value={kat.id}>
                        {kat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#191413] mb-1">
                    Rayon / Blok
                  </label>
                  <input
                    type="text"
                    value={sectorBlock}
                    onChange={(e) => setSectorBlock(e.target.value)}
                    maxLength={FIELD_LIMITS.sectorBlock}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#9B1C22]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#191413] mb-1">
                    No. WhatsApp (Privat)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    maxLength={FIELD_LIMITS.phone}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm font-mono focus:outline-none focus:border-[#9B1C22]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#191413] mb-1">
                    Alamat Lengkap (Privat)
                  </label>
                  <input
                    type="text"
                    value={fullAddress}
                    onChange={(e) => setFullAddress(e.target.value)}
                    maxLength={FIELD_LIMITS.fullAddress}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#9B1C22]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#191413] mb-1">Bio</label>
                  <textarea
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    maxLength={FIELD_LIMITS.bio}
                    className="w-full px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#9B1C22] resize-none"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#9B1C22] text-white text-sm font-semibold hover:bg-[#7A1419] disabled:opacity-50 transition-colors"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </div>
  );
};
