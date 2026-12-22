'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Calculator,
  Info,
  Search,
  Sigma,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ExcelSheet, ProjectItem } from '@/types/portfolio';
import { getColumnLetter, parseCellCoord } from './officeConfig';

interface ExcelViewerProps {
  project: ProjectItem;
  zoom: number;
}

/**
 * Safely evaluates common Excel formulas found in Engineering Register workbooks
 * without using eval() or new Function().
 */
function evaluateFormula(
  formula: string,
  sheet: ExcelSheet,
  cache: Map<string, string | number>,
  depth = 0
): string | number {
  if (depth > 6) return formula;
  const trimmed = formula.trim();
  if (!trimmed.startsWith('=')) return trimmed;
  const expr = trimmed.slice(1).trim();

  const readCell = (coord: string): string | number | null => {
    const key = coord.toUpperCase();
    if (cache.has(key)) return cache.get(key) ?? null;
    if (sheet.formulas && sheet.formulas[key]) {
      const val = evaluateFormula(sheet.formulas[key], sheet, cache, depth + 1);
      cache.set(key, val);
      return val;
    }
    const parsed = parseCellCoord(key);
    if (!parsed) return null;
    const dataRowIdx = parsed.row - 1;
    if (dataRowIdx < 0 || dataRowIdx >= sheet.rows.length) return null;
    const val = sheet.rows[dataRowIdx]?.[parsed.col];
    return val === undefined ? null : val;
  };

  const readRange = (rangeStr: string): (string | number)[] => {
    const [startStr, endStr] = rangeStr.split(':').map((s) => s.trim().toUpperCase());
    if (!startStr || !endStr) return [];
    const s = parseCellCoord(startStr);
    const e = parseCellCoord(endStr);
    if (!s || !e) return [];
    const vals: (string | number)[] = [];
    for (let r = Math.min(s.row, e.row); r <= Math.max(s.row, e.row); r += 1) {
      for (let c = Math.min(s.col, e.col); c <= Math.max(s.col, e.col); c += 1) {
        const coord = `${getColumnLetter(c)}${r + 1}`;
        const v = readCell(coord);
        if (v !== null && v !== '') vals.push(v);
      }
    }
    return vals;
  };

  const sumMatch = /^SUM\(([A-Z0-9:]+)\)$/i.exec(expr);
  if (sumMatch) {
    const nums = readRange(sumMatch[1])
      .map((v) => Number(v))
      .filter((n) => !Number.isNaN(n));
    return nums.reduce((acc, n) => acc + n, 0);
  }

  const avgMatch = /^AVERAGE\(([A-Z0-9:]+)\)$/i.exec(expr);
  if (avgMatch) {
    const nums = readRange(avgMatch[1])
      .map((v) => Number(v))
      .filter((n) => !Number.isNaN(n));
    if (nums.length === 0) return 0;
    return Number((nums.reduce((acc, n) => acc + n, 0) / nums.length).toFixed(1));
  }

  const countaMatch = /^COUNTA\(([A-Z0-9:]+)\)$/i.exec(expr);
  if (countaMatch) {
    return readRange(countaMatch[1]).length;
  }

  const countifMatch = /^COUNTIF\(([A-Z0-9:]+),\s*"([^"]*)"\)$/i.exec(expr);
  if (countifMatch) {
    const target = countifMatch[2].toLowerCase();
    return readRange(countifMatch[1]).filter(
      (v) => String(v).trim().toLowerCase() === target
    ).length;
  }

  const binMatch = /^([A-Z]+\d+|\d+(?:\.\d+)?)\s*([+\-*/])\s*([A-Z]+\d+|\d+(?:\.\d+)?)$/i.exec(
    expr
  );
  if (binMatch) {
    const resolveOperand = (tok: string): number => {
      if (/^\d/.test(tok)) return Number(tok);
      return Number(readCell(tok) ?? 0);
    };
    const left = resolveOperand(binMatch[1]);
    const right = resolveOperand(binMatch[3]);
    if (Number.isNaN(left) || Number.isNaN(right)) return formula;
    switch (binMatch[2]) {
      case '+':
        return left + right;
      case '-':
        return left - right;
      case '*':
        return Math.round(left * right);
      case '/':
        return right === 0 ? 0 : Number((left / right).toFixed(2));
      default:
        return formula;
    }
  }

  return formula;
}

