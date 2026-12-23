'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Maximize2,
  Users,
} from 'lucide-react';
import { WorkspaceNav } from '@/components/shared/WorkspaceNav';
import { Footer } from '@/components/shared/Footer';
import {
  MediaLightbox,
  type LightboxItem,
} from '@/components/shared/MediaLightbox';
import { TechBadge, TechIcon } from '@/components/webdev/TechIcons';
import type {
  PortfolioProfile,
  ProjectItem,
  SiteSettings,
} from '@/types/portfolio';
import { cn, formatDateID } from '@/lib/utils';

interface WebDevDetailProps {
  project: ProjectItem;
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

export function WebDevDetail({
  project,
  profile,
  settings,
}: WebDevDetailProps) {
  const mediaList = useMemo(() => {
    const raw = [...(project.images ?? [])];
    if (project.thumbnail && !raw.includes(project.thumbnail)) {
      raw.unshift(project.thumbnail);
    }
    return raw.filter(Boolean);
  }, [project.images, project.thumbnail]);

  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const stack = project.webMeta?.stack?.length
    ? project.webMeta.stack
    : project.tags;
  const highlights = project.webMeta?.highlights ?? [];
  const liveUrl = project.webMeta?.liveUrl;
  const repoUrl = project.webMeta?.repoUrl;
  const architecture = project.webMeta?.architecture;

  const lightboxItems: LightboxItem[] = useMemo(
    () =>
      mediaList.map((src, idx) => ({
        id: `${project.id}-media-${idx}`,
        title:
          mediaList.length > 1
            ? `${project.title} — Preview ${idx + 1}`
            : project.title,
        subtitle: project.subtitle,
        image: src,
        description: project.summary,
        categoryLabel: 'Web & App Dev',
        tags: stack,
        credits: project.credits,
      })),
    [mediaList, project, stack]
  );

  const activeImage = mediaList[activeMediaIndex] ?? project.thumbnail;

  return (
    <div className="flex min-h-screen flex-col bg-[#0D1117] text-[#F0F2F5]">
      <WorkspaceNav active="webdev" />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        {/* 1. Breadcrumb, Title, Meta & Action Buttons */}
        <header>
          <Link
            href="/webdev"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#8B949E] transition-colors hover:text-[#F0F2F5]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Web &amp; App Dev</span>
          </Link>

          <div className="mt-6">
            <div className="flex flex-wrap items-center gap-3 font-mono text-[12px] text-[#8B949E]">
              <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#21262D] bg-[#14171D] px-2 py-0.5 text-[11px] text-[#C9D1D9]">
                <span
                  className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    STATUS_DOT[project.status]
                  )}
                />
                {STATUS_LABEL[project.status]}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#6E7681]">
                <Calendar className="h-3.5 w-3.5" />
                {formatDateID(project.date)}
              </span>
            </div>

            <h1 className="mt-3 text-[28px] font-semibold leading-tight tracking-tight text-[#F0F2F5] sm:text-[32px]">
              {project.title}
            </h1>

            {project.subtitle ? (
              <p className="mt-2 text-[15px] leading-relaxed text-[#8B949E]">
                {project.subtitle}
              </p>
            ) : null}

