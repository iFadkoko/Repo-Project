import { NextRequest, NextResponse } from 'next/server';
import { getStorageAdapter } from '@/lib/storage';
import { revalidatePortfolioPaths } from '@/lib/media-cleanup';
import type { CadThemeMode, SiteSettings } from '@/types/portfolio';

export const dynamic = 'force-dynamic';

const VALID_CAD_THEMES: CadThemeMode[] = ['autocad', 'solidworks'];
const VALID_STANDARDS: ('ISO' | 'ANSI')[] = ['ISO', 'ANSI'];
const VALID_DRIVERS: ('sqlite' | 'json' | 'supabase')[] = ['sqlite', 'json', 'supabase'];

export async function GET() {
  try {
    const settings = await getStorageAdapter().getSettings();
    return NextResponse.json(settings);
  } catch (err) {
    console.error('[GET /api/settings] Error:', err);
    return NextResponse.json({ error: 'Gagal memuat pengaturan.' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Body JSON tidak valid.' }, { status: 400 });
    }

    const patch: Partial<SiteSettings> = {};

    if (typeof body.siteName === 'string') patch.siteName = body.siteName.trim();
    if (typeof body.siteSubtitle === 'string') patch.siteSubtitle = body.siteSubtitle.trim();
    if (typeof body.repoUrl === 'string') patch.repoUrl = body.repoUrl.trim();
    if (typeof body.netlifySiteUrl === 'string') patch.netlifySiteUrl = body.netlifySiteUrl.trim();
    if (typeof body.footerNote === 'string') patch.footerNote = body.footerNote.trim();

    if ('defaultCadTheme' in body) {
      if (
        typeof body.defaultCadTheme !== 'string' ||
        !VALID_CAD_THEMES.includes(body.defaultCadTheme as CadThemeMode)
      ) {
        return NextResponse.json(
          { error: 'defaultCadTheme harus "autocad" atau "solidworks".' },
          { status: 400 }
        );
      }
      patch.defaultCadTheme = body.defaultCadTheme as CadThemeMode;
    }

    if ('drawingStandard' in body) {
      if (
        typeof body.drawingStandard !== 'string' ||
        !VALID_STANDARDS.includes(body.drawingStandard as 'ISO' | 'ANSI')
      ) {
        return NextResponse.json(
          { error: 'drawingStandard harus "ISO" atau "ANSI".' },
          { status: 400 }
        );
      }
      patch.drawingStandard = body.drawingStandard as 'ISO' | 'ANSI';
    }

    if ('storageDriver' in body) {
      if (
        typeof body.storageDriver !== 'string' ||
        !VALID_DRIVERS.includes(body.storageDriver as 'sqlite' | 'json' | 'supabase')
      ) {
        return NextResponse.json(
          { error: 'storageDriver harus "sqlite", "json", atau "supabase".' },
          { status: 400 }
        );
      }
      patch.storageDriver = body.storageDriver as 'sqlite' | 'json' | 'supabase';
    }

    const updated = await getStorageAdapter().updateSettings(patch);
    revalidatePortfolioPaths();
    return NextResponse.json(updated);
  } catch (err) {
    console.error('[PUT /api/settings] Error:', err);
    return NextResponse.json({ error: 'Gagal menyimpan pengaturan.' }, { status: 500 });
  }
}
