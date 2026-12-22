'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Calendar,
  Hash,
  User,
} from 'lucide-react';
import { cn, formatDateID } from '@/lib/utils';
import type { ProjectItem } from '@/types/portfolio';
import { OFFICE_THEMES } from './officeConfig';

interface WordViewerProps {
  project: ProjectItem;
  zoom: number;
}

function renderInlineCode(text: string) {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="rounded border border-[#d6e4f7] bg-[#f0f5fc] px-1.5 py-0.5 font-mono text-[0.86em] font-medium text-[#124694]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function WordViewer({ project, zoom }: WordViewerProps) {
  const theme = OFFICE_THEMES.word;
  const meta = project.officeMeta;
  const sections = useMemo(() => meta?.wordSections ?? [], [meta?.wordSections]);
  const [activeSectionId, setActiveSectionId] = useState<string>(
    sections[0]?.id ?? ''
  );

  const wordCount = useMemo(() => {
    const chunks: string[] = [project.title, project.subtitle, project.description];
    sections.forEach((sec) => {
      chunks.push(sec.heading, sec.content);
      if (sec.callout) chunks.push(sec.callout);
      sec.bullets?.forEach((b) => chunks.push(b));
      sec.table?.headers.forEach((h) => chunks.push(h));
      sec.table?.rows.forEach((row) => row.forEach((cell) => chunks.push(cell)));
    });
    return chunks
      .join(' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;
  }, [project.description, project.subtitle, project.title, sections]);

  const pageEstimate = Math.max(1, Math.ceil(wordCount / 260));
  const scaleFactor = zoom / 100;

  const scrollToSection = (id: string) => {
    setActiveSectionId(id);
    const el = document.getElementById(`word-section-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="flex w-full justify-center">
      <div
        className="w-full max-w-[816px] origin-top transition-transform duration-150"
        style={{
          transform: scaleFactor !== 1 ? `scale(${scaleFactor})` : undefined,
          marginBottom:
            scaleFactor > 1 ? `${(scaleFactor - 1) * 480}px` : undefined,
        }}
      >
        <article className="rounded-[6px] border border-[#E5E7EB] bg-white px-6 py-8 shadow-[0_6px_20px_rgba(0,0,0,0.08)] sm:px-14 sm:py-12">
          {/* Document Header */}
          <header
            className="mb-8 border-b pb-6"
            style={{ borderColor: '#E5E7EB' }}
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] text-xs font-bold text-white"
                  style={{ backgroundColor: theme.color }}
                >
                  W
                </span>
                <div>
                  <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#185ABD]">
                    Controlled Document
                  </p>
                  <p className="text-xs text-[#656D76]">{project.subtitle}</p>
                </div>
              </div>

              {meta?.docCode && (
                <div className="rounded-[4px] border border-[#B7D0F5] bg-[#EBF2FC] px-2.5 py-1 text-right">
                  <div className="font-mono text-[11px] font-bold text-[#124694]">
                    {meta.docCode}
                  </div>
                  <div className="font-mono text-[10px] text-[#185ABD]">
                    Rev {meta.version} · {pageEstimate} Hal
                  </div>
                </div>
              )}
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-[#1F2328] sm:text-[27px] sm:leading-tight">
              {project.title}
            </h1>

            <p className="mt-2.5 text-[14px] leading-relaxed text-[#57606A]">
              {project.summary}
            </p>

            {/* Clean Metadata Grid */}
            <div className="mt-5 grid grid-cols-2 gap-3 rounded-[6px] border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-3 text-xs sm:grid-cols-4">
              <div className="flex items-start gap-2">
                <User className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#185ABD]" />
                <div className="min-w-0">
                  <div className="text-[10px] font-medium uppercase tracking-wider text-[#656D76]">
                    Penulis
                  </div>
                  <div className="truncate font-semibold text-[#1F2328]">
                    {meta?.author || '-'}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#185ABD]" />
                <div className="min-w-0">
                  <div className="text-[10px] font-medium uppercase tracking-wider text-[#656D76]">
                    Departemen
                  </div>
                  <div className="truncate font-semibold text-[#1F2328]">
                    {meta?.department || '-'}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#185ABD]" />
                <div className="min-w-0">
                  <div className="text-[10px] font-medium uppercase tracking-wider text-[#656D76]">
                    Tanggal
                  </div>
                  <div className="truncate font-semibold text-[#1F2328]">
                    {formatDateID(project.date)}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Hash className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#185ABD]" />
                <div className="min-w-0">
                  <div className="text-[10px] font-medium uppercase tracking-wider text-[#656D76]">
                    Status
                  </div>
                  <div className="truncate font-mono font-semibold capitalize text-[#1F2328]">
                    v{meta?.version} · {project.status}
                  </div>
                </div>
              </div>
            </div>

            {/* Inline Quick Section Jump */}
            {sections.length > 1 && (
              <div className="no-print mt-4 flex flex-wrap items-center gap-1.5">
                <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-[#656D76]">
                  Daftar Isi:
                </span>
                {sections.map((sec, idx) => {
                  const isActive = activeSectionId === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => scrollToSection(sec.id)}
                      className={cn(
                        'rounded-[4px] border px-2 py-0.5 text-[11px] font-medium transition-colors',
                        isActive
                          ? 'border-[#185ABD] bg-[#EBF2FC] text-[#124694]'
                          : 'border-[#E5E7EB] bg-white text-[#57606A] hover:border-[#D0D7DE] hover:text-[#1F2328]'
                      )}
                    >
                      {idx + 1}. {sec.heading}
                    </button>
                  );
                })}
              </div>
            )}
          </header>

          {/* Document Body Sections */}
          <div className="space-y-8">
            {sections.length === 0 ? (
              <p className="text-[14.5px] leading-7 text-[#424A53]">
                {project.description}
              </p>
            ) : (
              sections.map((sec) => (
                <section
                  key={sec.id}
                  id={`word-section-${sec.id}`}
                  onClick={() => setActiveSectionId(sec.id)}
                  className="scroll-mt-6"
                >
                  <h2 className="mb-3 border-l-[3px] border-[#185ABD] pl-3 text-[17px] font-bold tracking-tight text-[#1F2328]">
                    {sec.heading}
                  </h2>

                  <p className="text-[14.5px] leading-[1.75] text-[#32383F]">
                    {renderInlineCode(sec.content)}
                  </p>

                  {sec.bullets && sec.bullets.length > 0 && (
                    <ul className="mt-3.5 space-y-2 pl-5">
                      {sec.bullets.map((bullet, idx) => (
                        <li
                          key={idx}
                          className="list-disc text-[14px] leading-[1.65] text-[#32383F] marker:text-[#185ABD]"
                        >
                          {renderInlineCode(bullet)}
                        </li>
                      ))}
                    </ul>
                  )}

                  {sec.callout && (
                    <div className="mt-4 flex items-start gap-3 rounded-[6px] border border-amber-200 border-l-[3px] border-l-amber-500 bg-amber-50/80 px-4 py-3 text-[13.5px] text-amber-950">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <p className="leading-relaxed">{renderInlineCode(sec.callout)}</p>
                    </div>
                  )}

                  {sec.table && (
                    <div className="mt-4 overflow-x-auto rounded-[6px] border border-[#E5E7EB]">
                      <table className="w-full border-collapse text-left text-xs sm:text-[13px]">
                        <thead>
                          <tr style={{ backgroundColor: theme.color }}>
                            {sec.table.headers.map((header, idx) => (
                              <th
                                key={idx}
                                className="border-r border-white/15 px-3.5 py-2.5 font-semibold text-white last:border-r-0"
                              >
                                {header}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {sec.table.rows.map((row, rIdx) => (
                            <tr
                              key={rIdx}
                              className={cn(
                                'border-t border-[#E5E7EB]',
                                rIdx % 2 === 1 ? 'bg-[#F9FAFB]' : 'bg-white'
                              )}
                            >
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={cn(
                                    'border-r border-[#E5E7EB] px-3.5 py-2.5 text-[#32383F] last:border-r-0',
                                    cIdx === 0 && 'font-semibold text-[#1F2328]'
                                  )}
                                >
                                  {renderInlineCode(cell)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              ))
            )}
          </div>

          {/* Subtle Paper Footer */}
          <footer className="mt-12 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-4 font-mono text-[11px] text-[#656D76]">
            <span>
              {meta?.docCode} · Rev {meta?.version} — {project.title}
            </span>
            <span>
              {wordCount} kata · Estimasi {pageEstimate} halaman
            </span>
          </footer>
        </article>
      </div>
    </div>
  );
}
