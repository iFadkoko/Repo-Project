import { WorkspaceNav } from '@/components/shared/WorkspaceNav';
import { AdminDashboard } from '@/components/admin/AdminDashboard';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Local Admin CMS | My Repo',
  description: 'Panel manajemen konten lokal My Repo (tidak ikut ke static export Netlify)',
};

export default function AdminPage() {
  return (
    <div className="min-h-screen bg-[#141415] text-[#EDEDED]">
      <WorkspaceNav active="admin" />
      <AdminDashboard />
    </div>
  );
}
