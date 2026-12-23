import React from 'react';
import { Calendar, BookOpen, Phone, Users, Image as ImageIcon, HeartHandshake } from 'lucide-react';
import { useChurch } from '../context/ChurchContext';
import { HERO_CHURCH_IMG, KATEGORIAL_LIST } from '../lib/seedData';
import { KaroCornerMark, KaroDivider } from '../components/KaroOrnaments';
import { PostComposer } from '../components/PostComposer';
import { PostCard } from '../components/PostCard';
import { KategorialIcon } from '../components/KategorialIcon';
import type { AppPage, KategorialId, ScopeId } from '../types/gbkp';

interface HomePageProps {
  onNavigate: (page: AppPage, kategorial?: KategorialId) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const { settings, posts, schedules, hasRealPosts, isAdmin } = useChurch();
  const [filterScope, setFilterScope] = React.useState<'ALL' | ScopeId>('ALL');

  const visiblePosts =
    filterScope === 'ALL' ? posts : posts.filter((p) => p.kategorial === filterScope);

  const nextSchedule = schedules[0];

  return (
    <div className="space-y-6">
      {/* Hero Banner with GBKP Church Architecture & Karo Corner Ornaments */}
      <section className="relative rounded-2xl overflow-hidden border border-[#E5DDD2] bg-[#191413]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 relative p-6 sm:p-8 flex flex-col justify-between z-10 bg-[#191413]">
            <KaroCornerMark className="w-6 h-6 absolute top-3 left-3 opacity-75" />
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#D4A138]">
                Mejuah-juah · Persekutuan Jemaat
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-2 leading-tight text-balance">
                GBKP Sektor Nazaret
              </h1>
              <p className="mt-3 text-sm sm:text-[15px] text-[#E5DDD2] leading-relaxed max-w-xl">
                {settings.churchSubtitle}. Tempat berbagi warta jemaat, jadwal ibadah, galeri
                kegiatan, persembahan online, dan pelayanan doa bersama lintas 5 kategorial.
              </p>
            </div>

            <div className="mt-6 pt-5 border-t border-white/15 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('jadwal')}
                className="px-4 py-2.5 rounded-lg bg-[#9B1C22] text-white text-sm font-semibold hover:bg-[#7A1419] transition-colors whitespace-nowrap"
              >
                Lihat Jadwal Ibadah
              </button>
              <button
                type="button"
                onClick={() => onNavigate('call')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/25 text-white text-sm font-semibold hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                <Phone className="w-4 h-4 text-[#D4A138]" />
                <span>Call &amp; Doa</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[210px] lg:min-h-full">
            <img
              src={HERO_CHURCH_IMG}
              alt="Bangunan gereja GBKP bernuansa arsitektur Karo di pagi hari"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#191413]/70 via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#191413] lg:via-[#191413]/25 lg:to-transparent" />
          </div>
        </div>
        <div className="karo-uis-stripe" />
      </section>

      {/* Facebook-style Status Posting Box (Prominently placed right under Hero) */}
      <PostComposer defaultScope="UMUM" onNavigate={onNavigate} />

      {/* Daily Verse Band */}
      <section className="bg-white border border-[#E5DDD2] rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <BookOpen className="w-5 h-5 text-[#9B1C22] shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-[#191413] leading-relaxed italic font-display">
              {settings.dailyVerse}
            </p>
            <p className="text-xs font-semibold text-[#B08021] mt-1">{settings.dailyVerseRef}</p>
          </div>
        </div>
        {nextSchedule && (
          <button
            type="button"
            onClick={() => onNavigate('jadwal')}
            className="text-left sm:text-right shrink-0 group"
          >
            <p className="text-xs text-[#665B55]">Ibadah Terdekat</p>
            <p className="text-sm font-semibold text-[#191413] group-hover:text-[#9B1C22] transition-colors">
              {nextSchedule.title}
            </p>
            <p className="text-xs font-mono tabular-nums text-[#9B1C22]">
              {nextSchedule.dateLabel} · {nextSchedule.timeLabel}
            </p>
          </button>
        )}
      </section>

      {/* 5 Kategorial Compact Small Icons Row */}
      <section aria-label="5 Kategorial GBKP" className="bg-white border border-[#E5DDD2] rounded-2xl px-3 py-3.5 sm:px-5">
        <div className="grid grid-cols-5 gap-1.5 sm:gap-3">
          {KATEGORIAL_LIST.map((kat) => (
            <button
              key={kat.id}
              type="button"
              onClick={() => onNavigate('kategorial', kat.id)}
              title={`${kat.name} — ${kat.fullName} (${kat.meetingSchedule})`}
              aria-label={`${kat.name}: ${kat.fullName}`}
              className="group flex flex-col items-center gap-1.5 py-1.5 rounded-xl hover:bg-[#FAF8F5] transition-colors"
            >
              <span
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center border border-[#E5DDD2] transition-transform duration-150 group-hover:scale-105"
                style={{ backgroundColor: kat.softBgHex, color: kat.accentHex }}
              >
                <KategorialIcon id={kat.id} className="w-5 h-5" strokeWidth={1.9} />
              </span>
              <span className="text-[11px] sm:text-xs font-semibold text-[#191413] whitespace-nowrap">
                {kat.name}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Mobile Quick Service Actions */}
      <section className="grid grid-cols-4 gap-2 lg:hidden">
        <button
          type="button"
          onClick={() => onNavigate('jadwal')}
          className="bg-white border border-[#E5DDD2] rounded-xl py-3 px-2 flex flex-col items-center gap-1.5 text-center"
        >
          <Calendar className="w-5 h-5 text-[#9B1C22]" />
          <span className="text-[11px] font-semibold text-[#191413]">Jadwal</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('galeri')}
          className="bg-white border border-[#E5DDD2] rounded-xl py-3 px-2 flex flex-col items-center gap-1.5 text-center"
        >
          <ImageIcon className="w-5 h-5 text-[#B08021]" />
          <span className="text-[11px] font-semibold text-[#191413]">Galeri</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('persembahan')}
          className="bg-white border border-[#E5DDD2] rounded-xl py-3 px-2 flex flex-col items-center gap-1.5 text-center"
        >
          <HeartHandshake className="w-5 h-5 text-[#9B1C22]" />
          <span className="text-[11px] font-semibold text-[#191413]">Persembahan</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('call')}
          className="bg-white border border-[#E5DDD2] rounded-xl py-3 px-2 flex flex-col items-center gap-1.5 text-center"
        >
          <Phone className="w-5 h-5 text-[#191413]" />
          <span className="text-[11px] font-semibold text-[#191413]">Call</span>
        </button>
      </section>

      <KaroDivider className="my-4" />

      {/* Filter Bar */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h2 className="font-display text-lg font-bold text-[#191413]">
          Warta &amp; Kabar Jemaat
        </h2>
        <div className="flex items-center gap-1 p-1 bg-[#EFECE8] rounded-lg overflow-x-auto no-scrollbar max-w-full">
          {(['ALL', 'UMUM', 'KAKR', 'PERMATA', 'Moria', 'Mamre', 'Saitun'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilterScope(s)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                filterScope === s
                  ? 'bg-white text-[#191413] shadow-sm'
                  : 'text-[#665B55] hover:text-[#191413]'
              }`}
            >
              {s === 'ALL' ? 'Semua' : s === 'UMUM' ? 'Umum' : s}
            </button>
          ))}
        </div>
      </div>

      {!hasRealPosts && isAdmin && (
        <div className="bg-[#FAF3E3] border border-[#D4A138]/50 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#4A3B1B]">
          <span>
            Saat ini menampilkan contoh warta awal. Anda dapat mengisi data awal atau mengelola
            konten harian langsung dari Dashboard Admin.
          </span>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="font-semibold text-[#9B1C22] hover:underline whitespace-nowrap shrink-0"
          >
            Buka Dashboard Admin
          </button>
        </div>
      )}

      {/* Posts Feed */}
      <div className="space-y-4">
        {visiblePosts.length === 0 ? (
          <div className="bg-white border border-[#E5DDD2] rounded-2xl p-8 text-center">
            <Users className="w-8 h-8 mx-auto text-[#8E827A] mb-2" strokeWidth={1.5} />
            <p className="font-semibold text-sm text-[#191413]">
              Belum ada kabar untuk filter ini
            </p>
            <p className="text-xs text-[#665B55] mt-1">
              Jadilah yang pertama membagikan kegiatan atau pengumuman di kategorial ini.
            </p>
          </div>
        ) : (
          visiblePosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onSelectKategorial={(k) => {
                if (k !== 'UMUM') onNavigate('kategorial', k);
              }}
            />
          ))
        )}
      </div>
    </div>
  );
};
