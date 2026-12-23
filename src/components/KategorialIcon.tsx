import React from 'react';
import { Sprout, Flame, Flower2, Shield, Heart } from 'lucide-react';
import type { KategorialId } from '../types/gbkp';

interface KategorialIconProps {
  id: KategorialId;
  className?: string;
  strokeWidth?: number;
}

export const KategorialIcon: React.FC<KategorialIconProps> = ({
  id,
  className = 'w-4 h-4',
  strokeWidth = 2,
}) => {
  switch (id) {
    case 'KAKR':
      return <Sprout className={className} strokeWidth={strokeWidth} />;
    case 'PERMATA':
      return <Flame className={className} strokeWidth={strokeWidth} />;
    case 'Moria':
      return <Flower2 className={className} strokeWidth={strokeWidth} />;
    case 'Mamre':
      return <Shield className={className} strokeWidth={strokeWidth} />;
    case 'Saitun':
      return <Heart className={className} strokeWidth={strokeWidth} />;
  }
};
