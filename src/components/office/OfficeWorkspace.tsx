'use client';

import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Maximize2,
  MessageSquare,
  Minus,
  PanelLeft,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { WorkspaceNav } from '@/components/shared/WorkspaceNav';
import { cn } from '@/lib/utils';
import type { OfficeAppType, ProjectItem } from '@/types/portfolio';
import {
  getDocumentMonoSubtitle,
  OFFICE_APP_ORDER,
  OFFICE_THEMES,
} from './officeConfig';
import { WordViewer } from './WordViewer';
import { ExcelViewer } from './ExcelViewer';
import { PowerPointViewer } from './PowerPointViewer';
import { VisioViewer } from './VisioViewer';

interface OfficeWorkspaceProps {
  projects: ProjectItem[];
  initialSlug?: string;
}

type AppFilter = 'all' | OfficeAppType;

const FILTER_TABS: { id: AppFilter; label: string }[] = [
  { id: 'all', label: 'Semua' },
  ...OFFICE_APP_ORDER.map((app) => ({
    id: app,
    label: OFFICE_THEMES[app].filterLabel,
  })),
];

export function OfficeWorkspace({
  projects,
  initialSlug,
}: OfficeWorkspaceProps) {
  const initialProject = useMemo(() => {
    if (initialSlug) {
      return projects.find((p) => p.slug === initialSlug) ?? projects[0];
    }
    return projects[0];
  }, [initialSlug, projects]);

  const [selectedSlug, setSelectedSlug] = useState<string>(
    initialProject?.slug ?? ''
  );
  const [appFilter, setAppFilter] = useState<AppFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Clean viewer controls driven by the bottom floating bar
  const [zoom, setZoom] = useState(100);
  const [pptSlideIndex, setPptSlideIndex] = useState(0);
  const [showPptNotes, setShowPptNotes] = useState(false);
  const [pptFullscreenTrigger, setPptFullscreenTrigger] = useState(0);

  const activeProject = useMemo(() => {
    return (
      projects.find((p) => p.slug === selectedSlug) ??
      initialProject ??
      projects[0]
    );
  }, [initialProject, projects, selectedSlug]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      const app = p.officeMeta?.appType;
      if (appFilter !== 'all' && app !== appFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        (p.officeMeta?.docCode ?? '').toLowerCase().includes(q) ||
        (p.officeMeta?.department ?? '').toLowerCase().includes(q) ||
        (p.officeMeta?.author ?? '').toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [appFilter, projects, searchQuery]);

  const selectDocument = (slug: string) => {
    setSelectedSlug(slug);
    setZoom(100);
    setPptSlideIndex(0);
    setMobileDrawerOpen(false);
  };

  const handleFilterClick = (filter: AppFilter) => {
    setAppFilter(filter);
    if (filter !== 'all') {
      const firstMatch = projects.find((p) => p.officeMeta?.appType === filter);
      if (firstMatch && activeProject?.officeMeta?.appType !== filter) {
        selectDocument(firstMatch.slug);
      }
    }
  };

  if (!activeProject) {
    return (
      <div className="flex min-h-screen flex-col bg-[#F3F4F6] text-[#1F2328]">
        <WorkspaceNav active="admin-docs" />
        <div className="mx-auto max-w-md px-6 py-24 text-center">
          <h1 className="text-lg font-bold text-[#1F2328]">
            Belum ada dokumen tersedia
          </h1>
          <p className="mt-2 text-sm text-[#656D76]">
            Tambahkan dokumen Word, Excel, PowerPoint, atau Visio melalui panel lokal /admin.
          </p>
        </div>
      </div>
    );
  }

  const activeAppType: OfficeAppType =
    activeProject.officeMeta?.appType ?? 'word';
  const activeTheme = OFFICE_THEMES[activeAppType];
  const pptSlidesCount = activeProject.officeMeta?.pptSlides?.length ?? 0;
  const safeSlideIndex = Math.min(
    pptSlideIndex,
    Math.max(0, pptSlidesCount - 1)
  );

  const minZoom = activeAppType === 'visio' ? 60 : 75;
  const maxZoom = activeAppType === 'visio' ? 140 : 125;

  const handleDownload = () => {
    if (activeProject.downloadUrl) {
      window.open(activeProject.downloadUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    window.print();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      {/* Minimal Text Filter Tabs with 2px Active Underline */}
      <div className="border-b border-[#E5E7EB] px-3 pt-2">
        <div
          role="tablist"
          aria-label="Filter tipe dokumen"
          className="flex items-center justify-between gap-1"
        >
          {FILTER_TABS.map((tab) => {
            const isActive = appFilter === tab.id;
            const underlineColor =
              tab.id === 'all' ? '#1F2328' : OFFICE_THEMES[tab.id].color;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleFilterClick(tab.id)}
                className={cn(
                  'relative -mb-px border-b-2 px-1 pb-2 pt-1 text-[12px] transition-colors',
                  isActive
                    ? 'font-semibold text-[#1F2328]'
                    : 'border-transparent font-medium text-[#656D76] hover:text-[#1F2328]'
                )}
                style={isActive ? { borderBottomColor: underlineColor } : undefined}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Search Input */}
      <div className="p-3 pb-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#656D76]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari dokumen..."
            className="h-8 w-full rounded-[6px] border border-[#D0D7DE] bg-[#F6F8FA] pl-8 pr-7 text-[12px] text-[#1F2328] placeholder:text-[#656D76] transition-colors focus:border-[#1F2328] focus:bg-white focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#656D76] hover:text-[#1F2328]"
              aria-label="Hapus pencarian"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Clean Document List Rows */}
      <div className="scrollbar-light flex-1 space-y-0.5 overflow-y-auto px-2 pb-4">
        {filteredProjects.length === 0 ? (
          <p className="px-3 py-8 text-center text-xs text-[#656D76]">
            Tidak ada dokumen yang cocok.
          </p>
        ) : (
          filteredProjects.map((doc) => {
            const app = doc.officeMeta?.appType ?? 'word';
            const theme = OFFICE_THEMES[app];
            const isSelected = doc.slug === activeProject.slug;
            return (
              <button
                key={doc.id}
                type="button"
                onClick={() => selectDocument(doc.slug)}
                className={cn(
                  'relative flex w-full items-start gap-2.5 rounded-[6px] px-2.5 py-2 text-left transition-colors',
                  isSelected ? 'bg-[#F3F4F6]' : 'hover:bg-[#F6F8FA]'
                )}
              >
                {/* 2px Left Accent Bar on Active Row */}
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1.5 left-0 top-1.5 w-[2px] rounded-full"
                    style={{ backgroundColor: theme.color }}
                  />
                )}

                {/* Crisp 26x26 4px-radius Monogram */}
                <span
                  className="mt-0.5 flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-[4px] text-[12px] font-bold text-white"
                  style={{ backgroundColor: theme.color }}
                >
                  {theme.shortLabel}
                </span>

                {/* Title & Mono Subtitle */}
                <div className="min-w-0 flex-1">
                  <div
                    className={cn(
                      'line-clamp-2 text-[13px] leading-[1.35] text-[#1F2328]',
                      isSelected ? 'font-semibold' : 'font-medium'
                    )}
                  >
                    {doc.title}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[11px] text-[#656D76]">
                    {getDocumentMonoSubtitle(doc)}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );

  const stageMetaText = [
    activeTheme.label.toUpperCase(),
    activeProject.title,
    activeProject.officeMeta?.version
      ? `Rev ${activeProject.officeMeta.version}`
      : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#F3F4F6] text-[#1F2328]">
      {/* 1 NAVIGASI SAJA: Shared Top Nav */}
      <WorkspaceNav active="admin-docs" />

      {/* Split Workspace Filling Remaining Viewport */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Left 268px White Sidebar */}
        <aside className="no-print hidden w-[268px] shrink-0 border-r border-[#E5E7EB] bg-white md:block">
          {sidebarContent}
        </aside>

        {/* Mobile Document Drawer */}
        {mobileDrawerOpen && (
          <div className="no-print fixed inset-0 z-50 flex md:hidden">
            <div
              className="fixed inset-0 bg-black/30 backdrop-blur-[1px]"
              onClick={() => setMobileDrawerOpen(false)}
            />
            <aside className="relative z-10 flex h-full w-[268px] max-w-[85vw] flex-col border-r border-[#E5E7EB] bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] px-3 py-2.5">
                <span className="text-xs font-semibold text-[#1F2328]">
                  Daftar Dokumen ({filteredProjects.length})
                </span>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="rounded-[4px] p-1 text-[#656D76] hover:bg-[#F3F4F6] hover:text-[#1F2328]"
                  aria-label="Tutup daftar dokumen"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="min-h-0 flex-1">{sidebarContent}</div>
            </aside>
          </div>
        )}

        {/* Right Spacious Fluent 2 Stage */}
        <main className="relative flex min-w-0 flex-1 flex-col bg-[#F3F4F6]">
          <div className="scrollbar-light flex-1 overflow-y-auto px-4 pb-24 pt-5 sm:px-8 sm:pt-6">
            {/* Subtle Mono Metadata Header */}
            <div className="mx-auto mb-4 flex max-w-[1040px] items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(true)}
                  className="no-print inline-flex h-7 items-center gap-1.5 rounded-[6px] border border-[#D0D7DE] bg-white px-2 text-xs font-medium text-[#1F2328] shadow-xs md:hidden"
                >
                  <PanelLeft className="h-3.5 w-3.5" />
                  Dokumen
                </button>
                <p className="truncate font-mono text-[11px] tracking-[0.03em] text-[#656D76]">
                  {stageMetaText}
                </p>
              </div>
            </div>

            {/* Active Document Viewer */}
            {activeAppType === 'word' && (
              <WordViewer
                key={activeProject.id}
                project={activeProject}
                zoom={zoom}
              />
            )}
            {activeAppType === 'excel' && (
              <ExcelViewer
                key={activeProject.id}
                project={activeProject}
                zoom={zoom}
              />
            )}
            {activeAppType === 'powerpoint' && (
              <PowerPointViewer
                key={activeProject.id}
                project={activeProject}
                activeIndex={safeSlideIndex}
                onActiveIndexChange={setPptSlideIndex}
                showNotes={showPptNotes}
                fullscreenTrigger={pptFullscreenTrigger}
              />
            )}
            {activeAppType === 'visio' && (
              <VisioViewer
                key={activeProject.id}
                project={activeProject}
                zoom={zoom}
              />
            )}
          </div>

          {/* Clean Bottom Floating Control Bar */}
          <div className="no-print pointer-events-none absolute inset-x-0 bottom-5 z-20 flex justify-center px-4">
            <div className="pointer-events-auto inline-flex items-center gap-1.5 rounded-[8px] border border-[#D0D7DE] bg-white px-2 py-1.5 shadow-[0_6px_20px_rgba(0,0,0,0.08)]">
              {activeAppType === 'powerpoint' ? (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setPptSlideIndex((i) => Math.max(0, i - 1))
                    }
                    disabled={safeSlideIndex === 0}
                    className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[#1F2328] transition-colors hover:bg-[#F3F4F6] disabled:opacity-35"
                    aria-label="Slide sebelumnya"
                    title="Slide sebelumnya"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="min-w-[54px] text-center font-mono text-xs font-semibold text-[#1F2328]">
                    {pptSlidesCount > 0 ? safeSlideIndex + 1 : 0} / {pptSlidesCount}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPptSlideIndex((i) =>
                        Math.min(Math.max(0, pptSlidesCount - 1), i + 1)
                      )
                    }
                    disabled={safeSlideIndex >= pptSlidesCount - 1}
                    className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[#1F2328] transition-colors hover:bg-[#F3F4F6] disabled:opacity-35"
                    aria-label="Slide berikutnya"
                    title="Slide berikutnya"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>

                  <div className="mx-1 h-4 w-px bg-[#E5E7EB]" />

                  <button
                    type="button"
                    onClick={() => setShowPptNotes((v) => !v)}
                    className={cn(
                      'flex h-7 w-7 items-center justify-center rounded-[6px] transition-colors',
                      showPptNotes
                        ? 'bg-[#FDEEE9] text-[#C43E1C]'
                        : 'text-[#57606A] hover:bg-[#F3F4F6] hover:text-[#1F2328]'
                    )}
                    aria-label="Tampilkan catatan presenter"
                    title="Catatan presenter"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPptFullscreenTrigger((n) => n + 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[#57606A] transition-colors hover:bg-[#F3F4F6] hover:text-[#1F2328]"
                    aria-label="Mode presentasi layar penuh"
                    title="Layar penuh"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setZoom((z) => Math.max(minZoom, z - 10))
                    }
                    disabled={zoom <= minZoom}
                    className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[#1F2328] transition-colors hover:bg-[#F3F4F6] disabled:opacity-35"
                    aria-label="Perkecil tampilan"
                    title="Perkecil"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom(100)}
                    className="min-w-[48px] rounded-[6px] px-1.5 py-1 text-center font-mono text-xs font-semibold text-[#1F2328] transition-colors hover:bg-[#F3F4F6]"
                    title="Reset zoom ke 100%"
                  >
                    {zoom}%
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setZoom((z) => Math.min(maxZoom, z + 10))
                    }
                    disabled={zoom >= maxZoom}
                    className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[#1F2328] transition-colors hover:bg-[#F3F4F6] disabled:opacity-35"
                    aria-label="Perbesar tampilan"
                    title="Perbesar"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </>
              )}

              <div className="mx-1 h-4 w-px bg-[#E5E7EB]" />

              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex h-7 items-center gap-1.5 rounded-[6px] bg-[#1F2328] px-3 text-xs font-medium text-white transition-colors hover:bg-[#32383F]"
              >
                <Download className="h-3.5 w-3.5" />
                Unduh
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
