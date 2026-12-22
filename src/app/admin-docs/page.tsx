import type { Metadata } from 'next';
import { getProjectsByCategory } from '@/lib/data';
import { OfficeWorkspace } from '@/components/office/OfficeWorkspace';

export const metadata: Metadata = {
  title: 'Dokumen & Administrasi | My Repo',
  description:
    'Viewer dokumen teknik bergaya Microsoft Fluent 2 untuk Word, Excel, PowerPoint, dan Visio.',
};

export default async function AdminDocsPage() {
  const projects = await getProjectsByCategory('admin-docs');

  return <OfficeWorkspace projects={projects} />;
}
