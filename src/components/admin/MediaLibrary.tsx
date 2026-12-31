'use client';

import { useCallback, useRef, useState } from 'react';
import {
  AlertTriangle,
  Box,
  Check,
  Copy,
  FileCode2,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  formatBytes,
  isCsvUrl,
  isImageUrl,
  isModelUrl,
  isPdfUrl,
  type MediaAsset,
} from './types';

interface MediaLibraryProps {
  assets: MediaAsset[];
  onRefresh: () => Promise<void>;
  onDataChanged?: () => Promise<void>;
  onNotify: (message: string, type?: 'success' | 'error') => void;
  onSelectUrl?: (url: string) => void;
}

const UPLOAD_CATEGORIES = [
  { value: 'general', label: 'General' },
  { value: 'cad', label: '3D Design' },
  { value: 'webdev', label: 'Web & App Dev' },
  { value: 'admin-docs', label: 'Dokumen (PDF / CSV)' },
] as const;

type SourceFilter = 'all' | 'models' | 'docs' | 'uploads' | 'samples';

const SOURCE_LABELS: Record<MediaAsset['source'], string> = {
  models: 'Models',
  docs: 'Docs',
  uploads: 'Uploads',
  samples: 'Samples',
};

export function MediaLibrary({
  assets,
  onRefresh,
  onDataChanged,
  onNotify,
  onSelectUrl,
}: MediaLibraryProps) {
  const [category, setCategory] = useState<string>('general');
  const [filterSource, setFilterSource] = useState<SourceFilter>('all');
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaAsset | null>(null);
  const [deletingAsset, setDeletingAsset] = useState(false);
  const [confirmPrune, setConfirmPrune] = useState(false);
  const [pruning, setPruning] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUploadFiles = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0) return;
      setUploading(true);
      let okCount = 0;
      let modelCount = 0;
      let docCount = 0;

      try {
        for (const file of Array.from(files)) {
          const formData = new FormData();
          formData.append('file', file);
          formData.append('category', category);

          const res = await fetch('/api/upload', {
            method: 'POST',
            body: formData,
          });
          const data = await res.json();
          if (!res.ok) {
            onNotify(data.error || `Gagal unggah ${file.name}`, 'error');
          } else {
            okCount += 1;
            if (data.isModel) modelCount += 1;
            if (data.isDoc) docCount += 1;
          }
        }

        if (okCount > 0) {
          const targets: string[] = [];
          if (modelCount > 0) targets.push('public/models/');
          if (docCount > 0) targets.push('public/docs/');
          if (okCount > modelCount + docCount) targets.push(`public/uploads/${category}/`);
          onNotify(`${okCount} file berhasil diunggah ke ${targets.join(' & ')}`, 'success');
          await onRefresh();
        }
      } catch {
        onNotify('Kesalahan jaringan saat mengunggah file', 'error');
      } finally {
        setUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    },
    [category, onNotify, onRefresh]
  );

  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      onNotify(`Path disalin: ${url}`, 'success');
      setTimeout(() => setCopiedUrl((prev) => (prev === url ? null : prev)), 2000);
    } catch {
      onNotify('Gagal menyalin ke clipboard', 'error');
    }
  };

  const handleConfirmDeleteAsset = async () => {
    if (!deleteTarget) return;
    setDeletingAsset(true);
    try {
      const res = await fetch('/api/upload', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: deleteTarget.url,
          detachFromProjects: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onNotify(data?.error || 'Gagal menghapus file', 'error');
        return;
      }
      const detachedCount = Array.isArray(data?.detachedProjectIds)
        ? data.detachedProjectIds.length
        : 0;
      onNotify(
        detachedCount > 0
          ? `File "${deleteTarget.name}" dihapus dari public/ dan dilepas dari ${detachedCount} proyek`
          : `File "${deleteTarget.name}" dihapus permanen dari public/`,
        'success'
      );
      setDeleteTarget(null);
      if (detachedCount > 0 && onDataChanged) {
        await onDataChanged();
      } else {
        await onRefresh();
      }
    } catch {
      onNotify('Kesalahan jaringan saat menghapus file', 'error');
    } finally {
      setDeletingAsset(false);
    }
  };

  const handleConfirmPruneOrphans = async () => {
    setPruning(true);
    try {
      const res = await fetch('/api/upload', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'prune-orphans' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onNotify(data?.error || 'Gagal membersihkan file yatim', 'error');
        return;
      }
      const count = Number(data?.deletedCount ?? 0);
      const freed = Number(data?.freedBytes ?? 0);
      onNotify(
        count > 0
          ? `${count} file yatim dihapus (${formatBytes(freed)} ruang dibebaskan)`
          : 'Tidak ada file yatim untuk dihapus',
        'success'
      );
      setConfirmPrune(false);
      await onRefresh();
    } catch {
      onNotify('Kesalahan jaringan saat membersihkan file yatim', 'error');
    } finally {
      setPruning(false);
    }
  };

  const orphanAssets = assets.filter(
    (a) => a.source !== 'samples' && (a.usedBy?.length ?? 0) === 0
  );
  const orphanBytes = orphanAssets.reduce((sum, a) => sum + a.size, 0);

  const sourceCounts = assets.reduce(
    (acc, a) => {
      acc.all += 1;
      if (a.source in acc) {
        acc[a.source] += 1;
      }
      return acc;
    },
    { all: 0, models: 0, docs: 0, uploads: 0, samples: 0 }
  );

  const filteredAssets = assets.filter((a) =>
    filterSource === 'all' ? true : a.source === filterSource
  );

  return (
    <div className="space-y-6">
      {/* Upload Dropzone */}
      <div className="rounded-[12px] border border-[#EDEDED]/[0.08] bg-[#19191B] p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-medium text-[#EDEDED]">
              Upload media, dokumen (PDF/CSV) &amp; model 3D (.glb / .stl)
            </h2>
            <p className="mt-1 text-[13px] text-[#A1A1A6]">
              Model{' '}
              <code className="rounded-[4px] border border-[#EDEDED]/[0.08] bg-[#232325] px-1.5 py-0.5 font-mono text-[12px] text-[#EDEDED]">
                .glb / .stl
              </code>{' '}
              ke <code className="font-mono text-[12px] text-[#EDEDED]">public/models/</code> (maks 50 MB), dokumen{' '}
              <code className="rounded-[4px] border border-[#EDEDED]/[0.08] bg-[#232325] px-1.5 py-0.5 font-mono text-[12px] text-[#EDEDED]">
                .pdf / .csv
              </code>{' '}
              ke <code className="font-mono text-[12px] text-[#EDEDED]">public/docs/</code> (maks 20 MB)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-[13px] font-normal text-[#A1A1A6]" htmlFor="upload-category">
              Folder media
            </label>
            <select
              id="upload-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#232325] px-3 py-2 text-[13px] text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#EDEDED]/[0.16] focus-visible:border-[#C9BFFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
            >
              {UPLOAD_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            void handleUploadFiles(e.dataTransfer.files);
          }}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-[8px] border border-dashed px-6 py-10 text-center transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF] ${
            isDragging
              ? 'border-[#C9BFFF] bg-[#232325]'
              : 'border-[#EDEDED]/[0.16] bg-[#141415] hover:border-[#EDEDED]/[0.24] hover:bg-[#19191B]'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".png,.jpg,.jpeg,.webp,.svg,.gif,.stl,.glb,.gltf,.pdf,.csv,.step,.stp,.dwg,.dxf"
            onChange={(e) => void handleUploadFiles(e.target.files)}
            className="hidden"
          />
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#232325] text-[#A1A1A6]">
            {uploading ? (
              <RefreshCw className="h-4 w-4 animate-spin" strokeWidth={1.5} />
            ) : (
              <Upload className="h-4 w-4" strokeWidth={1.5} />
            )}
          </div>
          <p className="text-sm font-medium text-[#EDEDED]">
            {uploading ? 'Mengunggah file' : 'Seret file ke sini atau klik untuk memilih'}
          </p>
          <p className="mt-1 font-mono text-[12px] text-[#85858B]">
            3D GLB/STL (≤50 MB) · PDF/CSV (≤20 MB) · PNG, JPG, WEBP, SVG, GIF (≤10 MB)
          </p>
        </div>
      </div>

      {/* Asset Browser */}
      <div className="rounded-[12px] border border-[#EDEDED]/[0.08] bg-[#19191B] p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <FolderOpen className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
            <h3 className="text-sm font-medium text-[#EDEDED]">Pustaka aset</h3>
            <span className="rounded-[4px] border border-[#EDEDED]/[0.08] bg-[#232325] px-2 py-0.5 font-mono text-[12px] tabular-nums text-[#A1A1A6]">
              {filteredAssets.length}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: 'Semua', count: sourceCounts.all },
                { id: 'models', label: '3D Models', count: sourceCounts.models },
                { id: 'docs', label: 'Docs', count: sourceCounts.docs },
                { id: 'uploads', label: 'Uploads', count: sourceCounts.uploads },
                { id: 'samples', label: 'Samples', count: sourceCounts.samples },
              ] as const
            ).map((src) => (
              <button
                key={src.id}
                type="button"
                onClick={() => setFilterSource(src.id)}
                className={`inline-flex items-center gap-2 rounded-[8px] border px-3 py-1.5 text-[13px] font-medium transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF] ${
                  filterSource === src.id
                    ? 'border-[#C9BFFF] bg-[#232325] text-[#EDEDED]'
                    : 'border-[#EDEDED]/[0.08] bg-[#141415] text-[#A1A1A6] hover:border-[#EDEDED]/[0.16] hover:text-[#EDEDED]'
                }`}
              >
                <span>{src.label}</span>
                <span className="font-mono text-[12px] tabular-nums text-[#85858B]">
                  {src.count}
                </span>
              </button>
            ))}
            {orphanAssets.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmPrune(true)}
                className="inline-flex items-center gap-2 rounded-[8px] border border-[#E5484D]/30 bg-[#E5484D]/10 px-3 py-1.5 text-[13px] font-medium text-[#E5484D] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#E5484D]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                Bersihkan File Yatim ({orphanAssets.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => void onRefresh()}
              className="inline-flex items-center gap-2 rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#232325] px-3 py-1.5 text-[13px] font-medium text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#EDEDED]/[0.16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
            >
              <RefreshCw className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
              Refresh
            </button>
          </div>
        </div>

        {filteredAssets.length === 0 ? (
          <div className="rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#141415] py-12 text-center">
            <ImageIcon className="mx-auto mb-2 h-4 w-4 text-[#85858B]" strokeWidth={1.5} />
            <p className="text-[13px] text-[#85858B]">Belum ada aset di kategori ini</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredAssets.map((asset) => {
              const isImg = isImageUrl(asset.url);
              const isModel = isModelUrl(asset.url);
              const isPdf = isPdfUrl(asset.url);
              const isCsv = isCsvUrl(asset.url);
              const isCopied = copiedUrl === asset.url;
              const extLabel = asset.name.split('.').pop()?.toUpperCase() ?? 'FILE';

              return (
                <div
                  key={asset.url}
                  className="overflow-hidden rounded-[12px] border border-[#EDEDED]/[0.08] bg-[#141415] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#EDEDED]/[0.16]"
                >
                  <div className="relative flex h-36 items-center justify-center overflow-hidden border-b border-[#EDEDED]/[0.08] bg-[#0F0F10]">
                    {isImg ? (
                      <img
                        src={asset.url}
                        alt={asset.name}
                        className="h-full w-full object-contain p-2"
                      />
                    ) : isModel ? (
                      <div className="flex flex-col items-center gap-2">
                        <Box className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
                        <span className="rounded-[4px] border border-[#EDEDED]/[0.08] bg-[#232325] px-2 py-0.5 font-mono text-[12px] text-[#A1A1A6]">
                          3D {extLabel}
                        </span>
                      </div>
                    ) : isPdf ? (
                      <div className="flex flex-col items-center gap-2">
                        <FileText className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
                        <span className="rounded-[4px] border border-[#E5484D]/30 bg-[#E5484D]/10 px-2 py-0.5 font-mono text-[12px] text-[#E5484D]">
                          PDF
                        </span>
                      </div>
                    ) : isCsv ? (
                      <div className="flex flex-col items-center gap-2">
                        <FileSpreadsheet className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
                        <span className="rounded-[4px] border border-[#4CC38A]/30 bg-[#4CC38A]/10 px-2 py-0.5 font-mono text-[12px] text-[#4CC38A]">
                          CSV
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-2">
                        <FileCode2 className="h-4 w-4 text-[#85858B]" strokeWidth={1.5} />
                        <span className="rounded-[4px] border border-[#EDEDED]/[0.08] bg-[#232325] px-2 py-0.5 font-mono text-[12px] text-[#A1A1A6]">
                          {extLabel}
                        </span>
                      </div>
                    )}
                    <span className="absolute left-2 top-2 rounded-[4px] border border-[#EDEDED]/[0.08] bg-[#19191B] px-2 py-0.5 font-mono text-[12px] text-[#A1A1A6]">
                      {SOURCE_LABELS[asset.source]}
                    </span>
                    {asset.source !== 'samples' && (
                      <span
                        className={`absolute right-2 top-2 rounded-[4px] border px-2 py-0.5 font-mono text-[12px] ${
                          (asset.usedBy?.length ?? 0) > 0
                            ? 'border-[#4CC38A]/30 bg-[#19191B] text-[#4CC38A]'
                            : 'border-[#D29922]/30 bg-[#19191B] text-[#D29922]'
                        }`}
                      >
                        {(asset.usedBy?.length ?? 0) > 0
                          ? `Dipakai (${asset.usedBy?.length})`
                          : 'Yatim'}
                      </span>
                    )}
                  </div>

                  <div className="space-y-3 p-4">
                    <div>
                      <p
                        className="truncate text-[13px] font-medium text-[#EDEDED]"
                        title={asset.name}
                      >
                        {asset.name}
                      </p>
                      <p
                        className="mt-1 truncate font-mono text-[12px] tabular-nums text-[#85858B]"
                        title={asset.url}
                      >
                        {asset.folder} · {formatBytes(asset.size)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleCopy(asset.url)}
                        className={`inline-flex flex-1 items-center justify-center gap-2 rounded-[8px] border px-3 py-1.5 text-[13px] font-medium transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF] ${
                          isCopied
                            ? 'border-[#4CC38A]/30 bg-[#4CC38A]/10 text-[#4CC38A]'
                            : 'border-[#EDEDED]/[0.08] bg-[#232325] text-[#EDEDED] hover:border-[#EDEDED]/[0.16]'
                        }`}
                      >
                        {isCopied ? (
                          <Check className="h-4 w-4" strokeWidth={1.5} />
                        ) : (
                          <Copy className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
                        )}
                        {isCopied ? 'Disalin' : 'Copy URL'}
                      </button>
                      {asset.source !== 'samples' && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(asset)}
                          aria-label={`Hapus ${asset.name}`}
                          title="Hapus file dari public/"
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-[#E5484D]/30 bg-[#E5484D]/10 text-[#E5484D] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#E5484D]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                        </button>
                      )}
                      {onSelectUrl && (
                        <button
                          type="button"
                          onClick={() => onSelectUrl(asset.url)}
                          className="rounded-[8px] bg-[#EDEDED] px-3 py-1.5 text-[13px] font-medium text-[#141415] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#DCDCE0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
                        >
                          Pilih
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Confirm Single File Delete Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md rounded-[16px] border border-[#EDEDED]/[0.16] bg-[#19191B] p-6">
            <div className="mb-3 flex items-center gap-2 text-[#E5484D]">
              <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              <h3 className="text-[15px] font-medium text-[#EDEDED]">Hapus file permanen?</h3>
            </div>
            <p className="text-[13px] leading-relaxed text-[#A1A1A6]">
              File <span className="font-mono text-[#EDEDED]">{deleteTarget.url}</span> (
              {formatBytes(deleteTarget.size)}) akan dihapus permanen dari disk{' '}
              <code className="font-mono text-[#EDEDED]">public/</code>.
            </p>
            {(deleteTarget.usedBy?.length ?? 0) > 0 && (
              <div className="mt-3 rounded-[8px] border border-[#D29922]/30 bg-[#D29922]/10 p-3 text-[12px] text-[#EDEDED]">
                <p className="font-medium text-[#D29922]">
                  File ini sedang dipakai oleh {deleteTarget.usedBy?.length} proyek:
                </p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[#A1A1A6]">
                  {deleteTarget.usedBy?.map((ref) => (
                    <li key={ref.id}>{ref.title}</li>
                  ))}
                </ul>
                <p className="mt-2 text-[#A1A1A6]">
                  Referensi URL akan otomatis dilepas dari proyek tersebut.
                </p>
              </div>
            )}
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#232325] px-4 py-2 text-[13px] font-medium text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#EDEDED]/[0.16]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deletingAsset}
                onClick={() => void handleConfirmDeleteAsset()}
                className="rounded-[8px] bg-[#E5484D] px-4 py-2 text-[13px] font-medium text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#E5484D]/90 disabled:opacity-50"
              >
                {deletingAsset ? 'Menghapus' : 'Ya, Hapus File'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Prune Orphans Modal */}
      {confirmPrune && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md rounded-[16px] border border-[#EDEDED]/[0.16] bg-[#19191B] p-6">
            <div className="mb-3 flex items-center gap-2 text-[#E5484D]">
              <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              <h3 className="text-[15px] font-medium text-[#EDEDED]">
                Bersihkan {orphanAssets.length} file yatim?
              </h3>
            </div>
            <p className="text-[13px] leading-relaxed text-[#A1A1A6]">
              Semua file di <code className="font-mono text-[#EDEDED]">public/uploads</code>,{' '}
              <code className="font-mono text-[#EDEDED]">public/docs</code>, dan{' '}
              <code className="font-mono text-[#EDEDED]">public/models</code> yang tidak dipakai
              proyek mana pun ({formatBytes(orphanBytes)}) akan dihapus permanen.
            </p>
            <ul className="mt-3 max-h-40 space-y-1 overflow-y-auto rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#141415] p-3 font-mono text-[12px] text-[#A1A1A6]">
              {orphanAssets.map((a) => (
                <li key={a.url} className="truncate">
                  {a.url} ({formatBytes(a.size)})
                </li>
              ))}
            </ul>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmPrune(false)}
                className="rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#232325] px-4 py-2 text-[13px] font-medium text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#EDEDED]/[0.16]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={pruning}
                onClick={() => void handleConfirmPruneOrphans()}
                className="rounded-[8px] bg-[#E5484D] px-4 py-2 text-[13px] font-medium text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#E5484D]/90 disabled:opacity-50"
              >
                {pruning ? 'Membersihkan' : 'Ya, Bersihkan Semua'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
