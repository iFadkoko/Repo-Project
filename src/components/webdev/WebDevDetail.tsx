'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, Maximize2 } from 'lucide-react';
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

interface ArchitectureStage {
  title: string;
  detail: string;
  connectorToNext: 'forward' | 'bidirectional' | null;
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

function splitParagraphs(text?: string): string[] {
  if (!text) return [];
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function parseArchitectureStages(raw?: string): ArchitectureStage[] {
  if (!raw) return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];

  const segments: { text: string; connector: 'forward' | 'bidirectional' | null }[] = [];
  let depth = 0;
  let start = 0;
  let i = 0;

  while (i < trimmed.length) {
    const ch = trimmed[i];
    if (ch === '(') {
      depth += 1;
      i += 1;
      continue;
    }
    if (ch === ')') {
      depth = Math.max(0, depth - 1);
      i += 1;
      continue;
    }

    if (depth === 0) {
      if (trimmed.startsWith('<->', i)) {
        segments.push({
          text: trimmed.slice(start, i).trim(),
          connector: 'bidirectional',
        });
        i += 3;
        start = i;
        continue;
      }
      if (trimmed.startsWith('->', i)) {
        segments.push({
          text: trimmed.slice(start, i).trim(),
          connector: 'forward',
        });
        i += 2;
        start = i;
        continue;
      }
      if (ch === '→') {
        segments.push({
          text: trimmed.slice(start, i).trim(),
          connector: 'forward',
        });
        i += 1;
        start = i;
        continue;
      }
    }

    i += 1;
  }

  const tail = trimmed.slice(start).trim();
  if (tail) {
    segments.push({ text: tail, connector: null });
  }

  const cleaned = segments.filter((seg) => seg.text.length > 0);
  if (cleaned.length < 2) {
    return [];
  }

  return cleaned.map((seg, idx) => {
    const text = seg.text.replace(/\.$/, '').trim();
    const openIdx = text.indexOf('(');
    const closeIdx = text.lastIndexOf(')');

    let title = text;
    let detail = '';

    if (openIdx > 0 && closeIdx === text.length - 1 && closeIdx > openIdx) {
      title = text.slice(0, openIdx).trim();
      detail = text.slice(openIdx + 1, closeIdx).trim();
    }

    return {
      title,
      detail,
      connectorToNext: idx < cleaned.length - 1 ? seg.connector : null,
    };
  });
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

  const architectureStages = useMemo(
    () => parseArchitectureStages(architecture),
    [architecture]
  );

  const descriptionParagraphs = useMemo(
    () => splitParagraphs(project.description),
    [project.description]
  );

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
  const showLeadSummary =
    Boolean(project.summary) && project.summary !== headerSubtitle;
  const showDescription =
    descriptionParagraphs.length > 0 && project.description !== project.summary;

  return (
    <div className="flex min-h-screen flex-col bg-[#000000] text-[#EDEDED]">
      <WorkspaceNav active="webdev" />

      <main className="mx-auto flex w-full max-w-[1160px] flex-1 flex-col gap-6 px-6 pb-12 pt-20 sm:px-8">
        {/* 1. Editorial Project Header */}
        <header className="flex flex-col gap-3 border-b border-[rgba(255,255,255,0.10)] pb-5">
          <Link
            href="/webdev"
            className="inline-flex items-center gap-2 self-start rounded-[6px] text-[13px] font-medium leading-[20px] text-[#A1A1A6] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-[#EDEDED] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            <span>Web &amp; App Dev</span>
          </Link>

          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[12px] leading-[16px] tabular-nums text-[#A1A1A6]">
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
                <time className="text-[#85858B]">
                  {formatDateID(project.date)}
                </time>
              </div>

              <h1 className="font-sans text-[24px] font-medium leading-[1.15] tracking-[-0.02em] text-[#EDEDED] sm:text-[28px]">
                {project.title}
              </h1>

              {headerSubtitle ? (
                <p className="max-w-2xl text-[14px] leading-[20px] text-[#A1A1A6]">
                  {headerSubtitle}
                </p>
              ) : null}
            </div>

            {liveUrl || repoUrl ? (
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {liveUrl ? (
                  <a
                    href={liveUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex h-9 items-center gap-2 rounded-[8px] bg-[#EDEDED] px-3.5 text-[13px] font-medium text-[#000000] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#DCDCE0] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
                  >
                    <ArrowUpRight className="h-4 w-4" strokeWidth={1.5} />
                    <span>Live Preview</span>
                  </a>
                ) : null}
                {repoUrl ? (
                  liveUrl ? (
                    <a
                      href={repoUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex h-9 items-center gap-2 rounded-[8px] border border-[rgba(255,255,255,0.10)] bg-[#0A0A0A] px-3.5 text-[13px] font-medium text-[#EDEDED] transition-[background-color,border-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(255,255,255,0.20)] hover:bg-[#161616] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
                    >
                      <TechIcon name="GitHub" size={16} />
                      <span>GitHub Repo</span>
                    </a>
                  ) : (
                    <a
                      href={repoUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex h-9 items-center gap-2 rounded-[8px] bg-[#EDEDED] px-3.5 text-[13px] font-medium text-[#000000] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#DCDCE0] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
                    >
                      <TechIcon
                        name="GitHub"
                        size={16}
                        monochrome
                        className="text-[#000000]"
                      />
                      <span>GitHub Repo</span>
                      <ArrowUpRight className="h-4 w-4" strokeWidth={1.5} />
                    </a>
                  )
                ) : null}
              </div>
            ) : null}
          </div>
        </header>

        {/* 2. Unobstructed 16:9 Hero Media Stage + Labeled Thumbnail Rail */}
        {activeScreen ? (
          <section
            aria-label="Pratinjau proyek"
            className="grid w-full grid-cols-1 items-start gap-3 lg:grid-cols-12"
          >
            <div
              className={cn(
                'overflow-hidden rounded-[14px] border border-[rgba(255,255,255,0.10)] bg-[#0A0A0A]',
                hasMultipleScreens ? 'lg:col-span-9' : 'lg:col-span-12'
              )}
            >
              {/* Dedicated Stage Chrome Bar */}
              <div className="flex h-9 items-center justify-between gap-4 border-b border-[rgba(255,255,255,0.10)] px-3">
                <div className="flex min-w-0 items-center gap-2 font-mono text-[12px] leading-[16px] tabular-nums">
                  <span className="shrink-0 text-[#85858B]">
                    {activeScreen.indexLabel} /{' '}
                    {String(mediaScreens.length).padStart(2, '0')}
                  </span>
                  <span className="text-[#85858B]">·</span>
                  <span className="truncate text-[#A1A1A6]">
                    {activeScreen.label}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setLightboxIndex(activeMediaIndex)}
                  aria-label="Perbesar gambar"
                  className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-[6px] px-2 text-[12px] font-medium leading-[16px] text-[#A1A1A6] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#161616] hover:text-[#EDEDED] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
                >
                  <Maximize2 className="h-4 w-4" strokeWidth={1.5} />
                  <span>Perbesar</span>
                </button>
              </div>

              {/* Clean Image Well */}
              <div className="bg-[#000000] p-2">
                <button
                  type="button"
                  onClick={() => setLightboxIndex(activeMediaIndex)}
                  className="flex aspect-[16/9] w-full cursor-zoom-in items-center justify-center overflow-hidden rounded-[6px] bg-[#000000] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
                  aria-label="Buka preview layar penuh"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeScreen.src}
                    alt={project.title}
                    className="h-full w-full object-contain"
                  />
                </button>
              </div>
            </div>

            {hasMultipleScreens ? (
              <div
                role="tablist"
                aria-label="Daftar layar aplikasi"
                className={cn(
                  'flex flex-row gap-2 overflow-x-auto pb-1 lg:col-span-3 lg:overflow-visible lg:pb-0',
                  mediaScreens.length > 4
                    ? 'lg:grid lg:grid-cols-2 lg:gap-2'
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
                      aria-label={`Tampilkan layar ${screen.indexLabel}: ${screen.label}`}
                      onClick={() => setActiveMediaIndex(idx)}
                      className={cn(
                        'w-40 shrink-0 rounded-[10px] border p-1.5 text-left transition-[border-color,background-color,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF] lg:w-full',
                        isActive
                          ? 'border-[#C9BFFF]/60 bg-[#161616] opacity-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                          : 'border-[rgba(255,255,255,0.10)] bg-[#0A0A0A] opacity-75 hover:border-[rgba(255,255,255,0.20)] hover:opacity-100'
                      )}
                    >
                      <div className="aspect-[16/9] w-full overflow-hidden rounded-[6px] border border-[rgba(255,255,255,0.08)] bg-[#000000]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={screen.src}
                          alt={`${project.title} preview ${idx + 1}`}
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <div className="mt-1.5 flex items-center gap-1.5 px-1 font-mono text-[12px] leading-[16px] tabular-nums">
                        <span
                          className={
                            isActive ? 'text-[#C9BFFF]' : 'text-[#85858B]'
                          }
                        >
                          {screen.indexLabel}
                        </span>
                        <span
                          className={cn(
                            'truncate',
                            isActive ? 'text-[#EDEDED]' : 'text-[#A1A1A6]'
                          )}
                        >
                          {screen.label}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </section>
        ) : null}

        {/* 3. Asymmetric 8 / 4 Technical Dossier Body */}
        <section className="grid grid-cols-1 items-start gap-6 border-t border-[rgba(255,255,255,0.10)] pt-6 lg:grid-cols-12 lg:gap-8">
          {/* Left Column (8 cols) */}
          <div className="flex flex-col gap-8 lg:col-span-8">
            {/* A. Ringkasan Sistem */}
            {showLeadSummary || showDescription || (!project.description && project.summary) ? (
              <div className="flex flex-col gap-2">
                <span className="font-mono text-[12px] leading-[16px] text-[#85858B]">
                  Ringkasan sistem
                </span>
                <h2 className="font-sans text-[18px] font-medium leading-[24px] text-[#EDEDED]">
                  Ikhtisar &amp; pendekatan rekayasa
                </h2>
                <div className="mt-1 flex max-w-[66ch] flex-col gap-3 text-[14px] leading-[22px]">
                  {showLeadSummary ? (
                    <p className="text-[#EDEDED]">{project.summary}</p>
                  ) : null}
                  {showDescription
                    ? descriptionParagraphs.map((paragraph, idx) => (
                        <p key={idx} className="text-[#A1A1A6]">
                          {paragraph}
                        </p>
                      ))
                    : null}
                  {!showLeadSummary && !showDescription && project.summary ? (
                    <p className="text-[#A1A1A6]">{project.summary}</p>
                  ) : null}
                </div>
              </div>
            ) : null}

            {/* B. Pola Arsitektur — Structured Pipeline */}
            {architecture ? (
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <span className="font-mono text-[12px] leading-[16px] text-[#85858B]">
                      Pola arsitektur
                    </span>
                    <h2 className="mt-1 font-sans text-[18px] font-medium leading-[24px] text-[#EDEDED]">
                      Alur lapisan sistem
                    </h2>
                  </div>
                  {architectureStages.length >= 2 ? (
                    <span className="font-mono text-[12px] leading-[16px] tabular-nums text-[#85858B]">
                      {architectureStages.length} lapisan
                    </span>
                  ) : null}
                </div>

                {architectureStages.length >= 2 ? (
                  <ol className="mt-1 flex flex-col">
                    {architectureStages.map((stage, idx) => (
                      <li key={`${stage.title}-${idx}`}>
                        <div className="flex items-start gap-3 rounded-[12px] border border-[rgba(255,255,255,0.10)] bg-[#0A0A0A] p-4">
                          <span className="w-7 shrink-0 pt-0.5 font-mono text-[12px] leading-[20px] tabular-nums text-[#C9BFFF]">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <div className="min-w-0 flex-1">
                            <h3 className="font-sans text-[14px] font-medium leading-[20px] text-[#EDEDED]">
                              {stage.title}
                            </h3>
                            {stage.detail ? (
                              <p className="mt-1 text-[13px] leading-[20px] text-[#A1A1A6]">
                                {stage.detail}
                              </p>
                            ) : null}
                          </div>
                        </div>

                        {stage.connectorToNext ? (
                          <div
                            aria-hidden="true"
                            className="ml-7 flex items-center gap-2.5 py-1"
                          >
                            <span className="h-4 w-px bg-[rgba(255,255,255,0.18)]" />
                            <span className="font-mono text-[12px] leading-[16px] text-[#85858B]">
                              {stage.connectorToNext === 'bidirectional'
                                ? '↔ sinkron dua arah'
                                : '↓ aliran ke lapisan berikutnya'}
                            </span>
                          </div>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <div className="mt-1 rounded-[12px] border border-[rgba(255,255,255,0.10)] bg-[#0A0A0A] p-4">
                    <p className="max-w-[66ch] text-[14px] leading-[22px] text-[#A1A1A6]">
                      {architecture}
                    </p>
                  </div>
                )}
              </div>
            ) : null}

            {/* C. Highlight Teknis — Unified Indexed Spec List */}
            {highlights.length > 0 ? (
              <div className="flex flex-col gap-2">
                <div>
                  <span className="font-mono text-[12px] leading-[16px] text-[#85858B]">
                    Highlight teknis
                  </span>
                  <h2 className="mt-1 font-sans text-[18px] font-medium leading-[24px] text-[#EDEDED]">
                    Catatan implementasi utama
                  </h2>
                </div>

                <ol className="mt-1 divide-y divide-[rgba(255,255,255,0.10)] rounded-[12px] border border-[rgba(255,255,255,0.10)] bg-[#0A0A0A]">
                  {highlights.map((item, idx) => {
                    const parsed = splitHighlight(item);
                    return (
                      <li
                        key={`${item}-${idx}`}
                        className="flex items-start gap-3 px-4 py-3"
                      >
                        <span className="w-7 shrink-0 pt-0.5 font-mono text-[12px] leading-[20px] tabular-nums text-[#85858B]">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0 flex-1">
                          {parsed.heading ? (
                            <h3 className="text-[13px] font-medium leading-[20px] text-[#EDEDED]">
                              {parsed.heading}
                            </h3>
                          ) : null}
                          <p
                            className={cn(
                              'text-[13px] leading-[20px]',
                              parsed.heading
                                ? 'mt-0.5 text-[#A1A1A6]'
                                : 'text-[#EDEDED]'
                            )}
                          >
                            {parsed.body}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            ) : null}
          </div>

          {/* Right Column (4 cols): Sticky Spesifikasi Proyek */}
          <aside className="flex flex-col gap-5 rounded-[14px] border border-[rgba(255,255,255,0.10)] bg-[#0A0A0A] p-5 lg:sticky lg:top-20 lg:col-span-4">
            <div className="border-b border-[rgba(255,255,255,0.10)] pb-3">
              <h2 className="font-sans text-[15px] font-medium leading-[22px] text-[#EDEDED]">
                Spesifikasi proyek
              </h2>
            </div>

            <dl className="flex flex-col gap-2.5 border-b border-[rgba(255,255,255,0.10)] pb-4">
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
                    Pratinjau
                  </dt>
                  <dd className="font-mono text-[12px] leading-[16px] tabular-nums text-[#EDEDED]">
                    {mediaScreens.length} layar
                  </dd>
                </div>
              ) : null}
              {architectureStages.length >= 2 ? (
                <div className="flex items-center justify-between gap-4">
                  <dt className="font-mono text-[12px] leading-[16px] text-[#85858B]">
                    Arsitektur
                  </dt>
                  <dd className="font-mono text-[12px] leading-[16px] tabular-nums text-[#EDEDED]">
                    {architectureStages.length} lapisan
                  </dd>
                </div>
              ) : null}
            </dl>

            {stack.length > 0 ? (
              <div className="flex flex-col gap-2.5 border-b border-[rgba(255,255,255,0.10)] pb-4">
                <span className="font-mono text-[12px] leading-[16px] text-[#85858B]">
                  Teknologi
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {stack.map((tech) => (
                    <TechBadge
                      key={tech}
                      name={tech}
                      size="sm"
                      className="border-[rgba(255,255,255,0.10)] bg-[#161616] text-[#EDEDED]"
                    />
                  ))}
                </div>
              </div>
            ) : null}

            <div className="flex flex-col gap-2.5">
              <span className="font-mono text-[12px] leading-[16px] text-[#85858B]">
                Kredit
              </span>
              {project.credits && project.credits.length > 0 ? (
                <ul className="flex flex-col gap-2.5">
                  {project.credits.map((credit, idx) => (
                    <li
                      key={`${credit.name}-${idx}`}
                      className="flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-medium leading-[20px] text-[#EDEDED]">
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
                          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-[8px] border border-[rgba(255,255,255,0.10)] bg-[#161616] px-2.5 font-mono text-[12px] leading-[16px] text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(255,255,255,0.20)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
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
