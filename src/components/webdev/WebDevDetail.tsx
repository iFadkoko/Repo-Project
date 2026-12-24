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

      <main className="relative z-10 mx-auto w-full max-w-4xl flex-1 px-4 pt-[88px] pb-10 sm:px-6 sm:pt-[100px] md:pt-[108px] md:pb-14">
        {/* 1. Back Navigation, Title, Meta & Action Pills */}
        <header>
          <Link
            href="/webdev"
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[12.5px] font-medium text-[#C9C4D9] transition-colors duration-150 ease-out hover:border-white/30 hover:bg-white/[0.12] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Web &amp; App Dev</span>
          </Link>

          <div className="mt-6">
            <div className="flex flex-wrap items-center gap-3 font-mono text-[12px] text-[#938EA2]">
              <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-[11px] text-white">
                <span
                  className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    STATUS_DOT[project.status]
                  )}
                />
                {STATUS_LABEL[project.status]}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#938EA2]">
                <Calendar className="h-3.5 w-3.5" />
                {formatDateID(project.date)}
              </span>
            </div>

            <h1 className="mt-3.5 font-display text-[28px] leading-[1.18] tracking-[-0.02em] text-white sm:text-[36px]">
              {project.title}
            </h1>

            {project.subtitle ? (
              <p className="mt-2.5 max-w-2xl text-[15px] leading-relaxed text-[#C9C4D9]">
                {project.subtitle}
              </p>
            ) : null}

            {liveUrl || repoUrl ? (
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {liveUrl ? (
                  <a
                    href={liveUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1.5 rounded-[10px] bg-white px-5 py-2.5 text-[13.5px] font-semibold text-[#0D1117] transition-colors duration-150 ease-out hover:bg-white/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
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
                    className="inline-flex items-center gap-2 rounded-[10px] border border-white/15 bg-white/[0.08] px-5 py-2.5 text-[13.5px] font-medium text-white transition-colors duration-150 ease-out hover:border-white/30 hover:bg-white/[0.15] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
                  >
                    <TechIcon name="GitHub" size={15} />
                    <span>GitHub Repo</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#C9C4D9]" />
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        </header>

        {/* 2. Preview Showcase */}
        {activeImage ? (
          <section className="mt-8 sm:mt-10" aria-label="Preview Showcase">
            <div className="group relative overflow-hidden rounded-[10px] border border-white/15 bg-[#14121C] p-2 sm:p-2.5">
              <button
                type="button"
                onClick={() => setLightboxIndex(activeMediaIndex)}
                className="relative block w-full cursor-zoom-in overflow-hidden rounded-[6px] border border-white/[0.08] bg-[#0E0D17] text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
                aria-label="Buka preview layar penuh"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeImage}
                  alt={project.title}
                  className="max-h-[540px] w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.01]"
                />
                <span className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-[6px] border border-white/20 bg-[#0E0D17]/90 px-3 py-1 font-mono text-[11px] text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                  <Maximize2 className="h-3.5 w-3.5 text-[#C9BFFF]" />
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
                        'relative h-16 w-28 shrink-0 overflow-hidden rounded-[6px] border bg-[#14121C] transition-all duration-150',
                        isActive
                          ? 'border-white opacity-100'
                          : 'border-white/15 opacity-60 hover:border-white/35 hover:opacity-100'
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

        {/* 3. Architecture & Official Tech Stack */}
        <section className="mt-10 border-t border-white/10 pt-8 sm:mt-12 sm:pt-10">
          <h2 className="font-display text-[22px] tracking-[-0.01em] text-white sm:text-[24px]">
            Arsitektur &amp; Tech Stack
          </h2>

          {/* Official Tech Stack Row */}
          {stack.length > 0 ? (
            <div className="mt-5 flex flex-wrap gap-2">
              {stack.map((tech) => (
                <TechBadge
                  key={tech}
                  name={tech}
                  size="md"
                  className="rounded-[6px] border-white/15 bg-white/[0.06] px-3 py-1.5 text-white hover:border-white/30"
                />
              ))}
            </div>
          ) : null}

          {/* Architecture & Editorial Prose */}
          <div className="mt-7 space-y-6">
            {architecture ? (
              <div className="rounded-[10px] border border-white/12 bg-[#14121C] p-5 sm:p-6">
                <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#C9BFFF]">
                  Pola Arsitektur
                </div>
                <p className="mt-2 text-[14.5px] leading-relaxed text-[#E5E0EF]">
                  {architecture}
                </p>
              </div>
            ) : null}

            <div className="space-y-4 text-[15px] leading-[1.8] text-[#E5E0EF]">
              {project.summary ? <p>{project.summary}</p> : null}
              {project.description && project.description !== project.summary ? (
                <p className="text-[#C9C4D9]">{project.description}</p>
              ) : null}
            </div>

            {highlights.length > 0 ? (
              <div className="rounded-[10px] border border-white/12 bg-[#14121C] p-5 sm:p-6">
                <h3 className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#938EA2]">
                  Highlight Teknis
                </h3>
                <ul className="mt-3.5 space-y-2.5">
                  {highlights.map((item, idx) => (
                    <li
                      key={`${item}-${idx}`}
                      className="flex items-start gap-2.5 text-[14px] leading-relaxed text-[#C9C4D9]"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C9BFFF]" />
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
          <section className="mt-10 border-t border-white/10 pt-8 sm:mt-12">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#C9BFFF]" />
              <h2 className="font-display text-[19px] tracking-[-0.01em] text-white">
                Credits
              </h2>
            </div>

            <ul className="mt-4 divide-y divide-white/10 rounded-[10px] border border-white/12 bg-[#14121C]">
              {project.credits.map((credit, idx) => (
                <li
                  key={`${credit.name}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5"
                >
                  <div>
                    <div className="text-[14px] font-medium text-white">
                      {credit.name}
                    </div>
                    <div className="text-[12px] text-[#938EA2]">
                      {credit.role}
                    </div>
                  </div>
                  {credit.url ? (
                    <a
                      href={credit.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1 rounded-[8px] border border-white/15 bg-white/[0.06] px-3 py-1 font-mono text-[11.5px] text-white transition-colors hover:border-white/30 hover:bg-white/[0.12]"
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
