import type { Metadata } from 'next';
import { getProjectsByCategory } from '@/lib/data';
import { OfficeWorkspace } from '@/components/office/OfficeWorkspace';

export const metadata: Metadata = {
  title: 'Dokumen PDF & CSV | My Repo',
  description:
    'Viewer dokumen PDF dan tabel data CSV interaktif.',
};

export default async function AdminDocsPage() {
  const projects = await getProjectsByCategory('admin-docs');

  return <OfficeWorkspace projects={projects} />;
}
