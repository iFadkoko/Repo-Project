'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Download,
  Loader2,
  RefreshCw,
  Search,
  Table2,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ProjectItem } from '@/types/portfolio';
import { getDocumentFileUrl, getDownloadFilename } from './officeConfig';

interface CsvViewerProps {
  project: ProjectItem;
}

interface ParsedCsv {
  headers: string[];
  rows: string[][];
}

type SortDirection = 'asc' | 'desc';

interface SortState {
  columnIndex: number;
  direction: SortDirection;
}

/**
 * RFC-4180 compliant CSV parser supporting:
 * - UTF-8 BOM stripping
 * - Quoted fields containing commas, escaped quotes (""), and embedded newlines (\r\n / \n)
 * - Unquoted fields and CRLF/LF/CR line endings
 */
function parseRfc4180Csv(input: string): ParsedCsv {
  const text = input.replace(/^\uFEFF/, '');
  const records: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          currentField += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentField);
      currentField = '';
    } else if (ch === '\r') {
      currentRow.push(currentField);
      currentField = '';
      records.push(currentRow);
      currentRow = [];
      if (text[i + 1] === '\n') {
        i += 1;
      }
    } else if (ch === '\n') {
      currentRow.push(currentField);
      currentField = '';
      records.push(currentRow);
      currentRow = [];
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    records.push(currentRow);
  }

  const nonEmptyRecords = records.filter((row) =>
    row.some((cell) => cell.trim() !== '')
  );

  if (nonEmptyRecords.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = nonEmptyRecords[0].map((h) => h.trim());
  const colCount = headers.length;
  const rows = nonEmptyRecords.slice(1).map((row) => {
    const normalized = row.slice(0, colCount);
    while (normalized.length < colCount) {
      normalized.push('');
    }
    return normalized;
  });

  return { headers, rows };
}

function parseSortableNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  // Strip common currency prefixes/units and thousands separators for numeric comparison
  const cleaned = trimmed
    .replace(/^(Rp\.?|IDR|\$|USD|EUR)\s*/i, '')
    .replace(/\s*(%|kg|g|mm|cm|m|KB|MB|GB)$/i, '')
    .trim();

  if (!/^-?[\d.,]+$/.test(cleaned)) return null;

  // Handle Indonesian/European thousands dot format (e.g. 1.250.000) vs US comma format (1,250,000)
  const dotCount = (cleaned.match(/\./g) ?? []).length;
  const commaCount = (cleaned.match(/,/g) ?? []).length;
  let normalized = cleaned;

  if (dotCount > 1 && commaCount === 0) {
    normalized = cleaned.replace(/\./g, '');
  } else if (commaCount > 1 && dotCount === 0) {
    normalized = cleaned.replace(/,/g, '');
  } else if (dotCount === 1 && commaCount === 1) {
    const lastDot = cleaned.lastIndexOf('.');
    const lastComma = cleaned.lastIndexOf(',');
    normalized =
      lastComma > lastDot
        ? cleaned.replace(/\./g, '').replace(',', '.')
        : cleaned.replace(/,/g, '');
  } else if (commaCount === 1 && dotCount === 0) {
    const parts = cleaned.split(',');
    normalized = parts[1]?.length === 3 ? cleaned.replace(',', '') : cleaned.replace(',', '.');
  } else if (dotCount === 1 && commaCount === 0) {
    const parts = cleaned.split('.');
    if (parts[1]?.length === 3 && parts[0].length >= 1 && parts[0] !== '0') {
      normalized = cleaned.replace('.', '');
    }
  }

  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

function isNumericDisplay(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  return parseSortableNumber(trimmed) !== null;
}

