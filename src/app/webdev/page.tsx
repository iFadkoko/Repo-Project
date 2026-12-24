import type { Metadata } from 'next';
import Link from 'next/link';
import { Code2 } from 'lucide-react';
import { WorkspaceNav } from '@/components/shared/WorkspaceNav';
import { Footer } from '@/components/shared/Footer';
import { WebDevGallery } from '@/components/webdev/WebDevGallery';
import { getProfile, getProjectsByCategory, getSettings } from '@/lib/data';

export const metadata: Metadata = {
  title: 'Web & App Dev — My Repo',
  description:
    'Koleksi proyek pengembangan web, arsitektur aplikasi full-stack, dan showcase engineering.',
};

export default async function WebDevPage() {
  const [projects, profile, settings] = await Promise.all([
    getProjectsByCategory('webdev'),
    getProfile(),
    getSettings(),
  ]);

  if (projects.length === 0) {
    return (
      <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-[#0E0D17] text-[#E5E0EF]">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_80%_55%_at_50%_-10%,rgba(109,74,255,0.14),transparent_65%),radial-gradient(ellipse_60%_45%_at_90%_85%,rgba(201,191,255,0.06),transparent_60%)]"
        />
        <WorkspaceNav active="webdev" />
        <main className="relative z-10 flex flex-1 items-center justify-center p-6">
          <div className="max-w-md rounded-[16px] border border-[#484556]/35 bg-[#1C1A24]/75 p-8 text-center backdrop-blur-md">
            <Code2 className="mx-auto mb-3 h-7 w-7 text-[#C9BFFF]" />
            <h1 className="font-display text-[20px] text-[#E5E0EF]">
              Belum ada proyek Web &amp; App Dev
            </h1>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[#C9C4D9]">
              Tambahkan proyek kategori pengembangan website melalui panel lokal /admin untuk
              menampilkannya di sini.
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex items-center rounded-full bg-white px-5 py-2 text-[13px] font-medium text-[#0E0D17] transition-opacity duration-150 hover:opacity-90"
            >
              Kembali ke Overview
            </Link>
          </div>
        </main>
        <Footer profile={profile} settings={settings} />
      </div>
    );
  }

  return (
    <WebDevGallery
      projects={projects}
      profile={profile}
      settings={settings}
    />
  );
}
