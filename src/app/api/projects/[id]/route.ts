import { NextRequest, NextResponse } from 'next/server';
import { getStorageAdapter } from '@/lib/storage';
import { slugify } from '@/lib/utils';
import type { ProjectItem, ProjectStatus, WorkspaceCategory } from '@/types/portfolio';

export const dynamic = 'force-dynamic';

const VALID_CATEGORIES: WorkspaceCategory[] = ['cad', 'webdev', 'admin-docs', 'gallery'];
const VALID_STATUSES: ProjectStatus[] = ['completed', 'in-progress', 'archived', 'concept'];

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const project = await getStorageAdapter().getProjectById(id);
    if (!project) {
      return NextResponse.json({ error: 'Proyek tidak ditemukan.' }, { status: 404 });
    }
    return NextResponse.json(project);
  } catch (err) {
    console.error('[GET /api/projects/[id]] Error:', err);
    return NextResponse.json({ error: 'Gagal memuat detail proyek.' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Body JSON tidak valid.' }, { status: 400 });
    }

    const patch: Partial<ProjectItem> = {};

    if ('title' in body) {
      if (typeof body.title !== 'string' || !body.title.trim()) {
        return NextResponse.json({ error: 'Field "title" tidak boleh kosong.' }, { status: 400 });
      }
      patch.title = body.title.trim();
    }

    if ('slug' in body && typeof body.slug === 'string') {
      const s = slugify(body.slug);
      if (!s) {
        return NextResponse.json({ error: 'Field "slug" tidak valid.' }, { status: 400 });
      }
      patch.slug = s;
    }

    if ('category' in body) {
      if (
        typeof body.category !== 'string' ||
        !VALID_CATEGORIES.includes(body.category as WorkspaceCategory)
      ) {
        return NextResponse.json(
          { error: `Kategori tidak valid. Gunakan: ${VALID_CATEGORIES.join(', ')}` },
          { status: 400 }
        );
      }
      patch.category = body.category as WorkspaceCategory;
    }

    if ('status' in body) {
      if (
        typeof body.status !== 'string' ||
        !VALID_STATUSES.includes(body.status as ProjectStatus)
      ) {
        return NextResponse.json(
          { error: `Status tidak valid. Gunakan: ${VALID_STATUSES.join(', ')}` },
          { status: 400 }
        );
      }
      patch.status = body.status as ProjectStatus;
    }

    if (typeof body.subtitle === 'string') patch.subtitle = body.subtitle.trim();
    if (typeof body.summary === 'string') patch.summary = body.summary.trim();
    if (typeof body.description === 'string') patch.description = body.description.trim();
    if (typeof body.featured === 'boolean') patch.featured = body.featured;
    if (typeof body.date === 'string') patch.date = body.date.trim();
    if (typeof body.thumbnail === 'string') patch.thumbnail = body.thumbnail.trim();
    if (typeof body.downloadUrl === 'string') patch.downloadUrl = body.downloadUrl.trim() || undefined;
    if (typeof body.order === 'number' && Number.isFinite(body.order)) patch.order = body.order;

    if (Array.isArray(body.tags)) {
      patch.tags = body.tags
        .filter((t): t is string => typeof t === 'string')
        .map((t) => t.trim())
        .filter(Boolean);
    }

    if (Array.isArray(body.images)) {
      patch.images = body.images
        .filter((i): i is string => typeof i === 'string')
        .map((i) => i.trim())
        .filter(Boolean);
    }

    if (Array.isArray(body.credits)) {
      patch.credits = body.credits.filter(
        (c): c is { name: string; role: string; url?: string } =>
          Boolean(c && typeof c === 'object' && typeof (c as Record<string, unknown>).name === 'string')
      );
    }

    if ('cadMeta' in body) {
      patch.cadMeta =
        body.cadMeta && typeof body.cadMeta === 'object'
          ? (body.cadMeta as ProjectItem['cadMeta'])
          : undefined;
    }
    if ('webMeta' in body) {
      patch.webMeta =
        body.webMeta && typeof body.webMeta === 'object'
          ? (body.webMeta as ProjectItem['webMeta'])
          : undefined;
    }
    if ('officeMeta' in body) {
      patch.officeMeta =
        body.officeMeta && typeof body.officeMeta === 'object'
          ? (body.officeMeta as ProjectItem['officeMeta'])
          : undefined;
    }
    if ('galleryMeta' in body) {
      patch.galleryMeta =
        body.galleryMeta && typeof body.galleryMeta === 'object'
          ? (body.galleryMeta as ProjectItem['galleryMeta'])
          : undefined;
    }

    const updated = await getStorageAdapter().updateProject(id, patch);
    if (!updated) {
      return NextResponse.json({ error: 'Proyek tidak ditemukan.' }, { status: 404 });
    }
    return NextResponse.json(updated);
  } catch (err) {
    console.error('[PUT /api/projects/[id]] Error:', err);
    return NextResponse.json({ error: 'Gagal memperbarui proyek.' }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const deleted = await getStorageAdapter().deleteProject(id);
    if (!deleted) {
      return NextResponse.json({ error: 'Proyek tidak ditemukan.' }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    console.error('[DELETE /api/projects/[id]] Error:', err);
    return NextResponse.json({ error: 'Gagal menghapus proyek.' }, { status: 500 });
  }
}
