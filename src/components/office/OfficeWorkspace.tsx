'use client';

import React, { useMemo, useState } from 'react';
import {
  Download,
  ExternalLink,
  PanelLeft,
  Search,
  X,
} from 'lucide-react';
import { WorkspaceNav } from '@/components/shared/WorkspaceNav';
import { cn } from '@/lib/utils';
import type { ProjectItem } from '@/types/portfolio';
import {
  DOC_THEMES,
  DOC_TYPE_ORDER,
  getDocumentFileUrl,
  getDocumentMonoSubtitle,
  getDocumentType,
  getDownloadFilename,
  getOfficeMeta,
  type DocumentType,
} from './officeConfig';
import { PdfViewer } from './PdfViewer';
import { CsvViewer } from './CsvViewer';

interface OfficeWorkspaceProps {
  projects: ProjectItem[];
  initialSlug?: string;
}

type DocFilter = 'all' | DocumentType;

const FILTER_TABS: { id: DocFilter; label: string }[] = [
  { id: 'all', label: 'Semua' },
  ...DOC_TYPE_ORDER.map((type) => ({
    id: type,
    label: DOC_THEMES[type].filterLabel,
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
  const [docFilter, setDocFilter] = useState<DocFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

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
      const docType = getDocumentType(p);
      if (docFilter !== 'all' && docType !== docFilter) return false;
      if (!q) return true;
      const meta = getOfficeMeta(p);
      return (
        p.title.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        docType.includes(q) ||
        (meta.docCode ?? '').toLowerCase().includes(q) ||
        (meta.department ?? '').toLowerCase().includes(q) ||
        (meta.author ?? '').toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [docFilter, projects, searchQuery]);

  const selectDocument = (slug: string) => {
    setSelectedSlug(slug);
    setMobileDrawerOpen(false);
  };

  const handleFilterClick = (filter: DocFilter) => {
    setDocFilter(filter);
    if (filter !== 'all') {
      const firstMatch = projects.find((p) => getDocumentType(p) === filter);
      if (firstMatch && activeProject && getDocumentType(activeProject) !== filter) {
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
            Tambahkan dokumen PDF atau CSV melalui panel lokal /admin.
          </p>
        </div>
      </div>
    );
  }

  const activeDocType = getDocumentType(activeProject);
  const activeTheme = DOC_THEMES[activeDocType];
  const activeMeta = getOfficeMeta(activeProject);
  const activeFileUrl = getDocumentFileUrl(activeProject);
  const downloadFilename = getDownloadFilename(
    activeProject,
    activeDocType,
    activeFileUrl
  );

  const stageMetaParts = [
    activeTheme.label,
    activeMeta.docCode || null,
    activeMeta.version ? `v${activeMeta.version.replace(/^v/i, '')}` : null,
    activeMeta.fileSize || null,
  ].filter(Boolean);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      {/* Minimal Text Filter Tabs: Semua · PDF · CSV with 2px Active Underline */}
      <div className="border-b border-[#E5E7EB] px-3 pt-2.5">
        <div
          role="tablist"
          aria-label="Filter tipe dokumen"
          className="flex items-center gap-4"
        >
          {FILTER_TABS.map((tab) => {
            const isActive = docFilter === tab.id;
            const underlineColor =
              tab.id === 'all' ? '#1F2328' : DOC_THEMES[tab.id].color;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleFilterClick(tab.id)}
                className={cn(
                  'relative -mb-px border-b-2 px-0.5 pb-2 pt-1 text-[12px] transition-colors',
                  isActive
                    ? 'font-semibold text-[#1F2328]'
                    : 'border-transparent font-medium text-[#656D76] hover:text-[#1F2328]'
                )}
                style={
                  isActive ? { borderBottomColor: underlineColor } : undefined
                }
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
            aria-label="Cari dokumen"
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
            const docType = getDocumentType(doc);
            const theme = DOC_THEMES[docType];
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

                {/* Crisp 32x24 4px-radius PDF/CSV Pill Badge */}
                <span
                  className="mt-0.5 flex h-[24px] w-[32px] shrink-0 items-center justify-center rounded-[4px] font-mono text-[10px] font-bold tracking-[0.04em] text-white"
                  style={{ backgroundColor: theme.color }}
                >
                  {theme.badgeLabel}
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

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#F3F4F6] text-[#1F2328]">
      {/* 1 NAVIGASI SAJA: Shared Top Nav */}
      <WorkspaceNav active="admin-docs" />

      {/* Split Workspace Filling Remaining Viewport */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Left 268px Clean White Sidebar */}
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
        <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[#F3F4F6]">
          {/* Clean Compact Stage Header Bar */}
          <header className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] bg-white px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#D0D7DE] bg-white px-2.5 text-xs font-medium text-[#1F2328] transition-colors hover:bg-[#F3F4F6] md:hidden"
              >
                <PanelLeft className="h-3.5 w-3.5" />
                Dokumen
              </button>

              <span
                className="hidden h-[24px] w-[32px] shrink-0 items-center justify-center rounded-[4px] font-mono text-[10px] font-bold tracking-[0.04em] text-white sm:flex"
                style={{ backgroundColor: activeTheme.color }}
              >
                {activeTheme.badgeLabel}
              </span>

              <div className="min-w-0">
                <h1 className="truncate text-[14px] font-semibold leading-tight text-[#1F2328]">
                  {activeProject.title}
                </h1>
                <p className="mt-0.5 truncate font-mono text-[11px] text-[#656D76]">
                  {stageMetaParts.join(' · ')}
                </p>
              </div>
            </div>

            {/* Direct Action Buttons */}
            <div className="flex shrink-0 items-center gap-2">
              {activeDocType === 'pdf' && activeFileUrl && (
                <a
                  href={activeFileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#D0D7DE] bg-white px-3 text-xs font-medium text-[#1F2328] transition-colors hover:bg-[#F3F4F6]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Buka Tab Baru
                </a>
              )}

              {activeFileUrl ? (
                <a
                  href={activeFileUrl}
                  download={downloadFilename}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[6px] px-3 text-xs font-medium text-white transition-opacity hover:opacity-90"
                  style={{ backgroundColor: activeTheme.color }}
                >
                  <Download className="h-3.5 w-3.5" />
                  {activeTheme.downloadLabel}
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="inline-flex h-8 cursor-not-allowed items-center gap-1.5 rounded-[6px] bg-[#9CA3AF] px-3 text-xs font-medium text-white opacity-70"
                >
                  <Download className="h-3.5 w-3.5" />
                  {activeTheme.downloadLabel}
                </button>
              )}
            </div>
          </header>

          {/* Native Document Viewer Container */}
          <div className="min-h-0 flex-1 overflow-hidden p-3 sm:p-5">
            {activeDocType === 'pdf' ? (
              <PdfViewer key={activeProject.id} project={activeProject} />
            ) : (
              <CsvViewer key={activeProject.id} project={activeProject} />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
