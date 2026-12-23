import React from 'react';

export const GbkpEmblem: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <img
    src="/assets/aistudio/images_1da07607.png"
    alt="Logo GBKP"
    className={`${className} rounded-full object-contain bg-white`}
  />
);

export const KaroDivider: React.FC<{ className?: string }> = ({ className = 'my-6' }) => (
  <div className={`flex items-center gap-3 ${className}`} aria-hidden="true">
    <div className="h-px flex-1 bg-[#E5DDD2]" />
    <svg width="44" height="14" viewBox="0 0 44 14" fill="none" className="shrink-0">
      <polygon points="22,1 28,7 22,13 16,7" stroke="#9B1C22" strokeWidth="1.2" fill="#FAF3E3" />
      <polygon points="22,4 25,7 22,10 19,7" fill="#9B1C22" />
      <polygon points="7,4 10,7 7,10 4,7" fill="#191413" />
      <polygon points="37,4 40,7 37,10 34,7" fill="#191413" />
      <line x1="10" y1="7" x2="16" y2="7" stroke="#B08021" strokeWidth="1" />
      <line x1="28" y1="7" x2="34" y2="7" stroke="#B08021" strokeWidth="1" />
    </svg>
    <div className="h-px flex-1 bg-[#E5DDD2]" />
  </div>
);

export const KaroPatternBand: React.FC<{ className?: string; dark?: boolean }> = ({
  className = '',
  dark = false,
}) => {
  const strokeMain = dark ? '#D4A138' : '#9B1C22';
  const strokeSub = dark ? '#FFFFFF' : '#191413';
  return (
    <div className={`w-full overflow-hidden h-5 flex items-center ${className}`} aria-hidden="true">
      <svg className="w-full h-5" preserveAspectRatio="xMidYMid slice" viewBox="0 0 480 20">
        <defs>
          <pattern id={dark ? 'karoBandDark' : 'karoBandLight'} width="40" height="20" patternUnits="userSpaceOnUse">
            <line x1="0" y1="2" x2="40" y2="2" stroke={strokeSub} strokeOpacity={dark ? 0.2 : 0.14} strokeWidth="1" />
            <line x1="0" y1="18" x2="40" y2="18" stroke={strokeSub} strokeOpacity={dark ? 0.2 : 0.14} strokeWidth="1" />
            <polygon points="20,4 28,10 20,16 12,10" fill="none" stroke={strokeMain} strokeOpacity={dark ? 0.55 : 0.35} strokeWidth="1.2" />
            <polygon points="20,7.5 23.5,10 20,12.5 16.5,10" fill={strokeMain} fillOpacity={dark ? 0.65 : 0.4} />
            <polygon points="0,10 4,7 4,13" fill={strokeSub} fillOpacity={dark ? 0.28 : 0.22} />
            <polygon points="40,10 36,7 36,13" fill={strokeSub} fillOpacity={dark ? 0.28 : 0.22} />
          </pattern>
        </defs>
        <rect width="480" height="20" fill={`url(#${dark ? 'karoBandDark' : 'karoBandLight'})`} />
      </svg>
    </div>
  );
};

export const KaroCornerMark: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M2 22V4L4 2H22" stroke="#D4A138" strokeWidth="1.5" strokeOpacity="0.8" />
    <path d="M6 18V6H18" stroke="#9B1C22" strokeWidth="1" strokeOpacity="0.6" />
    <polygon points="6,6 9,6 6,9" fill="#D4A138" />
  </svg>
);
