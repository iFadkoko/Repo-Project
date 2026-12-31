import { NextRequest, NextResponse } from 'next/server';
import { getStorageAdapter } from '@/lib/storage';
import { revalidatePortfolioPaths } from '@/lib/media-cleanup';
import type { PortfolioProfile, PortfolioSkillGroup } from '@/types/portfolio';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const profile = await getStorageAdapter().getProfile();
    return NextResponse.json(profile);
  } catch (err) {
    console.error('[GET /api/profile] Error:', err);
    return NextResponse.json({ error: 'Gagal memuat profil.' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Body JSON tidak valid.' }, { status: 400 });
    }

    const patch: Partial<PortfolioProfile> = {};
    const stringFields: (keyof Omit<PortfolioProfile, 'skills'>)[] = [
      'name',
      'role',
      'tagline',
      'bio',
      'location',
      'email',
      'github',
      'dribbble',
      'linkedin',
      'website',
      'availability',
    ];

    for (const key of stringFields) {
      if (typeof body[key] === 'string') {
        patch[key] = (body[key] as string).trim();
      }
    }

    if (Array.isArray(body.skills)) {
      const cleanedSkills: PortfolioSkillGroup[] = [];
      for (const entry of body.skills) {
        if (!entry || typeof entry !== 'object') continue;
        const group = typeof (entry as Record<string, unknown>).group === 'string'
          ? ((entry as Record<string, unknown>).group as string).trim()
          : '';
        const rawItems = (entry as Record<string, unknown>).items;
        const items = Array.isArray(rawItems)
          ? rawItems.filter((i): i is string => typeof i === 'string').map((i) => i.trim()).filter(Boolean)
          : [];
        if (group) {
          cleanedSkills.push({ group, items });
        }
      }
      patch.skills = cleanedSkills;
    }

    const updated = await getStorageAdapter().updateProfile(patch);
    revalidatePortfolioPaths();
    return NextResponse.json(updated);
  } catch (err) {
    console.error('[PUT /api/profile] Error:', err);
    return NextResponse.json({ error: 'Gagal menyimpan profil.' }, { status: 500 });
  }
}
