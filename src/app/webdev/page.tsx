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
      <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-[#000000] text-[#EDEDED]">
        <WorkspaceNav active="webdev" />
        <main className="relative z-10 flex flex-1 items-center justify-center p-6">
          <div className="max-w-md rounded-[16px] border border-[rgba(255,255,255,0.10)] bg-[#0A0A0A] p-8 text-center">
            <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-[8px] border border-[rgba(255,255,255,0.10)] bg-[#161616] text-[#A1A1A6]">
              <Code2 className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <h1 className="font-sans text-[20px] font-medium leading-[28px] text-[#EDEDED]">
              Belum ada proyek Web &amp; App Dev
            </h1>
            <p className="mt-2 text-[14px] leading-[20px] text-[#A1A1A6]">
              Tambahkan proyek kategori pengembangan website melalui panel lokal /admin untuk
              menampilkannya di sini.
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex h-10 items-center justify-center rounded-[8px] bg-[#EDEDED] px-4 text-[14px] font-medium text-[#000000] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#DCDCE0] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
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
