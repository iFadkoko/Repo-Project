'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Lock,
  Maximize2,
  Monitor,
  RefreshCw,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react';
import type { ProjectItem } from '@/types/portfolio';
import { cn } from '@/lib/utils';

type ViewportMode = 'desktop' | 'tablet' | 'mobile';

interface WebPreviewFrameProps {
  project: ProjectItem;
  siteUrl: string;
  onOpenTab?: (tab: 'architecture' | 'code' | 'api' | 'credits') => void;
}

const VIEWPORTS: Record<
  ViewportMode,
  { label: string; widthClass: string; icon: typeof Monitor }
> = {
  desktop: {
    label: 'Desktop',
    widthClass: 'max-w-full',
    icon: Monitor,
  },
  tablet: {
    label: 'Tablet',
    widthClass: 'max-w-[720px]',
    icon: Tablet,
  },
  mobile: {
    label: 'Mobile',
    widthClass: 'max-w-[390px]',
    icon: Smartphone,
  },
};

export function WebPreviewFrame({ project, siteUrl, onOpenTab }: WebPreviewFrameProps) {
  const [viewport, setViewport] = useState<ViewportMode>('desktop');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const webMeta = project.webMeta;
  const baseDomain = siteUrl.replace(/\/$/, '');
  const displayUrl = webMeta?.liveUrl || `${baseDomain}/webdev/${project.slug}`;

  const handleRefresh = () => {
    setIsRefreshing(true);
    window.setTimeout(() => {
      setIsRefreshing(false);
    }, 360);
  };

  return (
    <div className="space-y-4">
      {/* Clean 8px Browser Preview Frame */}
      <div className="overflow-hidden rounded-[8px] border border-[#21262D] bg-[#14171D]">
        {/* Minimal Browser Chrome */}
        <div className="flex flex-wrap items-center gap-2.5 border-b border-[#21262D] bg-[#161B22] px-3.5 py-2">
          {/* Subtle muted window dots */}
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#30363D]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#30363D]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#30363D]" />
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            aria-label="Reload preview"
            title="Reload preview"
            className="rounded-[6px] p-1 text-[#6E7681] transition-colors hover:bg-[#21262D] hover:text-[#F0F2F5]"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isRefreshing && 'animate-spin text-[#2F81F7]')} />
          </button>

          {/* Mono URL bar */}
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-[6px] border border-[#21262D] bg-[#0D1117] px-2.5 py-1 text-[11px]">
            <Lock className="h-3 w-3 shrink-0 text-[#6E7681]" />
            <span className="truncate font-mono text-[#8B949E]">{displayUrl}</span>
          </div>

          {/* Viewport Switcher */}
          <div className="hidden items-center gap-0.5 rounded-[6px] border border-[#21262D] bg-[#0D1117] p-0.5 sm:flex">
            {(Object.keys(VIEWPORTS) as ViewportMode[]).map((mode) => {
              const cfg = VIEWPORTS[mode];
              const Icon = cfg.icon;
              const active = viewport === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewport(mode)}
                  aria-pressed={active}
                  title={cfg.label}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-[4px] px-2 py-1 text-[11px] transition-colors',
                    active
                      ? 'bg-[#161B22] text-[#F0F2F5]'
                      : 'text-[#6E7681] hover:text-[#8B949E]'
                  )}
                >
                  <Icon className="h-3 w-3" />
                  <span className="hidden md:inline">{cfg.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              title="Expand preview"
              aria-label="Expand preview"
              className="rounded-[6px] p-1 text-[#6E7681] transition-colors hover:bg-[#21262D] hover:text-[#F0F2F5]"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
            {webMeta?.liveUrl ? (
              <a
                href={webMeta.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Open live URL"
                aria-label="Open live URL"
                className="rounded-[6px] p-1 text-[#6E7681] transition-colors hover:bg-[#21262D] hover:text-[#F0F2F5]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : null}
          </div>
        </div>

        {/* Preview Canvas */}
        <div className="flex justify-center bg-[#0D1117] p-3 sm:p-5">
          <div
            className={cn(
              'w-full overflow-hidden rounded-[6px] border border-[#21262D] bg-[#14171D] transition-all duration-200',
              VIEWPORTS[viewport].widthClass,
              isRefreshing ? 'opacity-50' : 'opacity-100'
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={project.thumbnail}
              alt={`${project.title} preview`}
              onClick={() => setLightboxOpen(true)}
              className="block h-auto w-full cursor-zoom-in object-contain"
            />
          </div>
        </div>
      </div>

      {/* Highlights & Quick Inspector Links */}
      {webMeta?.highlights && webMeta.highlights.length > 0 ? (
        <div className="rounded-[8px] border border-[#21262D] bg-[#14171D] p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#6E7681]">
              Key Highlights
            </h2>
            {onOpenTab ? (
              <div className="flex items-center gap-3 font-mono text-[11px]">
                <button
                  type="button"
                  onClick={() => onOpenTab('code')}
                  className="text-[#8B949E] transition-colors hover:text-[#F0F2F5]"
                >
                  Inspect Code →
                </button>
                <button
                  type="button"
                  onClick={() => onOpenTab('architecture')}
                  className="text-[#8B949E] transition-colors hover:text-[#F0F2F5]"
                >
                  Architecture →
                </button>
              </div>
            ) : null}
          </div>
          <ul className="grid gap-2 sm:grid-cols-2">
            {webMeta.highlights.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 text-[12px] leading-relaxed text-[#8B949E]"
              >
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6E7681]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Enlarged Preview Modal */}
      {lightboxOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1117]/90 p-4 backdrop-blur-sm"
          onClick={() => setLightboxOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`${project.title} enlarged preview`}
        >
          <div
            className="relative w-full max-w-5xl overflow-hidden rounded-[8px] border border-[#30363D] bg-[#14171D]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#21262D] bg-[#161B22] px-4 py-2.5">
              <span className="truncate font-mono text-[12px] text-[#8B949E]">
                {project.slug} — {project.thumbnail}
              </span>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="rounded-[6px] p-1 text-[#8B949E] hover:bg-[#21262D] hover:text-[#F0F2F5]"
                aria-label="Close expanded preview"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[82vh] overflow-auto bg-[#0D1117] p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={project.thumbnail}
                alt={`${project.title} full preview`}
                className="mx-auto h-auto w-full rounded-[6px] border border-[#21262D]"
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