export function CsvViewer({ project }: CsvViewerProps) {
  const fileUrl = getDocumentFileUrl(project);
  const filename = getDownloadFilename(project, 'csv', fileUrl);

  const [csvData, setCsvData] = useState<ParsedCsv>({ headers: [], rows: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [filterQuery, setFilterQuery] = useState('');
  const [sortState, setSortState] = useState<SortState | null>(null);
  const [selectedRowIndex, setSelectedRowIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!fileUrl) {
      setIsLoading(false);
      setErrorMessage(null);
      setCsvData({ headers: [], rows: [] });
      setSelectedRowIndex(null);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setErrorMessage(null);
    setFilterQuery('');
    setSortState(null);
    setSelectedRowIndex(null);

    fetch(fileUrl, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Gagal memuat file CSV (HTTP ${res.status})`);
        }
        return res.text();
      })
      .then((text) => {
        setCsvData(parseRfc4180Csv(text));
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setErrorMessage(
          err instanceof Error ? err.message : 'Gagal membaca file CSV'
        );
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [fileUrl, reloadToken]);

  // Detect predominantly numeric columns for consistent right alignment
  const numericColumns = useMemo(() => {
    return csvData.headers.map((_, colIdx) => {
      let nonEmpty = 0;
      let numericCount = 0;
      for (const row of csvData.rows) {
        const val = (row[colIdx] ?? '').trim();
        if (!val) continue;
        nonEmpty += 1;
        if (isNumericDisplay(val)) numericCount += 1;
      }
      return nonEmpty > 0 && numericCount / nonEmpty >= 0.8;
    });
  }, [csvData.headers, csvData.rows]);

  const processedRows = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    let list = csvData.rows.map((cells, originalIndex) => ({
      originalIndex,
      cells,
    }));

    if (q) {
      list = list.filter((entry) =>
        entry.cells.some((cell) => cell.toLowerCase().includes(q))
      );
    }

    if (sortState) {
      const { columnIndex, direction } = sortState;
      const multiplier = direction === 'asc' ? 1 : -1;
      list = [...list].sort((a, b) => {
        const valA = a.cells[columnIndex] ?? '';
        const valB = b.cells[columnIndex] ?? '';
        const numA = parseSortableNumber(valA);
        const numB = parseSortableNumber(valB);

        if (numA !== null && numB !== null) {
          return (numA - numB) * multiplier;
        }
        return (
          valA.localeCompare(valB, 'id', {
            numeric: true,
            sensitivity: 'base',
          }) * multiplier
        );
      });
    }

    return list;
  }, [csvData.rows, filterQuery, sortState]);

  const handleSortToggle = (columnIndex: number) => {
    setSortState((prev) => {
      if (!prev || prev.columnIndex !== columnIndex) {
        return { columnIndex, direction: 'asc' };
      }
      if (prev.direction === 'asc') {
        return { columnIndex, direction: 'desc' };
      }
      return null;
    });
  };

  const handleRowKeyDown = (
    e: React.KeyboardEvent<HTMLTableRowElement>,
    originalIndex: number
  ) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setSelectedRowIndex((prev) =>
        prev === originalIndex ? null : originalIndex
      );
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = e.currentTarget.nextElementSibling as HTMLElement | null;
      next?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = e.currentTarget.previousElementSibling as HTMLElement | null;
      prev?.focus();
    }
  };

  if (!fileUrl) {
    return (
      <div className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-[12px] border border-[rgba(23,23,23,0.08)] bg-[#FFFFFF] p-8 text-center shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-[8px] bg-[rgba(16,124,65,0.08)] text-[#107C41]">
          <Table2 className="h-5 w-5" strokeWidth={1.5} />
        </div>
        <h2 className="text-[14px] font-semibold leading-5 text-[#171717]">
          File CSV belum terlampir
        </h2>
        <p className="mt-1 max-w-sm text-[13px] leading-5 text-[#525252]">
          Unggah file CSV melalui panel admin untuk melihat tabel data interaktif
        </p>
      </div>
    );
  }

  const totalRows = csvData.rows.length;
  const visibleRows = processedRows.length;
  const totalCols = csvData.headers.length;

  return (
    <div className="flex h-full min-h-[520px] flex-col overflow-hidden rounded-[12px] border border-[rgba(23,23,23,0.08)] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
      {/* Crisp 3px green top accent bar (matching PdfViewer geometry) */}
      <div className="h-[3px] w-full shrink-0 bg-[#107C41]" />

      {/* Compact spreadsheet toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(23,23,23,0.08)] bg-[#FFFFFF] px-4 py-2">
        {/* Search filter input */}
        <div className="relative w-full max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#737373]"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Filter baris"
            aria-label="Filter baris tabel CSV"
            className="h-8 w-full rounded-[8px] border border-[rgba(23,23,23,0.14)] bg-[#F4F4F5] pl-9 pr-8 text-[13px] text-[#171717] placeholder:text-[#737373] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus:border-[#107C41] focus:bg-[#FFFFFF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#107C41]/25"
          />
          {filterQuery && (
            <button
              type="button"
              onClick={() => setFilterQuery('')}
              className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-[4px] text-[#737373] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-[#171717] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              aria-label="Hapus filter"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          )}
        </div>

        {/* Row/column count tag & sort status */}
        <div className="flex flex-wrap items-center gap-2">
          {sortState && (
            <button
              type="button"
              onClick={() => setSortState(null)}
              className="inline-flex h-8 items-center gap-2 rounded-[8px] border border-[rgba(16,124,65,0.24)] bg-[rgba(16,124,65,0.08)] px-3 font-mono text-[12px] font-medium text-[#0B5D30] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[rgba(16,124,65,0.14)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              title="Reset urutan kolom"
            >
              <span>
                Urut: {csvData.headers[sortState.columnIndex]} (
                {sortState.direction === 'asc' ? 'A-Z' : 'Z-A'})
              </span>
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          )}
          <span className="inline-flex h-7 items-center rounded-[4px] border border-[rgba(23,23,23,0.08)] bg-[#F4F4F5] px-2 font-mono text-[12px] font-medium leading-4 text-[#525252] tabular-nums">
            {filterQuery.trim()
              ? `${visibleRows} / ${totalRows} baris · ${totalCols} kolom`
              : `${totalRows} baris · ${totalCols} kolom`}
          </span>
        </div>
      </div>

      {/* Table body / states */}
      {isLoading ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8">
          <Loader2
            className="h-4 w-4 animate-spin text-[#107C41]"
            strokeWidth={1.5}
          />
          <span className="font-mono text-[12px] leading-4 text-[#525252]">
            Memuat data CSV...
          </span>
        </div>
      ) : errorMessage ? (
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-[8px] bg-[rgba(220,38,38,0.08)] text-[#DC2626]">
            <AlertCircle className="h-4 w-4" strokeWidth={1.5} />
          </div>
          <h3 className="text-[14px] font-semibold leading-5 text-[#171717]">
            Gagal memuat tabel CSV
          </h3>
          <p className="mt-1 max-w-md font-mono text-[12px] leading-4 text-[#525252]">
            {errorMessage}
          </p>
          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setReloadToken((n) => n + 1)}
              className="inline-flex h-8 items-center gap-2 rounded-[8px] border border-[rgba(23,23,23,0.14)] bg-[#FFFFFF] px-3 text-[13px] font-medium text-[#171717] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#F4F4F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              <RefreshCw className="h-4 w-4" strokeWidth={1.5} />
              Coba lagi
            </button>
            <a
              href={fileUrl}
              download={filename}
              className="inline-flex h-8 items-center gap-2 rounded-[8px] bg-[#107C41] px-3 text-[13px] font-medium text-white transition-opacity duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-1"
            >
              <Download className="h-4 w-4" strokeWidth={1.5} />
              Unduh CSV
            </a>
          </div>
        </div>
      ) : totalCols === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
          <p className="text-[13px] leading-5 text-[#737373]">File CSV kosong</p>
        </div>
      ) : (
        <div className="scrollbar-light min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-max border-collapse text-left text-[13px] leading-5">
            <thead>
              <tr className="bg-[#F4F4F5]">
                {/* Sticky row number header */}
                <th
                  scope="col"
                  className="sticky left-0 top-0 z-20 w-12 border-b-2 border-r border-b-[#107C41] border-r-[rgba(23,23,23,0.14)] bg-[#F4F4F5] px-3 py-2 text-right font-mono text-[12px] font-semibold text-[#525252] tabular-nums"
                >
                  #
                </th>
                {csvData.headers.map((header, colIdx) => {
                  const isSorted = sortState?.columnIndex === colIdx;
                  const sortDir = isSorted ? sortState.direction : null;
                  const isNumCol = numericColumns[colIdx];
                  return (
                    <th
                      key={`${header}-${colIdx}`}
                      scope="col"
                      aria-sort={
                        sortDir === 'asc'
                          ? 'ascending'
                          : sortDir === 'desc'
                            ? 'descending'
                            : 'none'
                      }
                      className="sticky top-0 z-10 border-b-2 border-r border-b-[#107C41] border-r-[rgba(23,23,23,0.08)] bg-[#F4F4F5] p-0 last:border-r-0"
                    >
                      <button
                        type="button"
                        onClick={() => handleSortToggle(colIdx)}
                        className={cn(
                          'flex w-full items-center gap-2 px-3 py-2 text-[12px] font-semibold leading-4 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[rgba(23,23,23,0.05)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2563EB]',
                          isNumCol ? 'justify-end text-right' : 'justify-between text-left',
                          isSorted ? 'text-[#0B5D30]' : 'text-[#171717]'
                        )}
                      >
                        <span className="whitespace-nowrap">{header}</span>
                        <span className="shrink-0">
                          {sortDir === 'asc' ? (
                            <ArrowUp
                              className="h-4 w-4 text-[#107C41]"
                              strokeWidth={1.5}
                            />
                          ) : sortDir === 'desc' ? (
                            <ArrowDown
                              className="h-4 w-4 text-[#107C41]"
                              strokeWidth={1.5}
                            />
                          ) : (
                            <ArrowUpDown
                              className="h-4 w-4 text-[#737373]"
                              strokeWidth={1.5}
                            />
                          )}
                        </span>
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {processedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={totalCols + 1}
                    className="px-4 py-12 text-center text-[13px] leading-5 text-[#737373]"
                  >
                    Tidak ada baris yang cocok untuk &ldquo;{filterQuery}&rdquo;
                  </td>
                </tr>
              ) : (
                processedRows.map((entry, displayIdx) => {
                  const isSelected = selectedRowIndex === entry.originalIndex;
                  return (
                    <tr
                      key={entry.originalIndex}
                      tabIndex={0}
                      aria-selected={isSelected}
                      onClick={() =>
                        setSelectedRowIndex((prev) =>
                          prev === entry.originalIndex
                            ? null
                            : entry.originalIndex
                        )
                      }
                      onKeyDown={(e) =>
                        handleRowKeyDown(e, entry.originalIndex)
                      }
                      className={cn(
                        'cursor-pointer border-b border-[rgba(23,23,23,0.08)] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2563EB]',
                        isSelected
                          ? 'bg-[rgba(16,124,65,0.08)] hover:bg-[rgba(16,124,65,0.12)]'
                          : displayIdx % 2 === 1
                            ? 'bg-[#FAFAFA] hover:bg-[#F4F4F5]'
                            : 'bg-[#FFFFFF] hover:bg-[#F4F4F5]'
                      )}
                    >
                      {/* Sticky row number cell */}
                      <td
                        className={cn(
                          'sticky left-0 z-10 border-r border-[rgba(23,23,23,0.08)] px-3 py-2 text-right font-mono text-[12px] leading-4 tabular-nums transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]',
                          isSelected
                            ? 'bg-[#E9F4EE] font-semibold text-[#0B5D30] shadow-[inset_2px_0_0_#107C41]'
                            : 'bg-[#F4F4F5] text-[#737373]'
                        )}
                      >
                        {displayIdx + 1}
                      </td>
                      {entry.cells.map((cell, colIdx) => {
                        const numeric =
                          numericColumns[colIdx] || isNumericDisplay(cell);
                        return (
                          <td
                            key={colIdx}
                            className={cn(
                              'max-w-[340px] whitespace-pre-wrap break-words border-r border-[rgba(23,23,23,0.06)] px-3 py-2 text-[#171717] last:border-r-0',
                              numeric &&
                                'text-right font-mono text-[12px] leading-4 tabular-nums'
                            )}
                          >
                            {cell || (
                              <span className="text-[#737373]">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
