import type { CadMeta, CategoryCounts } from '@/types/portfolio';

export type AdminTab =
  | 'dashboard'
  | 'projects'
  | 'media'
  | 'profile'
  | 'deploy';

export type AdminCategory = 'cad' | 'webdev' | 'admin-docs';

export type DocAppType = 'pdf' | 'csv';

export interface MediaAsset {
  url: string;
  name: string;
  folder: string;
  size: number;
  modifiedAt: string;
  source: 'uploads' | 'samples' | 'models' | 'docs';
}

export interface ExtendedCadMeta extends CadMeta {
  glbUrl?: string;
  stlUrl?: string;
  modelSize?: string;
  triangleCount?: number;
  bodyCount?: number;
}

export interface DocOfficeMeta {
  appType: DocAppType;
  fileUrl?: string;
  fileSize?: string;
  docCode: string;
  version: string;
  author: string;
  department: string;
}

export interface DataFileStat {
  name: string;
  sizeBytes: number;
  lastModified: string | null;
  exists: boolean;
}

export interface ExportInfo {
  storageDriver: 'sqlite' | 'json' | 'supabase';
  configuredDriver: string;
  counts: CategoryCounts & { featured: number };
  dataFiles: DataFileStat[];
  uploads: { count: number; totalBytes: number };
  samples: { count: number; totalBytes: number };
  netlify: {
    buildCommand: string;
    publishDir: string;
    excludedRoutes: string[];
    repoUrl: string;
    netlifySiteUrl: string;
  };
  generatedAt: string;
}

export const ADMIN_CATEGORIES: readonly AdminCategory[] = [
  'cad',
  'webdev',
  'admin-docs',
] as const;

export const CATEGORY_LABELS: Record<string, string> = {
  cad: '3D Design',
  webdev: 'Web & App Dev',
  'admin-docs': 'Dokumen',
};

export const CATEGORY_SHORT_LABELS: Record<string, string> = {
  cad: '3D Design',
  webdev: 'Web & App Dev',
  'admin-docs': 'Dokumen',
};

export const CATEGORY_BADGE_CLASSES: Record<string, string> = {
  cad: 'bg-[#2F81F7]/10 text-[#79C0FF] border-[#2F81F7]/30',
  webdev: 'bg-[#238636]/15 text-[#3FB950] border-[#238636]/35',
  'admin-docs': 'bg-[#8957E5]/15 text-[#D2A8FF] border-[#8957E5]/35',
};

export const STATUS_BADGE_CLASSES: Record<string, string> = {
  completed: 'bg-[#238636]/15 text-[#3FB950] border-[#238636]/35',
  'in-progress': 'bg-[#D29922]/15 text-[#E3B341] border-[#D29922]/35',
  archived: 'bg-[#21262D] text-[#8B949E] border-[#30363D]',
  concept: 'bg-[#8957E5]/15 text-[#D2A8FF] border-[#8957E5]/35',
};

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function isImageUrl(url: string): boolean {
  return /\.(png|jpe?g|webp|svg|gif)(\?.*)?$/i.test(url);
}

export function isStlUrl(url: string): boolean {
  return /\.stl(\?.*)?$/i.test(url);
}

export function isModelUrl(url: string): boolean {
  return /\.(stl|glb|gltf)(\?.*)?$/i.test(url);
}

export function isPdfUrl(url: string): boolean {
  return /\.pdf(\?.*)?$/i.test(url);
}

export function isCsvUrl(url: string): boolean {
  return /\.csv(\?.*)?$/i.test(url);
}

export function isDocUrl(url: string): boolean {
  return /\.(pdf|csv)(\?.*)?$/i.test(url);
}
