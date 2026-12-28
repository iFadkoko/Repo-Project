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
      <div className="relative overflow-hidden rounded-[8px] border border-[rgba(23,23,23,0.08)] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
        <canvas ref={canvasRef} className="block bg-[#FFFFFF]" />
        {rendering && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-white/60">
            <Loader2 className="h-4 w-4 animate-spin text-[#DC2626]" strokeWidth={1.5} />
          </div>
        )}
      </div>
      <span className="mt-2 font-mono text-[12px] leading-4 text-[#737373] tabular-nums">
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
      const padding = el.clientWidth < 640 ? 32 : 64;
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
    <div className="flex h-full flex-col overflow-hidden rounded-[12px] border border-[rgba(23,23,23,0.08)] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
      {/* Crisp 3px red top accent bar */}
      <div className="h-[3px] w-full shrink-0 bg-[#DC2626]" />

      {/* White-red custom PDF toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(23,23,23,0.08)] bg-[#FFFFFF] px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-[rgba(220,38,38,0.08)] text-[#DC2626]">
            <FileText className="h-4 w-4" strokeWidth={1.5} />
          </span>
          <span className="font-mono text-[12px] font-medium leading-4 text-[#171717] tabular-nums">
            {loading
              ? 'Memuat PDF...'
              : numPages > 0
                ? `${numPages} halaman`
                : 'Dokumen PDF'}
          </span>
          <span className="hidden rounded-[4px] border border-[rgba(220,38,38,0.22)] bg-[rgba(220,38,38,0.08)] px-2 py-0.5 font-mono text-[12px] font-medium leading-4 text-[#B91C1C] tabular-nums sm:inline-block">
            {zoomPercent === 100 ? 'Auto 100%' : `${zoomPercent}%`}
          </span>
        </div>

        {/* Custom zoom controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={loading || !pdfDoc || zoomPercent <= 60}
            title="Perkecil"
            aria-label="Perkecil zoom PDF"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[rgba(23,23,23,0.14)] bg-[#FFFFFF] text-[#171717] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(220,38,38,0.28)] hover:bg-[rgba(220,38,38,0.08)] hover:text-[#DC2626] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ZoomOut className="h-4 w-4" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={handleResetAuto}
            disabled={loading || !pdfDoc}
            title="Sesuaikan lebar otomatis 100%"
            className={cn(
              'inline-flex h-8 items-center gap-2 rounded-[8px] border px-3 font-mono text-[12px] font-medium tabular-nums transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] disabled:cursor-not-allowed disabled:opacity-40',
              zoomPercent === 100
                ? 'border-[rgba(220,38,38,0.28)] bg-[rgba(220,38,38,0.08)] text-[#B91C1C]'
                : 'border-[rgba(23,23,23,0.14)] bg-[#FFFFFF] text-[#171717] hover:border-[rgba(220,38,38,0.28)] hover:bg-[rgba(220,38,38,0.08)] hover:text-[#DC2626]'
            )}
          >
            <Maximize2 className="h-4 w-4" strokeWidth={1.5} />
            <span>Auto 100%</span>
          </button>

          <button
            type="button"
            onClick={handleZoomIn}
            disabled={loading || !pdfDoc || zoomPercent >= 190}
            title="Perbesar"
            aria-label="Perbesar zoom PDF"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[rgba(23,23,23,0.14)] bg-[#FFFFFF] text-[#171717] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(220,38,38,0.28)] hover:bg-[rgba(220,38,38,0.08)] hover:text-[#DC2626] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ZoomIn className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Light Graphite paper stage */}
      <div
        ref={stageRef}
        className="scrollbar-light relative flex-1 overflow-auto bg-[#FAFAFA] px-4 py-6 sm:px-8"
      >
        {loading && (
          <div className="flex h-full min-h-[260px] flex-col items-center justify-center gap-3 text-[#525252]">
            <Loader2 className="h-4 w-4 animate-spin text-[#DC2626]" strokeWidth={1.5} />
            <span className="font-mono text-[12px] leading-4">Menyiapkan tampilan PDF...</span>
          </div>
        )}

        {!loading && error && (
          <div className="mx-auto flex max-w-md flex-col items-center justify-center rounded-[12px] border border-[rgba(220,38,38,0.22)] bg-[#FFFFFF] px-6 py-8 text-center shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
            <AlertCircle className="h-5 w-5 text-[#DC2626]" strokeWidth={1.5} />
            <p className="mt-3 text-[14px] font-semibold leading-5 text-[#171717]">
              Preview PDF tidak dapat dimuat
            </p>
            <p className="mt-1 text-[13px] leading-5 text-[#525252]">{error}</p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {fileUrl && (
                <>
                  <button
                    type="button"
                    onClick={() => setReloadNonce((n) => n + 1)}
                    className="inline-flex h-8 items-center gap-2 rounded-[8px] border border-[rgba(23,23,23,0.14)] bg-[#FFFFFF] px-3 text-[13px] font-medium text-[#171717] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#F4F4F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                  >
                    <RefreshCw className="h-4 w-4" strokeWidth={1.5} />
                    Coba lagi
                  </button>
                  <a
                    href={fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center gap-2 rounded-[8px] border border-[rgba(23,23,23,0.14)] bg-[#FFFFFF] px-3 text-[13px] font-medium text-[#171717] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#F4F4F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                  >
                    <ExternalLink className="h-4 w-4" strokeWidth={1.5} />
                    Buka tab baru
                  </a>
                  <a
                    href={fileUrl}
                    download={downloadFilename}
                    className="inline-flex h-8 items-center gap-2 rounded-[8px] bg-[#DC2626] px-3 text-[13px] font-medium text-white transition-opacity duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-1"
                  >
                    <Download className="h-4 w-4" strokeWidth={1.5} />
                    Unduh PDF
                  </a>
                </>
              )}
            </div>
          </div>
        )}

        {!loading && !error && pdfDoc && (
          <div className="mx-auto flex flex-col items-center gap-6">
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
