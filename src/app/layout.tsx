import type { Metadata, Viewport } from 'next';
import { Instrument_Sans, Red_Hat_Mono } from 'next/font/google';
import { WelcomeIntro } from '@/components/shared/WelcomeIntro';
import './globals.css';

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
  display: 'swap',
});

const redHatMono = Red_Hat_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#000000',
};

export const metadata: Metadata = {
  title: {
    default: 'My Repo — 3D Design, Web & App Dev, Dokumen Teknik',
    template: '%s | My Repo',
  },
  description:
    'Satu ruang bersih untuk model 3D GLB & STL interaktif, studi kasus Web & App Dev, serta dokumen PDF & CSV teknik.',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    title: 'iFad-DeV / My Repo',
    description:
      'Model 3D GLB & STL interaktif, studi kasus Web & App Dev, serta dokumen PDF & CSV teknik.',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'iFad-DeV / My Repo',
    description:
      'Model 3D GLB & STL interaktif, studi kasus Web & App Dev, serta dokumen PDF & CSV teknik.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      data-scroll-behavior="smooth"
      className={`${instrumentSans.variable} ${redHatMono.variable} scroll-smooth`}
    >
      <body className="min-h-screen bg-[#000000] font-sans text-[#EDEDED] antialiased selection:bg-[#C9BFFF]/25 selection:text-[#EDEDED]">
        <WelcomeIntro />
        {children}
      </body>
    </html>
  );
}
