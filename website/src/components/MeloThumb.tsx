import React from 'react';
import { ThumbsUp, ThumbsDown } from 'lucide-react';

interface MeloThumbProps {
  className?: string;
  active?: boolean;
}

export const MeloThumbUp: React.FC<MeloThumbProps> = ({
  className = 'w-4 h-4',
  active = false,
}) => (
  <ThumbsUp
    className={`${className} transition-colors duration-200`}
    strokeWidth={active ? 2 : 1.6}
    style={{
      color: active ? '#7EA6CC' : 'currentColor',
      fill: active ? 'rgba(78, 110, 142, 0.28)' : 'none',
    }}
    aria-hidden="true"
  />
);

export const MeloThumbDown: React.FC<MeloThumbProps> = ({
  className = 'w-4 h-4',
  active = false,
}) => (
  <ThumbsDown
    className={`${className} transition-colors duration-200`}
    strokeWidth={active ? 2 : 1.6}
    style={{
      color: active ? '#C4635B' : 'currentColor',
      fill: active ? 'rgba(158, 79, 73, 0.28)' : 'none',
    }}
    aria-hidden="true"
  />
);
