import React from 'react';
import type { ThemeMode } from '../state/store';

interface SvgDefsProps {
  theme: ThemeMode;
}

export const SvgDefs: React.FC<SvgDefsProps> = ({ theme }) => {
  const isDark = theme === 'dark';

  return (
    <defs>
      {/* Theme-reactive 2-tone isometric block gradients */}
      <linearGradient id="g-purple-top" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor={isDark ? '#8b75e6' : '#a896f2'} />
        <stop offset="100%" stopColor={isDark ? '#654ec2' : '#856ee0'} />
      </linearGradient>
      <linearGradient id="g-purple-side" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={isDark ? '#543fa8' : '#735bc9'} />
        <stop offset="100%" stopColor={isDark ? '#3a2b78' : '#5742a3'} />
      </linearGradient>

      <linearGradient id="g-green-top" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor={isDark ? '#6bd678' : '#8ce296'} />
        <stop offset="100%" stopColor={isDark ? '#3e9f4d' : '#5bbd68'} />
      </linearGradient>
      <linearGradient id="g-green-side" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={isDark ? '#2f7f3c' : '#4aa157'} />
        <stop offset="100%" stopColor={isDark ? '#1e5828' : '#357b40'} />
      </linearGradient>

      <linearGradient id="g-blue-top" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor={isDark ? '#5eaee8' : '#85c4f2'} />
        <stop offset="100%" stopColor={isDark ? '#2f80c4' : '#509dde'} />
      </linearGradient>
      <linearGradient id="g-blue-side" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={isDark ? '#2567a1' : '#3c86c4'} />
        <stop offset="100%" stopColor={isDark ? '#194975' : '#2a6496'} />
      </linearGradient>

      <linearGradient id="g-orange-top" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor={isDark ? '#f2a45e' : '#f7ba81'} />
        <stop offset="100%" stopColor={isDark ? '#d97b38' : '#e49253'} />
      </linearGradient>
      <linearGradient id="g-orange-side" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={isDark ? '#b56028' : '#cc7a3f'} />
        <stop offset="100%" stopColor={isDark ? '#824219' : '#9c5a2b'} />
      </linearGradient>

      <linearGradient id="g-red-top" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor={isDark ? '#ef6e66' : '#f58c85'} />
        <stop offset="100%" stopColor={isDark ? '#c9433b' : '#df5b53'} />
      </linearGradient>
      <linearGradient id="g-red-side" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={isDark ? '#9e302a' : '#bf4740'} />
        <stop offset="100%" stopColor={isDark ? '#6f1f1b' : '#94302a'} />
      </linearGradient>

      <linearGradient id="g-slab-top" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor={isDark ? '#2d313c' : '#ebe2d4'} />
        <stop offset="100%" stopColor={isDark ? '#21242d' : '#ded3c3'} />
      </linearGradient>
      <linearGradient id="g-slab-side" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={isDark ? '#1a1c24' : '#cfc3b2'} />
        <stop offset="100%" stopColor={isDark ? '#12141a' : '#bab09e'} />
      </linearGradient>

      {/* Cylinder horizontal specular sheen */}
      <linearGradient id="cyl-sheen" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#000" stopOpacity="0.18" />
        <stop offset="28%" stopColor="#fff" stopOpacity="0.18" />
        <stop offset="65%" stopColor="#fff" stopOpacity="0" />
        <stop offset="100%" stopColor="#000" stopOpacity="0.22" />
      </linearGradient>

      {/* Isometric 2:1 diamond grid pattern (28x14) */}
      <pattern id="iso-grid" width="28" height="14" patternUnits="userSpaceOnUse">
        <path
          d="M0 7 L14 0 L28 7 L14 14 Z"
          fill="none"
          stroke={isDark ? '#a8916f' : '#998262'}
          strokeOpacity={isDark ? 0.2 : 0.24}
          strokeWidth="0.7"
        />
      </pattern>

      <radialGradient id="grid-fade" cx="50%" cy="50%" r="54%" gradientTransform="translate(0.5 0.5) scale(1 0.6) translate(-0.5 -0.5)">
        <stop offset="0%" stopColor="#fff" stopOpacity="1" />
        <stop offset="68%" stopColor="#fff" stopOpacity="0.65" />
        <stop offset="100%" stopColor="#fff" stopOpacity="0" />
      </radialGradient>

      <mask id="grid-mask">
        <rect x="-5000" y="-5000" width="10000" height="10000" fill="url(#grid-fade)" />
      </mask>

      {/* Gaussian blurs matching designed-to-scale */}
      <filter id="blur-sm" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="2.2" />
      </filter>
      <filter id="blur-md" x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation="4.5" />
      </filter>
      <filter id="blur-lg" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="7.5" />
      </filter>

      {/* Packet semantic colors */}
      <filter id="pkt-glow" x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation="2.5" result="b" />
        <feMerge>
          <feMergeNode in="b" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
  );
};
