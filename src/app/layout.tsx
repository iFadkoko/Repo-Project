import type { Metadata } from 'next';
import { JetBrains_Mono, Manrope } from 'next/font/google';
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
    default: 'My Repo — 3D CAD, Dokumen Teknik & Web Portfolio',
    template: '%s | My Repo',
  },
  description:
    'Satu ruang bersih untuk model 3D STL interaktif, dokumen administrasi Office, proyek pengembangan web, dan galeri render teknik.',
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
        {children}
      </body>
    </html>
  );
}
