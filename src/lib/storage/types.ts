import type {
  PortfolioProfile,
  ProjectInput,
  ProjectItem,
  SiteSettings,
  WorkspaceCategory,
} from '@/types/portfolio';

export interface StorageAdapter {
  listProjects(category?: WorkspaceCategory): Promise<ProjectItem[]>;
  getProjectById(id: string): Promise<ProjectItem | null>;
  getProjectBySlug(slug: string): Promise<ProjectItem | null>;
  createProject(input: ProjectInput): Promise<ProjectItem>;
  updateProject(id: string, patch: Partial<ProjectItem>): Promise<ProjectItem | null>;
  deleteProject(id: string): Promise<boolean>;
  getProfile(): Promise<PortfolioProfile>;
  updateProfile(profile: Partial<PortfolioProfile>): Promise<PortfolioProfile>;
  getSettings(): Promise<SiteSettings>;
  updateSettings(settings: Partial<SiteSettings>): Promise<SiteSettings>;
}

