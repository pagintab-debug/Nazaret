import React, { useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { fetchMediaUrl } from '../lib/mediaUtils';

interface MediaImageProps {
  mediaId?: string;
  imageUrl?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  onClick?: () => void;
}

export const MediaImage: React.FC<MediaImageProps> = ({
  mediaId,
  imageUrl,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel,
  onClick,
}) => {
  const [src, setSrc] = useState<string | null>(imageUrl || null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let mounted = true;
    setFailed(false);
    if (imageUrl) {
      setSrc(imageUrl);
      return;
    }
    if (mediaId) {
      fetchMediaUrl(mediaId).then((url) => {
        if (mounted) {
          setSrc(url);
          if (!url) setFailed(true);
        }
      });
    } else {
      setSrc(null);
    }
    return () => {
      mounted = false;
    };
  }, [mediaId, imageUrl]);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F3EFE9] text-[#665B55] p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageIcon className="w-7 h-7 opacity-45 mb-1.5" strokeWidth={1.5} />
        {fallbackLabel && <span className="text-xs font-medium">{fallbackLabel}</span>}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      onClick={onClick}
      className={className}
      loading="lazy"
    />
  );
};