function formatCellDisplay(value: string | number | undefined, colName?: string): string {
  if (value === undefined || value === null || value === '') return '';
  if (typeof value === 'number') {
    if (colName && /idr|subtotal|ppn|cost|total/i.test(colName)) {
      return new Intl.NumberFormat('id-ID').format(value);
    }
    if (value >= 10000) {
      return new Intl.NumberFormat('id-ID').format(value);
    }
    return String(value);
  }
  return value;
}

function StatusBadge({ value }: { value: string }) {
  const upper = value.trim().toUpperCase();
  if (upper === 'APPROVED' || upper === 'ON TRACK' || upper === 'COMPLETED') {
    return (
      <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-800">
        {value}
      </span>
    );
  }
  if (upper === 'IN REVIEW' || upper === 'MONITOR' || upper === 'IN PROGRESS') {
    return (
      <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10.5px] font-semibold text-amber-800">
        {value}
      </span>
    );
  }
  if (upper === 'CONCEPT' || upper === 'DRAFT') {
    return (
      <span className="inline-flex items-center rounded-full bg-sky-100 px-2 py-0.5 text-[10.5px] font-semibold text-sky-800">
        {value}
      </span>
    );
  }
  return <span>{value}</span>;
}

export function ExcelViewer({ project, zoom }: ExcelViewerProps) {
  const sheets = useMemo(
    () => project.officeMeta?.excelSheets ?? [],
    [project.officeMeta?.excelSheets]
  );
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortCol, setSortCol] = useState<number | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [selectedCell, setSelectedCell] = useState<{
    coord: string;
    value: string | number;
    formula?: string;
    colName?: string;
  }>({ coord: 'A1', value: '' });

  const sheet: ExcelSheet | undefined = sheets[activeSheetIdx] ?? sheets[0];

  const evaluatedFormulas = useMemo(() => {
    const map = new Map<string, string | number>();
    if (!sheet?.formulas) return map;
    const cache = new Map<string, string | number>();
    Object.entries(sheet.formulas).forEach(([coord, formula]) => {
      const upper = coord.toUpperCase();
      map.set(upper, evaluateFormula(formula, sheet, cache));
    });
    return map;
  }, [sheet]);

  const extraColumns = useMemo(() => {
    if (!sheet) return [];
    let maxCol = sheet.columns.length - 1;
    Object.keys(sheet.formulas ?? {}).forEach((coord) => {
      const parsed = parseCellCoord(coord);
      if (parsed && parsed.col > maxCol) maxCol = parsed.col;
    });
    const cols: string[] = [...sheet.columns];
    while (cols.length <= maxCol) {
      cols.push(
        cols.length === sheet.columns.length ? 'Total Terhitung' : `Kolom ${cols.length + 1}`
      );
    }
    return cols;
  }, [sheet]);

  const formulaRows = useMemo(() => {
    if (!sheet?.formulas) return [] as number[];
    const rowsSet = new Set<number>();
    Object.keys(sheet.formulas).forEach((coord) => {
      const parsed = parseCellCoord(coord);
      if (parsed && parsed.row >= sheet.rows.length + 1) {
        rowsSet.add(parsed.row + 1);
      }
    });
    return Array.from(rowsSet).sort((a, b) => a - b);
  }, [sheet]);

  const processedRows = useMemo(() => {
    if (!sheet) return [];
    let list = sheet.rows.map((cells, originalIdx) => ({
      cells,
      excelRowNum: originalIdx + 2,
    }));

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter((row) =>
        row.cells.some((c) => String(c).toLowerCase().includes(q))
      );
    }

    if (sortCol !== null) {
      list = [...list].sort((a, b) => {
        const va = a.cells[sortCol];
        const vb = b.cells[sortCol];
        const na = typeof va === 'number' ? va : Number(String(va ?? '').replace(/,/g, ''));
        const nb = typeof vb === 'number' ? vb : Number(String(vb ?? '').replace(/,/g, ''));
        let cmp = 0;
        if (!Number.isNaN(na) && !Number.isNaN(nb) && va !== '' && vb !== '') {
          cmp = na - nb;
        } else {
          cmp = String(va ?? '').localeCompare(String(vb ?? ''), 'id', {
            numeric: true,
          });
        }
        return sortDir === 'asc' ? cmp : -cmp;
      });
    }

    return list;
  }, [searchQuery, sheet, sortCol, sortDir]);

  if (!sheet) {
    return (
      <div className="mx-auto max-w-[960px] rounded-[6px] border border-[#E5E7EB] bg-white p-12 text-center text-sm text-[#656D76] shadow-[0_6px_20px_rgba(0,0,0,0.08)]">
        Workbook Excel belum memiliki sheet data.
      </div>
    );
  }

  const handleSort = (colIdx: number) => {
    if (sortCol === colIdx) {
      if (sortDir === 'asc') {
        setSortDir('desc');
      } else {
        setSortCol(null);
        setSortDir('asc');
      }
    } else {
      setSortCol(colIdx);
      setSortDir('asc');
    }
  };

  const handleSheetChange = (idx: number) => {
    setActiveSheetIdx(idx);
    setSortCol(null);
    setSortDir('asc');
    setSearchQuery('');
    const nextSheet = sheets[idx];
    if (nextSheet) {
      const firstFormulaKey = nextSheet.formulas ? Object.keys(nextSheet.formulas)[0] : undefined;
      if (firstFormulaKey) {
        setSelectedCell({
          coord: firstFormulaKey,
          value: '',
          formula: nextSheet.formulas?.[firstFormulaKey],
        });
      } else {
        setSelectedCell({
          coord: 'A2',
          value: nextSheet.rows[0]?.[0] ?? '',
          colName: nextSheet.columns[0],
        });
      }
    }
  };

  const activeDisplayCoord = selectedCell.coord || 'A1';
  const activeFormulaText =
    selectedCell.formula ?? (sheet.formulas?.[activeDisplayCoord] || undefined);
  const activeFormulaValue =
    activeFormulaText ?? (selectedCell.value !== '' ? String(selectedCell.value) : '');

  const fontSizeStyle = {
    fontSize: `${Math.max(11, Math.round(12.5 * (zoom / 100)))}px`,
  };

  return (
    <div className="mx-auto w-full max-w-[1040px]">
      <div className="overflow-hidden rounded-[6px] border border-[#E5E7EB] bg-white shadow-[0_6px_20px_rgba(0,0,0,0.08)]">
        {/* Compact Formula Bar & Row Filter */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2">
          <div className="flex h-7 w-14 shrink-0 items-center justify-center rounded-[4px] border border-[#D0D7DE] bg-white font-mono text-xs font-bold text-[#107C41]">
            {activeDisplayCoord}
          </div>

          <div className="flex h-7 shrink-0 items-center justify-center rounded-[4px] border border-[#E5E7EB] bg-[#F3F4F6] px-2 font-serif text-xs font-bold italic text-[#57606A]">
            fx
          </div>

          <div className="flex h-7 min-w-[160px] flex-1 items-center overflow-x-auto rounded-[4px] border border-[#D0D7DE] bg-white px-2.5 font-mono text-xs">
            {activeFormulaText ? (
              <span className="font-semibold text-[#107C41]">{activeFormulaText}</span>
            ) : (
              <span className="truncate text-[#1F2328]">
                {activeFormulaValue || (
                  <span className="italic text-[#656D76]">Klik sel untuk melihat nilai atau rumus</span>
                )}
              </span>
            )}
          </div>

          <div className="relative flex w-full items-center sm:w-52">
            <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#656D76]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter baris..."
              className="h-7 w-full rounded-[6px] border border-[#D0D7DE] bg-white pl-8 pr-7 text-xs text-[#1F2328] placeholder:text-[#656D76] focus:border-[#107C41] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 text-[#656D76] hover:text-[#1F2328]"
                aria-label="Hapus filter"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Formula Inspector Chips */}
        {sheet.formulas && Object.keys(sheet.formulas).length > 0 && (
          <div className="no-print flex flex-wrap items-center gap-1.5 border-b border-[#E5E7EB] bg-[#F4FAF6] px-3 py-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 font-semibold text-[#0B5D30]">
              <Sigma className="h-3.5 w-3.5" />
              Rumus:
            </span>
            {Object.entries(sheet.formulas).map(([coord, expr]) => {
              const isSelected = activeDisplayCoord === coord;
              const evaluated = evaluatedFormulas.get(coord.toUpperCase());
              return (
                <button
                  key={coord}
                  type="button"
                  onClick={() =>
                    setSelectedCell({
                      coord,
                      value: evaluated ?? '',
                      formula: expr,
                    })
                  }
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 font-mono transition-colors',
                    isSelected
                      ? 'border-[#107C41] bg-[#107C41] text-white'
                      : 'border-[#A6D9BC] bg-white text-[#0B5D30] hover:bg-[#E8F5EE]'
                  )}
                >
                  <span className="font-bold">{coord}</span>
                  <span className={cn(isSelected ? 'text-white/85' : 'text-[#57606A]')}>
                    = {formatCellDisplay(evaluated, 'Total')}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Spreadsheet Grid */}
        <div className="scrollbar-light overflow-x-auto">
          <table
            className="w-full min-w-[680px] border-collapse text-left"
            style={fontSizeStyle}
          >
            <thead>
              {/* Column Letters */}
              <tr className="bg-[#F6F8FA] text-[10px] font-semibold text-[#656D76]">
                <th className="w-10 border-b border-r border-[#E5E7EB] bg-[#EEF1F4] px-2 py-1 text-center">
                  #
                </th>
                {extraColumns.map((_, cIdx) => {
                  const colLetter = getColumnLetter(cIdx);
                  const isColSelected = activeDisplayCoord.replace(/\d+/g, '') === colLetter;
                  return (
                    <th
                      key={colLetter}
                      className={cn(
                        'border-b border-r border-[#E5E7EB] px-2 py-1 text-center font-mono transition-colors',
                        isColSelected
                          ? 'bg-[#D6EDE0] text-[#0B5D30]'
                          : 'bg-[#F6F8FA] text-[#656D76]'
                      )}
                    >
                      {colLetter}
                    </th>
                  );
                })}
              </tr>

              {/* Semantic Headers */}
              <tr className="bg-[#E8F5EE]">
                <th className="border-b border-r border-[#D0D7DE] bg-[#F6F8FA] px-2 py-2.5 text-center font-mono text-[10px] font-semibold text-[#656D76]">
                  1
                </th>
                {extraColumns.map((colName, cIdx) => {
                  const isSorted = sortCol === cIdx;
                  const canSort = cIdx < sheet.columns.length;
                  const coord = `${getColumnLetter(cIdx)}1`;
                  return (
                    <th
                      key={`${colName}-${cIdx}`}
                      className={cn(
                        'border-b-2 border-r border-b-[#107C41] border-r-[#D0D7DE] px-3 py-2.5 text-left text-xs font-bold text-[#0B5D30]',
                        canSort && 'cursor-pointer select-none hover:bg-[#D6EDE0]',
                        activeDisplayCoord === coord && 'ring-2 ring-inset ring-[#107C41]'
                      )}
                      onClick={() => {
                        setSelectedCell({ coord, value: colName, colName });
                        if (canSort) handleSort(cIdx);
                      }}
                      title={canSort ? 'Klik untuk mengurutkan kolom' : undefined}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate">{colName}</span>
                        {canSort && (
                          <span className="shrink-0 text-[#107C41]/70">
                            {isSorted ? (
                              sortDir === 'asc' ? (
                                <ArrowUp className="h-3.5 w-3.5 text-[#107C41]" />
                              ) : (
                                <ArrowDown className="h-3.5 w-3.5 text-[#107C41]" />
                              )
                            ) : (
                              <ArrowUpDown className="h-3 w-3 opacity-45" />
                            )}
                          </span>
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody>
              {processedRows.map((rowObj, visualIdx) => {
                const excelRow = rowObj.excelRowNum;
                const isRowSelected =
                  activeDisplayCoord.replace(/[A-Z]+/g, '') === String(excelRow);
                return (
                  <tr
                    key={`${sheet.name}-r-${excelRow}`}
                    className={cn(
                      'transition-colors hover:bg-[#F4FAF6]/60',
                      visualIdx % 2 === 1 ? 'bg-[#F9FAFB]' : 'bg-white'
                    )}
                  >
                    <td
                      className={cn(
                        'select-none border-b border-r border-[#E5E7EB] px-2 py-2.5 text-center font-mono text-[10px] font-semibold',
                        isRowSelected
                          ? 'bg-[#D6EDE0] text-[#0B5D30]'
                          : 'bg-[#F6F8FA] text-[#656D76]'
                      )}
                    >
                      {excelRow}
                    </td>

                    {extraColumns.map((colName, cIdx) => {
                      const coord = `${getColumnLetter(cIdx)}${excelRow}`;
                      const cellFormula = sheet.formulas?.[coord];
                      const rawVal = rowObj.cells[cIdx];
                      const val = cellFormula
                        ? evaluatedFormulas.get(coord) ?? rawVal
                        : rawVal;
                      const isNum = typeof val === 'number';
                      const isSelected = activeDisplayCoord === coord;
                      const isStatusCol = /status|health/i.test(colName);

                      return (
                        <td
                          key={coord}
                          onClick={() =>
                            setSelectedCell({
                              coord,
                              value: val ?? '',
                              formula: cellFormula,
                              colName,
                            })
                          }
                          className={cn(
                            'relative cursor-cell border-b border-r border-[#E5E7EB] px-3 py-2.5 text-[#1F2328]',
                            isNum && 'text-right font-mono tabular-nums',
                            cIdx === 0 && 'font-mono font-medium text-[#1F2328]',
                            cellFormula && 'bg-[#F1F9F4] font-semibold text-[#0B5D30]',
                            isSelected &&
                              'z-[1] bg-[#E8F5EE]/75 ring-2 ring-inset ring-[#107C41]'
                          )}
                        >
                          {isStatusCol && typeof val === 'string' && val ? (
                            <StatusBadge value={val} />
                          ) : (
                            formatCellDisplay(val, colName)
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}

              {processedRows.length === 0 && (
                <tr>
                  <td
                    colSpan={extraColumns.length + 1}
                    className="border-b border-[#E5E7EB] py-10 text-center text-xs text-[#656D76]"
                  >
                    Tidak ada baris yang cocok dengan filter &ldquo;{searchQuery}&rdquo;.
                  </td>
                </tr>
              )}

              {/* Formula Summary Rows */}
              {formulaRows.map((excelRow) => (
                <tr key={`formula-row-${excelRow}`} className="bg-[#F1F9F4] font-semibold">
                  <td className="border-b border-r border-[#D0D7DE] bg-[#D6EDE0] px-2 py-2.5 text-center font-mono text-[10px] font-bold text-[#0B5D30]">
                    {excelRow}
                  </td>
                  {extraColumns.map((colName, cIdx) => {
                    const coord = `${getColumnLetter(cIdx)}${excelRow}`;
                    const cellFormula = sheet.formulas?.[coord];
                    const evaluated = cellFormula
                      ? evaluatedFormulas.get(coord)
                      : undefined;
                    const isSelected = activeDisplayCoord === coord;

                    return (
                      <td
                        key={coord}
                        onClick={() =>
                          setSelectedCell({
                            coord,
                            value: evaluated ?? (cIdx === 0 ? 'RINGKASAN' : ''),
                            formula: cellFormula,
                            colName,
                          })
                        }
                        className={cn(
                          'cursor-cell border-b border-r border-t-2 border-b-[#D0D7DE] border-r-[#D2E8DC] border-t-[#107C41] px-3 py-2.5',
                          cellFormula
                            ? 'text-right font-mono text-[#0B5D30]'
                            : 'text-[#57606A]',
                          isSelected && 'bg-[#D6EDE0] ring-2 ring-inset ring-[#107C41]'
                        )}
                      >
                        {cellFormula ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Calculator className="h-3 w-3 shrink-0 opacity-70" />
                            <span>{formatCellDisplay(evaluated, colName)}</span>
                          </span>
                        ) : cIdx === 0 ? (
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#0B5D30]">
                            Ringkasan / Rumus
                          </span>
                        ) : null}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Summary Note Strip */}
        {sheet.summaryNote && (
          <div className="flex items-start gap-2 border-t border-[#A6D9BC] bg-[#E8F5EE]/70 px-4 py-2.5 text-xs text-[#0B5D30]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#107C41]" />
            <p className="font-medium">{sheet.summaryNote}</p>
          </div>
        )}

        {/* Bottom Sheet Tabs */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2">
          <div className="flex items-center gap-1 overflow-x-auto">
            {sheets.map((s, idx) => {
              const isActive = idx === activeSheetIdx;
              return (
                <button
                  key={s.name}
                  type="button"
                  onClick={() => handleSheetChange(idx)}
                  className={cn(
                    'shrink-0 rounded-[4px] border px-3 py-1 text-xs font-medium transition-colors',
                    isActive
                      ? 'border-[#107C41] bg-white font-semibold text-[#107C41] shadow-xs'
                      : 'border-transparent text-[#57606A] hover:bg-white hover:text-[#1F2328]'
                  )}
                >
                  {s.name}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 font-mono text-[11px] text-[#656D76]">
            <span>
              {processedRows.length}/{sheet.rows.length} baris
            </span>
            <span>·</span>
            <span>{extraColumns.length} kolom</span>
          </div>
        </div>
      </div>
    </div>
  );
}
