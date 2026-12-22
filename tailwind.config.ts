import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'var(--font-manrope)',
          'Manrope',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'sans-serif',
        ],
        mono: [
          'var(--font-jetbrains-mono)',
          '"JetBrains Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'Consolas',
          'monospace',
        ],
      },
      colors: {
        canvas: '#0D1117',
        surface: '#14171D',
        inset: '#161B22',
        hairline: '#21262D',
        'hairline-strong': '#30363D',
        accent: '#2F81F7',
        ink: {
          primary: '#F0F2F5',
          secondary: '#8B949E',
          muted: '#6E7681',
        },
        cad: {
          bg: '#0D1117',
          panel: '#14171D',
          surface: '#161B22',
          border: '#21262D',
          accent: '#2F81F7',
          cyan: '#58A6FF',
          crosshair: '#2F81F7',
        },
        sw: {
          bg: '#e8edf3',
          panel: '#f4f7fa',
          border: '#c8d2de',
          accent: '#2d64b3',
          dark: '#1d4480',
        },
        ide: {
          bg: '#0D1117',
          panel: '#14171D',
          surface: '#161B22',
          border: '#21262D',
          accent: '#2F81F7',
        },
        office: {
          word: '#185ABD',
          excel: '#107C41',
          ppt: '#C43E1C',
          visio: '#3955A3',
          bg: '#F8F9FA',
          border: '#E5E7EB',
        },
      },
      borderRadius: {
        badge: '4px',
        control: '6px',
        card: '8px',
      },
      boxShadow: {
        panel: '0 8px 24px rgba(0, 0, 0, 0.28)',
        fluent: '0 1px 3px rgba(0, 0, 0, 0.06), 0 0 1px rgba(0, 0, 0, 0.08)',
      },
    },
  },
  plugins: [],
};

export default config;
