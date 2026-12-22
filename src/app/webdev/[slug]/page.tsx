import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { WebDevIde } from '@/components/webdev/WebDevIde';
import {
  getProfile,
  getProjectBySlug,
  getProjectsByCategory,
  getSettings,
} from '@/lib/data';

export const dynamicParams = false;

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const projects = await getProjectsByCategory('webdev');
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
      title: 'WebDev Project Not Found',
    };
  }

  return {
    title: `${project.title} — Web Dev`,
    description: project.summary,
  };
}

export default async function WebDevProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [projects, project, profile, settings] = await Promise.all([
    getProjectsByCategory('webdev'),
    getProjectBySlug(slug),
    getProfile(),
    getSettings(),
  ]);

  if (!project || project.category !== 'webdev') {
    notFound();
  }

  return (
    <WebDevIde
      projects={projects}
      activeProject={project}
      profile={profile}
      settings={settings}
    />
  );
}
