import type { Metadata } from 'next';
import { getProfile, getProjectsByCategory, getSettings } from '@/lib/data';
import { WorkspaceNav } from '@/components/shared/WorkspaceNav';
import { CadWorkspace } from '@/components/cad/CadWorkspace';

export const metadata: Metadata = {
  title: '3D Design & STL Viewer — My Repo',
  description:
    'Interactive SolidCraft 3D STL viewer and engineering CAD showcase with real-time WebGL orbit inspection, shaded/wireframe toggle, and technical specifications.',
};

export default async function CadPage() {
  const [cadProjects, profile, settings] = await Promise.all([
    getProjectsByCategory('cad'),
    getProfile(),
    getSettings(),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-[#0E0D17] text-[#E5E0EF]">
      <WorkspaceNav active="cad" />
      <main className="flex-1">
        <CadWorkspace
          projects={cadProjects}
          settings={settings}
          authorName={profile.name}
        />
      </main>
    </div>
  );
}
