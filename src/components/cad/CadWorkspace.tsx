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
      <div className="flex min-h-[calc(100vh-64px)] flex-col items-center justify-center bg-[#141415] p-8 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[rgba(237,237,237,0.08)] bg-[#19191B]">
          <Box className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
        </div>
        <h2 className="mt-4 font-sans text-[20px] font-medium leading-7 text-[#EDEDED]">
          No 3D CAD models yet
        </h2>
        <p className="mt-1 text-[14px] leading-5 text-[#A1A1A6]">
          Add GLB, STL, or engineering drawings in data/projects.json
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
      ? `${cadMeta.bodyCount} ${cadMeta.bodyCount === 1 ? 'body' : 'bodies'}`
      : 'Solid mesh';
  const hasDrawingSheet =
    Boolean(cadMeta.blueprintSvg) ||
    cadMeta.bomRows.length > 0 ||
    cadMeta.dimensions.length > 0;

  return (
    <div
      ref={stageRef}
      className={cn(
        'relative flex flex-col overflow-hidden bg-[#141415] text-[#EDEDED]',
        isFullscreen ? 'h-screen w-screen' : 'min-h-screen lg:h-screen'
      )}
    >
      {/* UPPER / FULL-BLEED 3D VIEWPORT STAGE */}
      <div className="relative min-h-[380px] flex-1 sm:min-h-[460px] lg:min-h-0">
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
          /* 2D Blueprint Fallback on Matte Graphite Stage */
          <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_center,#18181A_0%,#141415_70%)]">
            <div className="flex h-full w-full items-center justify-center overflow-auto p-12 sm:p-16">
              {cadMeta.blueprintSvg ? (
                <img
                  src={cadMeta.blueprintSvg}
                  alt={activeProject.title}
                  className="max-h-full max-w-full rounded-[12px] border border-[rgba(237,237,237,0.08)] bg-[#19191B] object-contain transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{ transform: `scale(${blueprintZoom / 100})` }}
                />
              ) : (
                <div className="flex flex-col items-center gap-3 text-[#85858B]">
                  <div className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[rgba(237,237,237,0.08)] bg-[#19191B]">
                    <Box
                      className="h-4 w-4 text-[#A1A1A6]"
                      strokeWidth={1.5}
                    />
                  </div>
                  <span className="font-mono text-[12px] leading-4">
                    No 3D preview or blueprint available
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* FLOATING UI OVERLAY (pointer-events-none wrapper so WebGL orbit stays seamless) */}
        <div className="pointer-events-none absolute inset-0 z-20 mx-auto flex w-full max-w-[1440px] flex-col justify-between px-6 pb-6 pt-20 sm:px-8 lg:px-10">
          {/* TOP ROW: Model Title + Clickable ISO X Y Z Cube & Fullscreen */}
          <div className="flex items-start justify-between gap-4">
            <div className="pointer-events-auto flex min-w-0 flex-col gap-1">
              <h1 className="truncate font-sans text-[24px] font-medium leading-[1.15] tracking-[-0.02em] text-[#EDEDED] sm:text-[28px] lg:text-[32px]">
                {activeProject.title}
              </h1>
              <p className="truncate font-mono text-[12px] leading-4 tracking-normal tabular-nums text-[#85858B]">
                {has3dModel
                  ? `${activeFormat.toUpperCase()} · ${bodyCountLabel}`
                  : `2D blueprint · ${cadMeta.drawingNumber}`}
                <span className="hidden sm:inline"> · Drag to orbit</span>
              </p>
            </div>

            <div className="pointer-events-auto flex shrink-0 items-center gap-2">
              {hasDrawingSheet && (
                <button
                  type="button"
                  onClick={() => setSheetOpen(true)}
                  className="hidden items-center gap-2 rounded-[8px] border border-[rgba(237,237,237,0.08)] bg-[#19191B]/95 px-3 py-2 text-[12px] font-medium leading-4 text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(237,237,237,0.16)] hover:bg-[#232325] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF] sm:inline-flex"
                >
                  <FileText
                    className="h-4 w-4 text-[#A1A1A6]"
                    strokeWidth={1.5}
                  />
                  <span>Drawing sheet</span>
                </button>
              )}

              {/* Clickable ISO X Y Z Orientation Cube */}
              {has3dModel && (
                <button
                  type="button"
                  onClick={handleResetView}
                  title="Reset camera to ISO view"
                  aria-label="Reset camera to ISO view"
                  className="group inline-flex items-center gap-2 rounded-[8px] border border-[rgba(237,237,237,0.08)] bg-[#19191B]/95 px-3 py-2 font-mono text-[12px] font-medium leading-4 tabular-nums text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(237,237,237,0.16)] hover:bg-[#232325] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
                >
                  <svg
                    viewBox="0 0 28 24"
                    className="h-4 w-4 shrink-0"
                    fill="none"
                    aria-hidden="true"
                  >
                    <line
                      x1="14"
                      y1="14"
                      x2="14"
                      y2="4"
                      stroke="#C9BFFF"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <line
                      x1="14"
                      y1="14"
                      x2="22"
                      y2="19"
                      stroke="#E5484D"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <line
                      x1="14"
                      y1="14"
                      x2="6"
                      y2="19"
                      stroke="#4CC38A"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <circle cx="14" cy="14" r="1.5" fill="#EDEDED" />
                  </svg>
                  <span>ISO</span>
                  <span className="hidden text-[#85858B] sm:inline">XYZ</span>
                </button>
              )}

              {/* Fullscreen Button */}
              <button
                type="button"
                onClick={handleToggleFullscreen}
                aria-label={
                  isFullscreen
                    ? 'Exit fullscreen 3D view'
                    : 'Enter fullscreen 3D view'
                }
                aria-pressed={isFullscreen}
                className="inline-flex h-8 w-8 items-center justify-center gap-2 rounded-[8px] border border-[rgba(237,237,237,0.08)] bg-[#19191B]/95 text-[12px] font-medium leading-4 text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(237,237,237,0.16)] hover:bg-[#232325] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF] sm:h-auto sm:w-auto sm:px-3 sm:py-2"
              >
                {isFullscreen ? (
                  <Minimize2
                    className="h-4 w-4 text-[#A1A1A6]"
                    strokeWidth={1.5}
                  />
                ) : (
                  <Maximize2
                    className="h-4 w-4 text-[#A1A1A6]"
                    strokeWidth={1.5}
                  />
                )}
                <span className="hidden sm:inline">
                  {isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                </span>
              </button>
            </div>
          </div>

          {/* CENTER STAGE: Desktop Floating Left Model Picker (hidden on mobile & fullscreen) */}
          {!isFullscreen && (
            <div className="relative hidden flex-1 items-center lg:flex">
              <aside
                aria-label="3D models"
                className="pointer-events-auto flex max-h-[calc(100vh-280px)] w-[240px] flex-col gap-1 overflow-y-auto rounded-[16px] border border-[rgba(237,237,237,0.08)] bg-[#19191B]/95 p-2"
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
                      : `2D · Rev ${meta?.revision ?? 'A'}`;

                  return (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => handleSelectProject(project)}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'flex w-full flex-col gap-1 rounded-[8px] border px-3 py-2 text-left transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]',
                        isActive
                          ? 'border-[#C9BFFF]/60 bg-[#232325]'
                          : 'border-transparent hover:bg-[#232325]/60'
                      )}
                    >
                      <span
                        className={cn(
                          'truncate font-sans text-[14px] font-medium leading-5',
                          isActive ? 'text-[#EDEDED]' : 'text-[#A1A1A6]'
                        )}
                      >
                        {project.title}
                      </span>
                      <span
                        className={cn(
                          'truncate font-mono text-[12px] leading-4 tabular-nums',
                          isActive ? 'text-[#A1A1A6]' : 'text-[#85858B]'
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
            {/* Compact XYZ Origin Triad */}
            <div className="pointer-events-none flex select-none items-center gap-2">
              <svg
                width="24"
                height="24"
                viewBox="0 0 28 28"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M10 18V5M10 18L22 21M10 18L3 24"
                  stroke="#A1A1A6"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
                <circle cx="10" cy="18" r="2" fill="#EDEDED" />
              </svg>
              <div className="flex flex-col">
                <span className="font-mono text-[12px] font-medium leading-4 tabular-nums text-[#EDEDED]">
                  XYZ
                </span>
                <span className="hidden font-mono text-[12px] leading-4 tabular-nums text-[#85858B] xl:inline">
                  {toolLabel}
                  {typeof cadMeta.triangleCount === 'number'
                    ? ` · ${cadMeta.triangleCount.toLocaleString('en-US')} tris`
                    : ''}{' '}
                  · mm
                </span>
              </div>
            </div>

            {/* Desktop Floating Controls Dock (also visible in fullscreen on any screen) */}
            <div
              className={cn(
                'pointer-events-auto items-center justify-center gap-3',
                isFullscreen ? 'flex flex-wrap' : 'hidden lg:flex'
              )}
            >
              {/* Format Switcher (GLB Color / STL Mesh) */}
              {hasGlb && hasStl && (
                <div
                  role="tablist"
                  aria-label="Model format"
                  className="inline-flex items-center gap-1 rounded-[12px] border border-[rgba(237,237,237,0.08)] bg-[#19191B]/95 p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeFormat === 'glb'}
                    onClick={() => setModelFormat('glb')}
                    className={cn(
                      'rounded-[8px] border px-3 py-2 text-[12px] font-medium leading-4 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]',
                      activeFormat === 'glb'
                        ? 'border-[#C9BFFF]/60 bg-[#232325] text-[#EDEDED]'
                        : 'border-transparent text-[#A1A1A6] hover:bg-[#232325]/60 hover:text-[#EDEDED]'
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
                      'rounded-[8px] border px-3 py-2 text-[12px] font-medium leading-4 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]',
                      activeFormat === 'stl'
                        ? 'border-[#C9BFFF]/60 bg-[#232325] text-[#EDEDED]'
                        : 'border-transparent text-[#A1A1A6] hover:bg-[#232325]/60 hover:text-[#EDEDED]'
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
                  className="inline-flex items-center gap-1 rounded-[12px] border border-[rgba(237,237,237,0.08)] bg-[#19191B]/95 p-1"
                >
                  <button
                    type="button"
                    onClick={() => setRenderMode('shaded')}
                    aria-pressed={renderMode === 'shaded'}
                    className={cn(
                      'inline-flex items-center gap-2 rounded-[8px] border px-3 py-2 text-[12px] font-medium leading-4 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]',
                      renderMode === 'shaded'
                        ? 'border-[#C9BFFF]/60 bg-[#232325] text-[#EDEDED]'
                        : 'border-transparent text-[#A1A1A6] hover:bg-[#232325]/60 hover:text-[#EDEDED]'
                    )}
                  >
                    <Box className="h-4 w-4 text-current" strokeWidth={1.5} />
                    <span>Shaded</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRenderMode('wireframe')}
                    aria-pressed={renderMode === 'wireframe'}
                    className={cn(
                      'inline-flex items-center gap-2 rounded-[8px] border px-3 py-2 text-[12px] font-medium leading-4 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]',
                      renderMode === 'wireframe'
                        ? 'border-[#C9BFFF]/60 bg-[#232325] text-[#EDEDED]'
                        : 'border-transparent text-[#A1A1A6] hover:bg-[#232325]/60 hover:text-[#EDEDED]'
                    )}
                  >
                    <Waypoints
                      className="h-4 w-4 text-current"
                      strokeWidth={1.5}
                    />
                    <span>Wireframe</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowGrid((prev) => !prev)}
                    aria-pressed={showGrid}
                    className={cn(
                      'inline-flex items-center gap-2 rounded-[8px] border px-3 py-2 text-[12px] font-medium leading-4 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]',
                      showGrid
                        ? 'border-[#C9BFFF]/60 bg-[#232325] text-[#EDEDED]'
                        : 'border-transparent text-[#A1A1A6] hover:bg-[#232325]/60 hover:text-[#EDEDED]'
                    )}
                  >
                    <Grid3x3
                      className="h-4 w-4 text-current"
                      strokeWidth={1.5}
                    />
                    <span>Grid</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResetView}
                    className="inline-flex items-center gap-2 rounded-[8px] border border-transparent px-3 py-2 text-[12px] font-medium leading-4 text-[#A1A1A6] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#232325]/60 hover:text-[#EDEDED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
                  >
                    <RotateCcw
                      className="h-4 w-4 text-current"
                      strokeWidth={1.5}
                    />
                    <span>Reset view</span>
                  </button>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1 rounded-[12px] border border-[rgba(237,237,237,0.08)] bg-[#19191B]/95 p-1">
                  <button
                    type="button"
                    onClick={() =>
                      setBlueprintZoom((z) => Math.max(60, z - 20))
                    }
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#A1A1A6] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#232325] hover:text-[#EDEDED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
                    title="Zoom out"
                    aria-label="Zoom out"
                  >
                    <ZoomOut className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                  <span className="min-w-[48px] text-center font-mono text-[12px] leading-4 tabular-nums text-[#EDEDED]">
                    {blueprintZoom}%
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setBlueprintZoom((z) => Math.min(200, z + 20))
                    }
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#A1A1A6] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#232325] hover:text-[#EDEDED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
                    title="Zoom in"
                    aria-label="Zoom in"
                  >
                    <ZoomIn className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setBlueprintZoom(100)}
                    className="inline-flex items-center gap-2 rounded-[8px] px-3 py-2 text-[12px] font-medium leading-4 text-[#A1A1A6] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#232325] hover:text-[#EDEDED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
                  >
                    <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
                    <span>Reset</span>
                  </button>
                </div>
              )}

              {/* Primary Download CTA */}
              {downloadHref && (
                <a
                  href={downloadHref}
                  download
                  className="inline-flex items-center justify-center gap-2 rounded-[8px] bg-[#EDEDED] px-4 py-2 text-[12px] font-medium leading-4 text-[#141415] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#DCDCE0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
                >
                  <Download className="h-4 w-4" strokeWidth={1.5} />
                  <span>
                    {has3dModel
                      ? `Download .${activeFormat.toUpperCase()}`
                      : 'Download blueprint'}
                  </span>
                </a>
              )}
            </div>

            {/* Balance spacer on desktop */}
            <div className="hidden w-16 lg:block" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* MOBILE BOTTOM CONTROL SHEET */}
      {!isFullscreen && (
        <section
          aria-label="3D model controls"
          className="relative z-20 flex w-full flex-col gap-3 rounded-t-[16px] border-t border-[rgba(237,237,237,0.08)] bg-[#19191B] px-4 pb-6 pt-4 lg:hidden"
        >
          {/* 2-Column Model Picker Grid */}
          <div className="grid max-h-[168px] grid-cols-2 gap-2 overflow-y-auto pr-1">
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
                  : `2D · Rev ${meta?.revision ?? 'A'}`;

              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => handleSelectProject(project)}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'flex flex-col gap-1 rounded-[8px] border px-3 py-2 text-left transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]',
                    isActive
                      ? 'border-[#C9BFFF]/60 bg-[#232325]'
                      : 'border-[rgba(237,237,237,0.08)] bg-[#141415] hover:bg-[#232325]/60'
                  )}
                >
                  <span
                    className={cn(
                      'truncate font-sans text-[14px] font-medium leading-5',
                      isActive ? 'text-[#EDEDED]' : 'text-[#A1A1A6]'
                    )}
                  >
                    {project.title}
                  </span>
                  <span
                    className={cn(
                      'truncate font-mono text-[12px] leading-4 tabular-nums',
                      isActive ? 'text-[#A1A1A6]' : 'text-[#85858B]'
                    )}
                  >
                    {formatTag}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Mobile Controls Row: Format Switcher + Shading/Grid/Reset */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {hasGlb && hasStl && (
              <div
                role="tablist"
                aria-label="Model format"
                className="inline-flex items-center gap-1 rounded-[12px] border border-[rgba(237,237,237,0.08)] bg-[#141415] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeFormat === 'glb'}
                  onClick={() => setModelFormat('glb')}
                  className={cn(
                    'rounded-[8px] border px-3 py-1 text-[12px] font-medium leading-4 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]',
                    activeFormat === 'glb'
                      ? 'border-[#C9BFFF]/60 bg-[#232325] text-[#EDEDED]'
                      : 'border-transparent text-[#A1A1A6]'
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
                    'rounded-[8px] border px-3 py-1 text-[12px] font-medium leading-4 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]',
                    activeFormat === 'stl'
                      ? 'border-[#C9BFFF]/60 bg-[#232325] text-[#EDEDED]'
                      : 'border-transparent text-[#A1A1A6]'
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
                className="inline-flex items-center gap-1 rounded-[12px] border border-[rgba(237,237,237,0.08)] bg-[#141415] p-1"
              >
                <button
                  type="button"
                  onClick={() => setRenderMode('shaded')}
                  aria-pressed={renderMode === 'shaded'}
                  className={cn(
                    'rounded-[8px] border px-3 py-1 text-[12px] font-medium leading-4 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]',
                    renderMode === 'shaded'
                      ? 'border-[#C9BFFF]/60 bg-[#232325] text-[#EDEDED]'
                      : 'border-transparent text-[#A1A1A6]'
                  )}
                >
                  Shaded
                </button>
                <button
                  type="button"
                  onClick={() => setRenderMode('wireframe')}
                  aria-pressed={renderMode === 'wireframe'}
                  className={cn(
                    'rounded-[8px] border px-3 py-1 text-[12px] font-medium leading-4 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]',
                    renderMode === 'wireframe'
                      ? 'border-[#C9BFFF]/60 bg-[#232325] text-[#EDEDED]'
                      : 'border-transparent text-[#A1A1A6]'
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
                    'inline-flex h-8 w-8 items-center justify-center rounded-[8px] border transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]',
                    showGrid
                      ? 'border-[#C9BFFF]/60 bg-[#232325] text-[#EDEDED]'
                      : 'border-transparent text-[#A1A1A6]'
                  )}
                >
                  <Grid3x3 className="h-4 w-4 text-current" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={handleResetView}
                  aria-label="Reset view"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-transparent text-[#A1A1A6] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-[#EDEDED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
                >
                  <RotateCcw
                    className="h-4 w-4 text-current"
                    strokeWidth={1.5}
                  />
                </button>
              </div>
            )}
          </div>

          {/* Mobile Primary Full-Width CTA + Optional Drawing Sheet */}
          <div className="flex items-center gap-2">
            {downloadHref && (
              <a
                href={downloadHref}
                download
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-[8px] bg-[#EDEDED] px-4 py-3 text-[14px] font-medium leading-5 text-[#141415] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#DCDCE0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
              >
                <Download className="h-4 w-4" strokeWidth={1.5} />
                <span>
                  {has3dModel
                    ? `Download .${activeFormat.toUpperCase()}`
                    : 'Download blueprint'}
                </span>
              </a>
            )}
            {hasDrawingSheet && (
              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                aria-label="Open drawing sheet"
                className="inline-flex items-center justify-center gap-2 rounded-[8px] border border-[rgba(237,237,237,0.08)] bg-[#232325] px-4 py-3 text-[14px] font-medium leading-5 text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(237,237,237,0.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
              >
                <FileText
                  className="h-4 w-4 text-[#A1A1A6]"
                  strokeWidth={1.5}
                />
                <span className="hidden xs:inline">Sheet</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* DRAWING SHEET MODAL */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F0F10]/80 p-4 transition-opacity duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
          role="dialog"
          aria-modal="true"
          aria-label={`Drawing sheet — ${activeProject.title}`}
          onClick={() => setSheetOpen(false)}
        >
          <div
            className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-[16px] border border-[rgba(237,237,237,0.08)] bg-[#19191B] shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-4 border-b border-[rgba(237,237,237,0.08)] px-6 py-4">
              <div className="min-w-0">
                <h2 className="truncate font-sans text-[18px] font-medium leading-6 text-[#EDEDED]">
                  Drawing sheet &amp; BOM — {activeProject.title}
                </h2>
                <p className="mt-1 font-mono text-[12px] leading-4 tabular-nums text-[#85858B]">
                  {cadMeta.drawingNumber} · {cadMeta.software} · Rev{' '}
                  {cadMeta.revision}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Close drawing sheet"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-[rgba(237,237,237,0.08)] bg-[#232325] text-[#A1A1A6] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(237,237,237,0.16)] hover:text-[#EDEDED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              {/* Summary */}
              <p className="text-[14px] leading-6 text-[#A1A1A6]">
                {activeProject.description || activeProject.summary}
              </p>

              {/* Key Dimensions Grid */}
              {cadMeta.dimensions.length > 0 && (
                <div>
                  <div className="mb-2 font-mono text-[12px] font-medium leading-4 text-[#85858B]">
                    Key dimensions
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {cadMeta.dimensions.map((dim, idx) => (
                      <div
                        key={`${dim.label}-${idx}`}
                        className="rounded-[12px] border border-[rgba(237,237,237,0.08)] bg-[#141415] px-4 py-3"
                      >
                        <div className="text-[12px] leading-4 text-[#85858B]">
                          {dim.label}
                        </div>
                        <div className="mt-1 font-mono text-[14px] font-medium leading-5 tabular-nums text-[#EDEDED]">
                          {dim.value}{' '}
                          {dim.unit && (
                            <span className="text-[12px] font-normal text-[#85858B]">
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
                  <div className="mb-2 font-mono text-[12px] font-medium leading-4 text-[#85858B]">
                    Bill of materials (BOM)
                  </div>
                  <div className="overflow-x-auto rounded-[12px] border border-[rgba(237,237,237,0.08)]">
                    <table className="w-full border-collapse text-left text-[13px] leading-5">
                      <thead>
                        <tr className="border-b border-[rgba(237,237,237,0.08)] bg-[#232325] font-mono text-[12px] font-medium leading-4 text-[#85858B]">
                          <th className="px-4 py-3 text-right">No</th>
                          <th className="px-4 py-3">Part number</th>
                          <th className="px-4 py-3">Description</th>
                          <th className="px-4 py-3">Material</th>
                          <th className="px-4 py-3 text-right">Qty</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[rgba(237,237,237,0.08)] bg-[#0F0F10]">
                        {cadMeta.bomRows.map((row) => (
                          <tr key={`${row.itemNo}-${row.partNumber}`}>
                            <td className="px-4 py-3 text-right font-mono tabular-nums text-[#85858B]">
                              {row.itemNo}
                            </td>
                            <td className="px-4 py-3 font-mono tabular-nums text-[#EDEDED]">
                              {row.partNumber}
                            </td>
                            <td className="px-4 py-3 text-[#EDEDED]">
                              {row.description}
                            </td>
                            <td className="px-4 py-3 text-[#A1A1A6]">
                              {row.material}
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums text-[#EDEDED]">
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
