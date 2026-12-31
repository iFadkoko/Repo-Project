import fs from 'node:fs/promises';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { getStorageAdapter } from '@/lib/storage';
import {
  deleteSinglePublicFile,
  detachAssetUrlFromProjects,
  findOrphanedPublicAssets,
  findProjectsReferencingUrl,
  isDeletablePublicUrl,
  normalizeAssetUrl,
  revalidatePortfolioPaths,
} from '@/lib/media-cleanup';

export const dynamic = 'force-dynamic';

const ALLOWED_CATEGORIES = ['cad', 'webdev', 'admin-docs', 'general'] as const;
type UploadCategory = (typeof ALLOWED_CATEGORIES)[number];

const MODEL_EXTENSIONS = new Set(['.stl', '.glb', '.gltf']);
const DOC_EXTENSIONS = new Set(['.pdf', '.csv']);

const ALLOWED_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.svg',
  '.gif',
  '.pdf',
  '.csv',
  '.stl',
  '.glb',
  '.gltf',
  '.step',
  '.stp',
  '.dwg',
  '.dxf',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.ppt',
  '.pptx',
  '.vsdx',
]);

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB for standard media
const MAX_DOC_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB for PDF & CSV docs
const MAX_STL_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB for 3D .stl/.glb models

const PUBLIC_ROOT = path.resolve(process.cwd(), 'public');
const UPLOADS_ROOT = path.resolve(PUBLIC_ROOT, 'uploads');
const SAMPLES_ROOT = path.resolve(PUBLIC_ROOT, 'samples');
const MODELS_ROOT = path.resolve(PUBLIC_ROOT, 'models');
const DOCS_ROOT = path.resolve(PUBLIC_ROOT, 'docs');

function sanitizeCategory(raw: FormDataEntryValue | null): UploadCategory {
  if (typeof raw !== 'string') return 'general';
  const cleaned = raw.trim().toLowerCase();
  if (ALLOWED_CATEGORIES.includes(cleaned as UploadCategory)) {
    return cleaned as UploadCategory;
  }
  return 'general';
}

function sanitizeFilename(originalName: string): { base: string; ext: string } {
  const baseOnly = path.basename(originalName);
  const ext = path.extname(baseOnly).toLowerCase();
  const rawBase = baseOnly.slice(0, baseOnly.length - ext.length);
  const safeBase =
    rawBase
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || 'asset';
  return { base: safeBase, ext };
}

type AssetSource = 'uploads' | 'samples' | 'models' | 'docs';

interface MediaAsset {
  url: string;
  name: string;
  folder: string;
  size: number;
  modifiedAt: string;
  source: AssetSource;
  usedBy?: { id: string; title: string; category: string }[];
}

async function scanDirectory(
  rootDir: string,
  source: AssetSource,
  relativePrefix = ''
): Promise<MediaAsset[]> {
  const results: MediaAsset[] = [];
  let entries;
  try {
    entries = await fs.readdir(rootDir, { withFileTypes: true });
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') return [];
    throw err;
  }

  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const fullPath = path.resolve(rootDir, entry.name);
    if (!fullPath.startsWith(PUBLIC_ROOT)) continue;

    if (entry.isDirectory()) {
      const subPrefix = relativePrefix ? `${relativePrefix}/${entry.name}` : entry.name;
      const nested = await scanDirectory(fullPath, source, subPrefix);
      results.push(...nested);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(ext)) continue;
      const stat = await fs.stat(fullPath);
      const relUrl = relativePrefix
        ? `/${source}/${relativePrefix}/${entry.name}`
        : `/${source}/${entry.name}`;
      results.push({
        url: relUrl,
        name: entry.name,
        folder: relativePrefix ? `${source}/${relativePrefix}` : source,
        size: stat.size,
        modifiedAt: stat.mtime.toISOString(),
        source,
      });
    }
  }

  return results;
}

