'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Download,
  FileText,
  Grid3x3,
  Maximize2,
  Minimize2,
  RotateCcw,
  Waypoints,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { CadMeta, ProjectItem, SiteSettings } from '@/types/portfolio';
import { cn } from '@/lib/utils';
import { StlViewport, type CadRenderMode } from '@/components/cad/StlViewport';
import { CadTitleBlock } from '@/components/cad/CadTitleBlock';

interface CadWorkspaceProps {
  projects: ProjectItem[];
  initialSlug?: string;
  settings?: SiteSettings;
  authorName?: string;
}

const FALLBACK_CAD_META: CadMeta = {
  software: 'SolidCraft',
  drawingNumber: 'SC-CAD-000',
  scale: '1:1',
  material: 'TBD',
  tolerance: 'ISO 2768-m',
  revision: 'A',
  projection: 'Third Angle',
  softwareTheme: 'solidworks',
  dimensions: [],
  bomRows: [],
  featureTree: [],
  blueprintSvg: '',
};

function getToolLabel(software?: string): string {
  if (!software) return 'SolidCraft';
  if (/solidcraft/i.test(software)) return 'SolidCraft';
  return software;
}

export function CadWorkspace({
  projects,
  initialSlug,
  authorName = 'Raka Pratama',
}: CadWorkspaceProps) {
  // Prioritize real 3D GLB/STL models at the top while preserving order
  const orderedProjects = useMemo(() => {
    return [...projects].sort((a, b) => {
      const aHas3d = a.cadMeta?.glbUrl || a.cadMeta?.stlUrl ? 0 : 1;
      const bHas3d = b.cadMeta?.glbUrl || b.cadMeta?.stlUrl ? 0 : 1;
      if (aHas3d !== bHas3d) return aHas3d - bHas3d;
      return (a.order ?? 99) - (b.order ?? 99);
    });
  }, [projects]);

  const initialProject = useMemo(() => {
    if (initialSlug) {
      const found = orderedProjects.find((p) => p.slug === initialSlug);
      if (found) return found;
    }
    return orderedProjects[0];
  }, [orderedProjects, initialSlug]);

  const [activeSlug, setActiveSlug] = useState<string>(
    initialProject?.slug ?? ''
  );
  const [modelFormat, setModelFormat] = useState<'glb' | 'stl'>('glb');
  const [renderMode, setRenderMode] = useState<CadRenderMode>('shaded');
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [resetTrigger, setResetTrigger] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [sheetOpen, setSheetOpen] = useState<boolean>(false);
  const [blueprintZoom, setBlueprintZoom] = useState<number>(100);

  const stageRef = useRef<HTMLDivElement>(null);

  const activeProject = useMemo(
    () =>
      orderedProjects.find((p) => p.slug === activeSlug) ?? orderedProjects[0],
    [orderedProjects, activeSlug]
  );

  const cadMeta = activeProject?.cadMeta ?? FALLBACK_CAD_META;

  const handleSelectProject = (project: ProjectItem) => {
    setActiveSlug(project.slug);
    setBlueprintZoom(100);
    if (typeof window !== 'undefined') {
      const targetPath = `/cad/${project.slug}`;
      if (window.location.pathname !== targetPath) {
        window.history.replaceState(null, '', targetPath);
      }
    }
  };

  const handleResetView = useCallback(() => {
    setResetTrigger((n) => n + 1);
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    const el = stageRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fallback UI-only fullscreen toggle if Fullscreen API is restricted
      setIsFullscreen((prev) => !prev);
    }
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, []);

  if (!activeProject) {
    return (
      <div className="flex min-h-[calc(100vh-64px)] flex-col items-center justify-center bg-[#0E0D17] p-8 text-center">
        <Box className="h-8 w-8 text-[#938EA2]" />
        <h2 className="mt-3 font-display text-[20px] text-[#E5E0EF]">
          No 3D CAD models yet
        </h2>
        <p className="mt-1 text-[13px] text-[#C9C4D9]">
          Add GLB, STL, or engineering drawings in data/projects.json.
        </p>
      </div>
    );
  }

  const hasGlb = Boolean(cadMeta.glbUrl);
  const hasStl = Boolean(cadMeta.stlUrl);
  const has3dModel = hasGlb || hasStl;
  const activeFormat: 'glb' | 'stl' =
    modelFormat === 'glb' && hasGlb ? 'glb' : hasStl ? 'stl' : 'glb';
  const activeModelUrl =
    activeFormat === 'glb' ? cadMeta.glbUrl : cadMeta.stlUrl;
  const downloadHref = activeModelUrl || activeProject.downloadUrl;
  const toolLabel = getToolLabel(cadMeta.software);
  const bodyCountLabel =
    typeof cadMeta.bodyCount === 'number'
      ? `${cadMeta.bodyCount} ${cadMeta.bodyCount === 1 ? 'BODY' : 'BODIES'}`
      : 'SOLID MESH';
  const hasDrawingSheet =
    Boolean(cadMeta.blueprintSvg) ||
    cadMeta.bomRows.length > 0 ||
    cadMeta.dimensions.length > 0;

  return (
    <div
      ref={stageRef}
      className={cn(
        'relative flex flex-col overflow-hidden bg-[#0E0D17] text-[#E5E0EF]',
        isFullscreen ? 'h-screen w-screen' : 'min-h-screen lg:h-screen'
      )}
    >
      {/* UPPER / FULL-BLEED 3D VIEWPORT STAGE */}
      <div className="relative flex-1 min-h-[380px] sm:min-h-[460px] lg:min-h-0">
        {has3dModel && activeModelUrl ? (
          <StlViewport
            stlUrl={activeModelUrl}
            title={activeProject.title}
            software={cadMeta.software}
            bodyCount={cadMeta.bodyCount}
            triangleCount={cadMeta.triangleCount}
            formatLabel={activeFormat === 'glb' ? 'GLB' : 'STL'}
            renderMode={renderMode}
            onRenderModeChange={setRenderMode}
            showGrid={showGrid}
            onShowGridChange={setShowGrid}
            resetTrigger={resetTrigger}
            hideBuiltInHud
            hideBuiltInToolbar
            className="absolute inset-0"
          />
        ) : (
          /* 2D Blueprint Fallback styled in Stitch violet-obsidian */
          <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#302174]/30 via-[#0E0D17] to-[#14121C]">
            <div className="flex h-full w-full items-center justify-center overflow-auto p-14 sm:p-20">
              {cadMeta.blueprintSvg ? (
                <img
                  src={cadMeta.blueprintSvg}
                  alt={activeProject.title}
                  className="max-h-full max-w-full rounded-2xl border border-[#484556]/45 bg-[#14121C] object-contain shadow-xl transition-transform duration-150"
                  style={{ transform: `scale(${blueprintZoom / 100})` }}
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-[#938EA2]">
                  <Box className="h-8 w-8" />
                  <span className="font-mono text-[12px]">
                    No 3D preview or blueprint available
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* FLOATING UI OVERLAY (pointer-events-none wrapper so WebGL orbit stays seamless) */}
        <div className="pointer-events-none absolute inset-0 z-20 mx-auto flex w-full max-w-[1440px] flex-col justify-between px-5 pb-4 pt-[78px] sm:px-8 lg:px-10 lg:pb-7 lg:pt-[84px]">
          {/* TOP ROW: Model Title + Clickable ISO X Y Z Cube & Fullscreen */}
          <div className="flex items-start justify-between gap-3">
            <div className="pointer-events-auto min-w-0 flex flex-col gap-0.5">
              <h1 className="truncate font-display text-[22px] leading-tight tracking-[-0.02em] text-[#E5E0EF] sm:text-[28px] lg:text-[32px]">
                {activeProject.title}
              </h1>
              <p className="truncate font-mono text-[11px] uppercase tracking-[0.04em] text-[#938EA2] sm:text-[12px]">
                {has3dModel
                  ? `${activeFormat.toUpperCase()} · ${bodyCountLabel}`
                  : `2D BLUEPRINT · ${cadMeta.drawingNumber}`}
                <span className="hidden sm:inline"> · DRAG TO ORBIT</span>
              </p>
            </div>

            <div className="pointer-events-auto flex shrink-0 items-center gap-2">
              {hasDrawingSheet && (
                <button
                  type="button"
                  onClick={() => setSheetOpen(true)}
                  className="hidden items-center gap-1.5 rounded-full border border-[#484556]/45 bg-[#201E29]/75 px-3.5 py-2 text-[12px] font-medium text-[#E5E0EF] backdrop-blur-md transition-colors hover:bg-[#2B2933] sm:inline-flex"
                >
                  <FileText className="h-3.5 w-3.5 text-[#C9BFFF]" />
                  <span>Drawing Sheet</span>
                </button>
              )}

              {/* Clickable ISO X Y Z Orientation Cube */}
              {has3dModel && (
                <button
                  type="button"
                  onClick={handleResetView}
                  title="Reset camera to ISO view"
                  aria-label="Reset camera to ISO view"
                  className="group inline-flex items-center gap-1.5 rounded-full border border-[#484556]/45 bg-[#201E29]/75 px-3 py-1.5 font-mono text-[11px] font-medium text-[#E5E0EF] backdrop-blur-md transition-colors hover:border-[#C9BFFF]/60 hover:bg-[#2B2933]"
                >
                  <svg
                    viewBox="0 0 28 24"
                    className="h-4 w-5 shrink-0"
                    fill="none"
                    aria-hidden="true"
                  >
                    <line
                      x1="14"
                      y1="14"
                      x2="14"
                      y2="4"
                      stroke="#C9BFFF"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                    <line
                      x1="14"
                      y1="14"
                      x2="22"
                      y2="19"
                      stroke="#F87171"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                    <line
                      x1="14"
                      y1="14"
                      x2="6"
                      y2="19"
                      stroke="#34D399"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                    <circle cx="14" cy="14" r="1.5" fill="#E5E0EF" />
                  </svg>
                  <span className="tracking-[0.06em] text-[#E5E0EF]">ISO</span>
                  <span className="hidden text-[10px] text-[#938EA2] sm:inline">
                    XYZ
                  </span>
                </button>
              )}

              {/* Fullscreen Pill Button */}
              <button
                type="button"
                onClick={handleToggleFullscreen}
                aria-label={
                  isFullscreen
                    ? 'Exit fullscreen 3D view'
                    : 'Enter fullscreen 3D view'
                }
                aria-pressed={isFullscreen}
                className="inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-full border border-[#484556]/45 bg-[#201E29]/75 text-[12px] font-medium text-[#E5E0EF] backdrop-blur-md transition-colors hover:bg-[#2B2933] sm:h-auto sm:w-auto sm:px-3.5 sm:py-2"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5 text-[#C9BFFF]" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5 text-[#C9BFFF]" />
                )}
                <span className="hidden sm:inline">
                  {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                </span>
              </button>
            </div>
          </div>

          {/* CENTER STAGE: Desktop Floating Left Model Picker (hidden on mobile & fullscreen) */}
          {!isFullscreen && (
            <div className="relative hidden flex-1 items-center lg:flex">
              <aside
                aria-label="3D Models"
                className="pointer-events-auto flex max-h-[calc(100vh-280px)] w-[236px] flex-col gap-1 overflow-y-auto rounded-2xl border border-[#484556]/35 bg-[#201E29]/70 p-2 shadow-xl shadow-black/25 backdrop-blur-md"
              >
                {orderedProjects.map((project) => {
                  const isActive = project.slug === activeProject.slug;
                  const meta = project.cadMeta;
                  const formatTag =
                    meta?.glbUrl && meta?.stlUrl
                      ? 'GLB · STL'
                      : meta?.glbUrl
                      ? 'GLB'
                      : meta?.stlUrl
                      ? 'STL'
                      : `2D · REV ${meta?.revision ?? 'A'}`;

                  return (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => handleSelectProject(project)}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'flex w-full flex-col gap-0.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors duration-150',
                        isActive
                          ? 'border-[#C9BFFF]/45 bg-[#2B2933]/90'
                          : 'border-transparent hover:bg-[#2B2933]/50'
                      )}
                    >
                      <span
                        className={cn(
                          'truncate text-[14px] font-semibold leading-snug',
                          isActive ? 'text-[#E5E0EF]' : 'text-[#C9C4D9]'
                        )}
                      >
                        {project.title}
                      </span>
                      <span
                        className={cn(
                          'truncate font-mono text-[11px]',
                          isActive ? 'text-[#C9BFFF]' : 'text-[#938EA2]'
                        )}
                      >
                        {formatTag}
                      </span>
                    </button>
                  );
                })}
              </aside>
            </div>
          )}

          {/* BOTTOM ROW: XYZ Origin Triad + Desktop (or Fullscreen) Floating Dock */}
          <div className="flex items-end justify-between gap-4">
            {/* Compact SolidWorks-style XYZ Origin Triad */}
            <div className="pointer-events-none flex select-none items-center gap-2 opacity-85">
              <svg
                width="26"
                height="26"
                viewBox="0 0 28 28"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M10 18V5M10 18L22 21M10 18L3 24"
                  stroke="#C9BFFF"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
                <circle cx="10" cy="18" r="2" fill="#C9BFFF" />
              </svg>
              <div className="flex flex-col">
                <span className="font-mono text-[11px] font-medium text-[#C9BFFF]">
                  XYZ
                </span>
                <span className="hidden font-mono text-[10px] text-[#938EA2] xl:inline">
                  {toolLabel}
                  {typeof cadMeta.triangleCount === 'number'
                    ? ` · ${cadMeta.triangleCount.toLocaleString('en-US')} TRIS`
                    : ''}{' '}
                  · MM
                </span>
              </div>
            </div>

            {/* Desktop Floating Controls Dock (also visible in fullscreen on any screen) */}
            <div
              className={cn(
                'pointer-events-auto items-center justify-center gap-2.5',
                isFullscreen ? 'flex flex-wrap' : 'hidden lg:flex'
              )}
            >
              {/* Format Switcher (GLB Color / STL Mesh) */}
              {hasGlb && hasStl && (
                <div
                  role="tablist"
                  aria-label="Model format"
                  className="inline-flex items-center gap-1 rounded-full border border-[#484556]/45 bg-[#201E29]/80 p-1 backdrop-blur-md"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeFormat === 'glb'}
                    onClick={() => setModelFormat('glb')}
                    className={cn(
                      'rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors',
                      activeFormat === 'glb'
                        ? 'bg-white text-[#0E0D17]'
                        : 'text-[#C9C4D9] hover:text-[#E5E0EF]'
                    )}
                  >
                    GLB Color
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeFormat === 'stl'}
                    onClick={() => setModelFormat('stl')}
                    className={cn(
                      'rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors',
                      activeFormat === 'stl'
                        ? 'bg-white text-[#0E0D17]'
                        : 'text-[#C9C4D9] hover:text-[#E5E0EF]'
                    )}
                  >
                    STL Mesh
                  </button>
                </div>
              )}

              {/* Viewport Mode Controls (3D or 2D Blueprint) */}
              {has3dModel ? (
                <div
                  role="toolbar"
                  aria-label="Viewport shading and helpers"
                  className="inline-flex items-center gap-1 rounded-full border border-[#484556]/45 bg-[#201E29]/80 p-1 backdrop-blur-md"
                >
                  <button
                    type="button"
                    onClick={() => setRenderMode('shaded')}
                    aria-pressed={renderMode === 'shaded'}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors',
                      renderMode === 'shaded'
                        ? 'bg-[#36333E] text-[#E5E0EF]'
                        : 'text-[#C9C4D9] hover:text-[#E5E0EF]'
                    )}
                  >
                    <Box
                      className={cn(
                        'h-3.5 w-3.5',
                        renderMode === 'shaded'
                          ? 'text-[#C9BFFF]'
                          : 'text-current'
                      )}
                    />
                    <span>Shaded</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRenderMode('wireframe')}
                    aria-pressed={renderMode === 'wireframe'}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors',
                      renderMode === 'wireframe'
                        ? 'bg-[#36333E] text-[#E5E0EF]'
                        : 'text-[#C9C4D9] hover:text-[#E5E0EF]'
                    )}
                  >
                    <Waypoints
                      className={cn(
                        'h-3.5 w-3.5',
                        renderMode === 'wireframe'
                          ? 'text-[#C9BFFF]'
                          : 'text-current'
                      )}
                    />
                    <span>Wireframe</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowGrid((prev) => !prev)}
                    aria-pressed={showGrid}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors',
                      showGrid
                        ? 'bg-[#36333E]/70 text-[#E5E0EF]'
                        : 'text-[#C9C4D9] hover:text-[#E5E0EF]'
                    )}
                  >
                    <Grid3x3
                      className={cn(
                        'h-3.5 w-3.5',
                        showGrid ? 'text-[#C9BFFF]' : 'text-current'
                      )}
                    />
                    <span>Grid</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResetView}
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium text-[#C9C4D9] transition-colors hover:text-[#E5E0EF]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset View</span>
                  </button>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1 rounded-full border border-[#484556]/45 bg-[#201E29]/80 p-1 backdrop-blur-md">
                  <button
                    type="button"
                    onClick={() =>
                      setBlueprintZoom((z) => Math.max(60, z - 20))
                    }
                    className="rounded-full p-1.5 text-[#C9C4D9] hover:text-[#E5E0EF]"
                    title="Zoom Out"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[44px] text-center font-mono text-[11px] text-[#E5E0EF]">
                    {blueprintZoom}%
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setBlueprintZoom((z) => Math.min(200, z + 20))
                    }
                    className="rounded-full p-1.5 text-[#C9C4D9] hover:text-[#E5E0EF]"
                    title="Zoom In"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setBlueprintZoom(100)}
                    className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[12px] font-medium text-[#C9C4D9] hover:text-[#E5E0EF]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset</span>
                  </button>
                </div>
              )}

              {/* Primary White Pill Download CTA */}
              {downloadHref && (
                <a
                  href={downloadHref}
                  download
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white px-4 py-2 text-[12px] font-medium text-[#0E0D17] transition-opacity duration-150 hover:opacity-90"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>
                    {has3dModel
                      ? `Download .${activeFormat.toUpperCase()}`
                      : 'Download Blueprint'}
                  </span>
                </a>
              )}
            </div>

            {/* Balance spacer on desktop */}
            <div className="hidden w-16 lg:block" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* MOBILE BOTTOM FROSTED CONTROL SHEET (Matches 3DDesignViewerMobile.html) */}
      {!isFullscreen && (
        <section
          aria-label="3D model controls"
          className="relative z-20 flex w-full flex-col gap-3.5 rounded-t-2xl border-t border-[#E5E0EF]/15 bg-[#14121C]/90 px-4 pb-5 pt-4 backdrop-blur-xl lg:hidden"
        >
          {/* 2-Column Model Picker Grid */}
          <div className="grid max-h-[168px] grid-cols-2 gap-2 overflow-y-auto pr-0.5">
            {orderedProjects.map((project) => {
              const isActive = project.slug === activeProject.slug;
              const meta = project.cadMeta;
              const formatTag =
                meta?.glbUrl && meta?.stlUrl
                  ? 'GLB · STL'
                  : meta?.glbUrl
                  ? 'GLB'
                  : meta?.stlUrl
                  ? 'STL'
                  : `2D · REV ${meta?.revision ?? 'A'}`;

              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => handleSelectProject(project)}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'flex flex-col gap-0.5 rounded-xl border px-3.5 py-2.5 text-left backdrop-blur-md transition-colors',
                    isActive
                      ? 'border-[#C9BFFF]/55 bg-[#E5E0EF]/10'
                      : 'border-[#E5E0EF]/12 bg-[#E5E0EF]/5 hover:bg-[#E5E0EF]/10'
                  )}
                >
                  <span
                    className={cn(
                      'truncate text-[14px] font-semibold leading-snug',
                      isActive ? 'text-[#E5E0EF]' : 'text-[#C9C4D9]'
                    )}
                  >
                    {project.title}
                  </span>
                  <span
                    className={cn(
                      'truncate font-mono text-[11px]',
                      isActive ? 'text-[#C9BFFF]' : 'text-[#938EA2]'
                    )}
                  >
                    {formatTag}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Mobile Controls Row: Format Pill + Shading/Grid/Reset Pills */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {hasGlb && hasStl && (
              <div
                role="tablist"
                aria-label="Model format"
                className="inline-flex items-center gap-1 rounded-full border border-[#E5E0EF]/15 bg-[#E5E0EF]/5 p-1 backdrop-blur-md"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeFormat === 'glb'}
                  onClick={() => setModelFormat('glb')}
                  className={cn(
                    'rounded-full px-3 py-1 text-[12px] font-medium transition-colors',
                    activeFormat === 'glb'
                      ? 'bg-white text-[#0E0D17]'
                      : 'text-[#C9C4D9]'
                  )}
                >
                  GLB
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeFormat === 'stl'}
                  onClick={() => setModelFormat('stl')}
                  className={cn(
                    'rounded-full px-3 py-1 text-[12px] font-medium transition-colors',
                    activeFormat === 'stl'
                      ? 'bg-white text-[#0E0D17]'
                      : 'text-[#C9C4D9]'
                  )}
                >
                  STL
                </button>
              </div>
            )}

            {has3dModel && (
              <div
                role="toolbar"
                aria-label="Viewport controls"
                className="inline-flex items-center gap-1 rounded-full border border-[#E5E0EF]/15 bg-[#E5E0EF]/5 p-1 backdrop-blur-md"
              >
                <button
                  type="button"
                  onClick={() => setRenderMode('shaded')}
                  aria-pressed={renderMode === 'shaded'}
                  className={cn(
                    'rounded-full px-3 py-1 text-[12px] font-medium transition-colors',
                    renderMode === 'shaded'
                      ? 'bg-[#E5E0EF]/15 text-[#E5E0EF]'
                      : 'text-[#C9C4D9]'
                  )}
                >
                  Shaded
                </button>
                <button
                  type="button"
                  onClick={() => setRenderMode('wireframe')}
                  aria-pressed={renderMode === 'wireframe'}
                  className={cn(
                    'rounded-full px-3 py-1 text-[12px] font-medium transition-colors',
                    renderMode === 'wireframe'
                      ? 'bg-[#E5E0EF]/15 text-[#E5E0EF]'
                      : 'text-[#C9C4D9]'
                  )}
                >
                  Wire
                </button>
                <button
                  type="button"
                  onClick={() => setShowGrid((prev) => !prev)}
                  aria-label="Toggle grid"
                  aria-pressed={showGrid}
                  className={cn(
                    'inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors',
                    showGrid
                      ? 'bg-[#E5E0EF]/15 text-[#C9BFFF]'
                      : 'text-[#C9C4D9]'
                  )}
                >
                  <Grid3x3 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleResetView}
                  aria-label="Reset view"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#C9C4D9] hover:text-[#E5E0EF]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Mobile Primary Full-Width White CTA + Optional Drawing Sheet */}
          <div className="flex items-center gap-2">
            {downloadHref && (
              <a
                href={downloadHref}
                download
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-[14px] font-medium text-[#0E0D17] transition-opacity hover:opacity-90"
              >
                <Download className="h-4 w-4" />
                <span>
                  {has3dModel
                    ? `Download .${activeFormat.toUpperCase()}`
                    : 'Download Blueprint'}
                </span>
              </a>
            )}
            {hasDrawingSheet && (
              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                aria-label="Open Drawing Sheet"
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#484556]/50 bg-[#201E29]/80 px-3.5 py-2.5 text-[13px] font-medium text-[#E5E0EF] backdrop-blur-md"
              >
                <FileText className="h-4 w-4 text-[#C9BFFF]" />
                <span className="hidden xs:inline">Sheet</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* OPTIONAL DRAWING SHEET MODAL (Violet-Obsidian Glass Theme) */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E0D17]/80 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={`Drawing Sheet — ${activeProject.title}`}
          onClick={() => setSheetOpen(false)}
        >
          <div
            className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#484556]/55 bg-[#14121C]/95 shadow-2xl backdrop-blur-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[#484556]/35 px-5 py-4">
              <div className="min-w-0">
                <h2 className="truncate font-display text-[18px] text-[#E5E0EF]">
                  Drawing Sheet &amp; BOM — {activeProject.title}
                </h2>
                <p className="mt-0.5 font-mono text-[11px] text-[#938EA2]">
                  {cadMeta.drawingNumber} · {cadMeta.software} · REV{' '}
                  {cadMeta.revision}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Close Drawing Sheet"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#484556]/45 bg-[#201E29]/70 text-[#C9C4D9] transition-colors hover:bg-[#2B2933] hover:text-[#E5E0EF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {/* Summary */}
              <p className="text-[14px] leading-relaxed text-[#C9C4D9]">
                {activeProject.description || activeProject.summary}
              </p>

              {/* Key Dimensions Grid */}
              {cadMeta.dimensions.length > 0 && (
                <div>
                  <div className="mb-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#938EA2]">
                    KEY DIMENSIONS
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {cadMeta.dimensions.map((dim, idx) => (
                      <div
                        key={`${dim.label}-${idx}`}
                        className="rounded-xl border border-[#484556]/40 bg-[#1C1A24] px-3.5 py-2.5"
                      >
                        <div className="text-[11px] text-[#938EA2]">
                          {dim.label}
                        </div>
                        <div className="mt-0.5 font-mono text-[13px] font-medium text-[#E5E0EF]">
                          {dim.value}{' '}
                          {dim.unit && (
                            <span className="text-[11px] font-normal text-[#938EA2]">
                              {dim.unit}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* BOM Table */}
              {cadMeta.bomRows.length > 0 && (
                <div>
                  <div className="mb-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#938EA2]">
                    BILL OF MATERIALS (BOM)
                  </div>
                  <div className="overflow-x-auto rounded-xl border border-[#484556]/40">
                    <table className="w-full border-collapse text-left text-[12px]">
                      <thead>
                        <tr className="border-b border-[#484556]/35 bg-[#201E29] font-mono text-[10px] uppercase tracking-wider text-[#938EA2]">
                          <th className="px-3.5 py-2.5">No</th>
                          <th className="px-3.5 py-2.5">Part Number</th>
                          <th className="px-3.5 py-2.5">Description</th>
                          <th className="px-3.5 py-2.5">Material</th>
                          <th className="px-3.5 py-2.5 text-right">Qty</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#484556]/25 bg-[#0E0D17]">
                        {cadMeta.bomRows.map((row) => (
                          <tr key={`${row.itemNo}-${row.partNumber}`}>
                            <td className="px-3.5 py-2.5 font-mono text-[#938EA2]">
                              {row.itemNo}
                            </td>
                            <td className="px-3.5 py-2.5 font-mono text-[#C9BFFF]">
                              {row.partNumber}
                            </td>
                            <td className="px-3.5 py-2.5 text-[#E5E0EF]">
                              {row.description}
                            </td>
                            <td className="px-3.5 py-2.5 text-[#C9C4D9]">
                              {row.material}
                            </td>
                            <td className="px-3.5 py-2.5 text-right font-mono text-[#E5E0EF]">
                              {row.qty}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ISO Title Block */}
              <CadTitleBlock
                project={activeProject}
                cadMeta={cadMeta}
                authorName={authorName}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
