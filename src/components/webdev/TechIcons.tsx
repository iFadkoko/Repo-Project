'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type TechKey =
  | 'nextjs'
  | 'react'
  | 'typescript'
  | 'javascript'
  | 'tailwind'
  | 'nodejs'
  | 'sqlite'
  | 'threejs'
  | 'python'
  | 'github'
  | 'netlify'
  | 'supabase'
  | 'postgresql'
  | 'docker'
  | 'vercel'
  | 'html5'
  | 'css3'
  | 'yolo'
  | 'rest'
  | 'webgl'
  | 'zustand'
  | 'recharts'
  | 'fallback';

export function resolveTechKey(rawName: string): TechKey {
  const n = rawName.trim().toLowerCase();

  if (n.includes('next')) return 'nextjs';
  if (n.includes('react') && !n.includes('recharts')) return 'react';
  if (n.includes('typescript') || n === 'ts') return 'typescript';
  if (n.includes('javascript') || n === 'js' || n.includes('es6')) return 'javascript';
  if (n.includes('tailwind')) return 'tailwind';
  if (n.includes('sqlite')) return 'sqlite';
  if (n.includes('node')) return 'nodejs';
  if (n.includes('three')) return 'threejs';
  if (n.includes('webgl') || n.includes('glsl')) return 'webgl';
  if (n.includes('python') || n === 'py') return 'python';
  if (n.includes('github')) return 'github';
  if (n.includes('netlify')) return 'netlify';
  if (n.includes('supabase')) return 'supabase';
  if (n.includes('postgres') || n.includes('psql')) return 'postgresql';
  if (n.includes('docker')) return 'docker';
  if (n.includes('vercel')) return 'vercel';
  if (n.includes('html')) return 'html5';
  if (n.includes('css')) return 'css3';
  if (
    n.includes('yolo') ||
    n.includes('ai') ||
    n.includes('pytorch') ||
    n.includes('tensorflow') ||
    n.includes('opencv') ||
    n.includes('vision')
  ) {
    return 'yolo';
  }
  if (n.includes('rest') || n.includes('api') || n.includes('graphql')) return 'rest';
  if (n.includes('zustand')) return 'zustand';
  if (n.includes('recharts') || n.includes('chart')) return 'recharts';

  return 'fallback';
}

interface TechIconProps {
  name: string;
  size?: number;
  className?: string;
}

