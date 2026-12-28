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
  completed: 'bg-[#4CC38A]',
  'in-progress': 'bg-[#D29922]',
  concept: 'bg-[#A1A1A6]',
  archived: 'bg-[#85858B]',
};

const STATUS_LABEL: Record<ProjectItem['status'], string> = {
  completed: 'Production',
  'in-progress': 'In Progress',
  concept: 'Concept',
  archived: 'Archived',
};

function getProjectStack(project: ProjectItem): string[] {
  return project.webMeta?.stack?.length ? project.webMeta.stack : project.tags;
}

function TechStackRow({
  stack,
  limit = 4,
}: {
  stack: string[];
  limit?: number;
}) {
  const visible = stack.slice(0, limit);
  const extra = Math.max(0, stack.length - visible.length);

  if (visible.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {visible.map((tech) => (
        <TechBadge
          key={tech}
          name={tech}
          size="sm"
          className="max-w-[124px] rounded-[4px] border-[rgba(237,237,237,0.08)] bg-[#0F0F10] px-1.5 py-0.5 text-[11px] leading-[15px] text-[#EDEDED] hover:border-[rgba(237,237,237,0.16)]"
        />
      ))}
      {extra > 0 ? (
        <span className="inline-flex items-center rounded-[4px] border border-[rgba(237,237,237,0.08)] bg-[#0F0F10] px-1.5 py-0.5 font-mono text-[11px] leading-[15px] tabular-nums text-[#A1A1A6]">
          +{extra}
        </span>
      ) : null}
    </div>
  );
}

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
      const source = getProjectStack(project);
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
      const stack = getProjectStack(project);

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

  const wideProject = filteredProjects[0];
  const stackedProjects = filteredProjects.slice(1, 3);
  const bottomProjects = filteredProjects.slice(3);

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-[#141415] text-[#EDEDED]">
      {/* Tall Static Silk Background (scrolls naturally with the full page) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/silk-bg.webp"
          alt=""
          className="h-full w-full object-cover object-top"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0F0F10]/30 via-[#0F0F10]/55 to-[#141415]/90" />
      </div>

      <WorkspaceNav active="webdev" />

      <main className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-4 px-6 pt-[72px] pb-10 sm:px-8 sm:pt-[76px] lg:px-10">
        {/* Asymmetric Editorial Header */}
        <section className="grid grid-cols-1 items-end gap-3 border-b border-[rgba(237,237,237,0.08)] pb-3.5 lg:grid-cols-12">
          <div className="flex flex-col gap-0.5 lg:col-span-4">
            <h1 className="font-sans text-[20px] font-medium leading-[1.15] tracking-[-0.02em] text-[#EDEDED] sm:text-[22px]">
              Web &amp; App Dev
            </h1>
            <p className="max-w-md text-[12px] leading-[18px] text-[#A1A1A6]">
              Aplikasi pilihan, sistem full-stack, dan arsitektur perangkat lunak
            </p>
          </div>

          <div className="flex flex-col gap-2 lg:col-span-8 lg:items-end">
            {/* Search Input */}
            <div className="relative w-full sm:w-56">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#85858B]"
                strokeWidth={1.5}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari proyek"
                aria-label="Cari proyek Web & App Dev"
                className="h-8 w-full rounded-[6px] border border-[rgba(237,237,237,0.08)] bg-[#232325] pl-8 pr-7 text-[12px] leading-[18px] text-[#EDEDED] placeholder:text-[#85858B] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(237,237,237,0.16)] focus:border-[#C9BFFF] focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-[4px] text-[#85858B] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-[#EDEDED] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
              ) : null}
            </div>

            {/* Official-Icon Tech Stack Filter Bar */}
            {availableTags.length > 0 ? (
              <div
                aria-label="Filter tech stack"
                className="flex flex-wrap items-center gap-1.5 lg:justify-end"
              >
                <button
                  type="button"
                  onClick={() => setSelectedTag('all')}
                  className={cn(
                    'inline-flex h-7 shrink-0 items-center gap-1.5 rounded-[6px] border px-2.5 text-[11px] leading-[14px] tabular-nums transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]',
                    selectedTag === 'all'
                      ? 'border-[#EDEDED] bg-[#EDEDED] font-semibold text-[#141415] hover:bg-[#DCDCE0]'
                      : 'border-[rgba(237,237,237,0.08)] bg-[#19191B] font-medium text-[#A1A1A6] hover:border-[rgba(237,237,237,0.16)] hover:bg-[#232325] hover:text-[#EDEDED]'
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
                        'inline-flex h-7 shrink-0 items-center gap-1.5 rounded-[6px] border px-2.5 text-[11px] leading-[14px] font-medium transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]',
                        active
                          ? 'border-[#C9BFFF] bg-[#232325] text-[#EDEDED]'
                          : 'border-[rgba(237,237,237,0.08)] bg-[#19191B] text-[#A1A1A6] hover:border-[rgba(237,237,237,0.16)] hover:bg-[#232325] hover:text-[#EDEDED]'
                      )}
                    >
                      <TechIcon name={tag} size={13} />
                      <span>{tag}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        </section>

        {/* Asymmetric Editorial Rhythm Grid */}
        {filteredProjects.length === 0 ? (
          <div className="rounded-[12px] border border-[rgba(237,237,237,0.08)] bg-[#19191B] px-6 py-12 text-center">
            <div className="mx-auto mb-3 flex h-9 w-9 items-center justify-center rounded-[8px] border border-[rgba(237,237,237,0.08)] bg-[#232325] text-[#85858B]">
              <Code2 className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <p className="font-sans text-[16px] font-medium text-[#EDEDED]">
              Tidak ada proyek yang cocok
            </p>
            <p className="mt-1.5 text-[12px] leading-[18px] text-[#A1A1A6]">
              Coba ubah kata kunci pencarian atau pilih filter teknologi lain.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedTag('all');
              }}
              className="mt-4 inline-flex h-8 items-center rounded-[6px] bg-[#EDEDED] px-3.5 text-[12px] font-semibold text-[#141415] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#DCDCE0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
            >
              Reset filter
            </button>
          </div>
        ) : (
          <section aria-label="Galeri proyek" className="flex flex-col gap-3">
            {/* Top Row: Wide Showcase Card (7 cols) + 2 Compact Stacked Cards (5 cols) */}
            {wideProject ? (
              <div className="grid grid-cols-1 items-stretch gap-3 lg:grid-cols-12">
                {/* Wide Showcase Card */}
                <Link
                  href={`/webdev/${wideProject.slug}`}
                  className={cn(
                    'group flex h-full flex-col justify-between overflow-hidden rounded-[12px] border border-[rgba(237,237,237,0.08)] bg-[#19191B] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(237,237,237,0.16)] hover:bg-[#232325] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]',
                    stackedProjects.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'
                  )}
                >
                  <div>
                    <div className="p-2 pb-0">
                      <div className="relative h-[184px] w-full overflow-hidden rounded-[6px] border border-[rgba(237,237,237,0.08)] bg-[#0F0F10]">
                        {wideProject.thumbnail ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={wideProject.thumbnail}
                            alt={wideProject.title}
                            className="h-full w-full object-cover object-top"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[#85858B]">
                            <Code2 className="h-4 w-4" strokeWidth={1.5} />
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="px-3.5 pt-2.5 pb-2">
                      <div className="mb-1 inline-flex items-center gap-1.5 font-mono text-[11px] leading-[14px] text-[#A1A1A6]">
                        <span
                          className={cn(
                            'h-1.5 w-1.5 rounded-full',
                            STATUS_DOT[wideProject.status]
                          )}
                        />
                        <span>{STATUS_LABEL[wideProject.status]}</span>
                        <span className="text-[#85858B]">·</span>
                        <time className="tabular-nums text-[#85858B]">
                          {formatDateID(wideProject.date)}
                        </time>
                      </div>
                      <h2 className="font-sans text-[15px] font-medium leading-[1.25] tracking-[-0.01em] text-[#EDEDED]">
                        {wideProject.title}
                      </h2>
                      {wideProject.subtitle ? (
                        <p className="mt-0.5 line-clamp-1 text-[12px] leading-[17px] text-[#A1A1A6]">
                          {wideProject.subtitle}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-end justify-between gap-2.5 px-3.5 pb-3 pt-1">
                    <TechStackRow stack={getProjectStack(wideProject)} limit={5} />
                    <span
                      aria-hidden="true"
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-[#EDEDED] text-[#141415] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:bg-[#DCDCE0]"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </span>
                  </div>
                </Link>

                {/* Stacked Compact Cards (Right 5 cols) */}
                {stackedProjects.length > 0 ? (
                  <div className="flex flex-col gap-3 lg:col-span-5">
                    {stackedProjects.map((project) => (
                      <Link
                        key={project.id}
                        href={`/webdev/${project.slug}`}
                        className="group flex flex-1 flex-col justify-between gap-2.5 rounded-[12px] border border-[rgba(237,237,237,0.08)] bg-[#19191B] p-3 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(237,237,237,0.16)] hover:bg-[#232325] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
                      >
                        <div className="flex flex-col gap-2.5 sm:flex-row">
                          <div className="aspect-[16/10] w-full shrink-0 overflow-hidden rounded-[6px] border border-[rgba(237,237,237,0.08)] bg-[#0F0F10] sm:h-[64px] sm:w-[104px] sm:aspect-auto">
                            {project.thumbnail ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={project.thumbnail}
                                alt={project.title}
                                loading="lazy"
                                className="h-full w-full object-cover object-top"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[#85858B]">
                                <Code2 className="h-4 w-4" strokeWidth={1.5} />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="mb-0.5 inline-flex items-center gap-1.5 font-mono text-[11px] leading-[14px] text-[#A1A1A6]">
                              <span
                                className={cn(
                                  'h-1.5 w-1.5 rounded-full',
                                  STATUS_DOT[project.status]
                                )}
                              />
                              <span>{STATUS_LABEL[project.status]}</span>
                              <span className="text-[#85858B]">·</span>
                              <time className="tabular-nums text-[#85858B]">
                                {formatDateID(project.date)}
                              </time>
                            </div>
                            <h3 className="line-clamp-1 font-sans text-[13.5px] font-medium leading-[1.25] text-[#EDEDED]">
                              {project.title}
                            </h3>
                            {project.subtitle ? (
                              <p className="mt-0.5 line-clamp-1 text-[11.5px] leading-[16px] text-[#A1A1A6]">
                                {project.subtitle}
                              </p>
                            ) : null}
                          </div>
                        </div>

                        <div className="flex items-end justify-between gap-2.5">
                          <TechStackRow stack={getProjectStack(project)} limit={3} />
                          <span
                            aria-hidden="true"
                            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-[#EDEDED] text-[#141415] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:bg-[#DCDCE0]"
                          >
                            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* Bottom Row: 3-Column Editorial Cards */}
            {bottomProjects.length > 0 ? (
              <div className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-2 lg:grid-cols-3">
                {bottomProjects.map((project) => (
                  <Link
                    key={project.id}
                    href={`/webdev/${project.slug}`}
                    className="group flex h-full flex-col justify-between gap-2.5 rounded-[12px] border border-[rgba(237,237,237,0.08)] bg-[#19191B] p-3 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(237,237,237,0.16)] hover:bg-[#232325] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
                  >
                    <div>
                      <div className="mb-2.5 h-[116px] w-full overflow-hidden rounded-[6px] border border-[rgba(237,237,237,0.08)] bg-[#0F0F10]">
                        {project.thumbnail ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={project.thumbnail}
                            alt={project.title}
                            loading="lazy"
                            className="h-full w-full object-cover object-top"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[#85858B]">
                            <Code2 className="h-4 w-4" strokeWidth={1.5} />
                          </div>
                        )}
                      </div>

                      <div className="mb-0.5 inline-flex items-center gap-1.5 font-mono text-[11px] leading-[14px] text-[#A1A1A6]">
                        <span
                          className={cn(
                            'h-1.5 w-1.5 rounded-full',
                            STATUS_DOT[project.status]
                          )}
                        />
                        <span>{STATUS_LABEL[project.status]}</span>
                        <span className="text-[#85858B]">·</span>
                        <time className="tabular-nums text-[#85858B]">
                          {formatDateID(project.date)}
                        </time>
                      </div>

                      <h3 className="line-clamp-1 font-sans text-[13.5px] font-medium leading-[1.25] text-[#EDEDED]">
                        {project.title}
                      </h3>
                      {project.subtitle ? (
                        <p className="mt-0.5 line-clamp-1 text-[11.5px] leading-[16px] text-[#A1A1A6]">
                          {project.subtitle}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex items-end justify-between gap-2.5 pt-0.5">
                      <TechStackRow stack={getProjectStack(project)} limit={3} />
                      <span
                        aria-hidden="true"
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-[#EDEDED] text-[#141415] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:bg-[#DCDCE0]"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : null}
          </section>
        )}
      </main>

      <Footer profile={profile} settings={settings} />
    </div>
  );
}
