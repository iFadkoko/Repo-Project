import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getProjectBySlug, getProjectsByCategory } from '@/lib/data';
import { OfficeWorkspace } from '@/components/office/OfficeWorkspace';
import { getDocumentType } from '@/components/office/officeConfig';

export const dynamicParams = false;

export async function generateStaticParams() {
  const docs = await getProjectsByCategory('admin-docs');
  // Static export fails on an empty list, so fall back to a placeholder that 404s.
  if (docs.length === 0) return [{ slug: '__empty' }];
  return docs.map((doc) => ({ slug: doc.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project || project.category !== 'admin-docs') {
    return { title: 'Dokumen Tidak Ditemukan | My Repo' };
  }
  const docLabel = getDocumentType(project).toUpperCase();
  return {
    title: `${project.title} (${docLabel}) | My Repo`,
    description: project.summary,
  };
}

export default async function AdminDocDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [project, allDocs] = await Promise.all([
    getProjectBySlug(slug),
    getProjectsByCategory('admin-docs'),
  ]);

  if (!project || project.category !== 'admin-docs') {
    notFound();
  }

  return <OfficeWorkspace projects={allDocs} initialSlug={project.slug} />;
}
