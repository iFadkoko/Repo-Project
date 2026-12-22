'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Code2,
  FileCode2,
  GitBranch,
  Layers,
  MonitorPlay,
  Search,
  Server,
  Users,
  X,
} from 'lucide-react';
import { WorkspaceNav } from '@/components/shared/WorkspaceNav';
import { WebPreviewFrame } from '@/components/webdev/WebPreviewFrame';
import {
  ApiEndpointsView,
  ArchitectureView,
  CodeSnippetView,
  CreditsLinksView,
} from '@/components/webdev/CodeInspector';
import type {
  PortfolioProfile,
  ProjectItem,
  SiteSettings,
} from '@/types/portfolio';
import { cn, formatDateID } from '@/lib/utils';

type ViewTab = 'preview' | 'code' | 'api' | 'architecture' | 'credits';

interface WebDevIdeProps {
  projects: ProjectItem[];
  activeProject: ProjectItem;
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

function getGithubOwner(profile: PortfolioProfile, repoUrl?: string): string {
  const source = repoUrl || profile.github || '';
  const match = source.match(/github\.com\/([^/\s]+)/i);
  return match?.[1] || 'iFadkoko';
}

export function WebDevIde({
  projects,
  activeProject,
  profile,
  settings,
}: WebDevIdeProps) {
  const [activeTab, setActiveTab] = useState<ViewTab>('preview');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((p) => {
      const hay = [
        p.title,
        p.slug,
        p.subtitle,
        ...(p.webMeta?.stack ?? []),
        ...(p.tags ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [projects, searchQuery]);

  const owner = getGithubOwner(profile, activeProject.webMeta?.repoUrl || settings.repoUrl);
  const stack = activeProject.webMeta?.stack ?? activeProject.tags;
  const metrics = activeProject.webMeta?.metrics ?? [];
  const endpointsCount = activeProject.webMeta?.endpoints?.length ?? 0;

  const viewTabs: { id: ViewTab; label: string; icon: typeof MonitorPlay; badge?: number }[] = [
    { id: 'preview', label: 'Preview', icon: MonitorPlay },
    { id: 'code', label: 'Code Inspector', icon: FileCode2 },
    { id: 'architecture', label: 'Architecture', icon: Layers },
    { id: 'api', label: 'API', icon: Server, badge: endpointsCount > 0 ? endpointsCount : undefined },
    { id: 'credits', label: 'Credits', icon: Users },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#0D1117] text-[#F0F2F5]">
      <WorkspaceNav active="webdev" />

      {/* Mobile Repository Switcher Strip */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-[#21262D] bg-[#14171D] px-4 py-2.5 lg:hidden">
        <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-[#6E7681]">
          REPOS ({projects.length})
        </span>
        {projects.map((project) => {
          const isCurrent = project.slug === activeProject.slug;
          return (
            <Link
              key={project.slug}
              href={`/webdev/${project.slug}`}
              className={cn(
                'flex shrink-0 items-center gap-1.5 rounded-[6px] border px-2.5 py-1 font-mono text-[11px] transition-colors',
                isCurrent
                  ? 'border-[#30363D] bg-[#161B22] text-[#F0F2F5]'
                  : 'border-transparent bg-[#0D1117] text-[#8B949E]'
              )}
            >
              <span className={cn('h-1.5 w-1.5 rounded-full', STATUS_DOT[project.status])} />
              <span>{project.slug}</span>
            </Link>
          );
        })}
      </div>

      {/* Main Split Pane (0px radius + 1px #21262D divider) */}
      <div className="flex min-h-[calc(100vh-52px)] flex-1">
        {/* Left 280px Repository Rail */}
        <aside className="hidden w-[280px] shrink-0 flex-col border-r border-[#21262D] bg-[#0D1117] lg:flex">
          <div className="border-b border-[#21262D] p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#6E7681]">
                REPOSITORIES ({projects.length})
              </span>
              <span className="font-mono text-[10px] text-[#6E7681]">{owner}</span>
            </div>

            {/* Compact filter input */}
            <div className="relative mt-3">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6E7681]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter repositories..."
                className="w-full rounded-[6px] border border-[#21262D] bg-[#14171D] py-1.5 pl-8 pr-7 text-[12px] text-[#F0F2F5] placeholder:text-[#6E7681] focus:border-[#30363D] focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear filter"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#6E7681] hover:text-[#F0F2F5]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          </div>

          {/* Selectable Repository Rows */}
          <nav aria-label="Web Dev Repositories" className="flex-1 space-y-1 overflow-y-auto p-2.5">
            {filteredProjects.map((project) => {
              const isCurrent = project.slug === activeProject.slug;
              const rowStack = (project.webMeta?.stack ?? project.tags).slice(0, 3).join(' · ');

              return (
                <Link
                  key={project.slug}
                  href={`/webdev/${project.slug}`}
                  className={cn(
                    'group relative block rounded-[6px] px-3 py-2.5 transition-colors',
                    isCurrent
                      ? 'bg-[#161B22] text-[#F0F2F5]'
                      : 'text-[#8B949E] hover:bg-[#14171D] hover:text-[#F0F2F5]'
                  )}
                >
                  {/* 2px restrained #2F81F7 left active indicator */}
                  {isCurrent ? (
                    <span className="absolute bottom-1.5 left-0 top-1.5 w-[2px] rounded-r bg-[#2F81F7]" />
                  ) : null}

                  <div className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2">
                      <Code2
                        className={cn(
                          'h-3.5 w-3.5 shrink-0',
                          isCurrent ? 'text-[#2F81F7]' : 'text-[#6E7681] group-hover:text-[#8B949E]'
                        )}
                      />
                      <span className="truncate font-mono text-[12px] font-medium">
                        {project.slug}
                      </span>
                    </span>
                    <span
                      className={cn('h-1.5 w-1.5 shrink-0 rounded-full', STATUS_DOT[project.status])}
                      title={STATUS_LABEL[project.status]}
                    />
                  </div>

                  <div className="mt-1 truncate pl-[22px] text-[12px] text-[#8B949E]">
                    {project.title}
                  </div>

                  <div className="mt-1.5 truncate pl-[22px] font-mono text-[10px] text-[#6E7681]">
                    {rowStack}
                  </div>
                </Link>
              );
            })}

            {filteredProjects.length === 0 ? (
              <div className="rounded-[6px] border border-[#21262D] bg-[#14171D] p-4 text-center text-[12px] text-[#6E7681]">
                Tidak ada repositori yang cocok.
              </div>
            ) : null}
          </nav>

          {/* Subtle Rail Footer */}
          <div className="border-t border-[#21262D] px-4 py-3 font-mono text-[11px] text-[#6E7681]">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5">
                <GitBranch className="h-3 w-3" />
                main
              </span>
              <span>Static Export</span>
            </div>
          </div>
        </aside>

        {/* Right Spacious Showcase */}
        <main className="flex min-w-0 flex-1 flex-col bg-[#0D1117]">
          <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 py-6 sm:px-8 lg:px-10 lg:py-8">
            {/* Repo Path Eyebrow */}
            <div className="flex flex-wrap items-center gap-2 font-mono text-[12px] text-[#8B949E]">
              <span>{owner}</span>
              <span className="text-[#6E7681]">/</span>
              <span className="font-medium text-[#F0F2F5]">{activeProject.slug}</span>
              <span className="text-[#6E7681]">·</span>
              <span className="rounded-[4px] border border-[#30363D] bg-[#14171D] px-1.5 py-0.5 text-[10px] text-[#8B949E]">
                Public
              </span>
              <span className="text-[#6E7681]">·</span>
              <span className="text-[11px] text-[#6E7681]">Static Export</span>
              <span className="ml-auto hidden items-center gap-1.5 text-[11px] text-[#6E7681] sm:inline-flex">
                <span className={cn('h-1.5 w-1.5 rounded-full', STATUS_DOT[activeProject.status])} />
                {STATUS_LABEL[activeProject.status]} · {formatDateID(activeProject.date)}
              </span>
            </div>

            {/* Title, 1-line Summary & CTAs */}
            <div className="mt-3 flex flex-col justify-between gap-4 border-b border-[#21262D] pb-6 md:flex-row md:items-end">
              <div className="min-w-0 max-w-2xl">
                <h1 className="text-[24px] font-semibold leading-tight tracking-[-0.02em] text-[#F0F2F5]">
                  {activeProject.title}
                </h1>
                <p className="mt-1.5 line-clamp-2 text-[14px] leading-relaxed text-[#8B949E]">
                  {activeProject.summary}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {activeProject.webMeta?.liveUrl ? (
                  <a
                    href={activeProject.webMeta.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#F0F2F5] px-3.5 py-2 text-[13px] font-medium text-[#0D1117] transition-colors hover:bg-white"
                  >
                    Live Preview
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                ) : null}

                {activeProject.webMeta?.repoUrl ? (
                  <a
                    href={activeProject.webMeta.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#161B22] px-3.5 py-2 text-[13px] font-medium text-[#F0F2F5] transition-colors hover:border-[#8B949E]/60 hover:bg-[#1C2128]"
                  >
                    GitHub Repo
                    <ArrowRight className="h-3.5 w-3.5 text-[#8B949E]" />
                  </a>
                ) : null}
              </div>
            </div>

            {/* Clean View Toggle Bar */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label="Project showcase views"
                className="flex flex-wrap items-center gap-1 rounded-[6px] border border-[#21262D] bg-[#14171D] p-1"
              >
                {viewTabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-[12px] font-medium transition-colors',
                        isActive
                          ? 'bg-[#161B22] text-[#F0F2F5]'
                          : 'text-[#8B949E] hover:text-[#F0F2F5]'
                      )}
                    >
                      <Icon
                        className={cn(
                          'h-3.5 w-3.5',
                          isActive ? 'text-[#2F81F7]' : 'text-[#6E7681]'
                        )}
                      />
                      <span>{tab.label}</span>
                      {tab.badge !== undefined ? (
                        <span className="rounded-[4px] bg-[#0D1117] px-1.5 py-0.2 font-mono text-[10px] text-[#8B949E]">
                          {tab.badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {/* Compact Stack Pills */}
              <div className="hidden flex-wrap items-center gap-1.5 xl:flex">
                {stack.slice(0, 4).map((tech) => (
                  <span
                    key={tech}
                    className="rounded-[4px] border border-[#21262D] bg-[#14171D] px-2 py-0.5 font-mono text-[11px] text-[#8B949E]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            {/* Active View Stage */}
            <div className="mt-4 flex-1">
              {activeTab === 'preview' ? (
                <WebPreviewFrame
                  project={activeProject}
                  siteUrl={settings.netlifySiteUrl}
                  onOpenTab={(tab) => setActiveTab(tab)}
                />
              ) : null}

              {activeTab === 'code' ? <CodeSnippetView project={activeProject} /> : null}

              {activeTab === 'architecture' ? (
                <ArchitectureView project={activeProject} />
              ) : null}

              {activeTab === 'api' ? (
                <ApiEndpointsView project={activeProject} siteUrl={settings.netlifySiteUrl} />
              ) : null}

              {activeTab === 'credits' ? (
                <CreditsLinksView
                  project={activeProject}
                  profile={profile}
                  settings={settings}
                />
              ) : null}
            </div>
          </div>

          {/* Bottom Mono Architecture & Metrics Strip */}
          <footer className="mt-auto border-t border-[#21262D] bg-[#14171D]">
            <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-5 py-3.5 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:px-10">
              <div className="flex min-w-0 items-center gap-2 font-mono text-[11px]">
                <span className="shrink-0 uppercase tracking-wider text-[#6E7681]">ARCH</span>
                <span className="text-[#30363D]">/</span>
                <span className="truncate text-[#8B949E]">
                  {activeProject.webMeta?.architecture || stack.join(' + ')}
                </span>
              </div>

              {metrics.length > 0 ? (
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 font-mono text-[11px]">
                  {metrics.map((m) => (
                    <div key={m.label} className="flex items-center gap-1.5">
                      <span className="text-[#6E7681]">{m.label}:</span>
                      <span className="font-medium text-[#F0F2F5]">{m.value}</span>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