export async function GET() {
  try {
    const [models, docs, uploads, samples, projects] = await Promise.all([
      scanDirectory(MODELS_ROOT, 'models'),
      scanDirectory(DOCS_ROOT, 'docs'),
      scanDirectory(UPLOADS_ROOT, 'uploads'),
      scanDirectory(SAMPLES_ROOT, 'samples'),
      getStorageAdapter().listProjects(),
    ]);

    let orphanedCount = 0;
    const assets = [...models, ...docs, ...uploads, ...samples]
      .map((asset) => {
        const refs = findProjectsReferencingUrl(asset.url, projects).map((p) => ({
          id: p.id,
          title: p.title,
          category: p.category,
        }));
        if (asset.source !== 'samples' && refs.length === 0) {
          orphanedCount += 1;
        }
        return {
          ...asset,
          usedBy: refs,
        };
      })
      .sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt));

    return NextResponse.json({
      assets,
      counts: {
        total: assets.length,
        models: models.length,
        docs: docs.length,
        uploads: uploads.length,
        samples: samples.length,
        orphanedCount,
      },
    });
  } catch (err) {
    console.error('[GET /api/upload] Error:', err);
    return NextResponse.json({ error: 'Gagal memindai daftar media.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const category = sanitizeCategory(formData.get('category'));

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: 'File tidak ditemukan. Kirim field "file" via multipart/form-data.' },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json({ error: 'File kosong tidak diizinkan.' }, { status: 400 });
    }

    const { base, ext } = sanitizeFilename(file.name);
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        {
          error: `Ekstensi file "${ext || '(tanpa ekstensi)'}" tidak diizinkan. Diizinkan: ${Array.from(ALLOWED_EXTENSIONS).join(', ')}`,
        },
        { status: 400 }
      );
    }

    const isModel = MODEL_EXTENSIONS.has(ext);
    const isDoc =
      !isModel &&
      DOC_EXTENSIONS.has(ext) &&
      (ext === '.csv' || category === 'admin-docs');

    const maxBytes = isModel
      ? MAX_STL_FILE_SIZE_BYTES
      : isDoc
      ? MAX_DOC_FILE_SIZE_BYTES
      : MAX_FILE_SIZE_BYTES;

    if (file.size > maxBytes) {
      const limitLabel = isModel ? '50 MB' : isDoc ? '20 MB' : '10 MB';
      return NextResponse.json(
        { error: `Ukuran file melebihi batas maksimal ${limitLabel}.` },
        { status: 400 }
      );
    }

    const timestamp = Date.now();
    const filename = `${timestamp}-${base}${ext}`;

    const targetRoot = isModel ? MODELS_ROOT : isDoc ? DOCS_ROOT : UPLOADS_ROOT;
    const targetDir = isModel
      ? MODELS_ROOT
      : isDoc
      ? DOCS_ROOT
      : path.resolve(UPLOADS_ROOT, category);
    const targetPath = path.resolve(targetDir, filename);

    // Path traversal guard
    if (
      !targetDir.startsWith(targetRoot) ||
      !targetPath.startsWith(targetDir + path.sep)
    ) {
      return NextResponse.json({ error: 'Jalur tujuan tidak valid.' }, { status: 400 });
    }

    await fs.mkdir(targetDir, { recursive: true });
    const bytes = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(targetPath, bytes);

    const url = isModel
      ? `/models/${filename}`
      : isDoc
      ? `/docs/${filename}`
      : `/uploads/${category}/${filename}`;

    return NextResponse.json(
      {
        url,
        filename,
        size: file.size,
        category: isModel ? 'models' : isDoc ? 'docs' : category,
        isModel,
        isDoc,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('[POST /api/upload] Error:', err);
    return NextResponse.json({ error: 'Gagal mengunggah file.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const adapter = getStorageAdapter();
    let body: Record<string, unknown> | null = null;
    try {
      const text = await request.text();
      if (text.trim()) {
        body = JSON.parse(text) as Record<string, unknown>;
      }
    } catch {
      return NextResponse.json({ error: 'Body JSON tidak valid.' }, { status: 400 });
    }

    const action = typeof body?.action === 'string' ? body.action.trim() : '';

    // Mode A: prune all unreferenced orphaned files in public/{uploads,docs,models}
    if (action === 'prune-orphans') {
      const projects = await adapter.listProjects();
      const orphans = await findOrphanedPublicAssets(projects);
      const deletedFiles: string[] = [];
      const failedFiles: string[] = [];
      let freedBytes = 0;

      for (const orphan of orphans) {
        const res = await deleteSinglePublicFile(orphan.url);
        if (res === 'deleted') {
          deletedFiles.push(orphan.url);
          freedBytes += orphan.size;
        } else {
          failedFiles.push(orphan.url);
        }
      }

      if (deletedFiles.length > 0) {
        revalidatePortfolioPaths();
      }

      return NextResponse.json({
        deletedCount: deletedFiles.length,
        deletedFiles,
        freedBytes,
        failedFiles,
      });
    }

    // Mode B: delete a single file by URL (body or query string)
    const rawUrl =
      typeof body?.url === 'string'
        ? body.url
        : request.nextUrl.searchParams.get('url') ?? '';
    const detachFromProjects =
      body?.detachFromProjects === true ||
      request.nextUrl.searchParams.get('detach') === 'true';

    const url = normalizeAssetUrl(rawUrl);
    if (!url) {
      return NextResponse.json({ error: 'Parameter "url" wajib diisi.' }, { status: 400 });
    }

    if (url.startsWith('/samples/')) {
      return NextResponse.json(
        { error: 'File sample bawaan tidak dapat dihapus.' },
        { status: 400 }
      );
    }

    if (!isDeletablePublicUrl(url)) {
      return NextResponse.json(
        { error: 'Hanya file di /uploads, /docs, atau /models yang dapat dihapus.' },
        { status: 400 }
      );
    }

    const projects = await adapter.listProjects();
    const refs = findProjectsReferencingUrl(url, projects);

    if (refs.length > 0 && !detachFromProjects) {
      return NextResponse.json(
        {
          error: 'File sedang digunakan oleh proyek aktif.',
          inUseBy: refs.map((p) => ({
            id: p.id,
            title: p.title,
            category: p.category,
          })),
        },
        { status: 409 }
      );
    }

    const detachedProjectIds =
      refs.length > 0 ? await detachAssetUrlFromProjects(url, adapter) : [];

    const deleteStatus = await deleteSinglePublicFile(url);
    if (deleteStatus === 'failed') {
      return NextResponse.json(
        { error: 'Gagal menghapus file dari disk server.' },
        { status: 500 }
      );
    }

    revalidatePortfolioPaths();

    return NextResponse.json({
      deleted: true,
      url,
      detachedProjectIds,
    });
  } catch (err) {
    console.error('[DELETE /api/upload] Error:', err);
    return NextResponse.json({ error: 'Gagal menghapus file.' }, { status: 500 });
  }
}
