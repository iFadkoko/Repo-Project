'use client';

import { useCallback, useRef, useState } from 'react';
import {
  Box,
  Check,
  Copy,
  FileCode2,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { formatBytes, isImageUrl, isStlUrl, type MediaAsset } from './types';

interface MediaLibraryProps {
  assets: MediaAsset[];
  onRefresh: () => Promise<void>;
  onNotify: (message: string, type?: 'success' | 'error') => void;
  onSelectUrl?: (url: string) => void;
}

const UPLOAD_CATEGORIES = [
  { value: 'general', label: 'General' },
  { value: 'cad', label: 'CAD Drawings' },
  { value: 'webdev', label: 'WebDev UI' },
  { value: 'admin-docs', label: 'Admin Docs' },
  { value: 'gallery', label: '3D Gallery' },
] as const;

export function MediaLibrary({
  assets,
  onRefresh,
  onNotify,
  onSelectUrl,
}: MediaLibraryProps) {
  const [category, setCategory] = useState<string>('general');
  const [filterSource, setFilterSource] = useState<'all' | 'models' | 'uploads' | 'samples'>('all');
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUploadFiles = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0) return;
      setUploading(true);
      let okCount = 0;
      let stlCount = 0;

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
            if (data.isModel) stlCount += 1;
          }
        }

        if (okCount > 0) {
          const destText =
            stlCount === okCount
              ? 'public/models/'
              : stlCount > 0
              ? `public/models/ & public/uploads/${category}/`
              : `public/uploads/${category}/`;
          onNotify(`${okCount} file berhasil diunggah ke ${destText}`, 'success');
          await onRefresh();
        }
      } catch {
        onNotify('Terjadi kesalahan jaringan saat mengunggah file.', 'error');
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
      onNotify('Gagal menyalin ke clipboard.', 'error');
    }
  };

  const sourceCounts = assets.reduce(
    (acc, a) => {
      acc.all += 1;
      acc[a.source] += 1;
      return acc;
    },
    { all: 0, models: 0, uploads: 0, samples: 0 }
  );

  const filteredAssets = assets.filter((a) =>
    filterSource === 'all' ? true : a.source === filterSource
  );

  return (
    <div className="space-y-5">
      {/* Upload Dropzone */}
      <div className="rounded-[8px] border border-[#21262D] bg-[#14171D] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#F0F2F5]">Upload Media & Model 3D (.STL)</h2>
            <p className="mt-0.5 text-xs text-[#8B949E]">
              Model <code className="rounded-[4px] bg-[#161B22] px-1 py-0.5 font-mono text-[11px] text-[#79C0FF]">.stl</code> otomatis masuk ke{' '}
              <code className="font-mono text-[11px] text-[#F0F2F5]">public/models/</code> (maks. 50 MB). Media lain ke{' '}
              <code className="font-mono text-[11px] text-[#F0F2F5]">public/uploads/&lt;kategori&gt;/</code>.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-[#8B949E]" htmlFor="upload-category">
              Folder Media:
            </label>
            <select
              id="upload-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-[6px] border border-[#30363D] bg-[#161B22] px-2.5 py-1.5 text-xs text-[#F0F2F5] focus:border-[#2F81F7] focus:outline-none"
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
          className={`flex cursor-pointer flex-col items-center justify-center rounded-[8px] border border-dashed px-6 py-9 text-center transition ${
            isDragging
              ? 'border-[#2F81F7] bg-[#2F81F7]/10'
              : 'border-[#30363D] bg-[#0D1117] hover:border-[#8B949E]/50 hover:bg-[#161B22]/60'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".png,.jpg,.jpeg,.webp,.svg,.gif,.stl,.pdf,.step,.stp,.dwg,.dxf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.vsdx"
            onChange={(e) => void handleUploadFiles(e.target.files)}
            className="hidden"
          />
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-[6px] border border-[#30363D] bg-[#161B22] text-[#2F81F7]">
            {uploading ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
          </div>
          <p className="text-sm font-medium text-[#F0F2F5]">
            {uploading
              ? 'Mengunggah file...'
              : 'Seret & lepas file di sini, atau klik untuk memilih'}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#8B949E]">
            3D STL (≤50 MB) · PNG, JPG, WEBP, SVG, GIF, PDF, STEP, DWG, DXF, Office Docs (≤10 MB)
          </p>
        </div>
      </div>

      {/* Asset Browser */}
      <div className="rounded-[8px] border border-[#21262D] bg-[#14171D] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FolderOpen className="h-4 w-4 text-[#8B949E]" />
            <h3 className="text-sm font-semibold text-[#F0F2F5]">
              Pustaka Aset
            </h3>
            <span className="rounded-[4px] border border-[#21262D] bg-[#161B22] px-1.5 py-0.5 font-mono text-[11px] text-[#8B949E]">
              {filteredAssets.length}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `Semua (${sourceCounts.all})` },
                { id: 'models', label: `3D Models (${sourceCounts.models})` },
                { id: 'uploads', label: `Uploads (${sourceCounts.uploads})` },
                { id: 'samples', label: `Samples (${sourceCounts.samples})` },
              ] as const
            ).map((src) => (
              <button
                key={src.id}
                type="button"
                onClick={() => setFilterSource(src.id)}
                className={`rounded-[6px] border px-2.5 py-1 text-xs font-medium transition ${
                  filterSource === src.id
                    ? 'border-[#2F81F7]/50 bg-[#2F81F7]/15 text-[#F0F2F5]'
                    : 'border-[#21262D] bg-[#161B22] text-[#8B949E] hover:border-[#30363D] hover:text-[#F0F2F5]'
                }`}
              >
                {src.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => void onRefresh()}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#161B22] px-2.5 py-1 text-xs text-[#F0F2F5] transition hover:border-[#8B949E]/40"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#8B949E]" />
              Refresh
            </button>
          </div>
        </div>

        {filteredAssets.length === 0 ? (
          <div className="rounded-[8px] border border-[#21262D] bg-[#0D1117] py-12 text-center">
            <ImageIcon className="mx-auto mb-2 h-7 w-7 text-[#6E7681]" />
            <p className="text-xs text-[#8B949E]">Belum ada aset di kategori ini.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredAssets.map((asset) => {
              const isImg = isImageUrl(asset.url);
              const isStl = isStlUrl(asset.url);
              const isCopied = copiedUrl === asset.url;
              return (
                <div
                  key={asset.url}
                  className="group overflow-hidden rounded-[8px] border border-[#21262D] bg-[#0D1117] transition hover:border-[#30363D]"
                >
                  <div className="relative flex h-36 items-center justify-center overflow-hidden border-b border-[#21262D] bg-[#161B22]/60">
                    {isImg ? (
                      <img
                        src={asset.url}
                        alt={asset.name}
                        className="h-full w-full object-contain p-2"
                      />
                    ) : isStl ? (
                      <div className="flex flex-col items-center gap-2 text-[#79C0FF]">
                        <Box className="h-9 w-9" />
                        <span className="rounded-[4px] border border-[#2F81F7]/30 bg-[#2F81F7]/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase">
                          3D STL
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-[#8B949E]">
                        {/\.pdf$/i.test(asset.name) ? (
                          <FileText className="h-9 w-9 text-[#F85149]" />
                        ) : (
                          <FileCode2 className="h-9 w-9 text-[#8B949E]" />
                        )}
                        <span className="rounded-[4px] border border-[#30363D] bg-[#161B22] px-2 py-0.5 font-mono text-[10px] uppercase">
                          {asset.name.split('.').pop()}
                        </span>
                      </div>
                    )}
                    <span
                      className={`absolute left-2 top-2 rounded-[4px] border px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase ${
                        asset.source === 'models'
                          ? 'border-[#2F81F7]/35 bg-[#2F81F7]/15 text-[#79C0FF]'
                          : asset.source === 'uploads'
                          ? 'border-[#238636]/35 bg-[#238636]/15 text-[#3FB950]'
                          : 'border-[#30363D] bg-[#161B22] text-[#8B949E]'
                      }`}
                    >
                      {asset.source}
                    </span>
                  </div>

                  <div className="space-y-2.5 p-3">
                    <div>
                      <p className="truncate text-xs font-medium text-[#F0F2F5]" title={asset.name}>
                        {asset.name}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-[10px] text-[#6E7681]" title={asset.url}>
                        {asset.folder} · {formatBytes(asset.size)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleCopy(asset.url)}
                        className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-[6px] border px-2 py-1.5 text-xs font-medium transition ${
                          isCopied
                            ? 'border-[#238636]/40 bg-[#238636]/15 text-[#3FB950]'
                            : 'border-[#30363D] bg-[#161B22] text-[#F0F2F5] hover:border-[#8B949E]/40'
                        }`}
                      >
                        {isCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5 text-[#8B949E]" />}
                        {isCopied ? 'Disalin' : 'Copy URL'}
                      </button>
                      {onSelectUrl && (
                        <button
                          type="button"
                          onClick={() => onSelectUrl(asset.url)}
                          className="rounded-[6px] bg-[#2F81F7] px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#388BFD]"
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
    </div>
  );
}
