'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Box,
  Camera,
  Compass,
  Expand,
  Layers,
  Search,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import type { ProjectItem } from '@/types/portfolio';
import { cn, formatDateID } from '@/lib/utils';
import {
  MediaLightbox,
  type LightboxItem,
} from '@/components/shared/MediaLightbox';

interface GalleryClientProps {
  galleryProjects: ProjectItem[];
  cadProjects: ProjectItem[];
}

export function GalleryClient({
  galleryProjects,
  cadProjects,
}: GalleryClientProps) {
  const [search, setSearch] = useState('');
  const [selectedEngine, setSelectedEngine] = useState<string>('ALL');
  const [includeCad, setIncludeCad] = useState<boolean>(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const sourceProjects = useMemo(() => {
    if (!includeCad) return galleryProjects;
    return [...galleryProjects, ...cadProjects];
  }, [galleryProjects, cadProjects, includeCad]);

  const engines = useMemo(() => {
    const set = new Set<string>();
    sourceProjects.forEach((p) => {
      if (p.galleryMeta?.renderEngine) set.add(p.galleryMeta.renderEngine);
      else if (p.cadMeta?.software) set.add(p.cadMeta.software);
    });
    return Array.from(set).sort();
  }, [sourceProjects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sourceProjects.filter((p) => {
      const engine = p.galleryMeta?.renderEngine ?? p.cadMeta?.software ?? '';
      if (selectedEngine !== 'ALL' && engine !== selectedEngine) return false;
      if (q) {
        const hay = [
          p.title,
          p.subtitle,
          p.summary,
          engine,
          p.galleryMeta?.creditRole ?? '',
          ...(p.galleryMeta?.softwareUsed ?? []),
          ...p.tags,
          ...p.credits.map((c) => `${c.name} ${c.role}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sourceProjects, search, selectedEngine]);

  const lightboxItems: LightboxItem[] = useMemo(() => {
    return filtered.map((p) => ({
      id: p.id,
      title: p.title,
      subtitle: p.subtitle,
      image: p.thumbnail,
      software: p.galleryMeta?.renderEngine ?? p.cadMeta?.software,
      resolution: p.galleryMeta?.resolution ?? (p.cadMeta ? `Scale ${p.cadMeta.scale}` : undefined),
      polycount: p.galleryMeta?.polycount,
      lighting: p.galleryMeta?.lighting,
      camera: p.galleryMeta?.camera,
      creditRole:
        p.galleryMeta?.creditRole ??
        (p.category === 'cad' ? 'CAD Modeling & Blueprint' : undefined),
      credits: p.credits,
      tags: p.tags,
      description: p.description,
      categoryLabel: p.category === 'gallery' ? '3D RENDER' : 'CAD VIEW',
      downloadUrl: p.downloadUrl ?? p.thumbnail,
    }));
  }, [filtered]);

  const uniqueCreditsCount = useMemo(() => {
    const names = new Set<string>();
    sourceProjects.forEach((p) => p.credits.forEach((c) => names.add(c.name)));
    return names.size;
  }, [sourceProjects]);

  const hasActiveFilter = search.trim() !== '' || selectedEngine !== 'ALL';

  return (
    <div className="min-h-[calc(100vh-52px)] bg-[#0D1117] text-[#F0F2F5]">
      {/* Editorial Header */}
      <section className="border-b border-[#21262D] bg-[#0D1117]">
        <div className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8 lg:py-10">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#6E7681]">
                3D VISUALIZATION · MODELING CREDITS
              </div>
              <h1 className="mt-2 text-[24px] font-semibold tracking-[-0.02em] text-[#F0F2F5] sm:text-[28px]">
                Galeri & Kredit Modeling
              </h1>
              <p className="mt-1.5 max-w-2xl text-[14px] leading-relaxed text-[#8B949E]">
                Arsip visualisasi 3D, spesifikasi render engine dan pencahayaan, serta atribusi
                kredit pemodelan yang transparan.
              </p>
            </div>

            {/* Minimal Mono Stats */}
            <div className="flex flex-wrap items-center gap-6 font-mono text-[12px]">
              <div>
                <div className="text-[18px] font-semibold text-[#F0F2F5]">
                  {sourceProjects.length}
                </div>
                <div className="text-[10px] uppercase tracking-wider text-[#6E7681]">Assets</div>
              </div>
              <div className="h-7 w-px bg-[#21262D]" />
              <div>
                <div className="text-[18px] font-semibold text-[#F0F2F5]">{engines.length}</div>
                <div className="text-[10px] uppercase tracking-wider text-[#6E7681]">Engines</div>
              </div>
              <div className="h-7 w-px bg-[#21262D]" />
              <div>
                <div className="text-[18px] font-semibold text-[#F0F2F5]">
                  {uniqueCreditsCount}
                </div>
                <div className="text-[10px] uppercase tracking-wider text-[#6E7681]">
                  Contributors
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Simple Filter Tabs & Search Bar */}
      <section className="sticky top-[52px] z-20 border-b border-[#21262D] bg-[#0D1117]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1400px] flex-col justify-between gap-3 px-5 sm:px-8 lg:flex-row lg:items-center">
          {/* Underline Engine Filter Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={() => setSelectedEngine('ALL')}
              className={cn(
                'relative shrink-0 px-3 py-3 text-[13px] font-medium transition-colors',
                selectedEngine === 'ALL'
                  ? 'text-[#F0F2F5]'
                  : 'text-[#8B949E] hover:text-[#F0F2F5]'
              )}
            >
              Semua
              {selectedEngine === 'ALL' ? (
                <span className="absolute inset-x-3 bottom-0 h-[2px] bg-[#2F81F7]" />
              ) : null}
            </button>
            {engines.map((engine) => {
              const active = selectedEngine === engine;
              return (
                <button
                  key={engine}
                  type="button"
                  onClick={() => setSelectedEngine(engine)}
                  className={cn(
                    'relative shrink-0 px-3 py-3 text-[13px] font-medium transition-colors',
                    active ? 'text-[#F0F2F5]' : 'text-[#8B949E] hover:text-[#F0F2F5]'
                  )}
                >
                  {engine}
                  {active ? (
                    <span className="absolute inset-x-3 bottom-0 h-[2px] bg-[#2F81F7]" />
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Right Controls: Search + CAD Toggle */}
          <div className="flex flex-wrap items-center gap-2 pb-3 lg:pb-0">
            <div className="relative w-full min-w-[200px] sm:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6E7681]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari render, software, kredit..."
                className="w-full rounded-[6px] border border-[#21262D] bg-[#14171D] py-1.5 pl-8 pr-7 text-[12px] text-[#F0F2F5] placeholder:text-[#6E7681] focus:border-[#30363D] focus:outline-none"
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#6E7681] hover:text-[#F0F2F5]"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => {
                setIncludeCad((v) => !v);
                setSelectedEngine('ALL');
              }}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-[6px] border px-3 py-1.5 text-[12px] font-medium transition-colors',
                includeCad
                  ? 'border-[#2F81F7]/60 bg-[#161B22] text-[#F0F2F5]'
                  : 'border-[#30363D] bg-[#161B22] text-[#8B949E] hover:text-[#F0F2F5]'
              )}
            >
              <Compass className="h-3.5 w-3.5" />
              CAD ({cadProjects.length})
            </button>

            {hasActiveFilter ? (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSelectedEngine('ALL');
                }}
                className="inline-flex items-center gap-1 rounded-[6px] border border-[#30363D] bg-[#14171D] px-2.5 py-1.5 text-[12px] text-[#8B949E] hover:text-[#F0F2F5]"
              >
                <X className="h-3 w-3" />
                Reset
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {/* Editorial Gallery Grid */}
      <section className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8 lg:py-10">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[8px] border border-[#21262D] bg-[#14171D] py-16 text-center">
            <Box className="h-8 w-8 text-[#6E7681]" />
            <h2 className="mt-3 text-[15px] font-semibold text-[#F0F2F5]">
              Tidak ada render yang cocok
            </h2>
            <p className="mt-1 text-[13px] text-[#8B949E]">
              Ubah kata kunci pencarian atau pilih tab engine lain.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {filtered.map((project, idx) => {
              const isCad = project.category === 'cad';
              const engine =
                project.galleryMeta?.renderEngine ??
                project.cadMeta?.software ??
                '3D Engine';
              const resolution =
                project.galleryMeta?.resolution ??
                (project.cadMeta ? `Scale ${project.cadMeta.scale}` : 'HD');
              const softwareList = project.galleryMeta?.softwareUsed ?? [];

              return (
                <article
                  key={project.id}
                  className="group flex flex-col overflow-hidden rounded-[8px] border border-[#21262D] bg-[#14171D] transition-colors hover:border-[#30363D]"
                >
                  {/* Render Media Stage */}
                  <button
                    type="button"
                    onClick={() => setLightboxIdx(idx)}
                    className="relative block aspect-[16/10] w-full overflow-hidden border-b border-[#21262D] bg-[#0D1117] text-left focus:outline-none"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={project.thumbnail}
                      alt={project.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />

                    {/* Subtle top-left engine tag & top-right expand button */}
                    <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#30363D] bg-[#0D1117]/85 px-2 py-0.5 font-mono text-[10px] font-medium text-[#F0F2F5] backdrop-blur-sm">
                        {isCad ? (
                          <Compass className="h-3 w-3 text-[#8B949E]" />
                        ) : null}
                        {engine}
                      </span>

                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#30363D] bg-[#0D1117]/85 text-[#8B949E] backdrop-blur-sm transition-colors group-hover:text-[#F0F2F5]">
                        <Expand className="h-3.5 w-3.5" />
                      </span>
                    </div>

                    {/* Subtle bottom technical strip */}
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 font-mono text-[10px]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-[4px] border border-[#21262D] bg-[#0D1117]/85 px-2 py-0.5 text-[#F0F2F5] backdrop-blur-sm">
                          {resolution}
                        </span>
                        {project.galleryMeta?.polycount ? (
                          <span className="inline-flex items-center gap-1 rounded-[4px] border border-[#21262D] bg-[#0D1117]/85 px-2 py-0.5 text-[#8B949E] backdrop-blur-sm">
                            <Layers className="h-3 w-3" />
                            {project.galleryMeta.polycount}
                          </span>
                        ) : null}
                      </div>
                      <span className="rounded-[4px] border border-[#21262D] bg-[#0D1117]/85 px-2 py-0.5 text-[#8B949E] backdrop-blur-sm">
                        {formatDateID(project.date)}
                      </span>
                    </div>
                  </button>

                  {/* Editorial Card Body */}
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="text-[16px] font-semibold tracking-tight text-[#F0F2F5]">
                          {project.title}
                        </h2>
                        <p className="mt-0.5 text-[12px] text-[#8B949E]">{project.subtitle}</p>
                      </div>
                      {isCad ? (
                        <Link
                          href={`/cad/${project.slug}`}
                          className="inline-flex shrink-0 items-center gap-1 rounded-[6px] border border-[#30363D] bg-[#161B22] px-2.5 py-1 font-mono text-[11px] text-[#F0F2F5] hover:border-[#8B949E]/60"
                        >
                          CAD
                          <ArrowUpRight className="h-3 w-3 text-[#8B949E]" />
                        </Link>
                      ) : null}
                    </div>

                    <p className="mt-2.5 text-[13px] leading-relaxed text-[#8B949E]">
                      {project.summary}
                    </p>

                    {/* Technical Metadata Row (Lighting, Camera, Software) */}
                    {(project.galleryMeta?.lighting ||
                      project.galleryMeta?.camera ||
                      softwareList.length > 0) ? (
                      <div className="mt-3.5 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-[#21262D] pt-3 font-mono text-[11px] text-[#6E7681]">
                        {project.galleryMeta?.lighting ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Sun className="h-3 w-3 text-[#8B949E]" />
                            <span className="text-[#8B949E]">{project.galleryMeta.lighting}</span>
                          </span>
                        ) : null}
                        {project.galleryMeta?.camera ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Camera className="h-3 w-3 text-[#8B949E]" />
                            <span className="text-[#8B949E]">{project.galleryMeta.camera}</span>
                          </span>
                        ) : null}
                        {softwareList.length > 0 ? (
                          <span className="text-[#8B949E]">
                            {softwareList.join(' · ')}
                          </span>
                        ) : null}
                      </div>
                    ) : null}

                    {/* Structured Modeling Credit Section */}
                    <div className="mt-auto pt-4">
                      <div className="rounded-[6px] border border-[#21262D] bg-[#0D1117] p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#6E7681]">
                            <UserCheck className="h-3 w-3 text-[#8B949E]" />
                            Modeling Credit
                          </span>
                          {project.galleryMeta?.creditRole ? (
                            <span className="rounded-[4px] border border-[#30363D] bg-[#161B22] px-2 py-0.5 font-mono text-[10px] text-[#F0F2F5]">
                              {project.galleryMeta.creditRole}
                            </span>
                          ) : null}
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {project.credits.map((credit, cIdx) => (
                            <span
                              key={`${credit.name}-${cIdx}`}
                              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#21262D] bg-[#14171D] px-2 py-1 text-[11px]"
                            >
                              <span className="font-medium text-[#F0F2F5]">{credit.name}</span>
                              <span className="text-[#6E7681]">·</span>
                              <span className="text-[#8B949E]">{credit.role}</span>
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Footer Tags & Inspect Trigger */}
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          {project.tags.slice(0, 4).map((tag) => (
                            <span
                              key={tag}
                              className="rounded-[4px] border border-[#21262D] bg-[#0D1117] px-2 py-0.5 font-mono text-[10px] text-[#6E7681]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => setLightboxIdx(idx)}
                          className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#161B22] px-3 py-1.5 text-[12px] font-medium text-[#F0F2F5] transition-colors hover:border-[#8B949E]/60 hover:bg-[#1C2128]"
                        >
                          <Expand className="h-3.5 w-3.5 text-[#8B949E]" />
                          Inspect
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Lightbox Modal */}
      <MediaLightbox
        items={lightboxItems}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onNavigate={(idx) => setLightboxIdx(idx)}
      />
    </div>
  );
}
