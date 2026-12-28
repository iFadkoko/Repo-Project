'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowUpRight,
  Maximize2,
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

function formatScreenLabel(src: string, idx: number, total: number): string {
  const filename = src.split('/').pop() ?? '';
  const cleaned = filename
    .replace(/\.[^/.]+$/, '')
    .replace(/^\d+-/, '')
    .replace(/[-_]+/g, ' ')
    .trim();
  if (!cleaned || cleaned.length > 36) {
    return total > 1 ? `Preview ${idx + 1}` : 'Preview utama';
  }
  return cleaned.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function splitHighlight(text: string): { heading?: string; body: string } {
  const sepMatch = text.match(/^([^:—–]{3,48})\s*[:—–]\s+(.+)$/);
  if (sepMatch) {
    return { heading: sepMatch[1].trim(), body: sepMatch[2].trim() };
  }
  return { body: text };
}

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

  const mediaScreens = useMemo(
    () =>
      mediaList.map((src, idx) => ({
        src,
        indexLabel: String(idx + 1).padStart(2, '0'),
        label: formatScreenLabel(src, idx, mediaList.length),
      })),
    [mediaList]
  );

  const lightboxItems: LightboxItem[] = useMemo(
    () =>
      mediaScreens.map((screen, idx) => ({
        id: `${project.id}-media-${idx}`,
        title:
          mediaScreens.length > 1
            ? `${project.title} — ${screen.label}`
            : project.title,
        subtitle: project.subtitle,
        image: screen.src,
        description: project.summary,
        categoryLabel: 'Web & App Dev',
        tags: stack,
        credits: project.credits,
      })),
    [mediaScreens, project, stack]
  );

  const activeScreen = mediaScreens[activeMediaIndex] ?? mediaScreens[0];
  const hasMultipleScreens = mediaScreens.length > 1;
  const headerSubtitle = project.subtitle || project.summary;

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

      <main className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 px-6 pt-[76px] pb-12 sm:px-8 sm:pt-[84px] lg:gap-6 lg:px-10">
        {/* 1. Full-Width Editorial Header */}
        <header className="flex flex-col gap-2.5 border-b border-[rgba(237,237,237,0.08)] pb-5">
          <Link
            href="/webdev"
            className="inline-flex items-center gap-1.5 self-start text-[12px] leading-[18px] font-medium text-[#A1A1A6] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-[#C9BFFF] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Web &amp; App Dev</span>
          </Link>

          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] leading-[14px] text-[#A1A1A6]">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      STATUS_DOT[project.status]
                    )}
                  />
                  <span>{STATUS_LABEL[project.status]}</span>
                </span>
                <span className="text-[#85858B]">·</span>
                <time className="tabular-nums text-[#A1A1A6]">
                  {formatDateID(project.date)}
                </time>
              </div>

              <h1 className="font-sans text-[22px] font-medium leading-[1.15] tracking-[-0.02em] text-[#EDEDED] sm:text-[26px]">
                {project.title}
              </h1>

              {headerSubtitle ? (
                <p className="max-w-2xl text-[13px] leading-[1.5] text-[#A1A1A6]">
                  {headerSubtitle}
                </p>
              ) : null}
            </div>

            {liveUrl || repoUrl ? (
              <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                {liveUrl ? (
                  <a
                    href={liveUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[#EDEDED] px-3.5 text-[12px] font-semibold text-[#141415] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#DCDCE0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Live Preview</span>
                  </a>
                ) : null}
                {repoUrl ? (
                  <a
                    href={repoUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[rgba(237,237,237,0.08)] bg-[#19191B] px-3.5 text-[12px] font-medium text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(237,237,237,0.16)] hover:bg-[#232325] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
                  >
                    <TechIcon name="GitHub" size={14} />
                    <span>GitHub Repo</span>
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        </header>

        {/* 2. Full-Width Fitted 16:9 Hero Media Stage + Full-Fit Thumbnail Rail */}
        {activeScreen ? (
          <section
            aria-label="Pratinjau proyek"
            className="grid w-full grid-cols-1 items-start gap-3 lg:grid-cols-12"
          >
            <div
              className={cn(
                'relative aspect-[16/9] overflow-hidden rounded-[12px] border border-[rgba(237,237,237,0.08)] bg-[#0F0F10]',
                hasMultipleScreens ? 'lg:col-span-9' : 'lg:col-span-12'
              )}
            >
              <button
                type="button"
                onClick={() => setLightboxIndex(activeMediaIndex)}
                className="flex h-full w-full cursor-zoom-in items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
                aria-label="Buka preview layar penuh"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeScreen.src}
                  alt={project.title}
                  className="h-full w-full object-contain"
                />
              </button>

              <button
                type="button"
                onClick={() => setLightboxIndex(activeMediaIndex)}
                aria-label="Perbesar gambar"
                className="absolute right-2.5 top-2.5 inline-flex h-7 items-center gap-1.5 rounded-[6px] border border-[rgba(237,237,237,0.16)] bg-[#19191B]/95 px-2.5 text-[11px] font-medium text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#232325] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
              >
                <Maximize2 className="h-3.5 w-3.5 text-[#A1A1A6]" strokeWidth={1.5} />
                <span>Expand</span>
              </button>
            </div>

            {hasMultipleScreens ? (
              <div
                role="tablist"
                aria-label="Daftar layar aplikasi"
                className={cn(
                  'flex flex-row gap-3 overflow-x-auto pb-1 lg:col-span-3 lg:overflow-visible lg:pb-0',
                  mediaScreens.length > 3
                    ? 'lg:grid lg:grid-cols-2 lg:gap-2.5'
                    : 'lg:flex-col'
                )}
              >
                {mediaScreens.map((screen, idx) => {
                  const isActive = idx === activeMediaIndex;
                  return (
                    <button
                      key={`${screen.src}-${idx}`}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`Tampilkan gambar ${idx + 1}`}
                      onClick={() => setActiveMediaIndex(idx)}
                      className={cn(
                        'relative aspect-[16/9] w-32 shrink-0 overflow-hidden rounded-[8px] border bg-[#0F0F10] transition-[border-color,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF] lg:w-full',
                        isActive
                          ? 'border-[#C9BFFF] opacity-100'
                          : 'border-[rgba(237,237,237,0.08)] opacity-65 hover:border-[rgba(237,237,237,0.16)] hover:opacity-100'
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={screen.src}
                        alt={`${project.title} preview ${idx + 1}`}
                        className="h-full w-full object-contain"
                      />
                    </button>
                  );
                })}
              </div>
            ) : null}
          </section>
        ) : null}

        {/* 3. Asymmetric 70 / 30 Technical Dossier Body */}
        <section className="grid grid-cols-1 items-start gap-6 border-t border-[rgba(237,237,237,0.08)] pt-6 lg:grid-cols-12 lg:gap-8">
          {/* Left 70% (8 cols): Architecture Narrative & Technical Highlights */}
          <div className="flex flex-col gap-6 lg:col-span-8">
            <div className="flex flex-col gap-2">
              <span className="font-mono text-[11px] leading-[14px] text-[#C9BFFF]">
                Pola arsitektur
              </span>
              <h2 className="font-sans text-[19px] font-medium leading-[1.25] tracking-[-0.01em] text-[#EDEDED] sm:text-[21px]">
                {architecture || 'Arsitektur & Ringkasan Sistem'}
              </h2>
              <div className="mt-1 space-y-3 text-[13.5px] leading-[1.65] text-[#A1A1A6]">
                {project.summary && project.summary !== headerSubtitle ? (
                  <p className="text-[#EDEDED]">{project.summary}</p>
                ) : null}
                {project.description && project.description !== project.summary ? (
                  <p>{project.description}</p>
                ) : null}
                {!project.description && project.summary === headerSubtitle ? (
                  <p>{project.summary}</p>
                ) : null}
              </div>
            </div>

            {highlights.length > 0 ? (
              <div className="flex flex-col gap-3">
                <span className="font-mono text-[11px] leading-[14px] text-[#85858B]">
                  Highlight teknis
                </span>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {highlights.map((item, idx) => {
                    const parsed = splitHighlight(item);
                    return (
                      <article
                        key={`${item}-${idx}`}
                        className="flex flex-col gap-1.5 rounded-[12px] border border-[rgba(237,237,237,0.08)] bg-[#19191B] p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] leading-[14px] tabular-nums text-[#85858B]">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                        </div>
                        {parsed.heading ? (
                          <h3 className="text-[14px] leading-[20px] font-medium text-[#EDEDED]">
                            {parsed.heading}
                          </h3>
                        ) : null}
                        <p
                          className={cn(
                            'text-[13px] leading-[1.55]',
                            parsed.heading ? 'text-[#A1A1A6]' : 'text-[#EDEDED]'
                          )}
                        >
                          {parsed.body}
                        </p>
                      </article>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>

          {/* Right 30% (4 cols): Sticky Technical Dossier Card */}
          <aside className="flex flex-col gap-5 rounded-[12px] border border-[rgba(237,237,237,0.08)] bg-[#19191B] p-5 lg:sticky lg:top-20 lg:col-span-4">
            <div className="flex items-center justify-between border-b border-[rgba(237,237,237,0.08)] pb-4">
              <h2 className="font-sans text-[16px] font-medium leading-[1.3] text-[#EDEDED]">
                Technical Dossier
              </h2>
              <span className="font-mono text-[12px] leading-[16px] tabular-nums text-[#C9BFFF]">
                Web &amp; App
              </span>
            </div>

            <dl className="flex flex-col gap-3 border-b border-[rgba(237,237,237,0.08)] pb-5">
              <div className="flex items-center justify-between gap-4">
                <dt className="font-mono text-[12px] leading-[16px] text-[#85858B]">
                  Status
                </dt>
                <dd className="inline-flex items-center gap-2 font-mono text-[12px] leading-[16px] text-[#EDEDED]">
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      STATUS_DOT[project.status]
                    )}
                  />
                  <span>{STATUS_LABEL[project.status]}</span>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="font-mono text-[12px] leading-[16px] text-[#85858B]">
                  Tanggal
                </dt>
                <dd className="font-mono text-[12px] leading-[16px] tabular-nums text-[#EDEDED]">
                  {formatDateID(project.date)}
                </dd>
              </div>
              {mediaScreens.length > 0 ? (
                <div className="flex items-center justify-between gap-4">
                  <dt className="font-mono text-[12px] leading-[16px] text-[#85858B]">
                    Preview
                  </dt>
                  <dd className="font-mono text-[12px] leading-[16px] tabular-nums text-[#EDEDED]">
                    {mediaScreens.length} layar
                  </dd>
                </div>
              ) : null}
            </dl>

            {stack.length > 0 ? (
              <div className="flex flex-col gap-3 border-b border-[rgba(237,237,237,0.08)] pb-5">
                <span className="font-mono text-[12px] leading-[16px] text-[#85858B]">
                  Tech Stack
                </span>
                <div className="flex flex-wrap gap-2">
                  {stack.map((tech) => (
                    <TechBadge
                      key={tech}
                      name={tech}
                      size="sm"
                      className="rounded-[4px] border-[rgba(237,237,237,0.08)] bg-[#232325] px-2 py-1 text-[12px] leading-[16px] text-[#EDEDED] hover:border-[rgba(237,237,237,0.16)]"
                    />
                  ))}
                </div>
              </div>
            ) : null}

            <div className="flex flex-col gap-3">
              <span className="font-mono text-[12px] leading-[16px] text-[#85858B]">
                Kredit
              </span>
              {project.credits && project.credits.length > 0 ? (
                <ul className="flex flex-col gap-3">
                  {project.credits.map((credit, idx) => (
                    <li
                      key={`${credit.name}-${idx}`}
                      className="flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-[13px] leading-[20px] font-medium text-[#EDEDED]">
                          {credit.name}
                        </div>
                        <div className="truncate text-[12px] leading-[16px] text-[#85858B]">
                          {credit.role}
                        </div>
                      </div>
                      {credit.url ? (
                        <a
                          href={credit.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-[8px] border border-[rgba(237,237,237,0.08)] bg-[#232325] px-3 font-mono text-[12px] leading-[16px] text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(237,237,237,0.16)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
                        >
                          <span>Profil</span>
                          <ArrowUpRight
                            className="h-4 w-4 text-[#A1A1A6]"
                            strokeWidth={1.5}
                          />
                        </a>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[13px] leading-[20px] text-[#EDEDED]">
                  {profile.name} — Architecture &amp; Implementation
                </p>
              )}
            </div>
          </aside>
        </section>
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
