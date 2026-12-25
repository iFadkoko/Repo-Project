import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getProfile, getProjectsByCategory, getSettings } from '@/lib/data';
import { WorkspaceNav } from '@/components/shared/WorkspaceNav';
import { CadWorkspace } from '@/components/cad/CadWorkspace';

export const dynamicParams = false;

export async function generateStaticParams() {
  const cadProjects = await getProjectsByCategory('cad');
  // Static export fails on an empty list, so fall back to a placeholder that 404s.
  if (cadProjects.length === 0) return [{ slug: '__empty' }];
  return cadProjects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cadProjects = await getProjectsByCategory('cad');
  const project = cadProjects.find((p) => p.slug === slug);
  if (!project) return { title: '3D Model Not Found' };
  return {
    title: `${project.title} — 3D CAD Viewer`,
    description: project.summary,
  };
}

export default async function CadDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [cadProjects, profile, settings] = await Promise.all([
    getProjectsByCategory('cad'),
    getProfile(),
    getSettings(),
  ]);

  const exists = cadProjects.some((p) => p.slug === slug);
  if (!exists) notFound();

  return (
    <div className="flex min-h-screen flex-col bg-[#0E0D17] text-[#E5E0EF]">
      <WorkspaceNav active="cad" />
      <main className="flex-1">
        <CadWorkspace
          projects={cadProjects}
          initialSlug={slug}
          settings={settings}
          authorName={profile.name}
        />
      </main>
    </div>
  );
}
