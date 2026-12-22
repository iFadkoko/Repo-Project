'use client';

import { useMemo, useState } from 'react';
import {
  Box,
  Download,
  FileText,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { CadMeta, ProjectItem, SiteSettings } from '@/types/portfolio';
import { cn } from '@/lib/utils';
import { StlViewport } from '@/components/cad/StlViewport';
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

function getFileBasename(url?: string, fallback?: string): string {
  if (!url) return fallback ?? '—';
  const clean = url.split('?')[0] ?? url;
  const parts = clean.split('/');
  return parts[parts.length - 1] || fallback || '—';
}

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
  // Prioritize real 3D GLB/STL models at the top of the rail while preserving order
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
  const [sheetOpen, setSheetOpen] = useState<boolean>(false);
  const [blueprintZoom, setBlueprintZoom] = useState<number>(100);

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

  if (!activeProject) {
    return (
      <div className="flex min-h-[calc(100vh-52px)] flex-col items-center justify-center bg-[#111318] p-8 text-center">
        <Box className="h-8 w-8 text-[#8B949E]" />
        <h2 className="mt-3 text-[15px] font-semibold text-[#F0F2F5]">
          Belum ada model 3D CAD
        </h2>
        <p className="mt-1 text-[12px] text-[#8B949E]">
          Tambahkan model STL atau gambar teknik pada data/projects.json.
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
  const fileLabel = getFileBasename(activeModelUrl, cadMeta.drawingNumber);
  const toolLabel = getToolLabel(cadMeta.software);
  const meshLabel =
    typeof cadMeta.triangleCount === 'number'
      ? `${cadMeta.triangleCount.toLocaleString('en-US')} tris`
      : '2D Vector';
  const hasDrawingSheet =
    Boolean(cadMeta.blueprintSvg) ||
    cadMeta.bomRows.length > 0 ||
    cadMeta.dimensions.length > 0;

  return (
    <div className="flex min-h-[calc(100vh-52px)] flex-col bg-[#0D1117] lg:h-[calc(100vh-52px)] lg:flex-row lg:overflow-hidden">
      {/* LEFT 248px RAIL */}
      <aside className="flex w-full shrink-0 flex-col border-b border-[#21262D] bg-[#0D1117] lg:h-full lg:w-[248px] lg:border-b-0 lg:border-r">
        {/* Top Model List */}
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="flex items-center justify-between px-4 pb-2 pt-4">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8B949E]">
              MODEL 3D ({orderedProjects.length})
            </span>
          </div>

          <nav
            aria-label="Daftar Model 3D CAD"
            className="flex flex-row gap-1 overflow-x-auto px-2.5 pb-3 lg:flex-1 lg:flex-col lg:overflow-y-auto lg:overflow-x-hidden lg:pb-2"
          >
            {orderedProjects.map((project) => {
              const isActive = project.slug === activeProject.slug;
              const meta = project.cadMeta;
              const subtitle =
                meta?.glbUrl && meta?.stlUrl
                  ? `GLB + STL · ${meta.bodyCount ?? 1} ${
                      meta.bodyCount === 1 ? 'body' : 'bodies'
                    }`
                  : meta?.glbUrl || meta?.stlUrl
                  ? `${meta.modelSize ?? (meta.glbUrl ? 'GLB' : 'STL')} · ${
                      meta.bodyCount ?? 1
                    } ${meta.bodyCount === 1 ? 'body' : 'bodies'}`
                  : `2D Blueprint · REV ${meta?.revision ?? 'A'}`;

              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => handleSelectProject(project)}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'group relative flex min-w-[184px] shrink-0 flex-col items-start rounded-[6px] px-3 py-2.5 text-left transition-colors lg:min-w-0 lg:w-full',
                    isActive
                      ? 'bg-[#181D24]'
                      : 'bg-transparent hover:bg-[#14171D]'
                  )}
                >
                  {isActive && (
                    <span
                      className="absolute bottom-1.5 left-0 top-1.5 w-[2px] rounded-r-[1px] bg-[#2F81F7]"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={cn(
                      'w-full truncate text-[13px] font-medium leading-snug',
                      isActive
                        ? 'text-[#F0F2F5]'
                        : 'text-[#C9D1D9] group-hover:text-[#F0F2F5]'
                    )}
                  >
                    {project.title}
                  </span>
                  <span className="mt-0.5 w-full truncate font-mono text-[11px] text-[#8B949E]">
                    {subtitle}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Compact Specifications & Primary CTA */}
        <div className="shrink-0 border-t border-[#21262D] bg-[#0D1117] p-4">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8B949E]">
            SPESIFIKASI RINGKAS
          </div>

          <dl className="mt-2.5 space-y-1.5 text-[12px]">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#8B949E]">File</dt>
              <dd
                className="truncate font-mono text-[11px] text-[#F0F2F5]"
                title={fileLabel}
              >
                {fileLabel}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#8B949E]">Tool</dt>
              <dd className="truncate font-mono text-[11px] text-[#F0F2F5]">
                {toolLabel}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#8B949E]">Mesh</dt>
              <dd className="truncate font-mono text-[11px] text-[#F0F2F5]">
                {meshLabel}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#8B949E]">Units</dt>
              <dd className="font-mono text-[11px] text-[#F0F2F5]">mm</dd>
            </div>
          </dl>

          <div className="mt-4 flex flex-col gap-2">
            {hasGlb && hasStl && (
              <div
                className="grid grid-cols-2 gap-1 rounded-[6px] border border-[#21262D] bg-[#14171D] p-1"
                role="group"
                aria-label="Pilih format 3D"
              >
                <button
                  type="button"
                  onClick={() => setModelFormat('glb')}
                  className={cn(
                    'rounded-[4px] py-1 font-mono text-[11px] font-medium transition-colors',
                    activeFormat === 'glb'
                      ? 'bg-[#2F81F7]/20 text-[#F0F2F5]'
                      : 'text-[#8B949E] hover:text-[#F0F2F5]'
                  )}
                >
                  GLB Color
                </button>
                <button
                  type="button"
                  onClick={() => setModelFormat('stl')}
                  className={cn(
                    'rounded-[4px] py-1 font-mono text-[11px] font-medium transition-colors',
                    activeFormat === 'stl'
                      ? 'bg-[#2F81F7]/20 text-[#F0F2F5]'
                      : 'text-[#8B949E] hover:text-[#F0F2F5]'
                  )}
                >
                  STL Mesh
                </button>
              </div>
            )}

            {downloadHref && (
              <a
                href={downloadHref}
                download
                className="inline-flex w-full items-center justify-center gap-2 rounded-[6px] bg-[#2F81F7] px-3 py-2 text-[12px] font-medium text-white transition-colors hover:bg-[#388BFD]"
              >
                <Download className="h-3.5 w-3.5" />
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
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-[6px] border border-[#21262D] bg-[#14171D] px-3 py-1.5 text-[12px] font-medium text-[#C9D1D9] transition-colors hover:border-[#30363D] hover:text-[#F0F2F5]"
              >
                <FileText className="h-3.5 w-3.5 text-[#8B949E]" />
                <span>Drawing Sheet</span>
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* RIGHT IMMERSIVE VIEWPORT (>80% screen) */}
      <section className="relative h-[520px] flex-1 bg-[#111318] sm:h-[620px] lg:h-full">
        {has3dModel && activeModelUrl ? (
          <StlViewport
            stlUrl={activeModelUrl}
            title={activeProject.title}
            software={cadMeta.software}
            bodyCount={cadMeta.bodyCount}
            triangleCount={cadMeta.triangleCount}
            formatLabel={activeFormat === 'glb' ? 'GLB' : 'STL'}
          />
        ) : (
          /* Clean 2D Blueprint SVG Fallback for CAD items without stlUrl */
          <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#111318] cad-grid-subtle">
            {/* Top-Left HUD */}
            <div className="pointer-events-none absolute left-4 top-4 z-10 max-w-[calc(100%-32px)]">
              <h1 className="truncate text-[16px] font-semibold tracking-tight text-[#F0F2F5]">
                {activeProject.title}
              </h1>
              <p className="mt-0.5 truncate font-mono text-[11px] text-[#8B949E]">
                {cadMeta.software} · 2D Engineering Blueprint ·{' '}
                {cadMeta.drawingNumber}
              </p>
            </div>

            {/* Centered Blueprint Preview */}
            <div className="flex h-full w-full items-center justify-center overflow-auto p-12 sm:p-16">
              {cadMeta.blueprintSvg ? (
                <img
                  src={cadMeta.blueprintSvg}
                  alt={activeProject.title}
                  className="max-h-full max-w-full rounded-[6px] border border-[#21262D] bg-[#0D1117] object-contain transition-transform duration-150"
                  style={{ transform: `scale(${blueprintZoom / 100})` }}
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-[#8B949E]">
                  <Box className="h-8 w-8" />
                  <span className="font-mono text-[12px]">
                    Tidak ada preview STL atau blueprint
                  </span>
                </div>
              )}
            </div>

            {/* Bottom-Left Mono Status */}
            <div className="pointer-events-none absolute bottom-4 left-4 z-10 hidden sm:block">
              <div className="font-mono text-[11px] tracking-[0.04em] text-[#8B949E]">
                2D BLUEPRINT · SCALE {cadMeta.scale} · REV {cadMeta.revision} ·
                MM
              </div>
            </div>

            {/* Bottom-Center Floating Toolbar */}
            <div className="absolute bottom-4 left-1/2 z-10 -translate-x-1/2">
              <div className="flex items-center gap-0.5 rounded-[8px] border border-[#FFFFFF14] bg-[#161B22E6] p-1 shadow-lg shadow-black/30 backdrop-blur-md">
                <button
                  type="button"
                  onClick={() =>
                    setBlueprintZoom((z) => Math.max(60, z - 20))
                  }
                  className="inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1.5 text-[12px] font-medium text-[#8B949E] transition-colors hover:bg-[#FFFFFF0A] hover:text-[#F0F2F5]"
                  title="Zoom Out"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[44px] text-center font-mono text-[11px] text-[#F0F2F5]">
                  {blueprintZoom}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setBlueprintZoom((z) => Math.min(200, z + 20))
                  }
                  className="inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1.5 text-[12px] font-medium text-[#8B949E] transition-colors hover:bg-[#FFFFFF0A] hover:text-[#F0F2F5]"
                  title="Zoom In"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
                <span className="mx-0.5 h-4 w-px bg-[#FFFFFF14]" />
                <button
                  type="button"
                  onClick={() => setBlueprintZoom(100)}
                  className="inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-[12px] font-medium text-[#8B949E] transition-colors hover:bg-[#FFFFFF0A] hover:text-[#F0F2F5]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Reset</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSheetOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-[12px] font-medium text-[#F0F2F5] transition-colors hover:bg-[#FFFFFF0A]"
                >
                  <FileText className="h-3.5 w-3.5 text-[#2F81F7]" />
                  <span className="hidden sm:inline">Drawing Sheet</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* OPTIONAL DRAWING SHEET MODAL (ISO Title Block + BOM + Dimensions) */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Drawing Sheet — ${activeProject.title}`}
          onClick={() => setSheetOpen(false)}
        >
          <div
            className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-[8px] border border-[#30363D] bg-[#14171D] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[#21262D] px-5 py-3.5">
              <div className="min-w-0">
                <h2 className="truncate text-[14px] font-semibold text-[#F0F2F5]">
                  Drawing Sheet &amp; BOM — {activeProject.title}
                </h2>
                <p className="mt-0.5 font-mono text-[11px] text-[#8B949E]">
                  {cadMeta.drawingNumber} · {cadMeta.software} · REV{' '}
                  {cadMeta.revision}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Tutup Drawing Sheet"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#21262D] text-[#8B949E] transition-colors hover:border-[#30363D] hover:text-[#F0F2F5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {/* Summary */}
              <p className="text-[13px] leading-relaxed text-[#C9D1D9]">
                {activeProject.description || activeProject.summary}
              </p>

              {/* Key Dimensions Grid */}
              {cadMeta.dimensions.length > 0 && (
                <div>
                  <div className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8B949E]">
                    DIMENSI UTAMA
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {cadMeta.dimensions.map((dim, idx) => (
                      <div
                        key={`${dim.label}-${idx}`}
                        className="rounded-[6px] border border-[#21262D] bg-[#0D1117] px-3 py-2"
                      >
                        <div className="text-[11px] text-[#8B949E]">
                          {dim.label}
                        </div>
                        <div className="mt-0.5 font-mono text-[13px] font-semibold text-[#F0F2F5]">
                          {dim.value}{' '}
                          {dim.unit && (
                            <span className="text-[11px] font-normal text-[#8B949E]">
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
                  <div className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8B949E]">
                    BILL OF MATERIALS (BOM)
                  </div>
                  <div className="overflow-x-auto rounded-[6px] border border-[#21262D]">
                    <table className="w-full border-collapse text-left text-[12px]">
                      <thead>
                        <tr className="border-b border-[#21262D] bg-[#161B22] font-mono text-[10px] uppercase tracking-wider text-[#8B949E]">
                          <th className="px-3 py-2">No</th>
                          <th className="px-3 py-2">Part Number</th>
                          <th className="px-3 py-2">Description</th>
                          <th className="px-3 py-2">Material</th>
                          <th className="px-3 py-2 text-right">Qty</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#21262D] bg-[#0D1117]">
                        {cadMeta.bomRows.map((row) => (
                          <tr key={`${row.itemNo}-${row.partNumber}`}>
                            <td className="px-3 py-2 font-mono text-[#8B949E]">
                              {row.itemNo}
                            </td>
                            <td className="px-3 py-2 font-mono text-[#58A6FF]">
                              {row.partNumber}
                            </td>
                            <td className="px-3 py-2 text-[#F0F2F5]">
                              {row.description}
                            </td>
                            <td className="px-3 py-2 text-[#8B949E]">
                              {row.material}
                            </td>
                            <td className="px-3 py-2 text-right font-mono text-[#F0F2F5]">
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
