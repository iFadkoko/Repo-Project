import crypto from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  PortfolioProfile,
  ProjectInput,
  ProjectItem,
  SiteSettings,
  WorkspaceCategory,
} from '@/types/portfolio';
import { slugify } from '@/lib/utils';
import type { StorageAdapter } from './types';

let client: SupabaseClient | null = null;

function getClient(): SupabaseClient {
  if (!client) {
    const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key =
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!url || !key) {
      throw new Error('Missing Supabase credentials (SUPABASE_URL and key)');
    }

    client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

interface SupabaseProjectRow {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: WorkspaceCategory;
  summary: string;
  description: string;
  featured: boolean;
  status: ProjectItem['status'];
  project_date: string;
  tags: string[];
  thumbnail: string;
  images: string[];
  credits: ProjectItem['credits'];
  download_url: string | null;
  sort_order: number;
  metadata: {
    cadMeta?: ProjectItem['cadMeta'];
    webMeta?: ProjectItem['webMeta'];
    officeMeta?: ProjectItem['officeMeta'];
    galleryMeta?: ProjectItem['galleryMeta'];
  };
}

function rowToProject(row: SupabaseProjectRow): ProjectItem {
  const meta = row.metadata ?? {};
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    category: row.category,
    summary: row.summary,
    description: row.description,
    featured: Boolean(row.featured),
    status: row.status,
    date: row.project_date,
    tags: Array.isArray(row.tags) ? row.tags : [],
    thumbnail: row.thumbnail,
    images: Array.isArray(row.images) ? row.images : [],
    credits: Array.isArray(row.credits) ? row.credits : [],
    downloadUrl: row.download_url ?? undefined,
    order: Number(row.sort_order ?? 0),
    cadMeta: meta.cadMeta,
    webMeta: meta.webMeta,
    officeMeta: meta.officeMeta,
    galleryMeta: meta.galleryMeta,
  };
}

function projectToRow(item: ProjectItem): SupabaseProjectRow {
  return {
    id: item.id,
    slug: item.slug,
    title: item.title,
    subtitle: item.subtitle,
    category: item.category,
    summary: item.summary,
    description: item.description,
    featured: item.featured,
    status: item.status,
    project_date: item.date,
    tags: item.tags ?? [],
    thumbnail: item.thumbnail,
    images: item.images ?? [],
    credits: item.credits ?? [],
    download_url: item.downloadUrl ?? null,
    sort_order: item.order ?? 0,
    metadata: {
      cadMeta: item.cadMeta,
      webMeta: item.webMeta,
      officeMeta: item.officeMeta,
      galleryMeta: item.galleryMeta,
    },
  };
}

export const supabaseAdapter: StorageAdapter = {
  async listProjects(category?: WorkspaceCategory): Promise<ProjectItem[]> {
    const sb = getClient();
    let query = sb
      .from('projects')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('project_date', { ascending: false });

    if (category) {
      query = query.eq('category', category);
    }

    const { data, error } = await query;
    if (error) throw error;
    return ((data as SupabaseProjectRow[]) ?? []).map(rowToProject);
  },

  async getProjectById(id: string): Promise<ProjectItem | null> {
    const sb = getClient();
    const { data, error } = await sb.from('projects').select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    return data ? rowToProject(data as SupabaseProjectRow) : null;
  },

  async getProjectBySlug(slug: string): Promise<ProjectItem | null> {
    const sb = getClient();
    const { data, error } = await sb.from('projects').select('*').eq('slug', slug).maybeSingle();
    if (error) throw error;
    return data ? rowToProject(data as SupabaseProjectRow) : null;
  },

  async createProject(input: ProjectInput): Promise<ProjectItem> {
    const sb = getClient();
    const id = input.id?.trim() || `proj-${crypto.randomUUID().slice(0, 8)}`;
    const slug = input.slug?.trim() || slugify(input.title) || id;

    const item: ProjectItem = {
      ...input,
      id,
      slug,
      order: input.order ?? 100,
      tags: input.tags ?? [],
      images: input.images ?? [],
      credits: input.credits ?? [],
    };

    const { data, error } = await sb
      .from('projects')
      .insert(projectToRow(item))
      .select('*')
      .single();

    if (error) throw error;
    return rowToProject(data as SupabaseProjectRow);
  },

  async updateProject(id: string, patch: Partial<ProjectItem>): Promise<ProjectItem | null> {
    const existing = await this.getProjectById(id);
    if (!existing) return null;

    const merged: ProjectItem = {
      ...existing,
      ...patch,
      id: existing.id,
      slug: patch.slug ? slugify(patch.slug) || existing.slug : existing.slug,
    };

    const sb = getClient();
    const { data, error } = await sb
      .from('projects')
      .update(projectToRow(merged))
      .eq('id', id)
      .select('*')
      .single();

    if (error) throw error;
    return rowToProject(data as SupabaseProjectRow);
  },

  async deleteProject(id: string): Promise<boolean> {
    const sb = getClient();
    const { error, count } = await sb
      .from('projects')
      .delete({ count: 'exact' })
      .eq('id', id);
    if (error) throw error;
    return (count ?? 0) > 0;
  },

  async getProfile(): Promise<PortfolioProfile> {
    const sb = getClient();
    const { data, error } = await sb.from('profile').select('payload').eq('id', 1).single();
    if (error) throw error;
    return data.payload as PortfolioProfile;
  },

  async updateProfile(profile: Partial<PortfolioProfile>): Promise<PortfolioProfile> {
    const sb = getClient();
    let current: PortfolioProfile = {} as PortfolioProfile;
    try {
      current = await this.getProfile();
    } catch {
      // create row if missing
    }
    const merged = { ...current, ...profile };
    const { error } = await sb.from('profile').upsert({ id: 1, payload: merged });
    if (error) throw error;
    return merged;
  },

  async getSettings(): Promise<SiteSettings> {
    const sb = getClient();
    const { data, error } = await sb.from('settings').select('payload').eq('id', 1).single();
    if (error) throw error;
    return data.payload as SiteSettings;
  },

  async updateSettings(settings: Partial<SiteSettings>): Promise<SiteSettings> {
    const sb = getClient();
    let current: SiteSettings = {} as SiteSettings;
    try {
      current = await this.getSettings();
    } catch {
      // create row if missing
    }
    const merged = { ...current, ...settings };
    const { error } = await sb.from('settings').upsert({ id: 1, payload: merged });
    if (error) throw error;
    return merged;
  },
};

