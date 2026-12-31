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
        display: [
          'var(--font-sans)',
          '"Instrument Sans"',
          'system-ui',
          'sans-serif',
        ],
        sans: [
          'var(--font-sans)',
          '"Instrument Sans"',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'sans-serif',
        ],
        mono: [
          'var(--font-mono)',
          '"Red Hat Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'Consolas',
          'monospace',
        ],
      },
      colors: {
        deepest: '#000000',
        canvas: '#000000',
        surface: '#0A0A0A',
        raised: '#161616',
        inset: '#050505',
        hairline: 'rgba(255, 255, 255, 0.10)',
        'hairline-strong': 'rgba(255, 255, 255, 0.20)',
        accent: '#C9BFFF',
        ink: {
          primary: '#EDEDED',
          secondary: '#A1A1A6',
          muted: '#85858B',
        },
        stitch: {
          bg: '#000000',
          surface: '#0A0A0A',
          low: '#0A0A0A',
          container: '#161616',
          high: '#161616',
          highest: '#1F1F1F',
          outline: '#85858B',
          'outline-variant': 'rgba(255, 255, 255, 0.18)',
          primary: '#C9BFFF',
          'primary-container': '#161616',
          secondary: '#A1A1A6',
          'secondary-container': '#161616',
          text: '#EDEDED',
          muted: '#A1A1A6',
        },
        cad: {
          bg: '#000000',
          panel: '#0A0A0A',
          surface: '#161616',
          border: 'rgba(255, 255, 255, 0.12)',
          accent: '#C9BFFF',
          cyan: '#A1A1A6',
          crosshair: '#C9BFFF',
        },
        sw: {
          bg: '#e8edf3',
          panel: '#f4f7fa',
          border: '#c8d2de',
          accent: '#2d64b3',
          dark: '#1d4480',
        },
        ide: {
          bg: '#000000',
          panel: '#0A0A0A',
          surface: '#161616',
          border: 'rgba(255, 255, 255, 0.12)',
          accent: '#C9BFFF',
        },
        office: {
          word: '#185ABD',
          excel: '#107C41',
          ppt: '#C43E1C',
          visio: '#3955A3',
          bg: '#FAFAFA',
          border: 'rgba(23, 23, 23, 0.08)',
        },
      },
      borderRadius: {
        badge: '4px',
        control: '8px',
        card: '12px',
        modal: '16px',
      },
      boxShadow: {
        panel: '0 8px 24px rgba(0, 0, 0, 0.28)',
        fluent: '0 1px 2px rgba(0, 0, 0, 0.05)',
      },
    },
  },
  plugins: [],
};

export default config;
