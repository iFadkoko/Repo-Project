'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  MessageSquare,
  Minimize2,
  Presentation,
  TrendingUp,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PptSlide, ProjectItem } from '@/types/portfolio';

interface PowerPointViewerProps {
  project: ProjectItem;
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
  showNotes: boolean;
  fullscreenTrigger?: number;
}

function SlideContent({
  slide,
  slideNumber,
  totalSlides,
  compact = false,
  docCode,
}: {
  slide: PptSlide;
  slideNumber: number;
  totalSlides: number;
  compact?: boolean;
  docCode?: string;
}) {
  const accent = slide.accent || '#C43E1C';

  if (slide.layout === 'title') {
    return (
      <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-br from-[#1f242d] via-[#2b303a] to-[#1a1d24] p-[6%] text-white">
        <div
          className="absolute -right-[10%] -top-[18%] h-[70%] w-[52%] rounded-full opacity-25 blur-3xl"
          style={{ backgroundColor: accent }}
        />
        <div
          className="absolute left-0 top-0 h-full w-[1.6%]"
          style={{ backgroundColor: accent }}
        />

        <div className="relative flex items-center justify-between">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full font-bold uppercase tracking-widest text-white',
              compact ? 'px-1.5 py-0.5 text-[4px]' : 'px-3 py-1 text-[10px] sm:text-xs'
            )}
            style={{ backgroundColor: accent }}
          >
            <Presentation className={cn(compact ? 'h-1.5 w-1.5' : 'h-3.5 w-3.5')} />
            Executive Deck
          </span>
          {docCode && (
            <span
              className={cn(
                'font-mono text-white/60',
                compact ? 'text-[4px]' : 'text-[10px] sm:text-xs'
              )}
            >
              {docCode}
            </span>
          )}
        </div>

        <div className="relative my-auto max-w-[88%]">
          <h2
            className={cn(
              'font-extrabold leading-[1.12] tracking-tight text-white',
              compact ? 'text-[7px]' : 'text-xl sm:text-3xl lg:text-4xl'
            )}
          >
            {slide.title}
          </h2>
          {slide.subtitle && (
            <p
              className={cn(
                'mt-[2.5%] font-medium text-white/75',
                compact ? 'text-[4px]' : 'text-xs sm:text-base lg:text-lg'
              )}
            >
              {slide.subtitle}
            </p>
          )}
        </div>

        <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-[2.5%]">
          <div className="flex flex-wrap gap-x-5 gap-y-1">
            {slide.bullets?.map((b, i) => (
              <span
                key={i}
                className={cn(
                  'text-white/80',
                  compact ? 'text-[3.5px]' : 'text-[10px] sm:text-xs'
                )}
              >
                {b}
              </span>
            ))}
          </div>
          <span
            className={cn(
              'font-mono text-white/55',
              compact ? 'text-[3.5px]' : 'text-[10px] sm:text-xs'
            )}
          >
            {slideNumber} / {totalSlides}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-white text-[#1F2328]">
      <div className="h-[1.3%] w-full shrink-0" style={{ backgroundColor: accent }} />

      {/* Header */}
      <div className="px-[6%] pb-[2%] pt-[4.5%]">
        <h2
          className={cn(
            'font-extrabold tracking-tight text-[#1F2328]',
            compact ? 'text-[6px] leading-tight' : 'text-lg sm:text-2xl lg:text-3xl'
          )}
        >
          {slide.title}
        </h2>
        {slide.subtitle && (
          <p
            className={cn(
              'mt-[1%] text-[#57606A]',
              compact ? 'text-[3.5px]' : 'text-[11px] sm:text-sm'
            )}
          >
            {slide.subtitle}
          </p>
        )}
        <div
          className={cn('mt-[1.8%] rounded-full', compact ? 'h-[1.5px] w-6' : 'h-1 w-14')}
          style={{ backgroundColor: accent }}
        />
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col justify-center px-[6%] pb-[3%]">
        {slide.layout === 'metrics' && slide.metrics && (
          <div className="grid grid-cols-2 gap-[3%]">
            {slide.metrics.map((m, idx) => (
              <div
                key={idx}
                className={cn(
                  'flex flex-col justify-between rounded-lg border border-[#E5E7EB] bg-[#F9FAFB]',
                  compact ? 'p-1' : 'p-3 sm:p-4 lg:p-5'
                )}
              >
                <span
                  className={cn(
                    'font-semibold uppercase tracking-wider text-[#57606A]',
                    compact ? 'text-[3px]' : 'text-[9px] sm:text-[11px]'
                  )}
                >
                  {m.label}
                </span>
                <div
                  className={cn(
                    'mt-[4%] font-extrabold tracking-tight',
                    compact ? 'text-[7px]' : 'text-lg sm:text-2xl lg:text-3xl'
                  )}
                  style={{ color: accent }}
                >
                  {m.value}
                </div>
                {m.delta && (
                  <span
                    className={cn(
                      'mt-[3%] inline-flex w-fit items-center gap-1 rounded-full bg-emerald-100 font-semibold text-emerald-800',
                      compact ? 'px-1 text-[2.8px]' : 'px-2 py-0.5 text-[9px] sm:text-[11px]'
                    )}
                  >
                    <TrendingUp className={cn(compact ? 'h-1 w-1' : 'h-3 w-3')} />
                    {m.delta}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}

        {slide.layout === 'bullets' && slide.bullets && (
          <ul className={cn(compact ? 'space-y-0.5' : 'space-y-2.5 sm:space-y-3')}>
            {slide.bullets.map((item, idx) => (
              <li
                key={idx}
                className={cn(
                  'flex items-start gap-[2.2%] rounded-md border border-[#E5E7EB] bg-[#F9FAFB]',
                  compact ? 'p-0.5 text-[3.5px]' : 'px-3.5 py-2.5 text-xs sm:text-sm lg:text-[15px]'
                )}
              >
                <span
                  className={cn(
                    'mt-[0.38em] shrink-0 rounded-full',
                    compact ? 'h-1 w-1' : 'h-2 w-2'
                  )}
                  style={{ backgroundColor: accent }}
                />
                <span className="font-medium leading-snug text-[#1F2328]">{item}</span>
              </li>
            ))}
          </ul>
        )}

        {slide.layout === 'split' && slide.bullets && (
          <div className="grid h-full grid-cols-12 items-stretch gap-[4%]">
            <div className="col-span-7 flex flex-col justify-center">
              <ul className={cn(compact ? 'space-y-0.5' : 'space-y-2 sm:space-y-3')}>
                {slide.bullets.map((item, idx) => (
                  <li
                    key={idx}
                    className={cn(
                      'flex items-start gap-2.5 text-[#32383F]',
                      compact ? 'text-[3.5px]' : 'text-xs sm:text-sm'
                    )}
                  >
                    <span
                      className={cn(
                        'mt-0.5 flex shrink-0 items-center justify-center rounded-full font-bold text-white',
                        compact ? 'h-2 w-2 text-[2.5px]' : 'h-5 w-5 text-[10px]'
                      )}
                      style={{ backgroundColor: accent }}
                    >
                      {idx + 1}
                    </span>
                    <span className="leading-snug">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div
              className={cn(
                'col-span-5 flex flex-col items-center justify-center rounded-lg border p-[6%] text-center',
                compact && 'p-1'
              )}
              style={{
                backgroundColor: `${accent}10`,
                borderColor: `${accent}35`,
              }}
            >
              <Layers
                className={cn(compact ? 'mb-0.5 h-3 w-3' : 'mb-3 h-10 w-10 sm:h-12 sm:w-12')}
                style={{ color: accent }}
              />
              <div
                className={cn(
                  'font-bold text-[#1F2328]',
                  compact ? 'text-[3.5px]' : 'text-xs sm:text-sm'
                )}
              >
                Local CMS ↔ Static Edge
              </div>
              <div
                className={cn(
                  'mt-1 font-mono text-[#57606A]',
                  compact ? 'text-[2.6px]' : 'text-[10px] sm:text-xs'
                )}
              >
                /admin → build:static → out/
              </div>
            </div>
          </div>
        )}

        {slide.layout === 'summary' && slide.bullets && (
          <div className="space-y-[3%]">
            {slide.bullets.map((item, idx) => (
              <div
                key={idx}
                className={cn(
                  'flex items-center gap-[2.5%] rounded-lg border border-emerald-200 bg-emerald-50/70',
                  compact ? 'p-0.5 text-[3.5px]' : 'px-4 py-3 text-xs sm:text-sm lg:text-[15px]'
                )}
              >
                <CheckCircle2
                  className={cn('shrink-0 text-emerald-600', compact ? 'h-1.5 w-1.5' : 'h-5 w-5')}
                />
                <span className="font-semibold text-[#1F2328]">{item}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-[#F0F1F3] px-[6%] py-[2%] text-[#656D76]">
        <span className={cn(compact ? 'text-[3px]' : 'text-[10px] sm:text-xs')}>
          My Repo Presentation {docCode ? `· ${docCode}` : ''}
        </span>
        <span className={cn('font-mono font-semibold', compact ? 'text-[3px]' : 'text-[10px] sm:text-xs')}>
          Slide {slideNumber} / {totalSlides}
        </span>
      </div>
    </div>
  );
}

export function PowerPointViewer({
  project,
  activeIndex,
  onActiveIndexChange,
  showNotes,
  fullscreenTrigger,
}: PowerPointViewerProps) {
  const slides = project.officeMeta?.pptSlides ?? [];
  const [isFullscreen, setIsFullscreen] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  const safeIndex = Math.min(activeIndex, Math.max(0, slides.length - 1));
  const currentSlide = slides[safeIndex];

  const goPrev = useCallback(() => {
    onActiveIndexChange(Math.max(0, safeIndex - 1));
  }, [onActiveIndexChange, safeIndex]);

  const goNext = useCallback(() => {
    onActiveIndexChange(Math.min(slides.length - 1, safeIndex + 1));
  }, [onActiveIndexChange, safeIndex, slides.length]);

  const toggleFullscreen = useCallback(async () => {
    const el = stageRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  }, []);

  useEffect(() => {
    if (fullscreenTrigger && fullscreenTrigger > 0) {
      toggleFullscreen();
    }
  }, [fullscreenTrigger, toggleFullscreen]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, isFullscreen]);

  if (!currentSlide) {
    return (
      <div className="mx-auto max-w-[920px] rounded-[6px] border border-[#E5E7EB] bg-white p-12 text-center text-sm text-[#656D76] shadow-[0_6px_20px_rgba(0,0,0,0.08)]">
        Presentasi PowerPoint belum memiliki slide.
      </div>
    );
  }

  return (
    <div
      ref={stageRef}
      className={cn(
        'mx-auto flex w-full flex-col items-center',
        isFullscreen
          ? 'fixed inset-0 z-50 h-screen w-screen justify-center bg-[#15171c] p-6'
          : 'max-w-[920px]'
      )}
    >
      {/* Elevated 16:9 Slide Canvas */}
      <div
        className={cn(
          'aspect-video w-full overflow-hidden rounded-[6px] border bg-white',
          isFullscreen
            ? 'max-w-[1280px] border-white/10 shadow-2xl'
            : 'border-[#E5E7EB] shadow-[0_6px_20px_rgba(0,0,0,0.08)]'
        )}
      >
        <SlideContent
          slide={currentSlide}
          slideNumber={safeIndex + 1}
          totalSlides={slides.length}
          docCode={project.officeMeta?.docCode}
        />
      </div>

      {/* Fullscreen Overlay Controls */}
      {isFullscreen && (
        <div className="mt-5 inline-flex items-center gap-2 rounded-[8px] border border-white/15 bg-black/70 px-3 py-1.5 text-white backdrop-blur">
          <button
            type="button"
            onClick={goPrev}
            disabled={safeIndex === 0}
            className="flex h-7 w-7 items-center justify-center rounded-[6px] hover:bg-white/10 disabled:opacity-35"
            aria-label="Slide sebelumnya"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[64px] text-center font-mono text-xs font-semibold">
            {safeIndex + 1} / {slides.length}
          </span>
          <button
            type="button"
            onClick={goNext}
            disabled={safeIndex === slides.length - 1}
            className="flex h-7 w-7 items-center justify-center rounded-[6px] hover:bg-white/10 disabled:opacity-35"
            aria-label="Slide berikutnya"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <div className="mx-1 h-4 w-px bg-white/20" />
          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-1.5 rounded-[6px] bg-white/15 px-2.5 py-1 text-xs font-medium hover:bg-white/25"
          >
            <Minimize2 className="h-3.5 w-3.5" />
            Keluar
          </button>
        </div>
      )}

      {/* Subtle Horizontal Slide Filmstrip */}
      {!isFullscreen && slides.length > 1 && (
        <div className="no-print mt-4 flex w-full items-center gap-2.5 overflow-x-auto pb-1">
          {slides.map((s, idx) => {
            const isActive = idx === safeIndex;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onActiveIndexChange(idx)}
                className={cn(
                  'group relative w-28 shrink-0 overflow-hidden rounded-[4px] border bg-white transition-all',
                  isActive
                    ? 'border-[#C43E1C] ring-2 ring-[#C43E1C]/25 shadow-sm'
                    : 'border-[#E5E7EB] opacity-80 hover:border-[#D0D7DE] hover:opacity-100'
                )}
                title={`Slide ${idx + 1}: ${s.title}`}
              >
                <div className="aspect-video w-full overflow-hidden">
                  <SlideContent
                    slide={s}
                    slideNumber={idx + 1}
                    totalSlides={slides.length}
                    compact
                  />
                </div>
                <span
                  className={cn(
                    'absolute bottom-1 right-1 rounded px-1 py-0.2 font-mono text-[9px] font-bold',
                    isActive
                      ? 'bg-[#C43E1C] text-white'
                      : 'bg-black/55 text-white'
                  )}
                >
                  {idx + 1}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Optional Speaker Notes Card */}
      {!isFullscreen && showNotes && (
        <div className="no-print mt-4 w-full rounded-[6px] border border-[#E5E7EB] bg-white px-4 py-3 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
          <div className="mb-1 flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#C43E1C]">
            <MessageSquare className="h-3.5 w-3.5" />
            Catatan Presenter · Slide {safeIndex + 1}
          </div>
          <p className="text-[13px] leading-relaxed text-[#424A53]">
            {currentSlide.notes || 'Tidak ada catatan presenter untuk slide ini.'}
          </p>
        </div>
      )}
    </div>
  );
}
