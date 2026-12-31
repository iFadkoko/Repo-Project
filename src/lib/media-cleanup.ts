import fs from 'node:fs/promises';
import path from 'node:path';
import { revalidatePath } from 'next/cache';
import type { ProjectItem } from '@/types/portfolio';
import type { StorageAdapter } from '@/lib/storage/types';

const PUBLIC_ROOT = path.resolve(process.cwd(), 'public');
const DELETABLE_ROOTS: Record<'uploads' | 'docs' | 'models', string> = {
  uploads: path.resolve(PUBLIC_ROOT, 'uploads'),
  docs: path.resolve(PUBLIC_ROOT, 'docs'),
  models: path.resolve(PUBLIC_ROOT, 'models'),
};

export interface DeleteFilesResult {
  deleted: string[];
  skippedShared: string[];
  skippedProtected: string[];
  failed: string[];
}

export interface OrphanAsset {
  url: string;
  fullPath: string;
  size: number;
}

export function normalizeAssetUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  // Skip external URLs or data URIs
  if (/^(https?:|data:|blob:)/i.test(trimmed)) return '';
  const withoutQuery = trimmed.split('#')[0].split('?')[0];
  const withSlash = withoutQuery.startsWith('/') ? withoutQuery : `/${withoutQuery}`;
  return path.posix.normalize(withSlash);
}

export function isDeletablePublicUrl(rawUrl: string): boolean {
  const url = normalizeAssetUrl(rawUrl);
  if (!url) return false;
  const resolved = resolveDeletablePublicPath(url);
  return resolved !== null;
}

export function resolveDeletablePublicPath(rawUrl: string): string | null {
  const url = normalizeAssetUrl(rawUrl);
  if (!url) return null;

  const segments = url.split('/').filter(Boolean);
  if (segments.length < 2) return null;

  const topFolder = segments[0] as keyof typeof DELETABLE_ROOTS;
  if (!(topFolder in DELETABLE_ROOTS)) return null;

  // Reject dotfiles (e.g., .gitkeep) and parent traversal segments
  if (segments.some((seg) => seg === '..' || seg === '.' || seg.startsWith('.'))) {
    return null;
  }

  const allowedRoot = DELETABLE_ROOTS[topFolder];
  const relativeInsidePublic = path.join(...segments);
  const fullPath = path.resolve(PUBLIC_ROOT, relativeInsidePublic);

  if (!fullPath.startsWith(allowedRoot + path.sep)) {
    return null;
  }
  return fullPath;
}

export function extractProjectAssetUrls(
  project: Partial<ProjectItem> | null | undefined
): string[] {
  if (!project) return [];
  const rawList: (string | undefined)[] = [
    project.thumbnail,
    ...(Array.isArray(project.images) ? project.images : []),
    project.downloadUrl,
    project.cadMeta?.glbUrl,
    project.cadMeta?.stlUrl,
    project.cadMeta?.blueprintSvg,
    project.officeMeta?.fileUrl,
  ];

  const unique = new Set<string>();
  for (const item of rawList) {
    if (typeof item !== 'string') continue;
    const norm = normalizeAssetUrl(item);
    if (norm) unique.add(norm);
  }
  return Array.from(unique);
}

export function collectReferencedAssetUrls(projects: ProjectItem[]): Set<string> {
  const referenced = new Set<string>();
  for (const project of projects) {
    for (const url of extractProjectAssetUrls(project)) {
      referenced.add(url);
    }
  }
  return referenced;
}

export function findProjectsReferencingUrl(
  rawUrl: string,
  projects: ProjectItem[]
): ProjectItem[] {
  const target = normalizeAssetUrl(rawUrl);
  if (!target) return [];
  return projects.filter((project) =>
    extractProjectAssetUrls(project).includes(target)
  );
}

async function unlinkAndVerify(fullPath: string): Promise<'deleted' | 'failed'> {
  try {
    await fs.unlink(fullPath);
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException)?.code !== 'ENOENT') {
      console.error('[media-cleanup] Failed to unlink:', fullPath, err);
      return 'failed';
    }
  }

  try {
    await fs.access(fullPath);
    console.error('[media-cleanup] File still exists after unlink:', fullPath);
    return 'failed';
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
      return 'deleted';
    }
    return 'failed';
  }
}

export async function deleteSinglePublicFile(
  rawUrl: string
): Promise<'deleted' | 'protected' | 'failed'> {
  const fullPath = resolveDeletablePublicPath(rawUrl);
  if (!fullPath) return 'protected';
  return unlinkAndVerify(fullPath);
}

