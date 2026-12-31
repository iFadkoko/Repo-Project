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
      className="fixed inset-0 z-50 flex flex-col bg-black/95"
    >
      {/* Top Toolbar */}
      <div className="flex min-h-[56px] shrink-0 items-center justify-between gap-4 border-b border-[rgba(255,255,255,0.10)] bg-[#0A0A0A] px-4 py-2 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {current.categoryLabel ? (
            <span className="shrink-0 rounded-[4px] border border-[rgba(255,255,255,0.10)] bg-[#161616] px-2 py-1 font-mono text-[12px] font-normal leading-4 text-[#A1A1A6]">
              {current.categoryLabel}
            </span>
          ) : null}
          <div className="min-w-0">
            <h2 className="truncate text-[14px] font-medium leading-5 text-[#EDEDED]">
              {current.title}
            </h2>
            {current.subtitle ? (
              <p className="truncate text-[12px] leading-4 text-[#85858B]">
                {current.subtitle}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {items.length > 1 ? (
            <span className="mr-2 hidden font-mono text-[12px] leading-4 tabular-nums text-[#85858B] sm:inline">
              {activeIndex + 1} / {items.length}
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            className="inline-flex h-8 items-center gap-2 rounded-[8px] border border-[rgba(255,255,255,0.10)] bg-[#161616] px-3 text-[12px] font-medium text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(255,255,255,0.20)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9BFFF]"
            title={zoomed ? 'Zoom out (-)' : 'Zoom in (+)'}
          >
            {zoomed ? (
              <ZoomOut className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
            ) : (
              <ZoomIn className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
            )}
            <span className="hidden tabular-nums sm:inline">{zoomed ? '100%' : 'Zoom'}</span>
          </button>
          <button
            type="button"
            onClick={() => setFitCover((c) => !c)}
            className="hidden h-8 w-8 items-center justify-center rounded-[8px] border border-[rgba(255,255,255,0.10)] bg-[#161616] text-[#A1A1A6] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(255,255,255,0.20)] hover:text-[#EDEDED] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9BFFF] sm:inline-flex"
            title={fitCover ? 'Fit full image' : 'Fill stage'}
            aria-label={fitCover ? 'Fit full image' : 'Fill stage'}
          >
            {fitCover ? (
              <Minimize2 className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Maximize2 className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>
          {current.downloadUrl ? (
            <a
              href={current.downloadUrl}
              download
              className="inline-flex h-8 items-center gap-2 rounded-[8px] bg-[#EDEDED] px-3 text-[12px] font-medium text-[#000000] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#DCDCE0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9BFFF]"
              title="Download asset"
              aria-label="Download asset"
            >
              <Download className="h-4 w-4" strokeWidth={1.5} />
              <span className="hidden sm:inline">Download</span>
            </a>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[rgba(255,255,255,0.10)] bg-[#161616] text-[#A1A1A6] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(255,255,255,0.20)] hover:text-[#EDEDED] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9BFFF]"
            aria-label="Close lightbox (Escape)"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Main Split Stage */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Image Canvas */}
        <div
          className="relative flex min-h-[260px] flex-1 items-center justify-center overflow-auto bg-[#000000] p-4 sm:p-8"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          {canPrev && onNavigate ? (
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous image"
              className="absolute left-4 top-1/2 z-10 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-[8px] border border-[rgba(255,255,255,0.10)] bg-[#0A0A0A] text-[#A1A1A6] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(255,255,255,0.20)] hover:text-[#EDEDED] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9BFFF]"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
            </button>
          ) : null}

          <div
            className={cn(
              'relative flex items-center justify-center transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
              zoomed ? 'cursor-zoom-out scale-150 lg:scale-[1.75]' : 'cursor-zoom-in'
            )}
            onClick={() => setZoomed((z) => !z)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current.image}
              alt={current.title}
              className={cn(
                'rounded-[8px] border border-[rgba(255,255,255,0.10)]',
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
              className="absolute right-4 top-1/2 z-10 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-[8px] border border-[rgba(255,255,255,0.10)] bg-[#0A0A0A] text-[#A1A1A6] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(255,255,255,0.20)] hover:text-[#EDEDED] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9BFFF]"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
            </button>
          ) : null}

          <div className="pointer-events-none absolute bottom-4 left-1/2 hidden -translate-x-1/2 items-center gap-3 rounded-[8px] border border-[rgba(255,255,255,0.10)] bg-[#0A0A0A] px-3 py-1 font-mono text-[12px] leading-4 text-[#85858B] sm:flex">
            <span>Click: Zoom</span>
            <span>·</span>
            <span>← / → Navigate</span>
            <span>·</span>
            <span>Esc Close</span>
          </div>
        </div>

        {/* Metadata Sidebar */}
        <aside className="flex w-full shrink-0 flex-col gap-6 overflow-y-auto border-t border-[rgba(255,255,255,0.10)] bg-[#0A0A0A] p-6 lg:w-[340px] lg:border-l lg:border-t-0">
          {current.description ? (
            <div>
              <h3 className="font-mono text-[12px] font-medium leading-4 text-[#85858B]">
                Overview
              </h3>
              <p className="mt-2 text-[13px] leading-5 text-[#A1A1A6]">
                {current.description}
              </p>
            </div>
          ) : null}

          {/* Technical Specs */}
          <div className="rounded-[12px] border border-[rgba(255,255,255,0.10)] bg-[#000000] p-4">
            <h3 className="font-mono text-[12px] font-medium leading-4 text-[#85858B]">
              Technical specs
            </h3>
            <dl className="mt-2 divide-y divide-[rgba(255,255,255,0.10)] text-[13px] leading-5">
              {current.software ? (
                <div className="flex items-start justify-between gap-3 py-2">
                  <dt className="flex items-center gap-2 text-[#A1A1A6]">
                    <Cpu className="h-4 w-4 shrink-0 text-[#85858B]" strokeWidth={1.5} />
                    Engine
                  </dt>
                  <dd className="text-right font-mono text-[12px] font-medium text-[#EDEDED]">
                    {current.software}
                  </dd>
                </div>
              ) : null}
              {current.resolution ? (
                <div className="flex items-start justify-between gap-3 py-2">
                  <dt className="flex items-center gap-2 text-[#A1A1A6]">
                    <Maximize2 className="h-4 w-4 shrink-0 text-[#85858B]" strokeWidth={1.5} />
                    Resolution
                  </dt>
                  <dd className="text-right font-mono text-[12px] font-medium tabular-nums text-[#EDEDED]">
                    {current.resolution}
                  </dd>
                </div>
              ) : null}
              {current.polycount ? (
                <div className="flex items-start justify-between gap-3 py-2">
                  <dt className="flex items-center gap-2 text-[#A1A1A6]">
                    <Layers className="h-4 w-4 shrink-0 text-[#85858B]" strokeWidth={1.5} />
                    Polycount
                  </dt>
                  <dd className="text-right font-mono text-[12px] font-medium tabular-nums text-[#EDEDED]">
                    {current.polycount}
                  </dd>
                </div>
              ) : null}
              {current.camera ? (
                <div className="flex items-start justify-between gap-3 py-2">
                  <dt className="flex items-center gap-2 text-[#A1A1A6]">
                    <Camera className="h-4 w-4 shrink-0 text-[#85858B]" strokeWidth={1.5} />
                    Camera
                  </dt>
                  <dd className="text-right font-mono text-[12px] font-medium tabular-nums text-[#EDEDED]">
                    {current.camera}
                  </dd>
                </div>
              ) : null}
              {current.lighting ? (
                <div className="flex items-start justify-between gap-3 py-2">
                  <dt className="flex items-center gap-2 text-[#A1A1A6]">
                    <Sun className="h-4 w-4 shrink-0 text-[#85858B]" strokeWidth={1.5} />
                    Lighting
                  </dt>
                  <dd className="text-right text-[12px] font-medium text-[#EDEDED]">
                    {current.lighting}
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>

          {/* Modeling & Render Credits */}
          {(current.creditRole || (current.credits && current.credits.length > 0)) ? (
            <div className="rounded-[12px] border border-[rgba(255,255,255,0.10)] bg-[#000000] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-mono text-[12px] font-medium leading-4 text-[#85858B]">
                  <UserCheck className="h-4 w-4 shrink-0 text-[#A1A1A6]" strokeWidth={1.5} />
                  Modeling credits
                </h3>
                {current.creditRole ? (
                  <span className="rounded-[4px] border border-[rgba(255,255,255,0.10)] bg-[#161616] px-2 py-1 font-mono text-[12px] leading-4 text-[#EDEDED]">
                    {current.creditRole}
                  </span>
                ) : null}
              </div>
              {current.credits && current.credits.length > 0 ? (
                <ul className="mt-3 divide-y divide-[rgba(255,255,255,0.10)] rounded-[8px] border border-[rgba(255,255,255,0.10)] bg-[#0A0A0A]">
                  {current.credits.map((credit, idx) => (
                    <li
                      key={`${credit.name}-${idx}`}
                      className="flex items-center justify-between gap-2 px-3 py-2"
                    >
                      <div>
                        <div className="text-[13px] font-medium leading-5 text-[#EDEDED]">
                          {credit.name}
                        </div>
                        <div className="text-[12px] leading-4 text-[#85858B]">
                          {credit.role}
                        </div>
                      </div>
                      {credit.url ? (
                        <a
                          href={credit.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="font-mono text-[12px] leading-4 text-[#C9BFFF] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:underline"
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
              <h3 className="font-mono text-[12px] font-medium leading-4 text-[#85858B]">
                Tags
              </h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {current.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-[4px] border border-[rgba(255,255,255,0.10)] bg-[#000000] px-2 py-1 font-mono text-[12px] leading-4 text-[#A1A1A6]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {/* Filmstrip */}
          {items.length > 1 && onNavigate ? (
            <div className="mt-auto border-t border-[rgba(255,255,255,0.10)] pt-4">
              <div className="mb-2 font-mono text-[12px] leading-4 tabular-nums text-[#85858B]">
                Filmstrip ({items.length})
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {items.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(idx)}
                    className={cn(
                      'relative h-12 w-16 shrink-0 overflow-hidden rounded-[8px] border transition-[border-color,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9BFFF]',
                      idx === activeIndex
                        ? 'border-[#C9BFFF] opacity-100'
                        : 'border-[rgba(255,255,255,0.10)] opacity-60 hover:border-[rgba(255,255,255,0.20)] hover:opacity-100'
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
