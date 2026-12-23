'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Code2, Search, X } from 'lucide-react';
import { WorkspaceNav } from '@/components/shared/WorkspaceNav';
import { Footer } from '@/components/shared/Footer';
import { TechIcon } from '@/components/webdev/TechIcons';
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
  completed: 'bg-[#3FB950]',
  'in-progress': 'bg-[#D29922]',
  concept: 'bg-[#2F81F7]',
  archived: 'bg-[#6E7681]',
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
        project.tags.some((item) => item.toLowerCase() === selectedTag.toLowerCase());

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
    <div className="flex min-h-screen flex-col bg-[#0D1117] text-[#F0F2F5]">
      <WorkspaceNav active="webdev" />

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-6 border-b border-[#21262D] pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-[28px] font-semibold tracking-tight text-[#F0F2F5] sm:text-[32px]">
              Web &amp; App Dev
            </h1>
            <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-[#8B949E]">
              Koleksi aplikasi web, sistem full-stack, dan arsitektur perangkat lunak yang dirancang untuk performa dan keandalan.
            </p>
          </div>

          {/* Compact Search */}
          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E7681]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari proyek atau tech stack..."
              aria-label="Cari proyek Web & App Dev"
              className="w-full rounded-[6px] border border-[#30363D] bg-[#14171D] py-2 pl-9 pr-8 text-[13px] text-[#F0F2F5] placeholder:text-[#6E7681] transition-colors focus:border-[#2F81F7] focus:outline-none"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6E7681] hover:text-[#F0F2F5]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        {/* Optional Tech Filter Chips */}
        {availableTags.length > 0 ? (
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedTag('all')}
              className={cn(
                'inline-flex items-center rounded-[6px] border px-3 py-1.5 text-[12px] font-medium transition-colors',
                selectedTag === 'all'
                  ? 'border-[#30363D] bg-[#F0F2F5] text-[#0D1117]'
                  : 'border-[#21262D] bg-[#14171D] text-[#8B949E] hover:border-[#30363D] hover:text-[#F0F2F5]'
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
                    'inline-flex items-center gap-1.5 rounded-[6px] border px-2.5 py-1.5 text-[12px] font-medium transition-colors',
                    active
                      ? 'border-[#2F81F7] bg-[#2F81F7]/15 text-[#F0F2F5]'
                      : 'border-[#21262D] bg-[#14171D] text-[#8B949E] hover:border-[#30363D] hover:text-[#F0F2F5]'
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
          <div className="mt-10 rounded-[8px] border border-[#21262D] bg-[#14171D] px-6 py-14 text-center">
            <Code2 className="mx-auto mb-3 h-7 w-7 text-[#6E7681]" />
            <p className="text-[15px] font-medium text-[#F0F2F5]">
              Tidak ada proyek yang cocok
            </p>
            <p className="mt-1 text-[13px] text-[#8B949E]">
              Coba ubah kata kunci pencarian atau pilih filter teknologi lain.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedTag('all');
              }}
              className="mt-5 inline-flex items-center rounded-[6px] border border-[#30363D] bg-[#161B22] px-3.5 py-1.5 text-[12px] font-medium text-[#F0F2F5] transition-colors hover:border-[#8B949E]/60"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {filteredProjects.map((project) => {
              const stack = project.webMeta?.stack?.length
                ? project.webMeta.stack
                : project.tags;
              const visibleStack = stack.slice(0, 6);
              const extraCount = Math.max(0, stack.length - visibleStack.length);

              return (
                <Link
                  key={project.id}
                  href={`/webdev/${project.slug}`}
                  className="group flex flex-col overflow-hidden rounded-[8px] border border-[#21262D] bg-[#14171D] transition-colors hover:border-[#30363D]"
                >
                  {/* Crisp 16:10 Preview Thumbnail */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[#21262D] bg-[#0D1117]">
                    {project.thumbnail ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={project.thumbnail}
                        alt={project.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#6E7681]">
                        <Code2 className="h-8 w-8" />
                      </div>
                    )}
                  </div>

                  {/* Card Content */}
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#6E7681]">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className={cn(
                            'h-1.5 w-1.5 rounded-full',
                            STATUS_DOT[project.status]
                          )}
                        />
                        {STATUS_LABEL[project.status]}
                      </span>
                      <span>{formatDateID(project.date)}</span>
                    </div>

                    <h2 className="mt-2.5 text-[16px] font-semibold tracking-tight text-[#F0F2F5] transition-colors group-hover:text-white">
                      {project.title}
                    </h2>

                    <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[#8B949E]">
                      {project.summary}
                    </p>

                    {/* Official Tech Stack Icons Row */}
                    {visibleStack.length > 0 ? (
                      <div className="mb-5 mt-4 flex flex-wrap items-center gap-1.5">
                        {visibleStack.map((tech) => (
                          <span
                            key={tech}
                            title={tech}
                            className="inline-flex items-center gap-1.5 rounded-[5px] border border-[#21262D] bg-[#0D1117] px-2 py-1 font-mono text-[11px] text-[#8B949E]"
                          >
                            <TechIcon name={tech} size={13} />
                            <span className="max-w-[96px] truncate">{tech}</span>
                          </span>
                        ))}
                        {extraCount > 0 ? (
                          <span className="rounded-[5px] border border-[#21262D] bg-[#0D1117] px-2 py-1 font-mono text-[11px] text-[#6E7681]">
                            +{extraCount}
                          </span>
                        ) : null}
                      </div>
                    ) : (
                      <div className="mb-5" />
                    )}

                    {/* Clean CTA Footer */}
                    <div className="mt-auto flex items-center justify-between border-t border-[#21262D] pt-4 text-[13px] font-medium text-[#F0F2F5]">
                      <span className="transition-colors group-hover:text-[#2F81F7]">
                        Lihat Detail
                      </span>
                      <ArrowRight className="h-4 w-4 text-[#8B949E] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#2F81F7]" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>

      <Footer profile={profile} settings={settings} />
    </div>
  );
}
