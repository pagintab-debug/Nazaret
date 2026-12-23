import React, { useRef, useState } from 'react';
import { ImagePlus, X, Trash2, Loader2 } from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, generateSafeId, handleFirestoreError, OperationType } from '../lib/firebase';
import { compressImageFile, uploadPostMedia } from '../lib/mediaUtils';
import { useChurch } from '../context/ChurchContext';
import { MediaImage } from '../components/MediaImage';
import { FIELD_LIMITS, type GalleryPhoto, type ScopeId } from '../types/gbkp';

export const GaleriPage: React.FC = () => {
  const { user, member, gallery, isAdmin, isApproved, logActivity, showToast } = useChurch();
  const [filter, setFilter] = useState<'ALL' | ScopeId>('ALL');
  const [lightbox, setLightbox] = useState<GalleryPhoto | null>(null);
  const [showUpload, setShowUpload] = useState(false);

  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [kategorial, setKategorial] = useState<ScopeId>('UMUM');
  const [eventDate, setEventDate] = useState(
    new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
  );
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const visible = filter === 'ALL' ? gallery : gallery.filter((g) => g.kategorial === filter);

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const comp = await compressImageFile(f, 960, FIELD_LIMITS.mediaMaxChars, 0.72);
      setFile(f);
      setPreview(comp.dataUrl);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat gambar.', 'error');
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isApproved) return;
    if (!file || title.trim().length < 2) {
      showToast('Pilih foto dan isi judul kegiatan (minimal 2 karakter).', 'error');
      return;
    }
    setUploading(true);
    try {
      const mediaId = await uploadPostMedia(file, user.uid);
      const photoId = generateSafeId('gal');
      await setDoc(doc(db, 'gallery', photoId), {
        title: title.trim().slice(0, FIELD_LIMITS.galleryTitle),
        caption: caption.trim().slice(0, FIELD_LIMITS.galleryCaption),
        kategorial,
        eventDate: eventDate.trim().slice(0, 40),
        mediaId,
        imageUrl: '',
        photographerId: user.uid,
        photographerName: (member?.displayName || user.displayName || 'Jemaat').slice(0, 80),
        createdAt: serverTimestamp(),
      });
      await logActivity('PHOTO_UPLOADED', `Mengunggah foto galeri: ${title.trim()}`, kategorial, photoId);
      setTitle('');
      setCaption('');
      setFile(null);
      setPreview(null);
      setShowUpload(false);
      showToast('Foto kegiatan berhasil ditambahkan ke galeri.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'gallery');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (photo: GalleryPhoto) => {
    if (photo.isDemo || !user) return;
    if (!isAdmin && user.uid !== photo.photographerId) return;
    if (!window.confirm('Hapus foto ini dari galeri?')) return;
    try {
      await deleteDoc(doc(db, 'gallery', photo.id));
      setLightbox(null);
      showToast('Foto dihapus.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `gallery/${photo.id}`);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#9B1C22]">Arsip &amp; Dokumentasi</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#191413] mt-1">
            Galeri Kegiatan
          </h1>
          <p className="text-sm text-[#665B55] mt-1">
            Momen kebersamaan dan pelayanan GBKP Sektor Nazaret lintas 5 kategorial.
          </p>
        </div>

        {isApproved && (
          <button
            type="button"
            onClick={() => setShowUpload((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#9B1C22] text-white text-xs sm:text-sm font-semibold hover:bg-[#7A1419] transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            <ImagePlus className="w-4 h-4" />
            <span>Unggah Foto</span>
          </button>
        )}
      </div>

      {showUpload && isApproved && (
        <form
          onSubmit={handleUploadSubmit}
          className="bg-white border border-[#E5DDD2] rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#191413]">
              Tambah Foto ke Galeri
            </h2>
            <button
              type="button"
              onClick={() => setShowUpload(false)}
              className="p-1.5 rounded-lg text-[#665B55] hover:bg-[#F3EFE9]"
              aria-label="Tutup form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFilePick}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full h-48 rounded-xl border border-dashed border-[#C7BDB4] bg-[#FAF8F5] flex flex-col items-center justify-center overflow-hidden hover:border-[#9B1C22] transition-colors"
              >
                {preview ? (
                  <img src={preview} alt="Pratinjau" className="w-full h-full object-cover" />
                ) : (
                  <>
                    <ImagePlus className="w-7 h-7 text-[#9B1C22] mb-2" />
                    <span className="text-xs font-semibold text-[#191413]">Pilih Foto dari HP / PC</span>
                    <span className="text-[11px] text-[#8E827A] mt-0.5">Otomatis dikompres agar ringan</span>
                  </>
                )}
              </button>
            </div>

            <div className="space-y-3">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={FIELD_LIMITS.galleryTitle}
                placeholder="Judul foto / kegiatan"
                className="w-full px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#9B1C22]"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={kategorial}
                  onChange={(e) => setKategorial(e.target.value as ScopeId)}
                  className="px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-xs font-medium focus:outline-none focus:border-[#9B1C22]"
                >
                  <option value="UMUM">Umum / Sektor</option>
                  <option value="KAKR">KAKR</option>
                  <option value="PERMATA">PERMATA</option>
                  <option value="Moria">Moria</option>
                  <option value="Mamre">Mamre</option>
                  <option value="Saitun">Saitun</option>
                </select>
                <input
                  type="text"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  maxLength={40}
                  placeholder="Bulan / Tahun"
                  className="px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-xs focus:outline-none focus:border-[#9B1C22]"
                />
              </div>
              <textarea
                rows={3}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                maxLength={FIELD_LIMITS.galleryCaption}
                placeholder="Keterangan singkat kegiatan (opsional)"
                className="w-full px-3 py-2 rounded-lg border border-[#E5DDD2] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#9B1C22] resize-none"
              />
              <button
                type="submit"
                disabled={uploading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#9B1C22] text-white text-sm font-semibold hover:bg-[#7A1419] disabled:opacity-50 transition-colors"
              >
                {uploading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{uploading ? 'Mengunggah...' : 'Simpan ke Galeri'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="flex items-center gap-1 p-1 bg-[#EFECE8] rounded-xl overflow-x-auto no-scrollbar">
        {(['ALL', 'UMUM', 'KAKR', 'PERMATA', 'Moria', 'Mamre', 'Saitun'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilter(s)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              filter === s
                ? 'bg-white text-[#191413] shadow-sm'
                : 'text-[#665B55] hover:text-[#191413]'
            }`}
          >
            {s === 'ALL' ? 'Semua' : s === 'UMUM' ? 'Umum' : s}
          </button>
        ))}
      </div>

      {/* Photo Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {visible.length === 0 ? (
          <div className="sm:col-span-2 lg:col-span-3 bg-white border border-[#E5DDD2] rounded-2xl p-10 text-center text-sm text-[#665B55]">
            Belum ada foto untuk kategorial ini.
          </div>
        ) : (
          visible.map((photo) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setLightbox(photo)}
              className="group bg-white border border-[#E5DDD2] rounded-2xl overflow-hidden text-left hover:border-[#9B1C22]/50 transition-colors"
            >
              <div className="aspect-[4/3] bg-[#F3EFE9] overflow-hidden">
                <MediaImage
                  mediaId={photo.mediaId}
                  imageUrl={photo.imageUrl}
                  alt={photo.title}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              </div>
              <div className="p-3.5">
                <p className="text-xs text-[#665B55]">
                  {photo.kategorial === 'UMUM' ? 'Sektor Nazaret' : photo.kategorial} ·{' '}
                  {photo.eventDate}
                </p>
                <p className="font-semibold text-sm text-[#191413] mt-0.5 line-clamp-1">
                  {photo.title}
                </p>
              </div>
            </button>
          ))
        )}
      </div>

      {/* Lightbox Modal */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <div
            className="bg-white rounded-2xl overflow-hidden max-w-3xl w-full border border-[#E5DDD2]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#191413] aspect-[16/10] w-full overflow-hidden flex items-center justify-center">
              <MediaImage
                mediaId={lightbox.mediaId}
                imageUrl={lightbox.imageUrl}
                alt={lightbox.title}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="p-5 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#9B1C22] font-semibold">
                  {lightbox.kategorial === 'UMUM' ? 'Sektor Nazaret' : lightbox.kategorial} ·{' '}
                  {lightbox.eventDate} · {lightbox.photographerName}
                </p>
                <h3 className="font-display text-xl font-bold text-[#191413] mt-1">
                  {lightbox.title}
                </h3>
                {lightbox.caption && (
                  <p className="text-sm text-[#4A413D] mt-1.5 leading-relaxed">
                    {lightbox.caption}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {!lightbox.isDemo && user && (isAdmin || user.uid === lightbox.photographerId) && (
                  <button
                    type="button"
                    onClick={() => handleDelete(lightbox)}
                    className="p-2 rounded-lg text-[#665B55] hover:text-[#9B1C22] hover:bg-[#F7ECEC]"
                    aria-label="Hapus foto"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setLightbox(null)}
                  className="p-2 rounded-lg text-[#665B55] hover:bg-[#F3EFE9]"
                  aria-label="Tutup"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
