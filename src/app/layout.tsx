import type { Metadata } from 'next';
import { JetBrains_Mono, Manrope } from 'next/font/google';
import { WelcomeIntro } from '@/components/shared/WelcomeIntro';
import './globals.css';

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-manrope',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'My Repo — 3D Design, Web & App Dev, Dokumen Teknik',
    template: '%s | My Repo',
  },
  description:
    'Satu ruang bersih untuk model 3D GLB & STL interaktif, studi kasus Web & App Dev, serta dokumen PDF & CSV teknik.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${manrope.variable} ${jetbrainsMono.variable} scroll-smooth`}
    >
      <body className="min-h-screen bg-[#0D1117] font-sans text-[#F0F2F5] antialiased selection:bg-[#2F81F7]/30 selection:text-[#F0F2F5]">
        <WelcomeIntro />
        {children}
      </body>
    </html>
  );
}
