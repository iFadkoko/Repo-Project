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
        deepest: '#0F0F10',
        canvas: '#141415',
        surface: '#19191B',
        raised: '#232325',
        inset: '#19191B',
        hairline: 'rgba(237, 237, 237, 0.08)',
        'hairline-strong': 'rgba(237, 237, 237, 0.16)',
        accent: '#C9BFFF',
        ink: {
          primary: '#EDEDED',
          secondary: '#A1A1A6',
          muted: '#85858B',
        },
        stitch: {
          bg: '#141415',
          surface: '#19191B',
          low: '#19191B',
          container: '#232325',
          high: '#232325',
          highest: '#2C2C2F',
          outline: '#85858B',
          'outline-variant': 'rgba(237, 237, 237, 0.16)',
          primary: '#C9BFFF',
          'primary-container': '#232325',
          secondary: '#A1A1A6',
          'secondary-container': '#232325',
          text: '#EDEDED',
          muted: '#A1A1A6',
        },
        cad: {
          bg: '#141415',
          panel: '#19191B',
          surface: '#232325',
          border: 'rgba(237, 237, 237, 0.12)',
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
          bg: '#141415',
          panel: '#19191B',
          surface: '#232325',
          border: 'rgba(237, 237, 237, 0.12)',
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
