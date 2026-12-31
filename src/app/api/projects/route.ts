import { NextRequest, NextResponse } from 'next/server';
import { getStorageAdapter } from '@/lib/storage';
import { revalidatePortfolioPaths } from '@/lib/media-cleanup';
import { slugify } from '@/lib/utils';
import type {
  ProjectInput,
  ProjectStatus,
  WorkspaceCategory,
} from '@/types/portfolio';

export const dynamic = 'force-dynamic';

const VALID_CATEGORIES: WorkspaceCategory[] = ['cad', 'webdev', 'admin-docs'];
const VALID_STATUSES: ProjectStatus[] = ['completed', 'in-progress', 'archived', 'concept'];

function isWorkspaceCategory(value: unknown): value is WorkspaceCategory {
  return typeof value === 'string' && VALID_CATEGORIES.includes(value as WorkspaceCategory);
}

function isProjectStatus(value: unknown): value is ProjectStatus {
  return typeof value === 'string' && VALID_STATUSES.includes(value as ProjectStatus);
}

export async function GET(request: NextRequest) {
  try {
    const categoryParam = request.nextUrl.searchParams.get('category');
    let category: WorkspaceCategory | undefined;

    if (categoryParam && categoryParam !== 'all') {
      if (!isWorkspaceCategory(categoryParam)) {
        return NextResponse.json(
          { error: `Kategori tidak valid. Gunakan: ${VALID_CATEGORIES.join(', ')}` },
          { status: 400 }
        );
      }
      category = categoryParam;
    }

    const projects = await getStorageAdapter().listProjects(category);
    return NextResponse.json({ projects, count: projects.length });
  } catch (err) {
    console.error('[GET /api/projects] Error:', err);
    return NextResponse.json(
      { error: 'Gagal memuat daftar proyek.' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Body JSON tidak valid.' }, { status: 400 });
    }

    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (!title) {
      return NextResponse.json({ error: 'Field "title" wajib diisi.' }, { status: 400 });
    }

    if (!isWorkspaceCategory(body.category)) {
      return NextResponse.json(
        { error: `Field "category" wajib salah satu dari: ${VALID_CATEGORIES.join(', ')}` },
        { status: 400 }
      );
    }

    const status: ProjectStatus = isProjectStatus(body.status) ? body.status : 'completed';
    const rawSlug = typeof body.slug === 'string' ? body.slug.trim() : '';
    const slug = slugify(rawSlug || title);
    if (!slug) {
      return NextResponse.json({ error: 'Slug tidak dapat dibuat dari judul.' }, { status: 400 });
    }

    const tags = Array.isArray(body.tags)
      ? body.tags.filter((t): t is string => typeof t === 'string').map((t) => t.trim()).filter(Boolean)
      : [];

    const images = Array.isArray(body.images)
      ? body.images.filter((i): i is string => typeof i === 'string').map((i) => i.trim()).filter(Boolean)
      : [];

    const credits = Array.isArray(body.credits)
      ? body.credits.filter(
          (c): c is { name: string; role: string; url?: string } =>
            Boolean(c && typeof c === 'object' && typeof (c as Record<string, unknown>).name === 'string')
        )
      : [];

    const defaultThumbnailByCategory: Record<WorkspaceCategory, string> = {
      cad: '/samples/cad-planetary-gearbox.svg',
      webdev: '/samples/web-portfolio-engine.svg',
      'admin-docs': '/samples/office-word-sop.svg',
    };

    const thumbnail = typeof body.thumbnail === 'string' ? body.thumbnail.trim() : '';
    const dateStr =
      typeof body.date === 'string' && body.date.trim()
        ? body.date.trim()
        : new Date().toISOString().slice(0, 10);

    const input: ProjectInput = {
      ...(typeof body.id === 'string' && body.id.trim() ? { id: body.id.trim() } : {}),
      slug,
      title,
      subtitle: typeof body.subtitle === 'string' ? body.subtitle.trim() : '',
      category: body.category,
      summary: typeof body.summary === 'string' ? body.summary.trim() : title,
      description: typeof body.description === 'string' ? body.description.trim() : '',
      featured: Boolean(body.featured),
      status,
      date: dateStr,
      tags,
      thumbnail: thumbnail || images[0] || defaultThumbnailByCategory[body.category],
      images,
      credits,
      ...(typeof body.downloadUrl === 'string' && body.downloadUrl.trim()
        ? { downloadUrl: body.downloadUrl.trim() }
        : {}),
      order: typeof body.order === 'number' && Number.isFinite(body.order) ? body.order : 99,
      ...(body.cadMeta && typeof body.cadMeta === 'object'
        ? { cadMeta: body.cadMeta as ProjectInput['cadMeta'] }
        : {}),
      ...(body.webMeta && typeof body.webMeta === 'object'
        ? { webMeta: body.webMeta as ProjectInput['webMeta'] }
        : {}),
      ...(body.officeMeta && typeof body.officeMeta === 'object'
        ? { officeMeta: body.officeMeta as ProjectInput['officeMeta'] }
        : {}),
      ...(body.galleryMeta && typeof body.galleryMeta === 'object'
        ? { galleryMeta: body.galleryMeta as ProjectInput['galleryMeta'] }
        : {}),
    };

    const created = await getStorageAdapter().createProject(input);
    revalidatePortfolioPaths(created.category, created.slug);
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error('[POST /api/projects] Error:', err);
    return NextResponse.json(
      { error: 'Gagal membuat proyek baru.' },
      { status: 500 }
    );
  }
}
