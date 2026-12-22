import type { Metadata } from 'next';
import { getProfile, getProjectsByCategory, getSettings } from '@/lib/data';
import { WorkspaceNav } from '@/components/shared/WorkspaceNav';
import { Footer } from '@/components/shared/Footer';
import { GalleryClient } from '@/components/gallery/GalleryClient';

export const metadata: Metadata = {
  title: 'Galeri & Kredit Modeling — My Repo',
  description:
    'Editorial 3D render gallery showcasing Blender Cycles, KeyShot, and SolidWorks Visualize visualizations with transparent modeling credits.',
};

export default async function GalleryPage() {
  const [galleryProjects, cadProjects, profile, settings] = await Promise.all([
    getProjectsByCategory('gallery'),
    getProjectsByCategory('cad'),
    getProfile(),
    getSettings(),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-[#0D1117]">
      <WorkspaceNav active="gallery" />
      <main className="flex-1">
        <GalleryClient
          galleryProjects={galleryProjects}
          cadProjects={cadProjects}
        />
      </main>
      <Footer profile={profile} settings={settings} variant="dark" />
    </div>
  );
}