export async function deleteUnreferencedPublicFiles(
  candidateUrls: string[],
  remainingProjects: ProjectItem[]
): Promise<DeleteFilesResult> {
  const uniqueCandidates = Array.from(
    new Set(candidateUrls.map(normalizeAssetUrl).filter(Boolean))
  );
  const stillReferenced = collectReferencedAssetUrls(remainingProjects);

  const result: DeleteFilesResult = {
    deleted: [],
    skippedShared: [],
    skippedProtected: [],
    failed: [],
  };

  for (const url of uniqueCandidates) {
    const fullPath = resolveDeletablePublicPath(url);
    if (!fullPath) {
      result.skippedProtected.push(url);
      continue;
    }

    if (stillReferenced.has(url)) {
      result.skippedShared.push(url);
      continue;
    }

    const status = await unlinkAndVerify(fullPath);
    if (status === 'deleted') {
      result.deleted.push(url);
    } else {
      result.failed.push(url);
    }
  }

  return result;
}

export async function detachAssetUrlFromProjects(
  rawUrl: string,
  adapter: StorageAdapter
): Promise<string[]> {
  const target = normalizeAssetUrl(rawUrl);
  if (!target) return [];

  const allProjects = await adapter.listProjects();
  const referencing = findProjectsReferencingUrl(target, allProjects);
  const detachedIds: string[] = [];

  for (const project of referencing) {
    const patch: Partial<ProjectItem> = {};

    if (project.thumbnail && normalizeAssetUrl(project.thumbnail) === target) {
      patch.thumbnail = '';
    }

    if (Array.isArray(project.images)) {
      const nextImages = project.images.filter(
        (img) => normalizeAssetUrl(img) !== target
      );
      if (nextImages.length !== project.images.length) {
        patch.images = nextImages;
      }
    }

    if (
      project.downloadUrl &&
      normalizeAssetUrl(project.downloadUrl) === target
    ) {
      patch.downloadUrl = undefined;
    }

    if (project.cadMeta) {
      const nextCad = { ...project.cadMeta };
      let cadChanged = false;
      if (nextCad.glbUrl && normalizeAssetUrl(nextCad.glbUrl) === target) {
        nextCad.glbUrl = undefined;
        cadChanged = true;
      }
      if (nextCad.stlUrl && normalizeAssetUrl(nextCad.stlUrl) === target) {
        nextCad.stlUrl = undefined;
        cadChanged = true;
      }
      if (
        nextCad.blueprintSvg &&
        normalizeAssetUrl(nextCad.blueprintSvg) === target
      ) {
        nextCad.blueprintSvg = '';
        cadChanged = true;
      }
      if (cadChanged) {
        patch.cadMeta = nextCad;
      }
    }

    if (project.officeMeta) {
      const office = project.officeMeta as ProjectItem['officeMeta'] & {
        fileUrl?: string;
      };
      if (office.fileUrl && normalizeAssetUrl(office.fileUrl) === target) {
        patch.officeMeta = {
          ...office,
          fileUrl: undefined,
        } as ProjectItem['officeMeta'];
      }
    }

    await adapter.updateProject(project.id, patch);
    detachedIds.push(project.id);
  }

  return detachedIds;
}

async function walkOrphans(
  rootDir: string,
  allowedRoot: string,
  urlPrefix: string,
  referenced: Set<string>,
  out: OrphanAsset[]
): Promise<void> {
  let entries;
  try {
    entries = await fs.readdir(rootDir, { withFileTypes: true });
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') return;
    throw err;
  }

  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const fullPath = path.resolve(rootDir, entry.name);
    if (!fullPath.startsWith(allowedRoot + path.sep)) continue;
    const url = `${urlPrefix}/${entry.name}`;

    if (entry.isDirectory()) {
      await walkOrphans(fullPath, allowedRoot, url, referenced, out);
    } else if (entry.isFile()) {
      const norm = normalizeAssetUrl(url);
      if (!referenced.has(norm)) {
        const stat = await fs.stat(fullPath);
        out.push({ url: norm, fullPath, size: stat.size });
      }
    }
  }
}

export async function findOrphanedPublicAssets(
  projects: ProjectItem[]
): Promise<OrphanAsset[]> {
  const referenced = collectReferencedAssetUrls(projects);
  const orphans: OrphanAsset[] = [];

  for (const [folder, root] of Object.entries(DELETABLE_ROOTS)) {
    await walkOrphans(root, root, `/${folder}`, referenced, orphans);
  }

  return orphans;
}

export function revalidatePortfolioPaths(category?: string, slug?: string): void {
  const paths = ['/', '/cad', '/webdev', '/admin-docs', '/admin'];
  if (category && slug) {
    paths.push(`/${category}/${slug}`);
  }
  for (const p of paths) {
    try {
      revalidatePath(p);
    } catch {
      // Safe outside active Next.js request context
    }
  }
}
