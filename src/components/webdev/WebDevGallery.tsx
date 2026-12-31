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
          className="border-[rgba(255,255,255,0.10)] bg-[#000000] text-[#EDEDED]"
        />
      ))}
      {extra > 0 ? (
        <span className="px-1 font-mono text-[12px] leading-[16px] tabular-nums text-[#85858B]">
          +{extra}
        </span>
      ) : null}
    </div>
  );
}

function SecondaryProjectCard({
  project,
  indexLabel,
  stackLimit = 3,
  mediaAspect = 'aspect-[16/9]',
}: {
  project: ProjectItem;
  indexLabel: string;
  stackLimit?: number;
  mediaAspect?: string;
}) {
  return (
    <Link
      href={`/webdev/${project.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-[14px] border border-[rgba(255,255,255,0.10)] bg-[#0A0A0A] transition-[border-color,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(255,255,255,0.20)] hover:bg-[#111111] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
    >
      <div className="p-2 pb-0">
        <div
          className={cn(
            'w-full overflow-hidden rounded-[6px] border border-[rgba(255,255,255,0.10)] bg-[#000000]',
            mediaAspect
          )}
        >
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
      </div>

      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-[12px] leading-[16px] tabular-nums">
            <span className="text-[#85858B]">{indexLabel}</span>
            <span className="text-[#85858B]">·</span>
            <span className="inline-flex items-center gap-1.5 text-[#A1A1A6]">
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  STATUS_DOT[project.status]
                )}
              />
              <span>{STATUS_LABEL[project.status]}</span>
            </span>
            <span className="text-[#85858B]">·</span>
            <time className="text-[#85858B]">
              {formatDateID(project.date)}
            </time>
          </div>

          <h3 className="mt-2 line-clamp-2 font-sans text-[15px] font-medium leading-[22px] text-[#EDEDED]">
            {project.title}
          </h3>
          {project.subtitle ? (
            <p className="mt-1 line-clamp-2 text-[13px] leading-[18px] text-[#A1A1A6]">
              {project.subtitle}
            </p>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[rgba(255,255,255,0.10)] pt-3">
          <TechStackRow stack={getProjectStack(project)} limit={stackLimit} />
          <ArrowUpRight
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-[#85858B] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:text-[#EDEDED]"
            strokeWidth={1.5}
          />
        </div>
      </div>
    </Link>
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
      .slice(0, 7)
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

  const featuredProject = filteredProjects[0];
  const mediumProjects = filteredProjects.slice(1, 3);
  const bottomProjects = filteredProjects.slice(3);

  return (
    <div className="flex min-h-screen flex-col bg-[#000000] text-[#EDEDED]">
      <WorkspaceNav active="webdev" />

      <main className="mx-auto flex w-full max-w-[1160px] flex-1 flex-col gap-6 px-6 pb-12 pt-20 sm:px-8">
        {/* Editorial Header */}
        <section className="flex flex-col gap-4 border-b border-[rgba(255,255,255,0.10)] pb-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="font-sans text-[24px] font-medium leading-[1.15] tracking-[-0.02em] text-[#EDEDED] sm:text-[28px]">
                Web &amp; App Dev
              </h1>
              <p className="mt-1 max-w-xl text-[13px] leading-[20px] text-[#A1A1A6]">
                Aplikasi web, desktop, mobile, dan IoT beserta catatan arsitekturnya
              </p>
            </div>

            <div className="relative w-full sm:w-56">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#85858B]"
                strokeWidth={1.5}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari proyek"
                aria-label="Cari proyek Web & App Dev"
                className="h-8 w-full rounded-[8px] border border-[rgba(255,255,255,0.10)] bg-[#0A0A0A] pl-8 pr-8 text-[13px] leading-[20px] text-[#EDEDED] placeholder:text-[#85858B] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(255,255,255,0.20)] focus:border-[#C9BFFF] focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-[4px] text-[#85858B] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-[#EDEDED] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              ) : null}
            </div>
          </div>

          {availableTags.length > 0 ? (
            <div
              aria-label="Filter teknologi"
              className="flex flex-wrap items-center gap-2"
            >
              <button
                type="button"
                onClick={() => setSelectedTag('all')}
                className={cn(
                  'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[8px] border px-2.5 text-[12px] font-medium leading-[16px] tabular-nums transition-[background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]',
                  selectedTag === 'all'
                    ? 'border-[#C9BFFF]/60 bg-[#161616] text-[#EDEDED] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                    : 'border-[rgba(255,255,255,0.10)] bg-[#0A0A0A] text-[#A1A1A6] hover:border-[rgba(255,255,255,0.20)] hover:bg-[#161616] hover:text-[#EDEDED]'
                )}
              >
                <span>Semua</span>
                <span className="font-mono text-[#85858B]">{projects.length}</span>
              </button>
              {availableTags.map((tag) => {
                const active = selectedTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSelectedTag(active ? 'all' : tag)}
                    className={cn(
                      'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[8px] border px-2.5 text-[12px] font-medium leading-[16px] transition-[background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]',
                      active
                        ? 'border-[#C9BFFF]/60 bg-[#161616] text-[#EDEDED] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                        : 'border-[rgba(255,255,255,0.10)] bg-[#0A0A0A] text-[#A1A1A6] hover:border-[rgba(255,255,255,0.20)] hover:bg-[#161616] hover:text-[#EDEDED]'
                    )}
                  >
                    <TechIcon name={tag} size={14} />
                    <span>{tag}</span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </section>

        {/* Asymmetric Showcase Rhythm Grid */}
        {filteredProjects.length === 0 ? (
          <div className="rounded-[14px] border border-[rgba(255,255,255,0.10)] bg-[#0A0A0A] px-6 py-12 text-center">
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-[8px] border border-[rgba(255,255,255,0.10)] bg-[#161616] text-[#85858B]">
              <Code2 className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <p className="font-sans text-[15px] font-medium leading-[22px] text-[#EDEDED]">
              Tidak ada proyek yang cocok
            </p>
            <p className="mt-1 text-[13px] leading-[20px] text-[#A1A1A6]">
              Coba ubah kata kunci pencarian atau pilih filter teknologi lain.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedTag('all');
              }}
              className="mt-5 inline-flex h-8 items-center rounded-[8px] bg-[#EDEDED] px-3.5 text-[13px] font-medium text-[#000000] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#DCDCE0] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
            >
              Reset filter
            </button>
          </div>
        ) : (
          <section aria-label="Galeri proyek" className="flex flex-col gap-4">
            {/* Row 1: Featured Lead Project Split (6/6, 16:9) */}
            {featuredProject ? (
              <Link
                href={`/webdev/${featuredProject.slug}`}
                className="group grid grid-cols-1 overflow-hidden rounded-[14px] border border-[rgba(255,255,255,0.10)] bg-[#0A0A0A] transition-[border-color,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(255,255,255,0.20)] hover:bg-[#111111] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF] lg:grid-cols-12"
              >
                <div className="p-2 lg:col-span-6">
                  <div className="aspect-[16/9] w-full overflow-hidden rounded-[6px] border border-[rgba(255,255,255,0.10)] bg-[#000000]">
                    {featuredProject.thumbnail ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={featuredProject.thumbnail}
                        alt={featuredProject.title}
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#85858B]">
                        <Code2 className="h-4 w-4" strokeWidth={1.5} />
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-4 p-5 lg:col-span-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[12px] leading-[16px] tabular-nums text-[#A1A1A6]">
                      <span className="text-[#85858B]">01</span>
                      <span className="text-[#85858B]">·</span>
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className={cn(
                            'h-1.5 w-1.5 rounded-full',
                            STATUS_DOT[featuredProject.status]
                          )}
                        />
                        <span>{STATUS_LABEL[featuredProject.status]}</span>
                      </span>
                      <span className="text-[#85858B]">·</span>
                      <time className="text-[#85858B]">
                        {formatDateID(featuredProject.date)}
                      </time>
                    </div>

                    <h2 className="mt-2 font-sans text-[20px] font-medium leading-[26px] tracking-[-0.015em] text-[#EDEDED]">
                      {featuredProject.title}
                    </h2>
                    {featuredProject.subtitle ? (
                      <p className="mt-1 text-[13px] leading-[20px] text-[#A1A1A6]">
                        {featuredProject.subtitle}
                      </p>
                    ) : null}
                    {featuredProject.summary ? (
                      <p className="mt-2 line-clamp-2 text-[13px] leading-[20px] text-[#85858B]">
                        {featuredProject.summary}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-col gap-3 border-t border-[rgba(255,255,255,0.10)] pt-3">
                    <TechStackRow
                      stack={getProjectStack(featuredProject)}
                      limit={4}
                    />
                    <div className="flex items-center justify-between text-[12px] font-medium leading-[16px] text-[#A1A1A6] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:text-[#EDEDED]">
                      <span>Lihat dossier proyek</span>
                      <ArrowUpRight
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0"
                        strokeWidth={1.5}
                      />
                    </div>
                  </div>
                </div>
              </Link>
            ) : null}

            {/* Row 2: Two Medium Cards */}
            {mediumProjects.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {mediumProjects.map((project, idx) => (
                  <SecondaryProjectCard
                    key={project.id}
                    project={project}
                    indexLabel={String(idx + 2).padStart(2, '0')}
                    stackLimit={3}
                    mediaAspect="aspect-[16/9]"
                  />
                ))}
              </div>
            ) : null}

            {/* Row 3: Three Editorial Cards */}
            {bottomProjects.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {bottomProjects.map((project, idx) => (
                  <SecondaryProjectCard
                    key={project.id}
                    project={project}
                    indexLabel={String(idx + 4).padStart(2, '0')}
                    stackLimit={2}
                    mediaAspect="aspect-[16/10]"
                  />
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
