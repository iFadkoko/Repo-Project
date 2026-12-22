import { getStorageAdapter } from '@/lib/storage';
import type {
  CategoryCounts,
  PortfolioProfile,
  ProjectItem,
  SiteSettings,
  WorkspaceCategory,
} from '@/types/portfolio';

export async function getAllProjects(): Promise<ProjectItem[]> {
  return getStorageAdapter().listProjects();
}

export async function getProjectsByCategory(category: WorkspaceCategory): Promise<ProjectItem[]> {
  return getStorageAdapter().listProjects(category);
}

export async function getProjectBySlug(slug: string): Promise<ProjectItem | null> {
  return getStorageAdapter().getProjectBySlug(slug);
}

export async function getProjectById(id: string): Promise<ProjectItem | null> {
  return getStorageAdapter().getProjectById(id);
}

export async function getFeaturedProjects(): Promise<ProjectItem[]> {
  const all = await getStorageAdapter().listProjects();
  return all.filter((p) => p.featured);
}

export async function getProfile(): Promise<PortfolioProfile> {
  return getStorageAdapter().getProfile();
}

export async function getSettings(): Promise<SiteSettings> {
  return getStorageAdapter().getSettings();
}

export async function getCategoryCounts(): Promise<CategoryCounts> {
  const all = await getStorageAdapter().listProjects();
  return all.reduce<CategoryCounts>(
    (acc, item) => {
      acc.all += 1;
      if (item.category in acc) {
        acc[item.category] += 1;
      }
      return acc;
    },
    {
      all: 0,
      cad: 0,
      webdev: 0,
      'admin-docs': 0,
      gallery: 0,
    }
  );
}

