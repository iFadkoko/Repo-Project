import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  PortfolioProfile,
  ProjectInput,
  ProjectItem,
  SiteSettings,
  WorkspaceCategory,
} from '@/types/portfolio';
import { slugify } from '@/lib/utils';
import type { StorageAdapter } from './types';

const DATA_DIR = path.join(process.cwd(), 'data');
const PROJECTS_FILE = path.join(DATA_DIR, 'projects.json');
const PROFILE_FILE = path.join(DATA_DIR, 'profile.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');

function sortProjects(items: ProjectItem[]): ProjectItem[] {
  return [...items].sort((a, b) => {
    const orderDiff = (a.order ?? 999) - (b.order ?? 999);
    if (orderDiff !== 0) return orderDiff;
    return (b.date || '').localeCompare(a.date || '');
  });
}

async function readJsonFile<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch (err: unknown) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT') {
      return fallback;
    }
    throw err;
  }
}

async function atomicWriteJson(filePath: string, data: unknown): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tempPath = `${filePath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  const payload = JSON.stringify(data, null, 2) + '\n';

  await fs.writeFile(tempPath, payload, 'utf-8');

  try {
    await fs.rename(tempPath, filePath);
  } catch {
    // Windows fallback when target is briefly locked or rename fails across existing file
    try {
      await fs.unlink(filePath);
    } catch {
      // ignore if target does not exist
    }
    await fs.rename(tempPath, filePath);
  }
}

const DEFAULT_PROFILE: PortfolioProfile = {
  name: 'Raka Pratama',
  role: 'Mechanical CAD Engineer & Full-Stack Builder',
  tagline: 'Precision Drawings. Resilient Web Apps. Structured Engineering Docs.',
  bio: 'Portfolio repository for CAD assemblies, full-stack web engineering, Office documentation systems, and 3D industrial visualization.',
  location: 'Bandung, Indonesia',
  email: 'raka.pratama@example.com',
  github: 'https://github.com/my-repo',
  dribbble: 'https://dribbble.com/my-repo',
  linkedin: 'https://linkedin.com/in/my-repo',
  website: 'https://my-repo.netlify.app',
  skills: [],
  availability: 'Open for Freelance & Collaboration',
};

const DEFAULT_SETTINGS: SiteSettings = {
  siteName: 'My Repo',
  siteSubtitle: '3D Design • Web & App Dev • Dokumen PDF & CSV',
  defaultCadTheme: 'autocad',
  storageDriver: 'json',
  repoUrl: 'https://github.com/my-repo/portfolio',
  netlifySiteUrl: 'https://my-repo.netlify.app',
  footerNote: 'Built with Next.js 15, dual-mode JSON/DB storage & static Netlify CI/CD.',
  drawingStandard: 'ISO',
};

export const jsonAdapter: StorageAdapter = {
  async listProjects(category?: WorkspaceCategory): Promise<ProjectItem[]> {
    const items = await readJsonFile<ProjectItem[]>(PROJECTS_FILE, []);
    const sorted = sortProjects(items);
    if (!category) return sorted;
    return sorted.filter((p) => p.category === category);
  },

  async getProjectById(id: string): Promise<ProjectItem | null> {
    const items = await readJsonFile<ProjectItem[]>(PROJECTS_FILE, []);
    return items.find((p) => p.id === id) ?? null;
  },

  async getProjectBySlug(slug: string): Promise<ProjectItem | null> {
    const items = await readJsonFile<ProjectItem[]>(PROJECTS_FILE, []);
    return items.find((p) => p.slug === slug) ?? null;
  },

  async createProject(input: ProjectInput): Promise<ProjectItem> {
    const items = await readJsonFile<ProjectItem[]>(PROJECTS_FILE, []);
    const id = input.id?.trim() || `proj-${crypto.randomUUID().slice(0, 8)}`;
    const baseSlug = input.slug?.trim() || slugify(input.title) || id;
    let slug = baseSlug;
    let suffix = 2;
    while (items.some((p) => p.slug === slug)) {
      slug = `${baseSlug}-${suffix++}`;
    }

    const created: ProjectItem = {
      ...input,
      id,
      slug,
      order: typeof input.order === 'number' ? input.order : items.length + 1,
      tags: Array.isArray(input.tags) ? input.tags : [],
      images: Array.isArray(input.images) ? input.images : [],
      credits: Array.isArray(input.credits) ? input.credits : [],
    };

    items.push(created);
    await atomicWriteJson(PROJECTS_FILE, sortProjects(items));
    return created;
  },

  async updateProject(id: string, patch: Partial<ProjectItem>): Promise<ProjectItem | null> {
    const items = await readJsonFile<ProjectItem[]>(PROJECTS_FILE, []);
    const index = items.findIndex((p) => p.id === id);
    if (index === -1) return null;

    const current = items[index];
    let nextSlug =
      patch.slug && patch.slug !== current.slug
        ? slugify(patch.slug) || current.slug
        : current.slug;
    if (nextSlug !== current.slug) {
      const baseSlug = nextSlug;
      let suffix = 2;
      while (items.some((p) => p.id !== id && p.slug === nextSlug)) {
        nextSlug = `${baseSlug}-${suffix++}`;
      }
    }

    const updated: ProjectItem = {
      ...current,
      ...patch,
      id: current.id,
      slug: nextSlug,
      downloadUrl:
        'downloadUrl' in patch
          ? patch.downloadUrl || undefined
          : current.downloadUrl,
      cadMeta: 'cadMeta' in patch ? patch.cadMeta : current.cadMeta,
      webMeta: 'webMeta' in patch ? patch.webMeta : current.webMeta,
      officeMeta: 'officeMeta' in patch ? patch.officeMeta : current.officeMeta,
      galleryMeta:
        'galleryMeta' in patch ? patch.galleryMeta : current.galleryMeta,
    };

    if (!updated.downloadUrl) delete updated.downloadUrl;
    if (!updated.cadMeta) delete updated.cadMeta;
    if (!updated.webMeta) delete updated.webMeta;
    if (!updated.officeMeta) delete updated.officeMeta;
    if (!updated.galleryMeta) delete updated.galleryMeta;

    items[index] = updated;
    await atomicWriteJson(PROJECTS_FILE, sortProjects(items));
    return updated;
  },

  async deleteProject(id: string): Promise<boolean> {
    const items = await readJsonFile<ProjectItem[]>(PROJECTS_FILE, []);
    const next = items.filter((p) => p.id !== id);
    if (next.length === items.length) return false;
    await atomicWriteJson(PROJECTS_FILE, sortProjects(next));
    return true;
  },

  async getProfile(): Promise<PortfolioProfile> {
    return readJsonFile<PortfolioProfile>(PROFILE_FILE, DEFAULT_PROFILE);
  },

  async updateProfile(profile: Partial<PortfolioProfile>): Promise<PortfolioProfile> {
    const current = await readJsonFile<PortfolioProfile>(PROFILE_FILE, DEFAULT_PROFILE);
    const updated: PortfolioProfile = { ...current, ...profile };
    await atomicWriteJson(PROFILE_FILE, updated);
    return updated;
  },

  async getSettings(): Promise<SiteSettings> {
    return readJsonFile<SiteSettings>(SETTINGS_FILE, DEFAULT_SETTINGS);
  },

  async updateSettings(settings: Partial<SiteSettings>): Promise<SiteSettings> {
    const current = await readJsonFile<SiteSettings>(SETTINGS_FILE, DEFAULT_SETTINGS);
    const updated: SiteSettings = { ...current, ...settings };
    await atomicWriteJson(SETTINGS_FILE, updated);
    return updated;
  },
};

