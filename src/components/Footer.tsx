import React from 'react';
import { GbkpEmblem, KaroPatternBand } from './KaroOrnaments';
import { KATEGORIAL_LIST } from '../lib/seedData';
import type { AppPage, KategorialId } from '../types/gbkp';

interface FooterProps {
  onNavigate: (page: AppPage, kategorial?: KategorialId) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => (
  <footer className="mt-12 bg-[#191413] text-[#F3EFE9] pb-20 lg:pb-0">
    <div className="karo-uis-stripe" />
    <KaroPatternBand dark className="opacity-70" />
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-white/10">
        <div>
          <div className="flex items-center gap-3">
            <GbkpEmblem className="w-10 h-10 shrink-0" />
            <div>
              <p className="font-display text-lg font-bold text-white leading-tight">
                GBKP Sektor Nazaret
              </p>
              <p className="text-xs text-[#C7BDB4] mt-0.5">
                Gereja Batak Karo Protestan
              </p>
            </div>
          </div>
          <p className="mt-4 text-sm text-[#C7BDB4] leading-relaxed max-w-sm">
            Mejuah-juah. Wadah persekutuan, warta jemaat, jadwal ibadah, dan pelayanan kasih seluruh
            keluarga besar Sektor Nazaret.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-[#D4A138] mb-3">5 Kategorial GBKP</h3>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-[#E5DDD2]">
            {KATEGORIAL_LIST.map((kat) => (
              <li key={kat.id}>
                <button
                  type="button"
                  onClick={() => onNavigate('kategorial', kat.id)}
                  className="hover:text-[#D4A138] transition-colors text-left"
                >
                  {kat.name}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-[#D4A138] mb-3">Layanan Jemaat</h3>
          <ul className="space-y-2 text-sm text-[#E5DDD2]">
            <li>
              <button type="button" onClick={() => onNavigate('jadwal')} className="hover:text-[#D4A138] transition-colors">
                Jadwal Ibadah &amp; PJJ
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('galeri')} className="hover:text-[#D4A138] transition-colors">
                Galeri Kegiatan
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('persembahan')} className="hover:text-[#D4A138] transition-colors">
                Persembahan Online
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('call')} className="hover:text-[#D4A138] transition-colors">
                Call &amp; Layanan Pastoral
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('daftar')} className="hover:text-[#D4A138] transition-colors">
                Pendaftaran Jemaat Baru
              </button>
            </li>
          </ul>
        </div>
      </div>

      <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#C7BDB4]">
        <span>© {new Date().getFullYear()} GBKP Sektor Nazaret</span>
        <span className="gbkp-footer-blink font-semibold text-[#D4A138] text-sm tracking-wide">
          Create by: PaGinta &amp; Co
        </span>
      </div>
    </div>
  </footer>
);
