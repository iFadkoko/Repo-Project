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
      <div className="flex min-h-screen flex-col bg-[#FAFAFA] text-[#171717]">
        <WorkspaceNav active="admin-docs" />
        <div className="mx-auto max-w-md px-6 py-24 text-center">
          <h1 className="text-[18px] font-semibold leading-6 text-[#171717]">
            Belum ada dokumen tersedia
          </h1>
          <p className="mt-2 text-[14px] leading-5 text-[#525252]">
            Tambahkan dokumen PDF atau CSV melalui panel lokal /admin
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
    <div className="flex h-full flex-col bg-[#FFFFFF]">
      {/* Filter tabs: Semua · PDF · CSV with 2px active underline */}
      <div className="border-b border-[rgba(23,23,23,0.08)] px-4 pt-3">
        <div
          role="tablist"
          aria-label="Filter tipe dokumen"
          className="flex items-center gap-4"
        >
          {FILTER_TABS.map((tab) => {
            const isActive = docFilter === tab.id;
            const underlineColor =
              tab.id === 'all' ? '#171717' : DOC_THEMES[tab.id].color;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleFilterClick(tab.id)}
                className={cn(
                  'relative -mb-px border-b-2 px-1 pb-2 pt-1 text-[13px] leading-5 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-1',
                  isActive
                    ? 'font-semibold text-[#171717]'
                    : 'border-transparent font-medium text-[#525252] hover:text-[#171717]'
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

      {/* Compact search input */}
      <div className="p-4 pb-2">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#737373]"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari dokumen"
            aria-label="Cari dokumen"
            className="h-9 w-full rounded-[8px] border border-[rgba(23,23,23,0.14)] bg-[#F4F4F5] pl-9 pr-8 text-[13px] text-[#171717] placeholder:text-[#737373] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/25"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-[4px] text-[#737373] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-[#171717] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              aria-label="Hapus pencarian"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>

      {/* Document list rows */}
      <div className="scrollbar-light flex-1 space-y-1 overflow-y-auto px-3 pb-4 pt-1">
        {filteredProjects.length === 0 ? (
          <p className="px-3 py-8 text-center text-[13px] leading-5 text-[#737373]">
            Tidak ada dokumen yang cocok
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
                aria-current={isSelected ? 'page' : undefined}
                className={cn(
                  'relative flex w-full items-start gap-2 rounded-[8px] px-3 py-2 text-left transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]',
                  isSelected ? 'bg-[#F4F4F5]' : 'hover:bg-[#FAFAFA]'
                )}
              >
                {/* 2px left accent bar on active row */}
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-2 left-0 top-2 w-[2px] rounded-[2px]"
                    style={{ backgroundColor: theme.color }}
                  />
                )}

                {/* Quiet semantic 4px-radius PDF/CSV tag */}
                <span
                  className="mt-0.5 inline-flex h-6 min-w-[36px] shrink-0 items-center justify-center rounded-[4px] px-1.5 font-mono text-[12px] font-semibold leading-none"
                  style={{
                    backgroundColor: theme.colorLight,
                    color: theme.colorText,
                  }}
                >
                  {theme.badgeLabel}
                </span>

                {/* Title & mono subtitle */}
                <div className="min-w-0 flex-1">
                  <div
                    className={cn(
                      'line-clamp-2 text-[13px] leading-5 text-[#171717]',
                      isSelected ? 'font-semibold' : 'font-medium'
                    )}
                  >
                    {doc.title}
                  </div>
                  <div className="mt-1 truncate font-mono text-[12px] leading-4 text-[#737373] tabular-nums">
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
    <div className="flex h-screen flex-col overflow-hidden bg-[#FAFAFA] text-[#171717]">
      {/* Single shared top navigation */}
      <WorkspaceNav active="admin-docs" />

      {/* Split workspace filling remaining viewport */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Left 264px white sidebar */}
        <aside className="no-print hidden w-[264px] shrink-0 border-r border-[rgba(23,23,23,0.08)] bg-[#FFFFFF] md:block">
          {sidebarContent}
        </aside>

        {/* Mobile document drawer */}
        {mobileDrawerOpen && (
          <div className="no-print fixed inset-0 z-50 flex md:hidden">
            <div
              className="fixed inset-0 bg-black/25"
              onClick={() => setMobileDrawerOpen(false)}
            />
            <aside className="relative z-10 flex h-full w-[264px] max-w-[85vw] flex-col border-r border-[rgba(23,23,23,0.08)] bg-[#FFFFFF] shadow-[0_8px_24px_rgba(0,0,0,0.06)]">
              <div className="flex items-center justify-between border-b border-[rgba(23,23,23,0.08)] px-4 py-3">
                <span className="text-[13px] font-semibold leading-5 text-[#171717] tabular-nums">
                  Daftar dokumen ({filteredProjects.length})
                </span>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#525252] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#F4F4F5] hover:text-[#171717] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                  aria-label="Tutup daftar dokumen"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
              <div className="min-h-0 flex-1">{sidebarContent}</div>
            </aside>
          </div>
        )}

        {/* Right document stage */}
        <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[#FAFAFA]">
          {/* Compact stage header bar */}
          <header className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(23,23,23,0.08)] bg-[#FFFFFF] px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                className="inline-flex h-8 items-center gap-2 rounded-[8px] border border-[rgba(23,23,23,0.14)] bg-[#FFFFFF] px-3 text-[13px] font-medium text-[#171717] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#F4F4F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] md:hidden"
              >
                <PanelLeft className="h-4 w-4" strokeWidth={1.5} />
                Dokumen
              </button>

              <span
                className="hidden h-6 min-w-[36px] shrink-0 items-center justify-center rounded-[4px] px-1.5 font-mono text-[12px] font-semibold leading-none sm:inline-flex"
                style={{
                  backgroundColor: activeTheme.colorLight,
                  color: activeTheme.colorText,
                }}
              >
                {activeTheme.badgeLabel}
              </span>

              <div className="min-w-0">
                <h1 className="truncate text-[14px] font-semibold leading-5 text-[#171717]">
                  {activeProject.title}
                </h1>
                <p className="mt-0.5 truncate font-mono text-[12px] leading-4 text-[#737373] tabular-nums">
                  {stageMetaParts.join(' · ')}
                </p>
              </div>
            </div>

            {/* Direct action buttons */}
            <div className="flex shrink-0 items-center gap-2">
              {activeDocType === 'pdf' && activeFileUrl && (
                <a
                  href={activeFileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-2 rounded-[8px] border border-[rgba(23,23,23,0.14)] bg-[#FFFFFF] px-3 text-[13px] font-medium text-[#171717] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#F4F4F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                >
                  <ExternalLink className="h-4 w-4" strokeWidth={1.5} />
                  Buka tab baru
                </a>
              )}

              {activeFileUrl ? (
                <a
                  href={activeFileUrl}
                  download={downloadFilename}
                  className="inline-flex h-8 items-center gap-2 rounded-[8px] px-3 text-[13px] font-medium text-white transition-opacity duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-1"
                  style={{ backgroundColor: activeTheme.color }}
                >
                  <Download className="h-4 w-4" strokeWidth={1.5} />
                  {activeTheme.downloadLabel}
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="inline-flex h-8 cursor-not-allowed items-center gap-2 rounded-[8px] bg-[#737373] px-3 text-[13px] font-medium text-white opacity-50"
                >
                  <Download className="h-4 w-4" strokeWidth={1.5} />
                  {activeTheme.downloadLabel}
                </button>
              )}
            </div>
          </header>

          {/* Native document viewer container */}
          <div className="min-h-0 flex-1 overflow-hidden p-4 sm:p-6">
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
