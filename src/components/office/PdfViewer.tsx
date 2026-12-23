'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Maximize2,
  RefreshCw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ProjectItem } from '@/types/portfolio';
import { getDocumentFileUrl, getDownloadFilename } from './officeConfig';

interface PdfViewerProps {
  project: ProjectItem;
}

type PdfDocumentProxy = {
  numPages: number;
  getPage: (pageNumber: number) => Promise<PdfPageProxy>;
  destroy?: () => Promise<void> | void;
};

type PdfPageProxy = {
  getViewport: (params: { scale: number }) => { width: number; height: number };
  render: (params: {
    canvasContext: CanvasRenderingContext2D;
    viewport: { width: number; height: number };
  }) => { promise: Promise<void>; cancel: () => void };
};

interface PdfPageCanvasProps {
  pdfDoc: PdfDocumentProxy;
  pageNumber: number;
  totalPages: number;
  targetWidth: number;
  zoomMultiplier: number;
}

function PdfPageCanvas({
  pdfDoc,
  pageNumber,
  totalPages,
  targetWidth,
  zoomMultiplier,
}: PdfPageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rendering, setRendering] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let renderTask: { promise: Promise<void>; cancel: () => void } | null = null;

    async function renderPage() {
      const canvas = canvasRef.current;
      if (!canvas || targetWidth <= 0) return;

      setRendering(true);
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const fitScale = targetWidth / baseViewport.width;
        const cssScale = Math.max(0.35, fitScale * zoomMultiplier);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        const cssViewport = page.getViewport({ scale: cssScale });
        const renderViewport = page.getViewport({ scale: cssScale * dpr });

        canvas.width = Math.max(1, Math.floor(renderViewport.width));
        canvas.height = Math.max(1, Math.floor(renderViewport.height));
        canvas.style.width = `${Math.floor(cssViewport.width)}px`;
        canvas.style.height = `${Math.floor(cssViewport.height)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        renderTask = page.render({
          canvasContext: ctx,
          viewport: renderViewport,
        });
        await renderTask.promise;
      } catch (err: unknown) {
        if (
          !cancelled &&
          (err as { name?: string })?.name !== 'RenderingCancelledException'
        ) {
          console.error(`[PdfViewer] Page ${pageNumber} render error:`, err);
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    }

    void renderPage();

    return () => {
      cancelled = true;
      try {
        renderTask?.cancel();
      } catch {
        // ignore cancel errors
      }
    };
  }, [pdfDoc, pageNumber, targetWidth, zoomMultiplier]);

  return (
    <div className="flex flex-col items-center">
      <div className="relative overflow-hidden rounded-[4px] border border-[#E5E7EB] bg-white shadow-[0_2px_12px_rgba(15,23,42,0.06)]">
        <canvas ref={canvasRef} className="block bg-white" />
        {rendering && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-white/60">
            <Loader2 className="h-4 w-4 animate-spin text-[#DC2626]" />
          </div>
        )}
      </div>
      <span className="mt-2 font-mono text-[10px] text-[#656D76]">
        Halaman {pageNumber} / {totalPages}
      </span>
    </div>
  );
}

export function PdfViewer({ project }: PdfViewerProps) {
  const fileUrl = getDocumentFileUrl(project);
  const downloadFilename = getDownloadFilename(project, 'pdf', fileUrl);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageWidth, setStageWidth] = useState<number>(820);
  const [pdfDoc, setPdfDoc] = useState<PdfDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [zoomPercent, setZoomPercent] = useState<number>(100);
  const [loading, setLoading] = useState<boolean>(Boolean(fileUrl));
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState<number>(0);

  // Measure available stage width for crisp Auto 100% fit-to-width rendering
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateWidth = () => {
      const padding = el.clientWidth < 640 ? 24 : 56;
      const available = Math.max(260, el.clientWidth - padding);
      setStageWidth(available);
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Load PDF document via PDF.js (client-side, zero browser native chrome)
  useEffect(() => {
    if (!fileUrl) {
      setPdfDoc(null);
      setNumPages(0);
      setLoading(false);
      setError('File PDF belum ditautkan pada dokumen ini.');
      return;
    }

    let cancelled = false;
    let loadedDoc: PdfDocumentProxy | null = null;
    let activeTask: { destroy?: () => Promise<void> | void } | null = null;

    async function loadPdf() {
      setLoading(true);
      setError(null);
      setPdfDoc(null);
      setNumPages(0);

      try {
        const pdfjs = await import('pdfjs-dist');
        if (pdfjs.GlobalWorkerOptions) {
          pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
        }

        const loadingTask = pdfjs.getDocument({
          url: fileUrl,
          withCredentials: false,
        });
        activeTask = loadingTask as unknown as {
          destroy?: () => Promise<void> | void;
        };
        const doc = (await loadingTask.promise) as unknown as PdfDocumentProxy;
        if (cancelled) {
          if (typeof doc?.destroy === 'function') {
            void doc.destroy();
          }
          return;
        }

        loadedDoc = doc;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
      } catch (err) {
        if (!cancelled) {
          console.error('[PdfViewer] Load error:', err);
          setError(
            'Gagal merender dokumen PDF. Anda tetap dapat membukanya di tab baru atau mengunduhnya.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadPdf();

    return () => {
      cancelled = true;
      try {
        if (loadedDoc && typeof loadedDoc.destroy === 'function') {
          void loadedDoc.destroy();
        } else if (activeTask && typeof activeTask.destroy === 'function') {
          void activeTask.destroy();
        }
      } catch {
        // Ignore cleanup errors on unmount
      }
    };
  }, [fileUrl, reloadNonce]);

  const handleZoomOut = useCallback(() => {
    setZoomPercent((z) => Math.max(60, z - 15));
  }, []);

  const handleZoomIn = useCallback(() => {
    setZoomPercent((z) => Math.min(190, z + 15));
  }, []);

  const handleResetAuto = useCallback(() => {
    setZoomPercent(100);
  }, []);

  const zoomMultiplier = zoomPercent / 100;
  const pageNumbers = Array.from({ length: numPages }, (_, i) => i + 1);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[6px] border border-[#E5E7EB] bg-white shadow-[0_6px_20px_rgba(0,0,0,0.08)]">
      {/* Crisp 3px Red Top Accent Bar (matching CsvViewer green accent) */}
      <div className="h-[3px] w-full shrink-0 bg-[#DC2626]" />

      {/* Clean White-Red Custom PDF Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] bg-white px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-[4px] bg-[#FEF2F2] text-[#DC2626]">
            <FileText className="h-3.5 w-3.5" />
          </span>
          <span className="font-mono text-[11px] font-medium text-[#1F2328]">
            {loading
              ? 'Memuat PDF...'
              : numPages > 0
                ? `${numPages} Halaman`
                : 'Dokumen PDF'}
          </span>
          <span className="hidden rounded-[4px] border border-[#FECACA] bg-[#FEF2F2] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#B91C1C] sm:inline-block">
            {zoomPercent === 100 ? 'Auto 100%' : `${zoomPercent}%`}
          </span>
        </div>

        {/* Custom Zoom Controls */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={loading || !pdfDoc || zoomPercent <= 60}
            title="Perkecil"
            aria-label="Perkecil zoom PDF"
            className="inline-flex h-7 w-7 items-center justify-center rounded-[5px] border border-[#E5E7EB] bg-white text-[#1F2328] transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#DC2626] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={handleResetAuto}
            disabled={loading || !pdfDoc}
            title="Sesuaikan lebar otomatis 100%"
            className={cn(
              'inline-flex h-7 items-center gap-1 rounded-[5px] border px-2.5 font-mono text-[11px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40',
              zoomPercent === 100
                ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                : 'border-[#E5E7EB] bg-white text-[#1F2328] hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#DC2626]'
            )}
          >
            <Maximize2 className="h-3 w-3" />
            <span>Auto 100%</span>
          </button>

          <button
            type="button"
            onClick={handleZoomIn}
            disabled={loading || !pdfDoc || zoomPercent >= 190}
            title="Perbesar"
            aria-label="Perbesar zoom PDF"
            className="inline-flex h-7 w-7 items-center justify-center rounded-[5px] border border-[#E5E7EB] bg-white text-[#1F2328] transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#DC2626] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Clean White-Neutral Paper Stage */}
      <div
        ref={stageRef}
        className="scrollbar-light relative flex-1 overflow-auto bg-[#F8FAFC] px-3 py-5 sm:px-7 sm:py-6"
      >
        {loading && (
          <div className="flex h-full min-h-[260px] flex-col items-center justify-center gap-2.5 text-[#656D76]">
            <Loader2 className="h-5 w-5 animate-spin text-[#DC2626]" />
            <span className="font-mono text-xs">Menyiapkan tampilan PDF...</span>
          </div>
        )}

        {!loading && error && (
          <div className="mx-auto flex max-w-md flex-col items-center justify-center rounded-[8px] border border-[#FECACA] bg-white px-6 py-8 text-center shadow-sm">
            <AlertCircle className="h-6 w-6 text-[#DC2626]" />
            <p className="mt-2.5 text-sm font-semibold text-[#1F2328]">
              Preview PDF tidak dapat dimuat
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#656D76]">{error}</p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {fileUrl && (
                <>
                  <button
                    type="button"
                    onClick={() => setReloadNonce((n) => n + 1)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#D0D7DE] bg-white px-3 text-xs font-medium text-[#1F2328] hover:bg-[#F3F4F6]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Coba Lagi
                  </button>
                  <a
                    href={fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#D0D7DE] bg-white px-3 text-xs font-medium text-[#1F2328] hover:bg-[#F3F4F6]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Buka Tab Baru
                  </a>
                  <a
                    href={fileUrl}
                    download={downloadFilename}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[#DC2626] px-3 text-xs font-medium text-white hover:bg-[#B91C1C]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Unduh .PDF
                  </a>
                </>
              )}
            </div>
          </div>
        )}

        {!loading && !error && pdfDoc && (
          <div className="mx-auto flex flex-col items-center gap-5">
            {pageNumbers.map((pageNumber) => (
              <PdfPageCanvas
                key={pageNumber}
                pdfDoc={pdfDoc}
                pageNumber={pageNumber}
                totalPages={numPages}
                targetWidth={stageWidth}
                zoomMultiplier={zoomMultiplier}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
