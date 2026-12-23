import React, { useEffect, useRef, useState } from 'react';
import {
  ImagePlus,
  HeartHandshake,
  Smile,
  X,
  Loader2,
  Globe,
  Users,
} from 'lucide-react';
import { doc, increment, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db, generateSafeId, handleFirestoreError, OperationType } from '../lib/firebase';
import { compressImageFile, uploadPostMedia } from '../lib/mediaUtils';
import { useChurch } from '../context/ChurchContext';
import {
  FIELD_LIMITS,
  type AppPage,
  type PostCategory,
  type ScopeId,
} from '../types/gbkp';

interface PostComposerProps {
  defaultScope?: ScopeId;
  lockScope?: boolean;
  onNavigate: (page: AppPage) => void;
}

const SCOPE_OPTIONS: { value: ScopeId; label: string }[] = [
  { value: 'UMUM', label: 'Semua Sektor' },
  { value: 'KAKR', label: 'KAKR' },
  { value: 'PERMATA', label: 'PERMATA' },
  { value: 'Moria', label: 'Moria' },
  { value: 'Mamre', label: 'Mamre' },
  { value: 'Saitun', label: 'Saitun' },
];

const CATEGORY_OPTIONS: PostCategory[] = [
  'Pengumuman',
  'Kegiatan',
  'Renungan',
  'Pokok Doa',
  'Warta',
];

const FEELING_OPTIONS = [
  { id: '', label: 'Tanpa perasaan' },
  { id: 'Bersyukur', label: '🙏 Bersyukur' },
  { id: 'Sukacita', label: '😊 Sukacita' },
  { id: 'Memohon Doa', label: '🕊️ Memohon Doa' },
  { id: 'Terberkati', label: '✨ Terberkati' },
  { id: 'Semangat Melayani', label: '❤️ Semangat Melayani' },
];

