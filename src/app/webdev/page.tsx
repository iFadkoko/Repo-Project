import type { Metadata } from 'next';
import Link from 'next/link';
import { Code2 } from 'lucide-react';
import { WorkspaceNav } from '@/components/shared/WorkspaceNav';
import { WebDevIde } from '@/components/webdev/WebDevIde';
import { getProfile, getProjectsByCategory, getSettings } from '@/lib/data';

export const metadata: Metadata = {
  title: 'Web Dev — My Repo',
  description:
    'Web development showcase featuring live previews, system architecture, REST API specifications, and code inspection.',
};

export default async function WebDevPage() {
  const [projects, profile, settings] = await Promise.all([
    getProjectsByCategory('webdev'),
    getProfile(),
    getSettings(),
  ]);

  if (projects.length === 0) {
    return (
      <div className="flex min-h-screen flex-col bg-[#0D1117] text-[#F0F2F5]">
        <WorkspaceNav active="webdev" />
        <main className="flex flex-1 items-center justify-center p-6">
          <div className="max-w-md rounded-[8px] border border-[#21262D] bg-[#14171D] p-8 text-center">
            <Code2 className="mx-auto mb-3 h-7 w-7 text-[#8B949E]" />
            <h1 className="text-[16px] font-semibold text-[#F0F2F5]">Belum ada proyek Web Dev</h1>
            <p className="mt-2 text-[13px] text-[#8B949E]">
              Tambahkan proyek kategori pengembangan website melalui panel lokal /admin untuk
              menampilkannya di sini.
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex items-center rounded-[6px] bg-[#F0F2F5] px-4 py-2 text-[13px] font-medium text-[#0D1117] hover:bg-white"
            >
              Kembali ke Overview
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const activeProject = projects.find((project) => project.featured) ?? projects[0];

  return (
    <WebDevIde
      projects={projects}
      activeProject={activeProject}
      profile={profile}
      settings={settings}
    />
  );
}
