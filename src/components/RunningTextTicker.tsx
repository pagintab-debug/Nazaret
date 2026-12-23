import React, { useState } from 'react';
import { Pause, Play, Megaphone } from 'lucide-react';
import type { TickerItem, TickerSpeed } from '../types/gbkp';

interface RunningTextTickerProps {
  items: TickerItem[];
  speed: TickerSpeed;
}

const SPEED_SECONDS: Record<TickerSpeed, string> = {
  'very-slow': '115s',
  slow: '78s',
  medium: '46s',
};

export const RunningTextTicker: React.FC<RunningTextTickerProps> = ({ items, speed }) => {
  const [paused, setPaused] = useState(false);

  const activeItems = items.filter((item) => item.active);
  if (activeItems.length === 0) return null;

  const duration = SPEED_SECONDS[speed] || '115s';

  const renderStrip = (prefix: string) => (
    <div className="flex items-center shrink-0">
      {activeItems.map((item) => (
        <span
          key={`${prefix}-${item.id}`}
          className="inline-flex items-center gap-3 pr-10 text-xs sm:text-[13px] font-medium tracking-wide text-[#FAF8F5] whitespace-nowrap"
        >
          <span className="text-[#D4A138] font-semibold">{item.tag}:</span>
          <span className="text-[#F3EFE9]">{item.text}</span>
          <span className="text-[#9B1C22] pl-4" aria-hidden="true">
            ◆
          </span>
        </span>
      ))}
    </div>
  );

  return (
    <div
      className={`gbkp-marquee-container relative bg-[#191413] text-white border-b border-[#D4A138]/35 select-none ${
        paused ? 'gbkp-marquee-paused' : ''
      }`}
      role="region"
      aria-label="Warta berjalan GBKP Sektor Nazaret"
    >
      <div className="flex items-center h-9 sm:h-10 max-w-[1600px] mx-auto">
        <div className="shrink-0 h-full px-3 sm:px-4 bg-[#9B1C22] flex items-center gap-2 z-10 border-r border-[#D4A138]/40">
          <Megaphone className="w-3.5 h-3.5 text-[#FAF3E3]" />
          <span className="hidden sm:inline text-xs font-semibold tracking-wide text-white whitespace-nowrap">
            Warta
          </span>
        </div>

        <div className="flex-1 overflow-hidden">
          <div
            className="gbkp-marquee-track"
            style={{ ['--marquee-duration' as string]: duration }}
          >
            {renderStrip('a')}
            {renderStrip('b')}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPaused((prev) => !prev)}
          className="shrink-0 h-full px-3 flex items-center justify-center text-[#D4A138] hover:text-white hover:bg-white/10 transition-colors border-l border-white/10"
          title={paused ? 'Lanjutkan teks berjalan' : 'Jeda teks berjalan'}
          aria-label={paused ? 'Lanjutkan teks berjalan' : 'Jeda teks berjalan'}
        >
          {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
};