export const PostComposer: React.FC<PostComposerProps> = ({
  defaultScope = 'UMUM',
  lockScope = false,
  onNavigate,
}) => {
  const { user, member, isAdmin, isApproved, signInWithGoogle, logActivity, showToast } =
    useChurch();

  const [modalOpen, setModalOpen] = useState(false);
  const [scope, setScope] = useState<ScopeId>(defaultScope);
  const [category, setCategory] = useState<PostCategory>('Pengumuman');
  const [feeling, setFeeling] = useState('');
  const [showFeelings, setShowFeelings] = useState(false);
  const [showTitleInput, setShowTitleInput] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setScope(defaultScope);
  }, [defaultScope]);

  useEffect(() => {
    if (modalOpen) {
      document.body.style.overflow = 'hidden';
      window.setTimeout(() => textareaRef.current?.focus(), 60);
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [modalOpen]);

  const firstName = (member?.displayName || user?.displayName || 'Jemaat').split(' ')[0];
  const fullName = member?.displayName || user?.displayName || 'Jemaat Nazaret';
  const avatarSrc = member?.avatarData || '';

  const openModalWith = (opts?: {
    category?: PostCategory;
    openFeelings?: boolean;
    pickPhoto?: boolean;
  }) => {
    if (!user) {
      showToast('Masuk terlebih dahulu untuk membuat status.', 'info');
      signInWithGoogle();
      return;
    }
    if (!isApproved && !isAdmin) {
      showToast(
        member?.status === 'pending'
          ? 'Pendaftaran Anda sedang menunggu persetujuan Admin.'
          : 'Lengkapi pendaftaran jemaat terlebih dahulu.',
        'info'
      );
      onNavigate(member ? 'profil' : 'daftar');
      return;
    }

    if (opts?.category) setCategory(opts.category);
    if (opts?.openFeelings) setShowFeelings(true);
    setModalOpen(true);
    if (opts?.pickPhoto) {
      window.setTimeout(() => fileRef.current?.click(), 80);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const preview = await compressImageFile(file, 960, FIELD_LIMITS.mediaMaxChars, 0.72);
      setSelectedFile(file);
      setPreviewUrl(preview.dataUrl);
      if (!modalOpen) setModalOpen(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memproses foto.', 'error');
    }
  };

  const clearPhoto = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const resetForm = () => {
    setTitle('');
    setBody('');
    setFeeling('');
    setShowFeelings(false);
    setShowTitleInput(false);
    setCategory('Pengumuman');
    setScope(defaultScope);
    clearPhoto();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isApproved) return;
    const rawBody = body.trim();
    if (!rawBody && !selectedFile) {
      showToast('Tuliskan status atau unggah foto terlebih dahulu.', 'error');
      return;
    }

    const feelingPrefix = feeling ? `[Merasa ${feeling}] ` : '';
    const finalBody = `${feelingPrefix}${rawBody || 'Membagikan foto kegiatan.'}`.slice(
      0,
      FIELD_LIMITS.postBody
    );

    setSubmitting(true);
    try {
      let mediaId = '';
      if (selectedFile) {
        mediaId = await uploadPostMedia(selectedFile, user.uid);
      }

      const postId = generateSafeId('post');
      const authorName = fullName.slice(0, 80);
      const authorKategorial = member?.kategorial || 'Mamre';

      await setDoc(doc(db, 'posts', postId), {
        authorId: user.uid,
        authorName,
        authorAvatar: avatarSrc,
        authorKategorial,
        kategorial: scope,
        category,
        title: title.trim().slice(0, FIELD_LIMITS.postTitle),
        body: finalBody,
        mediaId,
        imageUrl: '',
        pinned: false,
        likesCount: 0,
        commentsCount: 0,
        visibility: 'public',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (member) {
        await updateDoc(doc(db, 'members', user.uid), {
          postsCount: increment(1),
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }

      await logActivity(
        'POST_CREATED',
        `Memposting status (${category}): ${(title.trim() || rawBody || 'Foto baru').slice(0, 90)}`,
        scope,
        postId
      );

      resetForm();
      setModalOpen(false);
      showToast('Status Anda berhasil dibagikan ke seluruh jemaat.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'posts');
    } finally {
      setSubmitting(false);
    }
  };

  const renderAvatar = (sizeClass = 'w-10 h-10') => (
    <div
      className={`${sizeClass} rounded-full bg-[#F7ECEC] border border-[#E5DDD2] overflow-hidden shrink-0 flex items-center justify-center text-[#9B1C22] font-semibold text-sm`}
    >
      {avatarSrc ? (
        <img
          src={avatarSrc}
          alt={fullName}
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
      ) : (
        fullName.charAt(0).toUpperCase()
      )}
    </div>
  );

  return (
    <>
      {/* Hidden shared file input */}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Facebook-style Status Box Card */}
      <section
        aria-label="Buat status baru"
        className="bg-white border border-[#E5DDD2] rounded-2xl p-3.5 sm:p-4"
      >
        {/* Row 1: Avatar + clickable pill status prompt */}
        <div className="flex items-center gap-3">
          {renderAvatar('w-10 h-10')}
          <button
            type="button"
            onClick={() => openModalWith()}
            className="flex-1 min-h-[42px] px-4 rounded-full bg-[#F3EFE9] hover:bg-[#EAE3D9] text-left text-sm text-[#665B55] transition-colors truncate"
          >
            {user
              ? `Apa yang Anda pikirkan, ${firstName}?`
              : 'Apa yang ingin Anda bagikan hari ini?'}
          </button>
        </div>

        {/* Status hint for signed-out or pending members */}
        {!user && (
          <p className="mt-2 px-1 text-[11px] text-[#8E827A]">
            Ketuk kotak di atas untuk masuk dan membagikan status, foto, atau pokok doa.
          </p>
        )}
        {user && !isApproved && !isAdmin && (
          <p className="mt-2 px-1 text-[11px] text-[#9B1C22]">
            {member?.status === 'pending'
              ? 'Pendaftaran jemaat Anda sedang menunggu persetujuan Admin sebelum dapat memposting.'
              : 'Lengkapi Lembar Pendaftaran Jemaat untuk mulai membuat status.'}
          </p>
        )}

        {/* Row 2: Divider + 3 classic Facebook-style quick actions */}
        <div className="mt-3 pt-2.5 border-t border-[#E5DDD2] grid grid-cols-3 gap-1">
          <button
            type="button"
            onClick={() => openModalWith({ pickPhoto: true })}
            className="flex items-center justify-center gap-2 min-h-[40px] px-2 rounded-lg text-xs sm:text-sm font-semibold text-[#4A413D] hover:bg-[#F3EFE9] transition-colors whitespace-nowrap"
          >
            <ImagePlus className="w-5 h-5 text-[#9B1C22] shrink-0" />
            <span>Foto</span>
          </button>

          <button
            type="button"
            onClick={() => openModalWith({ category: 'Pokok Doa' })}
            className="flex items-center justify-center gap-2 min-h-[40px] px-2 rounded-lg text-xs sm:text-sm font-semibold text-[#4A413D] hover:bg-[#F3EFE9] transition-colors whitespace-nowrap"
          >
            <HeartHandshake className="w-5 h-5 text-[#B08021] shrink-0" />
            <span>Pokok Doa</span>
          </button>

          <button
            type="button"
            onClick={() => openModalWith({ openFeelings: true })}
            className="flex items-center justify-center gap-2 min-h-[40px] px-2 rounded-lg text-xs sm:text-sm font-semibold text-[#4A413D] hover:bg-[#F3EFE9] transition-colors whitespace-nowrap"
          >
            <Smile className="w-5 h-5 text-[#191413] shrink-0" />
            <span>Perasaan</span>
          </button>
        </div>
      </section>

      {/* Facebook-style "Buat Postingan" Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-post-title"
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg bg-white sm:rounded-2xl rounded-t-2xl border border-[#E5DDD2] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
          >
            {/* Modal Header */}
            <div className="relative px-4 py-3.5 border-b border-[#E5DDD2] flex items-center justify-center">
              <h2
                id="create-post-title"
                className="font-display text-lg font-bold text-[#191413]"
              >
                Buat Postingan
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="absolute right-3 w-9 h-9 rounded-full bg-[#F3EFE9] hover:bg-[#E5DDD2] flex items-center justify-center text-[#191413] transition-colors"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-3">
              {/* Author + Audience Controls */}
              <div className="flex items-start gap-3">
                {renderAvatar('w-11 h-11')}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#191413] leading-snug">
                    {fullName}
                    {feeling && (
                      <span className="font-normal text-[#665B55]">
                        {' '}
                        sedang merasa <strong className="text-[#9B1C22]">{feeling}</strong>
                      </span>
                    )}
                  </p>

                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    {!lockScope ? (
                      <label className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#F3EFE9] text-xs font-semibold text-[#191413]">
                        <Globe className="w-3.5 h-3.5 text-[#9B1C22]" />
                        <select
                          value={scope}
                          onChange={(e) => setScope(e.target.value as ScopeId)}
                          aria-label="Tujuan postingan"
                          className="bg-transparent focus:outline-none cursor-pointer"
                        >
                          {SCOPE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#F3EFE9] text-xs font-semibold text-[#191413]">
                        <Users className="w-3.5 h-3.5 text-[#9B1C22]" />
                        <span>{scope}</span>
                      </span>
                    )}

                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as PostCategory)}
                      aria-label="Kategori postingan"
                      className="px-2.5 py-1 rounded-md bg-[#F7ECEC] text-[#9B1C22] text-xs font-semibold focus:outline-none cursor-pointer"
                    >
                      {CATEGORY_OPTIONS.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Optional Short Title Toggle */}
              {showTitleInput && (
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={FIELD_LIMITS.postTitle}
                  placeholder="Tambahkan judul singkat (opsional)"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm font-semibold text-[#191413] placeholder:text-[#8E827A] focus:outline-none focus:border-[#9B1C22]"
                />
              )}

              {/* Large Borderless Status Textarea (FB Style) */}
              <textarea
                ref={textareaRef}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                maxLength={FIELD_LIMITS.postBody}
                rows={previewUrl ? 3 : 5}
                placeholder={`Apa yang Anda pikirkan, ${firstName}?`}
                className="w-full py-2 text-base sm:text-lg text-[#191413] placeholder:text-[#8E827A] bg-transparent focus:outline-none resize-none leading-relaxed"
              />

              {/* Feeling Picker Drawer */}
              {showFeelings && (
                <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E5DDD2]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-[#191413]">
                      Pilih Perasaan Anda
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowFeelings(false)}
                      className="text-xs text-[#665B55] hover:text-[#191413]"
                    >
                      Tutup
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {FEELING_OPTIONS.map((f) => (
                      <button
                        key={f.id || 'none'}
                        type="button"
                        onClick={() => {
                          setFeeling(f.id);
                          setShowFeelings(false);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                          feeling === f.id
                            ? 'bg-[#9B1C22] text-white border-[#9B1C22]'
                            : 'bg-white text-[#191413] border-[#E5DDD2] hover:bg-[#F3EFE9]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Uploaded Photo Preview */}
              {previewUrl && (
                <div className="relative rounded-xl overflow-hidden border border-[#E5DDD2] bg-[#F3EFE9]">
                  <img
                    src={previewUrl}
                    alt="Pratinjau foto status"
                    className="w-full max-h-80 object-cover"
                  />
                  <button
                    type="button"
                    onClick={clearPhoto}
                    className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-[#191413]/80 text-white hover:bg-[#191413] flex items-center justify-center"
                    aria-label="Hapus foto"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* "Tambahkan ke postingan Anda" Action Bar (Classic FB Strip) */}
              <div className="rounded-xl border border-[#E5DDD2] px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#191413]">
                  Tambahkan ke status
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    title="Tambah Foto"
                    className="w-9 h-9 rounded-full hover:bg-[#F7ECEC] flex items-center justify-center text-[#9B1C22] transition-colors"
                    aria-label="Tambah Foto"
                  >
                    <ImagePlus className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowFeelings((v) => !v)}
                    title="Perasaan"
                    className="w-9 h-9 rounded-full hover:bg-[#FAF3E3] flex items-center justify-center text-[#B08021] transition-colors"
                    aria-label="Pilih Perasaan"
                  >
                    <Smile className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTitleInput((v) => !v)}
                    title="Tambah Judul"
                    className="px-2 h-9 rounded-full hover:bg-[#F3EFE9] flex items-center justify-center text-xs font-bold text-[#191413] transition-colors"
                  >
                    Aa
                  </button>
                </div>
              </div>
            </div>

            {/* Footer Submit Button */}
            <div className="p-4 pt-2 border-t border-[#E5DDD2]/70 bg-white">
              <button
                type="submit"
                disabled={submitting || (!body.trim() && !selectedFile)}
                className="w-full py-2.5 rounded-lg bg-[#9B1C22] text-white text-sm font-semibold hover:bg-[#7A1419] disabled:bg-[#E5DDD2] disabled:text-[#8E827A] disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{submitting ? 'Memposting...' : 'Posting'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};
