import React, { useRef, useState } from 'react';
import { Camera, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { compressAvatarFile } from '../lib/mediaUtils';
import { KATEGORIAL_LIST } from '../lib/seedData';
import { useChurch } from '../context/ChurchContext';
import { GbkpEmblem, KaroCornerMark } from '../components/KaroOrnaments';
import { FIELD_LIMITS, type AppPage, type KategorialId } from '../types/gbkp';

interface DaftarPageProps {
  onNavigate: (page: AppPage) => void;
}

export const DaftarPage: React.FC<DaftarPageProps> = ({ onNavigate }) => {
  const { user, member, isAdmin, signInWithGoogle, refreshMember, logActivity, showToast } =
    useChurch();

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [kategorial, setKategorial] = useState<KategorialId>('PERMATA');
  const [sectorBlock, setSectorBlock] = useState('');
  const [bio, setBio] = useState('');
  const [phone, setPhone] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [birthMonthDay, setBirthMonthDay] = useState('');
  const [avatarData, setAvatarData] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (user?.displayName && !displayName) {
      setDisplayName(user.displayName);
    }
  }, [user?.displayName]);

  const handleAvatarPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const compressed = await compressAvatarFile(f);
      setAvatarData(compressed);
      showToast('Foto profil siap diunggah.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memproses foto profil.', 'error');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const cleanName = displayName.trim();
    if (cleanName.length < 2) {
      showToast('Masukkan nama lengkap minimal 2 karakter.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await setDoc(doc(db, 'members', user.uid), {
        uid: user.uid,
        displayName: cleanName.slice(0, FIELD_LIMITS.displayName),
        kategorial,
        roleLabel: isAdmin ? 'Admin Sektor' : 'Jemaat',
        status: isAdmin ? 'approved' : 'pending',
        bio: bio.trim().slice(0, FIELD_LIMITS.bio),
        sectorBlock: sectorBlock.trim().slice(0, FIELD_LIMITS.sectorBlock),
        avatarData,
        birthMonthDay: birthMonthDay.trim().slice(0, 10),
        postsCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'members', user.uid, 'private', 'contact'), {
        uid: user.uid,
        email: (user.email || '').slice(0, 160),
        phone: phone.trim().slice(0, FIELD_LIMITS.phone),
        fullAddress: fullAddress.trim().slice(0, FIELD_LIMITS.fullAddress),
        updatedAt: serverTimestamp(),
      });

      await logActivity(
        'MEMBER_REGISTERED',
        `Mendaftar sebagai jemaat kategorial ${kategorial}`,
        kategorial,
        user.uid
      );

      await refreshMember();
      showToast(
        isAdmin
          ? 'Profil admin aktif dan disetujui.'
          : 'Pendaftaran terkirim! Menunggu persetujuan Admin Sektor Nazaret.',
        'success'
      );
      onNavigate('profil');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `members/${user.uid}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (member) {
    return (
      <div className="max-w-xl mx-auto bg-white border border-[#E5DDD2] rounded-2xl p-8 text-center">
        <CheckCircle2 className="w-12 h-12 text-[#9B1C22] mx-auto mb-3" />
        <h1 className="font-display text-2xl font-bold text-[#191413]">
          Anda Sudah Terdaftar
        </h1>
        <p className="text-sm text-[#665B55] mt-2 leading-relaxed">
          Halo <strong>{member.displayName}</strong> ({member.kategorial}). Status keanggotaan Anda
          saat ini:{' '}
          <strong className="text-[#9B1C22]">
            {member.status === 'approved'
              ? 'Disetujui'
              : member.status === 'pending'
              ? 'Menunggu Persetujuan Admin'
              : 'Perlu Peninjauan'}
          </strong>
          .
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('profil')}
            className="px-5 py-2.5 rounded-lg bg-[#9B1C22] text-white text-sm font-semibold hover:bg-[#7A1419] transition-colors"
          >
            Buka Profil Saya
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="px-5 py-2.5 rounded-lg border border-[#E5DDD2] text-[#191413] text-sm font-semibold hover:bg-[#F3EFE9] transition-colors"
          >
            Ke Beranda
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="relative bg-[#191413] text-white rounded-2xl p-6 sm:p-7 overflow-hidden border border-[#E5DDD2]">
        <KaroCornerMark className="w-6 h-6 absolute top-3 right-3 opacity-80" />
        <div className="flex items-center gap-3.5">
          <GbkpEmblem className="w-12 h-12 shrink-0" />
          <div>
            <p className="text-xs font-semibold text-[#D4A138]">Lembar Pendaftaran Jemaat Baru</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mt-0.5">
              Bergabung dengan Sektor Nazaret
            </h1>
          </div>
        </div>
        <p className="mt-3 text-sm text-[#E5DDD2] leading-relaxed">
          Mejuah-juah. Lengkapi formulir ini untuk menjadi anggota komunitas digital GBKP Sektor
          Nazaret. Pendaftaran akan ditinjau oleh Admin sebelum akses penuh dibuka.
        </p>
        <div className="karo-uis-stripe absolute bottom-0 left-0 right-0" />
      </div>

      {!user ? (
        <div className="bg-white border border-[#E5DDD2] rounded-2xl p-7 text-center space-y-4">
          <ShieldCheck className="w-10 h-10 text-[#9B1C22] mx-auto" strokeWidth={1.6} />
          <div>
            <h2 className="font-display text-xl font-bold text-[#191413]">
              Langkah 1: Verifikasi Akun Google
            </h2>
            <p className="text-sm text-[#665B55] mt-1.5 max-w-md mx-auto">
              Gunakan akun Google Anda agar identitas jemaat terverifikasi dengan aman dan Anda
              dapat masuk kembali dari HP maupun laptop/PC.
            </p>
          </div>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#9B1C22] text-white text-sm font-semibold hover:bg-[#7A1419] transition-colors"
          >
            Lanjutkan dengan Google
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleRegister}
          className="bg-white border border-[#E5DDD2] rounded-2xl p-6 space-y-5"
        >
          {/* Profile photo upload */}
          <div className="flex flex-col sm:flex-row items-center gap-5 pb-5 border-b border-[#E5DDD2]">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarPick}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="relative w-24 h-24 rounded-full bg-[#F7ECEC] border-2 border-dashed border-[#9B1C22]/40 overflow-hidden flex items-center justify-center shrink-0 hover:border-[#9B1C22] transition-colors"
              aria-label="Upload foto profil"
            >
              {avatarData ? (
                <img src={avatarData} alt="Pratinjau profil" className="w-full h-full object-cover" />
              ) : (
                <Camera className="w-7 h-7 text-[#9B1C22]" />
              )}
            </button>
            <div className="text-center sm:text-left">
              <p className="font-semibold text-sm text-[#191413]">Foto Profil Jemaat</p>
              <p className="text-xs text-[#665B55] mt-1">
                Unggah foto terbaik Anda dari galeri HP atau laptop (JPG/PNG/WebP).
              </p>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="mt-2.5 px-3.5 py-1.5 rounded-lg border border-[#E5DDD2] text-xs font-semibold text-[#191413] hover:bg-[#F3EFE9] transition-colors"
              >
                {avatarData ? 'Ganti Foto' : 'Pilih Foto Profil'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#191413] mb-1">
                Nama Lengkap *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={FIELD_LIMITS.displayName}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Contoh: Bpk. / Ibu / Sdr. ..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#9B1C22]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#191413] mb-1">
                Kategorial Utama *
              </label>
              <select
                value={kategorial}
                onChange={(e) => setKategorial(e.target.value as KategorialId)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#9B1C22]"
              >
                {KATEGORIAL_LIST.map((kat) => (
                  <option key={kat.id} value={kat.id}>
                    {kat.name} — {kat.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#191413] mb-1">
                Rayon / Blok Tempat Tinggal
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.sectorBlock}
                value={sectorBlock}
                onChange={(e) => setSectorBlock(e.target.value)}
                placeholder="Contoh: Blok C / Jl. Melati"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#9B1C22]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#191413] mb-1">
                Nomor WhatsApp / HP (Privat)
              </label>
              <input
                type="tel"
                maxLength={FIELD_LIMITS.phone}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="08xx-xxxx-xxxx"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm font-mono focus:outline-none focus:border-[#9B1C22]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#191413] mb-1">
                Tanggal Lahir (MM-DD, opsional)
              </label>
              <input
                type="text"
                maxLength={10}
                value={birthMonthDay}
                onChange={(e) => setBirthMonthDay(e.target.value)}
                placeholder="Contoh: 05-14"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm font-mono focus:outline-none focus:border-[#9B1C22]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#191413] mb-1">
                Alamat Lengkap (Privat — hanya terlihat oleh Admin &amp; Anda)
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.fullAddress}
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
                placeholder="Alamat lengkap untuk keperluan kunjungan pastoral"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#9B1C22]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#191413] mb-1">
                Perkenalan Singkat (opsional)
              </label>
              <textarea
                rows={2}
                maxLength={FIELD_LIMITS.bio}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Contoh: Salam Mejuah-juah, senang dapat bersekutu di Sektor Nazaret."
                className="w-full px-3.5 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#9B1C22] resize-none"
              />
            </div>
          </div>

          <p className="text-xs text-[#665B55] bg-[#FAF8F5] border border-[#E5DDD2] rounded-xl p-3">
            Data nomor WhatsApp dan alamat lengkap disimpan secara terpisah dan privat (hanya Anda
            dan Admin Sektor Nazaret yang dapat membacanya).
          </p>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#9B1C22] text-white text-sm font-semibold hover:bg-[#7A1419] disabled:opacity-50 transition-colors"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{submitting ? 'Mengirim Pendaftaran...' : 'Kirim Pendaftaran Jemaat'}</span>
          </button>
        </form>
      )}
    </div>
  );
};
