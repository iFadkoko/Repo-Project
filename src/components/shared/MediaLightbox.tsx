'use client';

import { useEffect, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Download,
  Layers,
  Maximize2,
  Minimize2,
  Sun,
  UserCheck,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { ProjectCredit } from '@/types/portfolio';
import { cn } from '@/lib/utils';

export interface LightboxItem {
  id: string;
  title: string;
  subtitle?: string;
  image: string;
  software?: string;
  resolution?: string;
  polycount?: string;
  lighting?: string;
  camera?: string;
  creditRole?: string;
  credits?: ProjectCredit[];
  tags?: string[];
  description?: string;
  categoryLabel?: string;
  downloadUrl?: string;
}

interface MediaLightboxProps {
  items: LightboxItem[];
  activeIndex: number | null;
  onClose: () => void;
  onNavigate?: (index: number) => void;
}

export function MediaLightbox({
  items,
  activeIndex,
  onClose,
  onNavigate,
}: MediaLightboxProps) {
  const [zoomed, setZoomed] = useState(false);
  const [fitCover, setFitCover] = useState(false);

  const isOpen = activeIndex !== null && activeIndex >= 0 && activeIndex < items.length;
  const current = isOpen ? items[activeIndex] : null;
  const canPrev = isOpen && items.length > 1;
  const canNext = isOpen && items.length > 1;

  useEffect(() => {
    setZoomed(false);
  }, [activeIndex]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft' && onNavigate && items.length > 1) {
        onNavigate((activeIndex - 1 + items.length) % items.length);
      } else if (e.key === 'ArrowRight' && onNavigate && items.length > 1) {
        onNavigate((activeIndex + 1) % items.length);
      } else if (e.key === '+' || e.key === '=') {
        setZoomed(true);
      } else if (e.key === '-') {
        setZoomed(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, activeIndex, items.length, onClose, onNavigate]);

  if (!isOpen || !current) return null;

  const handlePrev = () => {
    if (!onNavigate || items.length <= 1) return;
    onNavigate((activeIndex - 1 + items.length) % items.length);
  };

  const handleNext = () => {
    if (!onNavigate || items.length <= 1) return;
    onNavigate((activeIndex + 1) % items.length);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={current.title}
      className="fixed inset-0 z-50 flex flex-col bg-[#0D1117]/95 backdrop-blur-sm"
    >
      {/* Top Toolbar */}
      <div className="flex min-h-[52px] shrink-0 items-center justify-between gap-3 border-b border-[#21262D] bg-[#14171D] px-4 py-2">
        <div className="flex min-w-0 items-center gap-3">
          {current.categoryLabel ? (
            <span className="shrink-0 rounded-[4px] border border-[#30363D] bg-[#161B22] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#8B949E]">
              {current.categoryLabel}
            </span>
          ) : null}
          <div className="min-w-0">
            <h2 className="truncate text-[14px] font-semibold text-[#F0F2F5]">{current.title}</h2>
            {current.subtitle ? (
              <p className="truncate text-[11px] text-[#8B949E]">{current.subtitle}</p>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {items.length > 1 ? (
            <span className="mr-2 hidden font-mono text-[11px] text-[#6E7681] sm:inline">
              {activeIndex + 1} / {items.length}
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#161B22] px-2.5 text-[12px] text-[#8B949E] transition-colors hover:border-[#8B949E]/60 hover:text-[#F0F2F5]"
            title={zoomed ? 'Zoom out (-)' : 'Zoom in (+)'}
          >
            {zoomed ? <ZoomOut className="h-3.5 w-3.5" /> : <ZoomIn className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{zoomed ? '100%' : 'Zoom'}</span>
          </button>
          <button
            type="button"
            onClick={() => setFitCover((c) => !c)}
            className="hidden h-8 items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#161B22] px-2.5 text-[12px] text-[#8B949E] transition-colors hover:border-[#8B949E]/60 hover:text-[#F0F2F5] sm:inline-flex"
            title={fitCover ? 'Fit full image' : 'Fill stage'}
          >
            {fitCover ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
          {current.downloadUrl ? (
            <a
              href={current.downloadUrl}
              download
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#161B22] px-2.5 text-[12px] text-[#8B949E] transition-colors hover:border-[#8B949E]/60 hover:text-[#F0F2F5]"
              title="Download asset"
            >
              <Download className="h-3.5 w-3.5" />
            </a>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#30363D] bg-[#161B22] text-[#8B949E] transition-colors hover:border-[#8B949E]/60 hover:text-[#F0F2F5]"
            aria-label="Close lightbox (Escape)"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Split Stage */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Image Canvas */}
        <div
          className="relative flex min-h-[260px] flex-1 items-center justify-center overflow-auto bg-[#0D1117] p-4 sm:p-8"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          {canPrev && onNavigate ? (
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous image"
              className="absolute left-4 top-1/2 z-10 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-[6px] border border-[#30363D] bg-[#161B22]/90 text-[#8B949E] backdrop-blur-sm transition-colors hover:border-[#8B949E]/60 hover:text-[#F0F2F5]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          ) : null}

          <div
            className={cn(
              'relative flex items-center justify-center transition-transform duration-200',
              zoomed ? 'cursor-zoom-out scale-150 lg:scale-[1.75]' : 'cursor-zoom-in'
            )}
            onClick={() => setZoomed((z) => !z)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current.image}
              alt={current.title}
              className={cn(
                'rounded-[8px] border border-[#21262D] transition-all',
                fitCover
                  ? 'h-[68vh] w-full max-w-[1100px] object-cover'
                  : 'max-h-[72vh] max-w-full object-contain'
              )}
            />
          </div>

          {canNext && onNavigate ? (
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next image"
              className="absolute right-4 top-1/2 z-10 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-[6px] border border-[#30363D] bg-[#161B22]/90 text-[#8B949E] backdrop-blur-sm transition-colors hover:border-[#8B949E]/60 hover:text-[#F0F2F5]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : null}

          <div className="pointer-events-none absolute bottom-3 left-1/2 hidden -translate-x-1/2 items-center gap-3 rounded-[6px] border border-[#21262D] bg-[#14171D]/90 px-3 py-1 font-mono text-[10px] text-[#6E7681] sm:flex">
            <span>Click: Zoom</span>
            <span>·</span>
            <span>← / → Navigate</span>
            <span>·</span>
            <span>ESC Close</span>
          </div>
        </div>

        {/* Metadata Sidebar */}
        <aside className="flex w-full shrink-0 flex-col gap-5 overflow-y-auto border-t border-[#21262D] bg-[#14171D] p-5 lg:w-[340px] lg:border-l lg:border-t-0">
          {current.description ? (
            <div>
              <h3 className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#6E7681]">
                Overview
              </h3>
              <p className="mt-1.5 text-[12px] leading-relaxed text-[#8B949E]">
                {current.description}
              </p>
            </div>
          ) : null}

          {/* Technical Specs */}
          <div className="rounded-[8px] border border-[#21262D] bg-[#0D1117] p-3.5">
            <h3 className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#6E7681]">
              Technical Specs
            </h3>
            <dl className="mt-1 divide-y divide-[#21262D] text-[12px]">
              {current.software ? (
                <div className="flex items-start justify-between gap-2 py-2">
                  <dt className="flex items-center gap-1.5 text-[#8B949E]">
                    <Cpu className="h-3.5 w-3.5 text-[#6E7681]" />
                    Engine
                  </dt>
                  <dd className="text-right font-mono text-[11px] font-medium text-[#F0F2F5]">
                    {current.software}
                  </dd>
                </div>
              ) : null}
              {current.resolution ? (
                <div className="flex items-start justify-between gap-2 py-2">
                  <dt className="flex items-center gap-1.5 text-[#8B949E]">
                    <Maximize2 className="h-3.5 w-3.5 text-[#6E7681]" />
                    Resolution
                  </dt>
                  <dd className="text-right font-mono text-[11px] font-medium text-[#F0F2F5]">
                    {current.resolution}
                  </dd>
                </div>
              ) : null}
              {current.polycount ? (
                <div className="flex items-start justify-between gap-2 py-2">
                  <dt className="flex items-center gap-1.5 text-[#8B949E]">
                    <Layers className="h-3.5 w-3.5 text-[#6E7681]" />
                    Polycount
                  </dt>
                  <dd className="text-right font-mono text-[11px] font-medium text-[#F0F2F5]">
                    {current.polycount}
                  </dd>
                </div>
              ) : null}
              {current.camera ? (
                <div className="flex items-start justify-between gap-2 py-2">
                  <dt className="flex items-center gap-1.5 text-[#8B949E]">
                    <Camera className="h-3.5 w-3.5 text-[#6E7681]" />
                    Camera
                  </dt>
                  <dd className="text-right font-mono text-[11px] font-medium text-[#F0F2F5]">
                    {current.camera}
                  </dd>
                </div>
              ) : null}
              {current.lighting ? (
                <div className="flex items-start justify-between gap-2 py-2">
                  <dt className="flex items-center gap-1.5 text-[#8B949E]">
                    <Sun className="h-3.5 w-3.5 text-[#6E7681]" />
                    Lighting
                  </dt>
                  <dd className="text-right text-[11px] font-medium text-[#F0F2F5]">
                    {current.lighting}
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>

          {/* Modeling & Render Credits */}
          {(current.creditRole || (current.credits && current.credits.length > 0)) ? (
            <div className="rounded-[8px] border border-[#21262D] bg-[#0D1117] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#6E7681]">
                  <UserCheck className="h-3.5 w-3.5 text-[#8B949E]" />
                  Modeling Credits
                </h3>
                {current.creditRole ? (
                  <span className="rounded-[4px] border border-[#30363D] bg-[#161B22] px-2 py-0.5 font-mono text-[10px] text-[#F0F2F5]">
                    {current.creditRole}
                  </span>
                ) : null}
              </div>
              {current.credits && current.credits.length > 0 ? (
                <ul className="mt-2.5 divide-y divide-[#21262D] rounded-[6px] border border-[#21262D] bg-[#14171D]">
                  {current.credits.map((credit, idx) => (
                    <li
                      key={`${credit.name}-${idx}`}
                      className="flex items-center justify-between gap-2 px-2.5 py-2"
                    >
                      <div>
                        <div className="text-[12px] font-medium text-[#F0F2F5]">{credit.name}</div>
                        <div className="text-[11px] text-[#8B949E]">{credit.role}</div>
                      </div>
                      {credit.url ? (
                        <a
                          href={credit.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="font-mono text-[10px] text-[#2F81F7] hover:underline"
                        >
                          Link ↗
                        </a>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}

          {/* Tags */}
          {current.tags && current.tags.length > 0 ? (
            <div>
              <h3 className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#6E7681]">
                Tags
              </h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {current.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-[4px] border border-[#21262D] bg-[#0D1117] px-2 py-0.5 font-mono text-[10px] text-[#8B949E]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {/* Filmstrip */}
          {items.length > 1 && onNavigate ? (
            <div className="mt-auto border-t border-[#21262D] pt-3">
              <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#6E7681]">
                Filmstrip ({items.length})
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {items.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(idx)}
                    className={cn(
                      'relative h-12 w-16 shrink-0 overflow-hidden rounded-[6px] border transition-all',
                      idx === activeIndex
                        ? 'border-[#2F81F7] opacity-100'
                        : 'border-[#21262D] opacity-60 hover:border-[#30363D] hover:opacity-100'
                    )}
                    title={item.title}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.image}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
