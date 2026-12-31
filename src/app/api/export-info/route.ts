import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { getStorageAdapter, resolveStorageDriver } from '@/lib/storage';
import type { CategoryCounts } from '@/types/portfolio';

export const dynamic = 'force-dynamic';

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'data');
const UPLOADS_DIR = path.join(ROOT, 'public', 'uploads');
const SAMPLES_DIR = path.join(ROOT, 'public', 'samples');
const MODELS_DIR = path.join(ROOT, 'public', 'models');
const DOCS_DIR = path.join(ROOT, 'public', 'docs');

interface DataFileStat {
  name: string;
  sizeBytes: number;
  lastModified: string | null;
  exists: boolean;
}

async function getDataFileStat(name: string): Promise<DataFileStat> {
  const fullPath = path.join(DATA_DIR, name);
  try {
    const stat = await fs.stat(fullPath);
    return {
      name,
      sizeBytes: stat.size,
      lastModified: stat.mtime.toISOString(),
      exists: true,
    };
  } catch {
    return {
      name,
      sizeBytes: 0,
      lastModified: null,
      exists: false,
    };
  }
}

async function countFilesRecursive(dirPath: string): Promise<{ count: number; totalBytes: number }> {
  let count = 0;
  let totalBytes = 0;
  let entries;
  try {
    entries = await fs.readdir(dirPath, { withFileTypes: true });
  } catch {
    return { count: 0, totalBytes: 0 };
  }

  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      const sub = await countFilesRecursive(fullPath);
      count += sub.count;
      totalBytes += sub.totalBytes;
    } else if (entry.isFile()) {
      const stat = await fs.stat(fullPath);
      count += 1;
      totalBytes += stat.size;
    }
  }
  return { count, totalBytes };
}

export async function GET() {
  try {
    const adapter = getStorageAdapter();
    const storageDriver = resolveStorageDriver();
    const [projects, dataFiles, uploadsInfo, samplesInfo, modelsInfo, docsInfo, settings] =
      await Promise.all([
        adapter.listProjects(),
        Promise.all([
          getDataFileStat('projects.json'),
          getDataFileStat('profile.json'),
          getDataFileStat('settings.json'),
        ]),
        countFilesRecursive(UPLOADS_DIR),
        countFilesRecursive(SAMPLES_DIR),
        countFilesRecursive(MODELS_DIR),
        countFilesRecursive(DOCS_DIR),
        adapter.getSettings(),
      ]);

    const counts = projects.reduce<CategoryCounts & { featured: number }>(
      (acc, p) => {
        acc.all += 1;
        if (p.category in acc) {
          acc[p.category] += 1;
        }
        if (p.featured) acc.featured += 1;
        return acc;
      },
      {
        all: 0,
        cad: 0,
        webdev: 0,
        'admin-docs': 0,
        featured: 0,
      }
    );

    return NextResponse.json({
      storageDriver,
      configuredDriver: process.env.STORAGE_DRIVER || 'sqlite',
      counts,
      dataFiles,
      uploads: {
        count: uploadsInfo.count,
        totalBytes: uploadsInfo.totalBytes,
      },
      samples: {
        count: samplesInfo.count,
        totalBytes: samplesInfo.totalBytes,
      },
      models: {
        count: modelsInfo.count,
        totalBytes: modelsInfo.totalBytes,
      },
      docs: {
        count: docsInfo.count,
        totalBytes: docsInfo.totalBytes,
      },
      netlify: {
        buildCommand: 'npm run build:static',
        publishDir: 'out',
        excludedRoutes: ['/admin', '/api'],
        repoUrl: settings.repoUrl || 'https://github.com/iFadkoko/Repo-Project.git',
        netlifySiteUrl: settings.netlifySiteUrl,
      },
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[GET /api/export-info] Error:', err);
    return NextResponse.json({ error: 'Gagal memuat info ekspor.' }, { status: 500 });
  }
}
