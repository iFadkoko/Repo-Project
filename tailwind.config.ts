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
          'var(--font-display)',
          'Alata',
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
        canvas: '#0E0D17',
        surface: '#14121C',
        inset: '#1C1A24',
        hairline: '#2B2933',
        'hairline-strong': '#484556',
        accent: '#C9BFFF',
        ink: {
          primary: '#E5E0EF',
          secondary: '#C9C4D9',
          muted: '#938EA2',
        },
        stitch: {
          bg: '#0E0D17',
          surface: '#14121C',
          low: '#1C1A24',
          container: '#201E29',
          high: '#2B2933',
          highest: '#36333E',
          outline: '#938EA2',
          'outline-variant': '#484556',
          primary: '#C9BFFF',
          'primary-container': '#6D4AFF',
          secondary: '#ADA0F9',
          'secondary-container': '#302174',
          text: '#E5E0EF',
          muted: '#C9C4D9',
        },
        cad: {
          bg: '#0E0D17',
          panel: '#14121C',
          surface: '#201E29',
          border: '#484556',
          accent: '#C9BFFF',
          cyan: '#ADA0F9',
          crosshair: '#6D4AFF',
        },
        sw: {
          bg: '#e8edf3',
          panel: '#f4f7fa',
          border: '#c8d2de',
          accent: '#2d64b3',
          dark: '#1d4480',
        },
        ide: {
          bg: '#0E0D17',
          panel: '#14121C',
          surface: '#201E29',
          border: '#484556',
          accent: '#C9BFFF',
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
