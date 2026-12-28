import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { WebDevDetail } from '@/components/webdev/WebDevDetail';
import {
  getProfile,
  getProjectBySlug,
  getProjectsByCategory,
  getSettings,
} from '@/lib/data';

export const dynamicParams = false;

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const projects = await getProjectsByCategory('webdev');
  // Static export fails on an empty list, so fall back to a placeholder that 404s.
  if (projects.length === 0) return [{ slug: '__empty' }];
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);

  if (!project || project.category !== 'webdev') {
    return {
      title: 'Proyek Tidak Ditemukan — Web & App Dev',
    };
  }

  return {
    title: `${project.title} — Web & App Dev`,
    description: project.summary,
  };
}

export default async function WebDevProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [project, profile, settings] = await Promise.all([
    getProjectBySlug(slug),
    getProfile(),
    getSettings(),
  ]);

  if (!project || project.category !== 'webdev') {
    notFound();
  }

  return (
    <WebDevDetail
      project={project}
      profile={profile}
      settings={settings}
    />
  );
}