            {(liveUrl || repoUrl) ? (
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {liveUrl ? (
                  <a
                    href={liveUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#F0F2F5] px-4 py-2 text-[13px] font-medium text-[#0D1117] transition-colors hover:bg-white"
                  >
                    <span>Live Preview</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                ) : null}
                {repoUrl ? (
                  <a
                    href={repoUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-2 rounded-[6px] border border-[#30363D] bg-[#161B22] px-4 py-2 text-[13px] font-medium text-[#F0F2F5] transition-colors hover:border-[#8B949E]/60 hover:bg-[#1C2128]"
                  >
                    <TechIcon name="GitHub" size={15} />
                    <span>GitHub Repo</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#8B949E]" />
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        </header>

        {/* 2. Preview Showcase */}
        {activeImage ? (
          <section className="mt-8 sm:mt-10" aria-label="Preview Showcase">
            <div className="group relative overflow-hidden rounded-[8px] border border-[#21262D] bg-[#14171D]">
              <button
                type="button"
                onClick={() => setLightboxIndex(activeMediaIndex)}
                className="block w-full cursor-zoom-in text-left focus:outline-none"
                aria-label="Buka preview layar penuh"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeImage}
                  alt={project.title}
                  className="max-h-[540px] w-full object-cover transition-transform duration-300 group-hover:scale-[1.01]"
                />
                <span className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#0D1117]/85 px-2.5 py-1 font-mono text-[11px] text-[#F0F2F5] opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>Full Screen</span>
                </span>
              </button>
            </div>

            {/* Thumbnail Strip when multiple screenshots/GIFs exist */}
            {mediaList.length > 1 ? (
              <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
                {mediaList.map((src, idx) => {
                  const isActive = idx === activeMediaIndex;
                  return (
                    <button
                      key={`${src}-${idx}`}
                      type="button"
                      onClick={() => setActiveMediaIndex(idx)}
                      className={cn(
                        'relative h-16 w-28 shrink-0 overflow-hidden rounded-[6px] border bg-[#14171D] transition-all',
                        isActive
                          ? 'border-[#2F81F7] opacity-100'
                          : 'border-[#21262D] opacity-60 hover:border-[#30363D] hover:opacity-100'
                      )}
                      aria-label={`Tampilkan preview ${idx + 1}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={src}
                        alt={`${project.title} preview ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            ) : null}
          </section>
        ) : null}

        {/* 3. Arsitektur & Tech Stack */}
        <section className="mt-10 border-t border-[#21262D] pt-8 sm:mt-12 sm:pt-10">
          <h2 className="text-[20px] font-semibold tracking-tight text-[#F0F2F5]">
            Arsitektur &amp; Tech Stack
          </h2>

          {/* Visual Row of Official Tech Icons */}
          {stack.length > 0 ? (
            <div className="mt-5 flex flex-wrap gap-2.5">
              {stack.map((tech) => (
                <TechBadge key={tech} name={tech} size="md" />
              ))}
            </div>
          ) : null}

          {/* Penjelasan Arsitektur (Editorial Blog Prose) */}
          <div className="mt-7 space-y-5">
            {architecture ? (
              <div className="rounded-[8px] border border-[#21262D] bg-[#14171D] p-5">
                <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#6E7681]">
                  Pola Arsitektur
                </div>
                <p className="mt-2 text-[14px] font-medium leading-relaxed text-[#F0F2F5]">
                  {architecture}
                </p>
              </div>
            ) : null}

            <div className="space-y-4 text-[15px] leading-[1.8] text-[#C9D1D9]">
              {project.summary ? <p>{project.summary}</p> : null}
              {project.description && project.description !== project.summary ? (
                <p className="text-[#8B949E]">{project.description}</p>
              ) : null}
            </div>

            {highlights.length > 0 ? (
              <div className="pt-2">
                <h3 className="text-[14px] font-semibold text-[#F0F2F5]">
                  Highlight Teknis
                </h3>
                <ul className="mt-3 space-y-2.5">
                  {highlights.map((item, idx) => (
                    <li
                      key={`${item}-${idx}`}
                      className="flex items-start gap-2.5 text-[14px] leading-relaxed text-[#8B949E]"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3FB950]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </section>

        {/* 4. Credits */}
        {project.credits && project.credits.length > 0 ? (
          <section className="mt-10 border-t border-[#21262D] pt-8 sm:mt-12">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#8B949E]" />
              <h2 className="text-[16px] font-semibold tracking-tight text-[#F0F2F5]">
                Credits
              </h2>
            </div>

            <ul className="mt-4 divide-y divide-[#21262D] rounded-[8px] border border-[#21262D] bg-[#14171D]">
              {project.credits.map((credit, idx) => (
                <li
                  key={`${credit.name}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                >
                  <div>
                    <div className="text-[14px] font-medium text-[#F0F2F5]">
                      {credit.name}
                    </div>
                    <div className="text-[12px] text-[#8B949E]">
                      {credit.role}
                    </div>
                  </div>
                  {credit.url ? (
                    <a
                      href={credit.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1 font-mono text-[12px] text-[#2F81F7] hover:underline"
                    >
                      <span>Profile</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </main>

      <Footer profile={profile} settings={settings} />

      <MediaLightbox
        items={lightboxItems}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={(nextIdx) => {
          setLightboxIndex(nextIdx);
          setActiveMediaIndex(nextIdx);
        }}
      />
    </div>
  );
}
