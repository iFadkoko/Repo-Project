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

  useEffect(() => {
    if (!fileUrl) {
      setIsLoading(false);
      setErrorMessage(null);
      setCsvData({ headers: [], rows: [] });
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setErrorMessage(null);
    setFilterQuery('');
    setSortState(null);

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
          err instanceof Error ? err.message : 'Gagal membaca file CSV.'
        );
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [fileUrl, reloadToken]);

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

  if (!fileUrl) {
    return (
      <div className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-[6px] border border-[#D0D7DE] bg-white p-8 text-center shadow-[0_2px_10px_rgba(0,0,0,0.04)]">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-[6px] bg-[#E8F5EE] text-[#107C41]">
          <Table2 className="h-6 w-6" />
        </div>
        <h2 className="text-sm font-semibold text-[#1F2328]">
          File CSV belum terlampir
        </h2>
        <p className="mt-1 max-w-sm text-xs text-[#656D76]">
          Dokumen ini belum memiliki tautan file CSV. Unggah file `.csv` melalui
          panel admin untuk melihat tabel data interaktif.
        </p>
      </div>
    );
  }

  const totalRows = csvData.rows.length;
  const visibleRows = processedRows.length;
  const totalCols = csvData.headers.length;

  return (
    <div className="flex h-full min-h-[520px] flex-col overflow-hidden rounded-[6px] border border-[#D0D7DE] border-t-2 border-t-[#107C41] bg-white shadow-[0_2px_12px_rgba(0,0,0,0.05)]">
      {/* Compact Spreadsheet Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#E5E7EB] bg-[#F8FAF9] px-3.5 py-2.5">
        {/* Search Filter Input */}
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#656D76]" />
          <input
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Filter baris di tabel..."
            aria-label="Filter baris tabel CSV"
            className="h-8 w-full rounded-[6px] border border-[#D0D7DE] bg-white pl-8 pr-7 text-xs text-[#1F2328] placeholder:text-[#656D76] transition-colors focus:border-[#107C41] focus:outline-none"
          />
          {filterQuery && (
            <button
              type="button"
              onClick={() => setFilterQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#656D76] hover:text-[#1F2328]"
              aria-label="Hapus filter"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Row/Column Count Badge & Sort Status */}
        <div className="flex flex-wrap items-center gap-2">
          {sortState && (
            <button
              type="button"
              onClick={() => setSortState(null)}
              className="inline-flex h-6 items-center gap-1 rounded-[4px] border border-[#A6D9BC] bg-[#E8F5EE] px-2 font-mono text-[11px] font-medium text-[#0B5D30] transition-colors hover:bg-[#D7EFE1]"
              title="Reset urutan kolom"
            >
              Urut: {csvData.headers[sortState.columnIndex]} (
              {sortState.direction === 'asc' ? 'A-Z' : 'Z-A'})
              <X className="h-3 w-3" />
            </button>
          )}
          <span className="inline-flex h-6 items-center rounded-[4px] border border-[#D0D7DE] bg-white px-2.5 font-mono text-[11px] font-medium text-[#1F2328]">
            {filterQuery.trim()
              ? `${visibleRows} / ${totalRows} baris · ${totalCols} kolom`
              : `${totalRows} baris · ${totalCols} kolom`}
          </span>
        </div>
      </div>

      {/* Table Body / States */}
      {isLoading ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8">
          <Loader2 className="h-5 w-5 animate-spin text-[#107C41]" />
          <span className="font-mono text-xs text-[#656D76]">
            Memuat & mem-parsing data CSV...
          </span>
        </div>
      ) : errorMessage ? (
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-[6px] bg-[#FEF2F2] text-[#DC2626]">
            <AlertCircle className="h-5 w-5" />
          </div>
          <h3 className="text-sm font-semibold text-[#1F2328]">
            Gagal memuat tabel CSV
          </h3>
          <p className="mt-1 max-w-md font-mono text-xs text-[#656D76]">
            {errorMessage}
          </p>
          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setReloadToken((n) => n + 1)}
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#D0D7DE] bg-white px-3 text-xs font-medium text-[#1F2328] transition-colors hover:bg-[#F3F4F6]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Coba Lagi
            </button>
            <a
              href={fileUrl}
              download={filename}
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[#107C41] px-3 text-xs font-medium text-white transition-colors hover:bg-[#0B5D30]"
            >
              <Download className="h-3.5 w-3.5" />
              Unduh .CSV
            </a>
          </div>
        </div>
      ) : totalCols === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
          <p className="text-xs text-[#656D76]">File CSV kosong.</p>
        </div>
      ) : (
        <div className="scrollbar-light min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-max border-collapse text-left text-[12.5px]">
            <thead>
              <tr className="bg-[#F0F7F3]">
                {/* Sticky Row Number Header */}
                <th
                  scope="col"
                  className="sticky left-0 top-0 z-20 w-11 border-b-2 border-r border-b-[#107C41] border-r-[#D0D7DE] bg-[#E8F5EE] px-2.5 py-2.5 text-center font-mono text-[11px] font-semibold text-[#0B5D30]"
                >
                  #
                </th>
                {csvData.headers.map((header, colIdx) => {
                  const isSorted = sortState?.columnIndex === colIdx;
                  const sortDir = isSorted ? sortState.direction : null;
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
                      className="sticky top-0 z-10 border-b-2 border-r border-b-[#107C41] border-r-[#D0D7DE] bg-[#F0F7F3] p-0 last:border-r-0"
                    >
                      <button
                        type="button"
                        onClick={() => handleSortToggle(colIdx)}
                        className={cn(
                          'flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-[12px] font-semibold transition-colors hover:bg-[#E2F2E9]',
                          isSorted ? 'text-[#0B5D30]' : 'text-[#1F2328]'
                        )}
                      >
                        <span className="whitespace-nowrap">{header}</span>
                        <span className="shrink-0">
                          {sortDir === 'asc' ? (
                            <ArrowUp className="h-3.5 w-3.5 text-[#107C41]" />
                          ) : sortDir === 'desc' ? (
                            <ArrowDown className="h-3.5 w-3.5 text-[#107C41]" />
                          ) : (
                            <ArrowUpDown className="h-3 w-3 text-[#8C959F]" />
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
                    className="px-4 py-12 text-center text-xs text-[#656D76]"
                  >
                    Tidak ada baris yang cocok dengan kata kunci &ldquo;
                    {filterQuery}&rdquo;.
                  </td>
                </tr>
              ) : (
                processedRows.map((entry, displayIdx) => (
                  <tr
                    key={entry.originalIndex}
                    className={cn(
                      'border-b border-[#E5E7EB] transition-colors hover:bg-[#F3FAF6]',
                      displayIdx % 2 === 1 ? 'bg-[#FAFBFC]' : 'bg-white'
                    )}
                  >
                    {/* Sticky Row Number Cell */}
                    <td className="sticky left-0 z-10 border-r border-[#E5E7EB] bg-[#F6F8FA] px-2.5 py-2 text-center font-mono text-[11px] text-[#656D76] tabular-nums">
                      {displayIdx + 1}
                    </td>
                    {entry.cells.map((cell, colIdx) => {
                      const numeric = isNumericDisplay(cell);
                      return (
                        <td
                          key={colIdx}
                          className={cn(
                            'max-w-[340px] whitespace-pre-wrap break-words border-r border-[#EEF1F4] px-3 py-2 text-[#1F2328] last:border-r-0',
                            numeric && 'font-mono text-[12px] tabular-nums'
                          )}
                        >
                          {cell || (
                            <span className="text-[#9CA3AF]">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