export function TechIcon({ name, size = 16, className }: TechIconProps) {
  const key = resolveTechKey(name);
  const svgProps = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    xmlns: 'http://www.w3.org/2000/svg',
    className: cn('shrink-0', className),
    'aria-hidden': true as const,
  };

  const icons: Record<TechKey, ReactNode> = {
    nextjs: (
      <svg {...svgProps}>
        <circle cx="12" cy="12" r="10.5" fill="#000000" stroke="#F0F2F5" strokeWidth="1.2" />
        <path
          d="M8.5 16.5V7.75L17.4 19.15"
          stroke="#FFFFFF"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M15.5 7.75V13.2"
          stroke="#FFFFFF"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </svg>
    ),
    react: (
      <svg {...svgProps}>
        <circle cx="12" cy="12" r="2.05" fill="#61DAFB" />
        <g stroke="#61DAFB" strokeWidth="1.35" fill="none">
          <ellipse cx="12" cy="12" rx="10" ry="4.2" />
          <ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(60 12 12)" />
          <ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(120 12 12)" />
        </g>
      </svg>
    ),
    typescript: (
      <svg {...svgProps}>
        <rect x="2" y="2" width="20" height="20" rx="3" fill="#3178C6" />
        <path
          d="M6.2 11.4H12.2V12.95H10.05V18.4H8.35V12.95H6.2V11.4Z"
          fill="#FFFFFF"
        />
        <path
          d="M13.3 17.75C13.95 18.18 14.82 18.45 15.72 18.45C17.55 18.45 18.68 17.52 18.68 16.12C18.68 14.95 17.95 14.32 16.45 13.88L15.78 13.68C15.12 13.48 14.84 13.25 14.84 12.82C14.84 12.35 15.26 12.02 15.95 12.02C16.62 12.02 17.18 12.22 17.68 12.56L18.32 11.3C17.72 10.9 16.86 10.65 15.92 10.65C14.2 10.65 13.12 11.58 13.12 12.94C13.12 14.08 13.82 14.74 15.26 15.16L15.94 15.36C16.65 15.56 16.95 15.82 16.95 16.26C16.95 16.76 16.48 17.08 15.72 17.08C14.92 17.08 14.22 16.82 13.68 16.42L13.3 17.75Z"
          fill="#FFFFFF"
        />
      </svg>
    ),
    javascript: (
      <svg {...svgProps}>
        <rect x="2" y="2" width="20" height="20" rx="3" fill="#F7DF1E" />
        <path
          d="M11.75 11.2H13.45V16.18C13.45 17.85 12.55 18.62 11.02 18.62C10.05 18.62 9.35 18.25 8.85 17.65L9.95 16.58C10.22 16.95 10.55 17.18 10.98 17.18C11.48 17.18 11.75 16.85 11.75 16.12V11.2Z"
          fill="#0D1117"
        />
        <path
          d="M14.62 17.55C15.15 18.18 16.02 18.62 17.12 18.62C18.68 18.62 19.68 17.8 19.68 16.52C19.68 15.42 19.02 14.84 17.62 14.42L17.05 14.24C16.45 14.05 16.2 13.86 16.2 13.48C16.2 13.1 16.52 12.82 17.05 12.82C17.58 12.82 18.02 13.02 18.38 13.42L19.42 12.42C18.85 11.78 18.02 11.42 17.05 11.42C15.62 11.42 14.58 12.26 14.58 13.52C14.58 14.62 15.22 15.22 16.52 15.62L17.08 15.8C17.72 16 18 16.2 18 16.6C18 17.02 17.62 17.28 17.05 17.28C16.38 17.28 15.85 16.95 15.45 16.45L14.62 17.55Z"
          fill="#0D1117"
        />
      </svg>
    ),
    tailwind: (
      <svg {...svgProps}>
        <path
          d="M12 6C8.8 6 6.8 7.6 6 10.8C7.2 9.2 8.6 8.6 10.2 9C11.113 9.228 11.765 9.89 12.487 10.623C13.663 11.817 15.025 13.2 18 13.2C21.2 13.2 23.2 11.6 24 8.4C22.8 10 21.4 10.6 19.8 10.2C18.887 9.972 18.235 9.31 17.513 8.577C16.337 7.383 14.975 6 12 6ZM6 13.2C2.8 13.2 0.8 14.8 0 18C1.2 16.4 2.6 15.8 4.2 16.2C5.113 16.428 5.765 17.09 6.487 17.823C7.663 19.017 9.025 20.4 12 20.4C15.2 20.4 17.2 18.8 18 15.6C16.8 17.2 15.4 17.8 13.8 17.4C12.887 17.172 12.235 16.51 11.513 15.777C10.337 14.583 8.975 13.2 6 13.2Z"
          fill="#06B6D4"
        />
      </svg>
    ),
    nodejs: (
      <svg {...svgProps}>
        <path
          d="M12 2L20.66 7V17L12 22L3.34 17V7L12 2Z"
          fill="#5FA04E"
          fillOpacity="0.16"
          stroke="#5FA04E"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M9.5 14.6V9.4L14.5 14.6V9.4"
          stroke="#5FA04E"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
    sqlite: (
      <svg {...svgProps}>
        <ellipse cx="12" cy="6.2" rx="7.5" ry="3.2" fill="#38BDF8" fillOpacity="0.2" stroke="#38BDF8" strokeWidth="1.5" />
        <path
          d="M4.5 6.2V17.8C4.5 19.57 7.86 21 12 21C16.14 21 19.5 19.57 19.5 17.8V6.2"
          stroke="#38BDF8"
          strokeWidth="1.5"
        />
        <path
          d="M4.5 12C4.5 13.77 7.86 15.2 12 15.2C16.14 15.2 19.5 13.77 19.5 12"
          stroke="#38BDF8"
          strokeWidth="1.5"
        />
      </svg>
    ),
    threejs: (
      <svg {...svgProps}>
        <path
          d="M4.5 4.2L19.8 8.6L8.7 19.8L4.5 4.2Z"
          stroke="#F0F2F5"
          strokeWidth="1.45"
          strokeLinejoin="round"
        />
        <path
          d="M12.15 6.4L14.25 14.2L6.6 12L12.15 6.4Z"
          stroke="#F0F2F5"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M9.38 9.2L10.43 13.1L6.6 12"
          stroke="#F0F2F5"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
      </svg>
    ),
    python: (
      <svg {...svgProps}>
        <path
          d="M11.9 2.5C7.8 2.5 8.1 4.25 8.1 4.25L8.11 6.1H12.05V6.68H6.55C6.55 6.68 3.9 6.38 3.9 10.5C3.9 14.62 6.2 14.48 6.2 14.48H7.58V12.55C7.58 12.55 7.5 10.25 9.85 10.25H13.75C13.75 10.25 15.95 10.29 15.95 8.12V4.55C15.95 4.55 16.28 2.5 11.9 2.5ZM9.72 3.7C10.12 3.7 10.44 4.02 10.44 4.42C10.44 4.82 10.12 5.14 9.72 5.14C9.32 5.14 9 4.82 9 4.42C9 4.02 9.32 3.7 9.72 3.7Z"
          fill="#3776AB"
        />
        <path
          d="M12.1 21.5C16.2 21.5 15.9 19.75 15.9 19.75L15.89 17.9H11.95V17.32H17.45C17.45 17.32 20.1 17.62 20.1 13.5C20.1 9.38 17.8 9.52 17.8 9.52H16.42V11.45C16.42 11.45 16.5 13.75 14.15 13.75H10.25C10.25 13.75 8.05 13.71 8.05 15.88V19.45C8.05 19.45 7.72 21.5 12.1 21.5ZM14.28 20.3C13.88 20.3 13.56 19.98 13.56 19.58C13.56 19.18 13.88 18.86 14.28 18.86C14.68 18.86 15 19.18 15 19.58C15 19.98 14.68 20.3 14.28 20.3Z"
          fill="#FFD43B"
        />
      </svg>
    ),
    github: (
      <svg {...svgProps}>
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12 2C6.477 2 2 6.484 2 12.017C2 16.443 4.865 20.197 8.839 21.522C9.339 21.614 9.521 21.304 9.521 21.038C9.521 20.8 9.513 20.168 9.508 19.331C6.726 19.936 6.139 17.988 6.139 17.988C5.684 16.83 5.029 16.522 5.029 16.522C4.121 15.9 5.098 15.913 5.098 15.913C6.101 15.984 6.629 16.945 6.629 16.945C7.521 18.476 8.97 18.034 9.54 17.778C9.631 17.131 9.889 16.689 10.175 16.439C7.955 16.186 5.62 15.327 5.62 11.491C5.62 10.398 6.01 9.505 6.649 8.805C6.546 8.552 6.203 7.533 6.747 6.154C6.747 6.154 7.586 5.885 9.497 7.181C10.295 6.959 11.15 6.848 12 6.844C12.85 6.848 13.705 6.959 14.505 7.181C16.414 5.885 17.251 6.154 17.251 6.154C17.797 7.533 17.454 8.552 17.351 8.805C17.991 9.505 18.378 10.398 18.378 11.491C18.378 15.337 16.04 16.183 13.813 16.431C14.172 16.741 14.492 17.354 14.492 18.291C14.492 19.634 14.48 20.717 14.48 21.038C14.48 21.307 14.66 21.619 15.168 21.521C19.138 20.193 22 16.442 22 12.017C22 6.484 17.522 2 12 2Z"
          fill="#F0F2F5"
        />
      </svg>
    ),
    netlify: (
      <svg {...svgProps}>
        <path
          d="M12 2L22 12L12 22L2 12L12 2Z"
          fill="#00C7B7"
          fillOpacity="0.16"
          stroke="#00C7B7"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M8.5 14.5V9.5L15.5 14.5V9.5"
          stroke="#00C7B7"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
    supabase: (
      <svg {...svgProps}>
        <path
          d="M13.3 21.2C12.74 21.9 11.6 21.52 11.58 20.62L11.38 13.2H19.6C20.52 13.2 21.02 14.28 20.43 14.98L13.3 21.2Z"
          fill="#3ECF8E"
        />
        <path
          d="M10.7 2.8C11.26 2.1 12.4 2.48 12.42 3.38L12.62 10.8H4.4C3.48 10.8 2.98 9.72 3.57 9.02L10.7 2.8Z"
          fill="#3ECF8E"
          fillOpacity="0.82"
        />
      </svg>
    ),
    postgresql: (
      <svg {...svgProps}>
        <path
          d="M16.5 4.2C14.8 3.2 12.8 3.4 11.7 4.4C10.5 3.5 8.5 3.5 7 4.6C4.7 6.3 4.4 9.7 5.6 12.7C6.4 14.7 7.8 16.5 9.8 16.5C10.6 16.5 11.2 16.2 11.8 15.8V19.2C11.8 20.3 12.7 21 13.8 21C14.9 21 15.6 20.2 15.6 19.1V15.5C17.8 14.8 19.4 12.5 19.4 9.6C19.4 7.2 18.3 5.2 16.5 4.2Z"
          stroke="#4169E1"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="#4169E1"
          fillOpacity="0.16"
        />
        <circle cx="14.2" cy="8.8" r="1" fill="#4169E1" />
      </svg>
    ),
    docker: (
      <svg {...svgProps}>
        <path
          d="M3.2 13.6C3.2 16.8 5.9 19.2 10.2 19.2C15.1 19.2 18.6 16.6 19.6 12.8C20.5 12.8 21.4 12.3 21.8 11.5C21.1 11.1 20.3 11 19.6 11.2C19.5 10.3 19 9.5 18.3 9C17.7 9.7 17.5 10.7 17.8 11.6C17.3 12.2 16.4 12.5 15.4 12.5H3.3C3.23 12.86 3.2 13.23 3.2 13.6Z"
          fill="#2496ED"
        />
        <rect x="5.4" y="9.4" width="2.2" height="2.2" rx="0.3" fill="#2496ED" />
        <rect x="8.1" y="9.4" width="2.2" height="2.2" rx="0.3" fill="#2496ED" />
        <rect x="10.8" y="9.4" width="2.2" height="2.2" rx="0.3" fill="#2496ED" />
        <rect x="13.5" y="9.4" width="2.2" height="2.2" rx="0.3" fill="#2496ED" />
        <rect x="8.1" y="6.7" width="2.2" height="2.2" rx="0.3" fill="#2496ED" />
        <rect x="10.8" y="6.7" width="2.2" height="2.2" rx="0.3" fill="#2496ED" />
        <rect x="10.8" y="4" width="2.2" height="2.2" rx="0.3" fill="#2496ED" />
      </svg>
    ),
    vercel: (
      <svg {...svgProps}>
        <path d="M12 3.5L21.5 20H2.5L12 3.5Z" fill="#F0F2F5" />
      </svg>
    ),
    html5: (
      <svg {...svgProps}>
        <path d="M4 3L5.5 19L12 21L18.5 19L20 3H4Z" fill="#E34F26" />
        <path
          d="M16.2 7.5H9.6L9.85 10.3H15.95L15.45 15.8L12 16.8L8.55 15.8L8.32 13.2H10.22L10.35 14.5L12 14.95L13.65 14.5L13.85 12.1H8.1L7.6 6H16.4L16.2 7.5Z"
          fill="#FFFFFF"
        />
      </svg>
    ),
    css3: (
      <svg {...svgProps}>
        <path d="M4 3L5.5 19L12 21L18.5 19L20 3H4Z" fill="#1572B6" />
        <path
          d="M16.4 6H7.6L7.8 7.8H14.2L13.95 10.3H8.1L8.28 12.1H13.78L13.55 14.6L12 15.05L10.45 14.6L10.35 13.4H8.45L8.65 16L12 17L15.35 16L16.4 6Z"
          fill="#FFFFFF"
        />
      </svg>
    ),
    yolo: (
      <svg {...svgProps}>
        <path
          d="M4 8V5.5C4 4.67 4.67 4 5.5 4H8M16 4H18.5C19.33 4 20 4.67 20 5.5V8M20 16V18.5C20 19.33 19.33 20 18.5 20H16M8 20H5.5C4.67 20 4 19.33 4 18.5V16"
          stroke="#A855F7"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <circle cx="12" cy="12" r="3.2" stroke="#38BDF8" strokeWidth="1.6" />
        <circle cx="12" cy="12" r="1.1" fill="#A855F7" />
      </svg>
    ),
    rest: (
      <svg {...svgProps}>
        <path
          d="M7.5 6C5.8 6 5.5 7 5.5 8.5V10C5.5 11 4.8 11.8 3.8 12C4.8 12.2 5.5 13 5.5 14V15.5C5.5 17 5.8 18 7.5 18"
          stroke="#2F81F7"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M16.5 6C18.2 6 18.5 7 18.5 8.5V10C18.5 11 19.2 11.8 20.2 12C19.2 12.2 18.5 13 18.5 14V15.5C18.5 17 18.2 18 16.5 18"
          stroke="#2F81F7"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M9.5 10H14.5M12.8 8.3L14.5 10L12.8 11.7M14.5 14H9.5M11.2 12.3L9.5 14L11.2 15.7"
          stroke="#79C0FF"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
    webgl: (
      <svg {...svgProps}>
        <path
          d="M12 3L20 7.5V16.5L12 21L4 16.5V7.5L12 3Z"
          stroke="#F97316"
          strokeWidth="1.5"
          strokeLinejoin="round"
          fill="#F97316"
          fillOpacity="0.14"
        />
        <path d="M12 12V21M12 12L20 7.5M12 12L4 7.5" stroke="#F97316" strokeWidth="1.4" />
      </svg>
    ),
    zustand: (
      <svg {...svgProps}>
        <circle cx="8" cy="7.5" r="2.2" fill="#D29922" />
        <circle cx="16" cy="7.5" r="2.2" fill="#D29922" />
        <ellipse cx="12" cy="13.2" rx="6.2" ry="5.5" fill="#D29922" fillOpacity="0.22" stroke="#D29922" strokeWidth="1.5" />
        <circle cx="9.8" cy="12" r="0.9" fill="#F0F2F5" />
        <circle cx="14.2" cy="12" r="0.9" fill="#F0F2F5" />
        <ellipse cx="12" cy="14.3" rx="1.6" ry="1.1" fill="#D29922" />
      </svg>
    ),
    recharts: (
      <svg {...svgProps}>
        <path d="M4 19.5H20" stroke="#8B949E" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="6" y="12.5" width="3" height="7" rx="0.8" fill="#2F81F7" />
        <rect x="10.5" y="8.5" width="3" height="11" rx="0.8" fill="#3FB950" />
        <rect x="15" y="5" width="3" height="14.5" rx="0.8" fill="#38BDF8" />
      </svg>
    ),
    fallback: (
      <svg {...svgProps}>
        <rect
          x="3"
          y="4.5"
          width="18"
          height="15"
          rx="2.5"
          stroke="#8B949E"
          strokeWidth="1.5"
          fill="#161B22"
        />
        <path
          d="M8.5 9.5L6.2 12L8.5 14.5M15.5 9.5L17.8 12L15.5 14.5M13 8.5L11 15.5"
          stroke="#8B949E"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  };

  return icons[key];
}

interface TechBadgeProps {
  name: string;
  size?: 'sm' | 'md';
  className?: string;
}

export function TechBadge({ name, size = 'sm', className }: TechBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-[6px] border border-[#21262D] bg-[#0D1117] font-mono text-[#C9D1D9]',
        size === 'sm' ? 'gap-1.5 px-2 py-1 text-[11px]' : 'gap-2 px-3 py-1.5 text-[12px]',
        className
      )}
    >
      <TechIcon name={name} size={size === 'sm' ? 14 : 16} />
      <span className="leading-none">{name}</span>
    </span>
  );
}
