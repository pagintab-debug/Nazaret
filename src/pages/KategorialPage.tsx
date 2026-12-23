import React from 'react';
import { Calendar, Phone, Image as ImageIcon, MessageCircle, Users } from 'lucide-react';
import { useChurch } from '../context/ChurchContext';
import { KATEGORIAL_LIST, KATEGORIAL_MAP, UIS_BANNER_IMG } from '../lib/seedData';
import { KaroCornerMark } from '../components/KaroOrnaments';
import { PostComposer } from '../components/PostComposer';
import { PostCard } from '../components/PostCard';
import { MediaImage } from '../components/MediaImage';
import { KategorialIcon } from '../components/KategorialIcon';
import type { AppPage, KategorialId } from '../types/gbkp';

interface KategorialPageProps {
  activeKategorial: KategorialId;
  onSelectKategorial: (k: KategorialId) => void;
  onNavigate: (page: AppPage, kategorial?: KategorialId) => void;
}

export const KategorialPage: React.FC<KategorialPageProps> = ({
  activeKategorial,
  onSelectKategorial,
  onNavigate,
}) => {
  const { posts, schedules, gallery, callContacts } = useChurch();
  const meta = KATEGORIAL_MAP[activeKategorial];

  const katPosts = posts.filter((p) => p.kategorial === activeKategorial);
  const katSchedules = schedules.filter((s) => s.kategorial === activeKategorial);
  const katGallery = gallery.filter((g) => g.kategorial === activeKategorial);
  const katContact = callContacts.find((c) => c.kategorial === activeKategorial);

  const bannerSrc = meta.coverImage || UIS_BANNER_IMG;

  return (
    <div className="space-y-5">
      {/* Switcher across all 5 Kategorial GBKP */}
      <div className="grid grid-cols-5 gap-1 p-1 bg-[#EFECE8] rounded-xl">
        {KATEGORIAL_LIST.map((kat) => {
          const isActive = kat.id === activeKategorial;
          return (
            <button
              key={kat.id}
              type="button"
              onClick={() => onSelectKategorial(kat.id)}
              title={kat.fullName}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 py-2 px-1.5 rounded-lg text-[10px] sm:text-xs font-semibold transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-white text-[#191413] shadow-sm'
                  : 'text-[#665B55] hover:text-[#191413]'
              }`}
            >
              <span style={{ color: isActive ? kat.accentHex : 'currentColor' }}>
                <KategorialIcon id={kat.id} className="w-4 h-4 shrink-0" />
              </span>
              <span>{kat.name}</span>
            </button>
          );
        })}
      </div>

      {/* Dedicated Kategorial Heritage Hero Banner */}
      <section className="relative rounded-2xl overflow-hidden border border-[#E5DDD2] bg-[#191413]">
        <div className="absolute inset-0">
          <img
            src={bannerSrc}
            alt={meta.fullName}
            className="w-full h-full object-cover opacity-55"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#191413]/95 via-[#191413]/70 to-[#191413]/45" />
        </div>

        <KaroCornerMark className="w-6 h-6 absolute top-3 right-3 opacity-80" />

        <div className="relative p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#D4A138]">
              Kategorial GBKP Sektor Nazaret · {meta.meetingSchedule}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1.5 leading-tight">
              {meta.name}
            </h1>
            <p className="text-sm font-medium text-[#FAF3E3] mt-0.5">{meta.fullName}</p>
            <p className="mt-3 text-sm text-[#E5DDD2] leading-relaxed">{meta.shortDesc}</p>
            <p className="mt-2.5 text-xs italic text-[#D4A138]">“{meta.motto}”</p>
          </div>

          {katContact && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={`tel:${katContact.phone.replace(/[^+\d]/g, '')}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#9B1C22] text-white text-xs sm:text-sm font-semibold hover:bg-[#7A1419] transition-colors whitespace-nowrap"
              >
                <Phone className="w-4 h-4" />
                <span>Call {meta.name}</span>
              </a>
              <a
                href={`https://wa.me/${katContact.whatsapp.replace(/[^\d]/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/25 text-white text-xs sm:text-sm font-semibold hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 text-[#D4A138]" />
                <span>WhatsApp</span>
              </a>
            </div>
          )}
        </div>
        <div className="karo-uis-stripe relative" />
      </section>

      {/* Kategorial Schedule & Gallery Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-[#E5DDD2] rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-sm text-[#191413] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#9B1C22]" />
              <span>Jadwal {meta.name}</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('jadwal')}
              className="text-xs font-semibold text-[#9B1C22] hover:underline"
            >
              Semua Jadwal
            </button>
          </div>
          {katSchedules.length === 0 ? (
            <p className="text-xs text-[#665B55] leading-relaxed">
              Jadwal rutin: <strong>{meta.meetingSchedule}</strong>. Pengumuman perubahan jadwal
              akan tampil di sini.
            </p>
          ) : (
            <div className="space-y-2.5">
              {katSchedules.slice(0, 2).map((sch) => (
                <div key={sch.id} className="pb-2.5 border-b border-[#E5DDD2]/70 last:border-0 last:pb-0">
                  <p className="text-sm font-semibold text-[#191413]">{sch.title}</p>
                  <p className="text-xs font-mono tabular-nums text-[#9B1C22] mt-0.5">
                    {sch.dateLabel} · {sch.timeLabel}
                  </p>
                  <p className="text-xs text-[#665B55] mt-0.5">{sch.location}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#E5DDD2] rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-sm text-[#191413] flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-[#B08021]" />
              <span>Dokumentasi {meta.name}</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('galeri')}
              className="text-xs font-semibold text-[#9B1C22] hover:underline"
            >
              Buka Galeri
            </button>
          </div>
          {katGallery.length === 0 ? (
            <p className="text-xs text-[#665B55] leading-relaxed">
              Belum ada foto khusus di galeri {meta.name}. Unggah dokumentasi kegiatan melalui
              halaman Galeri atau langsung buat postingan foto di bawah.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {katGallery.slice(0, 3).map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => onNavigate('galeri')}
                  className="aspect-square rounded-lg overflow-hidden border border-[#E5DDD2] bg-[#F3EFE9]"
                >
                  <MediaImage
                    mediaId={img.mediaId}
                    imageUrl={img.imageUrl}
                    alt={img.title}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Composer scoped to active Kategorial */}
      <PostComposer defaultScope={activeKategorial} lockScope onNavigate={onNavigate} />

      {/* Feed for active Kategorial */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#191413]">
            Kabar &amp; Kegiatan {meta.name}
          </h2>
          <span className="text-xs text-[#665B55] tabular-nums">
            {katPosts.length} kiriman
          </span>
        </div>

        {katPosts.length === 0 ? (
          <div className="bg-white border border-[#E5DDD2] rounded-2xl p-8 text-center">
            <Users className="w-8 h-8 mx-auto text-[#8E827A] mb-2" strokeWidth={1.5} />
            <p className="font-semibold text-sm text-[#191413]">
              Belum ada kiriman di ruang {meta.name}
            </p>
            <p className="text-xs text-[#665B55] mt-1">
              Bagikan foto kegiatan, undangan PA, atau pokok doa {meta.name} menggunakan formulir di
              atas.
            </p>
          </div>
        ) : (
          katPosts.map((post) => <PostCard key={post.id} post={post} />)
        )}
      </div>
    </div>
  );
};
