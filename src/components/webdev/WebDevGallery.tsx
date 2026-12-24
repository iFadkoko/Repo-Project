'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Code2, Search, X } from 'lucide-react';
import { WorkspaceNav } from '@/components/shared/WorkspaceNav';
import { Footer } from '@/components/shared/Footer';
import { TechBadge, TechIcon } from '@/components/webdev/TechIcons';
import type {
  PortfolioProfile,
  ProjectItem,
  SiteSettings,
} from '@/types/portfolio';
import { cn, formatDateID } from '@/lib/utils';

interface WebDevGalleryProps {
  projects: ProjectItem[];
  profile: PortfolioProfile;
  settings: SiteSettings;
}

const STATUS_DOT: Record<ProjectItem['status'], string> = {
  completed: 'bg-[#34D399]',
  'in-progress': 'bg-[#FBBF24]',
  concept: 'bg-[#C9BFFF]',
  archived: 'bg-[#938EA2]',
};

const STATUS_LABEL: Record<ProjectItem['status'], string> = {
  completed: 'Production',
  'in-progress': 'In Progress',
  concept: 'Concept',
  archived: 'Archived',
};

export function WebDevGallery({
  projects,
  profile,
  settings,
}: WebDevGalleryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('all');

  const availableTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const project of projects) {
      const source = project.webMeta?.stack?.length
        ? project.webMeta.stack
        : project.tags;
      for (const item of source) {
        const clean = item.trim();
        if (!clean) continue;
        counts.set(clean, (counts.get(clean) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 8)
      .map(([tag]) => tag);
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((project) => {
      const stack = project.webMeta?.stack?.length
        ? project.webMeta.stack
        : project.tags;

      const matchesTag =
        selectedTag === 'all' ||
        stack.some((item) => item.toLowerCase() === selectedTag.toLowerCase()) ||
        project.tags.some(
          (item) => item.toLowerCase() === selectedTag.toLowerCase()
        );

      if (!matchesTag) return false;
      if (!q) return true;

      const haystack = [
        project.title,
        project.subtitle,
        project.summary,
        ...stack,
        ...project.tags,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [projects, searchQuery, selectedTag]);

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-[#0A0814] text-[#E5E0EF]">
      {/* Tall Static Silk Background (scrolls naturally with the full page) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/silk-bg.webp"
          alt=""
          className="h-full w-full object-cover object-top"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/35 to-black/60" />
      </div>

      <WorkspaceNav active="webdev" />

      <main className="relative z-10 mx-auto w-full max-w-[1440px] flex-1 px-5 pt-[88px] pb-14 sm:px-8 sm:pt-[96px] lg:px-10 lg:pb-16">
        {/* Header & Search */}
        <div className="flex flex-col gap-5 pb-6 md:flex-row md:items-end md:justify-between md:pb-8">
          <div className="flex flex-col gap-1.5">
            <h1 className="font-display text-[26px] leading-[1.2] tracking-[-0.02em] text-[#E5E0EF] sm:text-[32px]">
              Web &amp; App Dev
            </h1>
            <p className="max-w-2xl text-[14px] leading-[1.6] text-[#C9C4D9]">
              Selected applications, full-stack systems, and software architectures.
            </p>
          </div>

          {/* Crisp Search Input */}
          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#938EA2]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari proyek atau tech stack..."
              aria-label="Cari proyek Web & App Dev"
              className="w-full rounded-[10px] border border-white/15 bg-white/[0.06] py-2.5 pl-10 pr-9 text-[13px] text-white placeholder:text-[#938EA2] transition-colors duration-150 ease-out focus:border-white/35 focus:bg-white/[0.1] focus:outline-none"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#938EA2] transition-colors hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        {/* Crisp Single-Row Tech Filter Bar */}
        {availableTags.length > 0 ? (
          <div
            aria-label="Filter tech stack"
            className="flex items-center gap-2 overflow-x-auto pb-6 sm:pb-8"
          >
            <button
              type="button"
              onClick={() => setSelectedTag('all')}
              className={cn(
                'inline-flex shrink-0 items-center rounded-[10px] border px-3.5 py-1.5 text-[12px] font-semibold transition-colors duration-150 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]',
                selectedTag === 'all'
                  ? 'border-white bg-white text-[#0D1117]'
                  : 'border-white/15 bg-white/[0.08] text-white/85 hover:border-white/30 hover:bg-white/[0.15] hover:text-white'
              )}
            >
              Semua ({projects.length})
            </button>
            {availableTags.map((tag) => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(active ? 'all' : tag)}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1.5 rounded-[10px] border px-3 py-1.5 text-[12px] font-medium transition-colors duration-150 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]',
                    active
                      ? 'border-white bg-white font-semibold text-[#0D1117]'
                      : 'border-white/15 bg-white/[0.08] text-white/85 hover:border-white/30 hover:bg-white/[0.15] hover:text-white'
                  )}
                >
                  <TechIcon name={tag} size={14} />
                  <span>{tag}</span>
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Project Gallery Grid */}
        {filteredProjects.length === 0 ? (
          <div className="mt-2 rounded-[10px] border border-white/15 bg-[#14121C] px-6 py-16 text-center">
            <Code2 className="mx-auto mb-3 h-7 w-7 text-[#938EA2]" />
            <p className="font-display text-[18px] text-white">
              Tidak ada proyek yang cocok
            </p>
            <p className="mt-1.5 text-[13px] text-[#C9C4D9]">
              Coba ubah kata kunci pencarian atau pilih filter teknologi lain.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedTag('all');
              }}
              className="mt-6 inline-flex items-center rounded-[10px] bg-white px-5 py-2.5 text-[13px] font-semibold text-[#0E0D17] transition-opacity duration-150 hover:opacity-90"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <section
            aria-label="Projects gallery"
            className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2"
          >
            {filteredProjects.map((project) => {
              const stack = project.webMeta?.stack?.length
                ? project.webMeta.stack
                : project.tags;
              const visibleStack = stack.slice(0, 5);
              const extraCount = Math.max(0, stack.length - visibleStack.length);

              return (
                <Link
                  key={project.id}
                  href={`/webdev/${project.slug}`}
                  className="group flex h-full flex-col overflow-hidden rounded-[10px] border border-white/15 bg-[#14121C] transition-colors duration-150 ease-out hover:border-white/30 hover:bg-[#191624] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
                >
                  {/* Wide Cropped Visual Preview (cropped top & bottom for sleek wide aspect) */}
                  <div className="p-2 pb-0">
                    <div className="relative aspect-[21/9] w-full overflow-hidden rounded-[6px] border border-white/[0.08] bg-[#0E0D17]">
                      {project.thumbnail ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={project.thumbnail}
                          alt={project.title}
                          loading="lazy"
                          className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[#938EA2]">
                          <Code2 className="h-6 w-6" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Compact Card Content: Title, 1-line Subtitle, Official Tech Icons & White Overview-Style Action */}
                  <div className="flex flex-1 flex-col p-3.5 sm:p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="truncate font-display text-[17px] leading-snug tracking-[-0.01em] text-white sm:text-[18px]">
                          {project.title}
                        </h2>
                        {project.subtitle ? (
                          <p className="mt-1 line-clamp-1 text-[12.5px] leading-[1.5] text-white/70">
                            {project.subtitle}
                          </p>
                        ) : null}
                      </div>
                      <span
                        aria-hidden="true"
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-white text-[#0D1117] transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </span>
                    </div>

                    {/* Official Tech Stack Icons Row */}
                    {visibleStack.length > 0 ? (
                      <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3.5">
                        {visibleStack.map((tech) => (
                          <TechBadge
                            key={tech}
                            name={tech}
                            size="sm"
                            className="max-w-[128px] rounded-[6px] border-white/15 bg-white/[0.08] px-2 py-0.5 text-[10.5px] text-white hover:border-white/30"
                          />
                        ))}
                        {extraCount > 0 ? (
                          <span className="inline-flex items-center rounded-[6px] border border-white/15 bg-white/[0.08] px-2 py-0.5 font-mono text-[10.5px] text-white/75">
                            +{extraCount}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </Link>
              );
            })}
          </section>
        )}
      </main>

      <Footer profile={profile} settings={settings} />
    </div>
  );
}
