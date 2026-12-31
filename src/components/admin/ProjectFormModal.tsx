'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Box,
  FileCode,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  Plus,
  Save,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { slugify } from '@/lib/utils';
import type {
  CadMeta,
  ProjectCredit,
  ProjectItem,
  ProjectStatus,
  WebMeta,
} from '@/types/portfolio';
import {
  CATEGORY_LABELS,
  formatBytes,
  isCsvUrl,
  isDocUrl,
  isImageUrl,
  isModelUrl,
  type AdminCategory,
  type DocAppType,
  type DocOfficeMeta,
  type ExtendedCadMeta,
  type MediaAsset,
} from './types';

interface ProjectFormModalProps {
  open: boolean;
  editingProject: ProjectItem | null;
  defaultCategory?: AdminCategory;
  assets: MediaAsset[];
  onClose: () => void;
  onSaved: (project: ProjectItem, isNew: boolean) => void;
  onAssetUploaded: () => Promise<void>;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

type ModalSection = 'base' | 'media' | 'meta';

const DEFAULT_CAD_META: ExtendedCadMeta = {
  software: 'SolidCraft / SolidWorks',
  drawingNumber: 'DWG-NEW-001',
  scale: '1:2',
  material: 'Aluminum 6061-T6',
  tolerance: 'ISO 2768-mK',
  revision: 'A',
  projection: 'Third Angle',
  softwareTheme: 'autocad',
  glbUrl: '',
  stlUrl: '',
  modelSize: '',
  triangleCount: undefined,
  bodyCount: undefined,
  dimensions: [
    { label: 'Length', value: '120', unit: 'mm' },
    { label: 'Width', value: '80', unit: 'mm' },
  ],
  bomRows: [
    {
      itemNo: '1',
      partNumber: 'PN-001',
      description: 'Main Body',
      material: 'Al 6061-T6',
      qty: 1,
      weight: '1.2 kg',
    },
  ],
  featureTree: [
    { name: 'Main Assembly', type: 'assembly', detail: 'Top-level assembly' },
    { name: 'Base Sketch', type: 'sketch', detail: 'Front Plane' },
    { name: 'Boss-Extrude1', type: 'extrude', detail: 'Depth 40mm' },
  ],
  blueprintSvg: '/samples/cad-planetary-gearbox.svg',
  revisionHistory: [
    {
      rev: 'A',
      date: new Date().toISOString().slice(0, 10),
      description: 'Initial release',
      by: 'Engineer',
    },
  ],
};

const DEFAULT_WEB_META: WebMeta = {
  stack: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'SQLite'],
  liveUrl: '',
  repoUrl: 'https://github.com/iFadkoko/Repo-Project',
  architecture: '',
  metrics: [],
  highlights: ['Responsive UI', 'Strict TypeScript'],
};

function safeParseJson<T>(
  raw: string,
  fallbackLabel: string
): { ok: true; data: T } | { ok: false; error: string } {
  if (!raw.trim()) return { ok: true, data: [] as unknown as T };
  try {
    return { ok: true, data: JSON.parse(raw) as T };
  } catch (err) {
    return {
      ok: false,
      error: `Format JSON ${fallbackLabel} tidak valid: ${(err as Error).message}`,
    };
  }
}

function normalizeCategory(cat: string): AdminCategory {
  if (cat === 'cad' || cat === 'webdev' || cat === 'admin-docs') return cat;
  return 'cad';
}

export function ProjectFormModal({
  open,
  editingProject,
  defaultCategory = 'cad',
  assets,
  onClose,
  onSaved,
  onAssetUploaded,
  onNotify,
}: ProjectFormModalProps) {
  const [section, setSection] = useState<ModalSection>('base');
  const [saving, setSaving] = useState(false);
  const [showPicker, setShowPicker] = useState<'thumbnail' | 'model' | 'doc' | null>(null);
  const [uploadingQuick, setUploadingQuick] = useState(false);
  const [uploadingGalleryImg, setUploadingGalleryImg] = useState(false);
  const [uploadingModel, setUploadingModel] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [newImageUrl, setNewImageUrl] = useState('');
  const quickFileRef = useRef<HTMLInputElement>(null);
  const galleryFileRef = useRef<HTMLInputElement>(null);
  const modelFileRef = useRef<HTMLInputElement>(null);
  const docFileRef = useRef<HTMLInputElement>(null);

  // Base fields
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState<AdminCategory>(defaultCategory);
  const [status, setStatus] = useState<ProjectStatus>('completed');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [order, setOrder] = useState(10);
  const [featured, setFeatured] = useState(false);
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [downloadUrl, setDownloadUrl] = useState('');

  // Media & credits
  const [thumbnail, setThumbnail] = useState('/samples/cad-planetary-gearbox.svg');
  const [imagesText, setImagesText] = useState('');
  const [credits, setCredits] = useState<ProjectCredit[]>([]);

  // CAD Meta (including 3D .glb + .stl fields)
  const [cadMeta, setCadMeta] = useState<ExtendedCadMeta>(DEFAULT_CAD_META);
  const [cadDimensionsJson, setCadDimensionsJson] = useState('');
  const [cadBomJson, setCadBomJson] = useState('');
  const [cadTreeJson, setCadTreeJson] = useState('');
  const [cadRevJson, setCadRevJson] = useState('');

  // Web & App Dev Meta
  const [webMeta, setWebMeta] = useState<WebMeta>(DEFAULT_WEB_META);
  const [webStackText, setWebStackText] = useState('');
  const [webHighlightsText, setWebHighlightsText] = useState('');

  // Dokumen PDF / CSV Meta
  const [docAppType, setDocAppType] = useState<DocAppType>('pdf');
  const [docFileUrl, setDocFileUrl] = useState('');
  const [docFileSize, setDocFileSize] = useState('');
  const [docCode, setDocCode] = useState('DOC-2026-001');
  const [docVersion, setDocVersion] = useState('v1.0');
  const [docAuthor, setDocAuthor] = useState('Raka Pratama');
  const [docDepartment, setDocDepartment] = useState('Engineering');

  useEffect(() => {
    if (!open) return;
    setSection('base');
    setShowPicker(null);

    if (editingProject) {
      setTitle(editingProject.title);
      setSlug(editingProject.slug);
      setSubtitle(editingProject.subtitle);
      setCategory(normalizeCategory(editingProject.category));
      setStatus(editingProject.status);
      setDate(editingProject.date);
      setOrder(editingProject.order ?? 10);
      setFeatured(Boolean(editingProject.featured));
      setSummary(editingProject.summary);
      setDescription(editingProject.description);
      setTagsText((editingProject.tags || []).join(', '));
      setDownloadUrl(editingProject.downloadUrl || '');
      setThumbnail(editingProject.thumbnail || '');
      setImagesText((editingProject.images || []).join('\n'));
      setCredits(editingProject.credits || []);

      const cm = (editingProject.cadMeta as ExtendedCadMeta | undefined) ?? DEFAULT_CAD_META;
      setCadMeta({
        ...DEFAULT_CAD_META,
        ...cm,
      });
      setCadDimensionsJson(JSON.stringify(cm.dimensions ?? [], null, 2));
      setCadBomJson(JSON.stringify(cm.bomRows ?? [], null, 2));
      setCadTreeJson(JSON.stringify(cm.featureTree ?? [], null, 2));
      setCadRevJson(JSON.stringify(cm.revisionHistory ?? [], null, 2));

      const wm = editingProject.webMeta ?? DEFAULT_WEB_META;
      setWebMeta(wm);
      setWebStackText((wm.stack ?? []).join(', '));
      setWebHighlightsText((wm.highlights ?? []).join('\n'));

      const om = editingProject.officeMeta as Partial<DocOfficeMeta> | undefined;
      const detectedFileUrl = om?.fileUrl || editingProject.downloadUrl || '';
      const resolvedAppType: DocAppType =
        om?.appType === 'csv' || isCsvUrl(detectedFileUrl) ? 'csv' : 'pdf';
      setDocAppType(resolvedAppType);
      setDocFileUrl(detectedFileUrl);
      setDocFileSize(om?.fileSize || '');
      setDocCode(om?.docCode || 'DOC-2026-001');
      setDocVersion(om?.version || 'v1.0');
      setDocAuthor(om?.author || 'Raka Pratama');
      setDocDepartment(om?.department || 'Engineering');
    } else {
      const cat = normalizeCategory(defaultCategory);
      setTitle('');
      setSlug('');
      setSubtitle('');
      setCategory(cat);
      setStatus('completed');
      setDate(new Date().toISOString().slice(0, 10));
      setOrder(10);
      setFeatured(false);
      setSummary('');
      setDescription('');
      setTagsText('');
      setDownloadUrl('');
      setThumbnail(
        cat === 'cad'
          ? '/samples/cad-planetary-gearbox.svg'
          : cat === 'webdev'
          ? '/samples/web-portfolio-engine.svg'
          : '/samples/office-word-sop.svg'
      );
      setImagesText('');
      setCredits([{ name: 'Raka Pratama', role: 'Lead Creator' }]);

      setCadMeta(DEFAULT_CAD_META);
      setCadDimensionsJson(JSON.stringify(DEFAULT_CAD_META.dimensions, null, 2));
      setCadBomJson(JSON.stringify(DEFAULT_CAD_META.bomRows, null, 2));
      setCadTreeJson(JSON.stringify(DEFAULT_CAD_META.featureTree, null, 2));
      setCadRevJson(JSON.stringify(DEFAULT_CAD_META.revisionHistory ?? [], null, 2));

      setWebMeta(DEFAULT_WEB_META);
      setWebStackText(DEFAULT_WEB_META.stack.join(', '));
      setWebHighlightsText((DEFAULT_WEB_META.highlights ?? []).join('\n'));

      setDocAppType('pdf');
      setDocFileUrl('');
      setDocFileSize('');
      setDocCode('DOC-2026-NEW');
      setDocVersion('v1.0');
      setDocAuthor('Raka Pratama');
      setDocDepartment('Engineering');
    }
  }, [open, editingProject, defaultCategory]);

  if (!open) return null;

  const handleQuickUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingQuick(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('category', category);
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Gagal mengunggah gambar', 'error');
        return;
      }
      setThumbnail(data.url);
      if (category === 'cad') {
        setCadMeta((prev) => ({ ...prev, blueprintSvg: data.url }));
      }
      onNotify(`Berhasil upload: ${data.url}`, 'success');
      await onAssetUploaded();
    } catch {
      onNotify('Kesalahan jaringan saat upload', 'error');
    } finally {
      setUploadingQuick(false);
      if (quickFileRef.current) quickFileRef.current.value = '';
    }
  };

  const handleGalleryUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingGalleryImg(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('category', category);
        const res = await fetch('/api/upload', { method: 'POST', body: formData });
        const data = await res.json();
        if (!res.ok) {
          onNotify(data.error || `Gagal unggah ${file.name}`, 'error');
        } else {
          uploadedUrls.push(data.url);
        }
      }
      if (uploadedUrls.length > 0) {
        setImagesText((prev) => {
          const existing = prev
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean);
          return [...existing, ...uploadedUrls].join('\n');
        });
        onNotify(`${uploadedUrls.length} gambar ditambahkan ke galeri`, 'success');
        await onAssetUploaded();
      }
    } catch {
      onNotify('Kesalahan jaringan saat upload gambar galeri', 'error');
    } finally {
      setUploadingGalleryImg(false);
      if (galleryFileRef.current) galleryFileRef.current.value = '';
    }
  };

  const handleModelUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingModel(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('category', 'cad');
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Gagal mengunggah model 3D', 'error');
        return;
      }
      const formattedSize = typeof data.size === 'number' ? formatBytes(data.size) : undefined;
      const isGlb = /\.(glb|gltf)$/i.test(data.url);
      setCadMeta((prev) => ({
        ...prev,
        ...(isGlb ? { glbUrl: data.url } : { stlUrl: data.url }),
        modelSize: formattedSize || prev.modelSize,
      }));
      if (!downloadUrl.trim()) {
        setDownloadUrl(data.url);
      }
      onNotify(`Model 3D diunggah: ${data.url}`, 'success');
      await onAssetUploaded();
    } catch {
      onNotify('Kesalahan jaringan saat upload model 3D', 'error');
    } finally {
      setUploadingModel(false);
      if (modelFileRef.current) modelFileRef.current.value = '';
    }
  };

  const handleDocUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingDoc(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('category', 'admin-docs');
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Gagal mengunggah dokumen PDF/CSV', 'error');
        return;
      }
      const formattedSize = typeof data.size === 'number' ? formatBytes(data.size) : '';
      const nextAppType: DocAppType = isCsvUrl(data.url) ? 'csv' : 'pdf';
      setDocAppType(nextAppType);
      setDocFileUrl(data.url);
      setDocFileSize(formattedSize);
      setDownloadUrl(data.url);
      onNotify(`Dokumen ${nextAppType.toUpperCase()} diunggah: ${data.url}`, 'success');
      await onAssetUploaded();
    } catch {
      onNotify('Kesalahan jaringan saat upload dokumen', 'error');
    } finally {
      setUploadingDoc(false);
      if (docFileRef.current) docFileRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setSection('base');
      onNotify('Judul proyek wajib diisi', 'error');
      return;
    }

    const payload: Record<string, unknown> = {
      title: title.trim(),
      slug: slugify(slug.trim() || title.trim()),
      subtitle: subtitle.trim(),
      category,
      status,
      date,
      order: Number(order) || 10,
      featured,
      summary: summary.trim() || title.trim(),
      description: description.trim(),
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      thumbnail: thumbnail.trim(),
      images: imagesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      credits: credits.filter((c) => c.name.trim()),
      downloadUrl: downloadUrl.trim(),
    };

    if (category === 'cad') {
      const dims = safeParseJson<CadMeta['dimensions']>(cadDimensionsJson, 'CAD Dimensions');
      const bom = safeParseJson<CadMeta['bomRows']>(cadBomJson, 'CAD BOM');
      const tree = safeParseJson<CadMeta['featureTree']>(cadTreeJson, 'CAD Feature Tree');
      const rev = safeParseJson<CadMeta['revisionHistory']>(cadRevJson, 'CAD Revision History');
      if (!dims.ok) return onNotify(dims.error, 'error');
      if (!bom.ok) return onNotify(bom.error, 'error');
      if (!tree.ok) return onNotify(tree.error, 'error');
      if (!rev.ok) return onNotify(rev.error, 'error');

      const cleanedCadMeta: ExtendedCadMeta = {
        ...cadMeta,
        glbUrl: cadMeta.glbUrl?.trim() || undefined,
        stlUrl: cadMeta.stlUrl?.trim() || undefined,
        modelSize: cadMeta.modelSize?.trim() || undefined,
        triangleCount:
          typeof cadMeta.triangleCount === 'number' &&
          Number.isFinite(cadMeta.triangleCount) &&
          cadMeta.triangleCount > 0
            ? Math.round(cadMeta.triangleCount)
            : undefined,
        bodyCount:
          typeof cadMeta.bodyCount === 'number' &&
          Number.isFinite(cadMeta.bodyCount) &&
          cadMeta.bodyCount > 0
            ? Math.round(cadMeta.bodyCount)
            : undefined,
        dimensions: dims.data,
        bomRows: bom.data,
        featureTree: tree.data,
        revisionHistory: rev.data,
      };
      payload.cadMeta = cleanedCadMeta;
    } else if (category === 'webdev') {
      payload.webMeta = {
        stack: webStackText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        liveUrl: webMeta.liveUrl?.trim() || undefined,
        repoUrl: webMeta.repoUrl?.trim() || undefined,
        architecture: webMeta.architecture.trim(),
        metrics: webMeta.metrics ?? [],
        highlights: webHighlightsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      };
    } else if (category === 'admin-docs') {
      const resolvedFileUrl = docFileUrl.trim() || downloadUrl.trim() || undefined;
      if (resolvedFileUrl && !payload.downloadUrl) {
        payload.downloadUrl = resolvedFileUrl;
      }
      payload.officeMeta = {
        appType: docAppType,
        fileUrl: resolvedFileUrl,
        fileSize: docFileSize.trim() || undefined,
        docCode: docCode.trim(),
        version: docVersion.trim(),
        author: docAuthor.trim(),
        department: docDepartment.trim(),
      };
    }

    setSaving(true);
    try {
      const isNew = !editingProject;
      const endpoint = isNew ? '/api/projects' : `/api/projects/${editingProject.id}`;
      const method = isNew ? 'POST' : 'PUT';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Gagal menyimpan proyek', 'error');
        return;
      }

      onSaved(data as ProjectItem, isNew);
      onNotify(
        isNew ? `Proyek "${data.title}" berhasil dibuat` : `Proyek "${data.title}" diperbarui`,
        'success'
      );
      onClose();
    } catch {
      onNotify('Kesalahan jaringan saat menyimpan proyek', 'error');
    } finally {
      setSaving(false);
    }
  };

  const modelAssets = assets.filter((a) => a.source === 'models' || isModelUrl(a.url));
  const docAssets = assets.filter((a) => a.source === 'docs' || isDocUrl(a.url));

  const inputClass =
    'w-full rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#232325] px-3 py-2 text-[13px] text-[#EDEDED] placeholder-[#85858B] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#EDEDED]/[0.16] focus:border-[#C9BFFF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]';
  const labelClass = 'mb-1.5 block text-[12px] font-medium text-[#A1A1A6]';
  const secondaryBtnClass =
    'inline-flex items-center gap-2 rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#232325] px-3 py-2 text-[13px] font-medium text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#EDEDED]/[0.16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]';
  const primaryBtnClass =
    'inline-flex items-center gap-2 rounded-[8px] bg-[#EDEDED] px-4 py-2 text-[13px] font-medium text-[#141415] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#DCDCE0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF] disabled:opacity-50';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F0F10]/80 p-4">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[16px] border border-[#EDEDED]/[0.16] bg-[#19191B]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EDEDED]/[0.08] bg-[#141415] px-6 py-4">
          <div>
            <h2 className="text-[15px] font-medium text-[#EDEDED]">
              {editingProject ? `Edit proyek: ${editingProject.title}` : 'Buat proyek baru'}
            </h2>
            <p className="mt-1 font-mono text-[12px] text-[#85858B]">
              Workspace:{' '}
              <span className="text-[#EDEDED]">{CATEGORY_LABELS[category] ?? category}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="rounded-[8px] p-2 text-[#A1A1A6] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#232325] hover:text-[#EDEDED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="flex gap-1 border-b border-[#EDEDED]/[0.08] bg-[#0F0F10] px-6">
          {[
            { id: 'base' as const, label: '1. Info dasar', icon: Layers },
            { id: 'media' as const, label: '2. Media & credits', icon: ImageIcon },
            {
              id: 'meta' as const,
              label: `3. Metadata ${
                category === 'cad'
                  ? '3D Design'
                  : category === 'webdev'
                  ? 'Web & App Dev'
                  : 'Dokumen PDF/CSV'
              }`,
              icon: FileCode,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`-mb-px inline-flex items-center gap-2 border-b-2 px-3 py-3 text-[13px] font-medium transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF] ${
                  section === tab.id
                    ? 'border-[#C9BFFF] text-[#EDEDED]'
                    : 'border-transparent text-[#A1A1A6] hover:text-[#EDEDED]'
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={1.5} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            {section === 'base' && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className={labelClass}>Judul proyek *</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="WRC Steering Wheel"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Slug URL</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      placeholder="otomatis-dari-judul"
                      className={`${inputClass} font-mono`}
                    />
                    <button
                      type="button"
                      onClick={() => setSlug(slugify(title))}
                      className={`${secondaryBtnClass} shrink-0`}
                      title="Generate slug dari judul"
                    >
                      <Wand2 className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
                      Auto
                    </button>
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Workspace kategori *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as AdminCategory)}
                    className={inputClass}
                  >
                    <option value="cad">3D Design (/cad)</option>
                    <option value="webdev">Web &amp; App Dev (/webdev)</option>
                    <option value="admin-docs">Dokumen PDF/CSV (/admin-docs)</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Subtitle</label>
                  <input
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="Ringkasan teknis singkat"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                    className={inputClass}
                  >
                    <option value="completed">Completed</option>
                    <option value="in-progress">In progress</option>
                    <option value="concept">Concept</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Tanggal</label>
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className={`${inputClass} font-mono tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Urutan (order)</label>
                    <input
                      type="number"
                      value={order}
                      onChange={(e) => setOrder(Number(e.target.value))}
                      className={`${inputClass} font-mono tabular-nums`}
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Summary</label>
                  <textarea
                    rows={2}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Ringkasan singkat untuk kartu preview"
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Description</label>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Penjelasan arsitektur, proses desain, atau hasil"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Tags (pisahkan koma)</label>
                  <input
                    type="text"
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                    placeholder="SolidCraft, 3D GLB, Next.js"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Download URL (opsional)</label>
                  <input
                    type="text"
                    value={downloadUrl}
                    onChange={(e) => setDownloadUrl(e.target.value)}
                    placeholder="/models/... atau /docs/..."
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#141415] px-4 py-2.5 text-[13px] text-[#EDEDED]">
                    <input
                      type="checkbox"
                      checked={featured}
                      onChange={(e) => setFeatured(e.target.checked)}
                      className="h-4 w-4 rounded-[4px] border-[#EDEDED]/[0.16] bg-[#232325] accent-[#C9BFFF]"
                    />
                    Tandai sebagai Featured Project (tampil di halaman Hub)
                  </label>
                </div>
              </div>
            )}

            {section === 'media' && (
              <div className="space-y-4">
                {/* Thumbnail + Picker + Quick Upload */}
                <div className="rounded-[12px] border border-[#EDEDED]/[0.08] bg-[#141415] p-4">
                  <label className={labelClass}>Thumbnail utama / preview</label>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={thumbnail}
                      onChange={(e) => setThumbnail(e.target.value)}
                      placeholder="/uploads/... atau /samples/..."
                      className={`${inputClass} flex-1 font-mono`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowPicker((prev) => (prev === 'thumbnail' ? null : 'thumbnail'))
                      }
                      className={secondaryBtnClass}
                    >
                      <FolderOpen className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
                      Pilih aset
                    </button>
                    <button
                      type="button"
                      disabled={uploadingQuick}
                      onClick={() => quickFileRef.current?.click()}
                      className={primaryBtnClass}
                    >
                      <Upload className="h-4 w-4" strokeWidth={1.5} />
                      {uploadingQuick ? 'Uploading' : 'Upload'}
                    </button>
                    {thumbnail.trim() && (
                      <button
                        type="button"
                        onClick={() => setThumbnail('')}
                        title="Hapus thumbnail"
                        aria-label="Hapus thumbnail"
                        className="inline-flex items-center justify-center rounded-[8px] border border-[#E5484D]/30 bg-[#E5484D]/10 px-3 py-2 text-[#E5484D] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#E5484D]/20"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                      </button>
                    )}
                    <input
                      ref={quickFileRef}
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,.svg,.gif"
                      className="hidden"
                      onChange={(e) => void handleQuickUpload(e.target.files?.[0])}
                    />
                  </div>

                  {thumbnail && isImageUrl(thumbnail) && (
                    <div className="mt-3 flex h-36 items-center justify-center overflow-hidden rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#0F0F10]">
                      <img
                        src={thumbnail}
                        alt="Thumbnail preview"
                        className="h-full w-full object-contain p-2"
                      />
                    </div>
                  )}

                  {showPicker === 'thumbnail' && (
                    <div className="mt-3 grid max-h-48 grid-cols-3 gap-2 overflow-y-auto rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#19191B] p-2 sm:grid-cols-5">
                      {assets
                        .filter((a) => isImageUrl(a.url))
                        .map((a) => (
                          <button
                            key={a.url}
                            type="button"
                            onClick={() => {
                              setThumbnail(a.url);
                              setShowPicker(null);
                            }}
                            className={`overflow-hidden rounded-[8px] border p-1.5 text-left transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                              thumbnail === a.url
                                ? 'border-[#C9BFFF] bg-[#232325]'
                                : 'border-[#EDEDED]/[0.08] bg-[#141415] hover:border-[#EDEDED]/[0.16]'
                            }`}
                          >
                            <img src={a.url} alt={a.name} className="h-14 w-full object-contain" />
                            <p className="mt-1 truncate text-[12px] text-[#A1A1A6]">{a.name}</p>
                          </button>
                        ))}
                    </div>
                  )}
                </div>

                {/* Additional Images / Screenshots / GIFs (Interactive CRUD) */}
                <div className="space-y-3 rounded-[12px] border border-[#EDEDED]/[0.08] bg-[#141415] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <label className="text-[13px] font-medium text-[#EDEDED]">
                        Screenshots / GIF tambahan
                      </label>
                      <p className="text-[12px] text-[#85858B]">
                        Menghapus gambar lalu menyimpan akan otomatis menghapus file di public/ jika tidak dipakai proyek lain
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={uploadingGalleryImg}
                      onClick={() => galleryFileRef.current?.click()}
                      className={secondaryBtnClass}
                    >
                      <Upload className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
                      {uploadingGalleryImg ? 'Uploading' : 'Upload gambar'}
                    </button>
                    <input
                      ref={galleryFileRef}
                      type="file"
                      multiple
                      accept=".png,.jpg,.jpeg,.webp,.svg,.gif"
                      className="hidden"
                      onChange={(e) => void handleGalleryUpload(e.target.files)}
                    />
                  </div>

                  {(() => {
                    const imageItems = imagesText
                      .split('\n')
                      .map((s) => s.trim())
                      .filter(Boolean);
                    return imageItems.length > 0 ? (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {imageItems.map((imgUrl, idx) => (
                          <div
                            key={`${imgUrl}-${idx}`}
                            className="flex items-center gap-3 rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#19191B] p-2"
                          >
                            <div className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[6px] border border-[#EDEDED]/[0.08] bg-[#0F0F10]">
                              <img
                                src={imgUrl}
                                alt={`Preview ${idx + 1}`}
                                className="h-full w-full object-contain"
                              />
                            </div>
                            <span
                              className="min-w-0 flex-1 truncate font-mono text-[12px] text-[#A1A1A6]"
                              title={imgUrl}
                            >
                              {imgUrl}
                            </span>
                            <button
                              type="button"
                              aria-label={`Hapus gambar ${imgUrl}`}
                              title="Hapus dari galeri proyek"
                              onClick={() =>
                                setImagesText(
                                  imageItems.filter((_, i) => i !== idx).join('\n')
                                )
                              }
                              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-[#E5484D]/30 bg-[#E5484D]/10 text-[#E5484D] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#E5484D]/20"
                            >
                              <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[12px] text-[#85858B]">Belum ada gambar galeri tambahan</p>
                    );
                  })()}

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                      placeholder="/uploads/webdev/preview-1.png"
                      className={`${inputClass} flex-1 font-mono`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const clean = newImageUrl.trim();
                        if (!clean) return;
                        setImagesText((prev) => {
                          const existing = prev
                            .split('\n')
                            .map((s) => s.trim())
                            .filter(Boolean);
                          if (existing.includes(clean)) return prev;
                          return [...existing, clean].join('\n');
                        });
                        setNewImageUrl('');
                      }}
                      className={secondaryBtnClass}
                    >
                      <Plus className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
                      Tambah URL
                    </button>
                  </div>
                </div>

                {/* Credits */}
                <div className="space-y-3 rounded-[12px] border border-[#EDEDED]/[0.08] bg-[#141415] p-4">
                  <div className="flex items-center justify-between">
                    <label className="text-[13px] font-medium text-[#EDEDED]">
                      Credits / kontributor
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setCredits((prev) => [...prev, { name: '', role: '', url: '' }])
                      }
                      className={secondaryBtnClass}
                    >
                      <Plus className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
                      Tambah
                    </button>
                  </div>
                  {credits.length === 0 ? (
                    <p className="text-[13px] text-[#85858B]">Belum ada credit ditambahkan</p>
                  ) : (
                    credits.map((c, idx) => (
                      <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                        <input
                          type="text"
                          value={c.name}
                          onChange={(e) =>
                            setCredits((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, name: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Nama"
                          className={`${inputClass} sm:col-span-4`}
                        />
                        <input
                          type="text"
                          value={c.role}
                          onChange={(e) =>
                            setCredits((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, role: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Peran"
                          className={`${inputClass} sm:col-span-4`}
                        />
                        <input
                          type="text"
                          value={c.url || ''}
                          onChange={(e) =>
                            setCredits((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, url: e.target.value } : item
                              )
                            )
                          }
                          placeholder="URL (opsional)"
                          className={`${inputClass} sm:col-span-3`}
                        />
                        <button
                          type="button"
                          onClick={() => setCredits((prev) => prev.filter((_, i) => i !== idx))}
                          aria-label="Hapus credit"
                          className="flex items-center justify-center rounded-[8px] border border-[#E5484D]/30 bg-[#E5484D]/10 py-2 text-[#E5484D] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#E5484D]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF] sm:col-span-1"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* CAD / 3D DESIGN METADATA */}
            {section === 'meta' && category === 'cad' && (
              <div className="space-y-4">
                {/* 3D .GLB + .STL Model Section */}
                <div className="space-y-4 rounded-[12px] border border-[#EDEDED]/[0.08] bg-[#141415] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Box className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
                      <div>
                        <p className="text-[13px] font-medium text-[#EDEDED]">
                          3D Model (.glb / .stl) — Three.js viewport
                        </p>
                        <p className="font-mono text-[12px] text-[#85858B]">
                          Disimpan di public/models/ (maks 50 MB)
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {cadMeta.glbUrl && (
                        <span className="rounded-[4px] border border-[#4CC38A]/30 bg-[#4CC38A]/10 px-2 py-0.5 font-mono text-[12px] text-[#4CC38A]">
                          GLB terhubung
                        </span>
                      )}
                      {cadMeta.stlUrl && (
                        <span className="rounded-[4px] border border-[#EDEDED]/[0.08] bg-[#232325] px-2 py-0.5 font-mono text-[12px] text-[#EDEDED]">
                          STL terhubung
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>GLB Color URL (cadMeta.glbUrl)</label>
                    <input
                      type="text"
                      value={cadMeta.glbUrl || ''}
                      onChange={(e) => setCadMeta({ ...cadMeta, glbUrl: e.target.value })}
                      placeholder="/models/wrc-steering-wheel.glb"
                      className={`${inputClass} font-mono`}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>STL File URL (cadMeta.stlUrl)</label>
                    <div className="flex flex-wrap gap-2">
                      <input
                        type="text"
                        value={cadMeta.stlUrl || ''}
                        onChange={(e) => setCadMeta({ ...cadMeta, stlUrl: e.target.value })}
                        placeholder="/models/wrc-steering-wheel.stl"
                        className={`${inputClass} flex-1 font-mono`}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowPicker((prev) => (prev === 'model' ? null : 'model'))
                        }
                        className={secondaryBtnClass}
                      >
                        <FolderOpen className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
                        Pilih model ({modelAssets.length})
                      </button>
                      <button
                        type="button"
                        disabled={uploadingModel}
                        onClick={() => modelFileRef.current?.click()}
                        className={primaryBtnClass}
                      >
                        <Upload className="h-4 w-4" strokeWidth={1.5} />
                        {uploadingModel ? 'Uploading' : 'Upload .glb / .stl'}
                      </button>
                      <input
                        ref={modelFileRef}
                        type="file"
                        accept=".stl,.glb,.gltf"
                        className="hidden"
                        onChange={(e) => void handleModelUpload(e.target.files?.[0])}
                      />
                    </div>
                  </div>

                  {showPicker === 'model' && (
                    <div className="space-y-2 rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#19191B] p-2">
                      {modelAssets.length === 0 ? (
                        <p className="py-4 text-center text-[13px] text-[#85858B]">
                          Belum ada file .glb/.stl di public/models/
                        </p>
                      ) : (
                        <div className="grid max-h-44 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
                          {modelAssets.map((a) => {
                            const isGlb = /\.(glb|gltf)$/i.test(a.url);
                            const isSelected = isGlb
                              ? cadMeta.glbUrl === a.url
                              : cadMeta.stlUrl === a.url;
                            return (
                              <button
                                key={a.url}
                                type="button"
                                onClick={() => {
                                  setCadMeta((prev) => ({
                                    ...prev,
                                    ...(isGlb ? { glbUrl: a.url } : { stlUrl: a.url }),
                                    modelSize: formatBytes(a.size),
                                  }));
                                  if (!downloadUrl.trim()) setDownloadUrl(a.url);
                                  setShowPicker(null);
                                }}
                                className={`flex items-center justify-between gap-2 rounded-[8px] border px-3 py-2 text-left transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                  isSelected
                                    ? 'border-[#C9BFFF] bg-[#232325]'
                                    : 'border-[#EDEDED]/[0.08] bg-[#141415] hover:border-[#EDEDED]/[0.16]'
                                }`}
                              >
                                <div className="min-w-0">
                                  <p className="truncate font-mono text-[12px] text-[#EDEDED]">
                                    {a.name}
                                  </p>
                                  <p className="truncate font-mono text-[12px] text-[#85858B]">
                                    {a.url}
                                  </p>
                                </div>
                                <span className="shrink-0 font-mono text-[12px] tabular-nums text-[#A1A1A6]">
                                  {formatBytes(a.size)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className={labelClass}>Model size (opsional)</label>
                      <input
                        type="text"
                        value={cadMeta.modelSize || ''}
                        onChange={(e) => setCadMeta({ ...cadMeta, modelSize: e.target.value })}
                        placeholder="3.87 MB"
                        className={`${inputClass} font-mono tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Triangle count (opsional)</label>
                      <input
                        type="number"
                        min={0}
                        value={cadMeta.triangleCount ?? ''}
                        onChange={(e) =>
                          setCadMeta({
                            ...cadMeta,
                            triangleCount: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                        placeholder="79342"
                        className={`${inputClass} font-mono tabular-nums`}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Body count (opsional)</label>
                      <input
                        type="number"
                        min={0}
                        value={cadMeta.bodyCount ?? ''}
                        onChange={(e) =>
                          setCadMeta({
                            ...cadMeta,
                            bodyCount: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                        placeholder="1"
                        className={`${inputClass} font-mono tabular-nums`}
                      />
                    </div>
                  </div>
                </div>

                {/* Standard CAD Engineering Metadata */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className={labelClass}>Software</label>
                    <input
                      value={cadMeta.software}
                      onChange={(e) => setCadMeta({ ...cadMeta, software: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Drawing number</label>
                    <input
                      value={cadMeta.drawingNumber}
                      onChange={(e) => setCadMeta({ ...cadMeta, drawingNumber: e.target.value })}
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Scale</label>
                    <input
                      value={cadMeta.scale}
                      onChange={(e) => setCadMeta({ ...cadMeta, scale: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Material</label>
                    <input
                      value={cadMeta.material}
                      onChange={(e) => setCadMeta({ ...cadMeta, material: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Tolerance</label>
                    <input
                      value={cadMeta.tolerance}
                      onChange={(e) => setCadMeta({ ...cadMeta, tolerance: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Revision</label>
                    <input
                      value={cadMeta.revision}
                      onChange={(e) => setCadMeta({ ...cadMeta, revision: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Projection</label>
                    <input
                      value={cadMeta.projection}
                      onChange={(e) => setCadMeta({ ...cadMeta, projection: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Software theme</label>
                    <select
                      value={cadMeta.softwareTheme}
                      onChange={(e) =>
                        setCadMeta({
                          ...cadMeta,
                          softwareTheme: e.target.value as CadMeta['softwareTheme'],
                        })
                      }
                      className={inputClass}
                    >
                      <option value="autocad">AutoCAD (Dark)</option>
                      <option value="solidworks">SolidWorks (Light)</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Blueprint SVG URL</label>
                    <input
                      value={cadMeta.blueprintSvg}
                      onChange={(e) => setCadMeta({ ...cadMeta, blueprintSvg: e.target.value })}
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <div>
                    <label className={labelClass}>Dimensions (JSON array)</label>
                    <textarea
                      rows={5}
                      value={cadDimensionsJson}
                      onChange={(e) => setCadDimensionsJson(e.target.value)}
                      className={`${inputClass} font-mono text-[12px]`}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Feature tree (JSON array)</label>
                    <textarea
                      rows={5}
                      value={cadTreeJson}
                      onChange={(e) => setCadTreeJson(e.target.value)}
                      className={`${inputClass} font-mono text-[12px]`}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>BOM rows (JSON array)</label>
                    <textarea
                      rows={5}
                      value={cadBomJson}
                      onChange={(e) => setCadBomJson(e.target.value)}
                      className={`${inputClass} font-mono text-[12px]`}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Revision history (JSON array)</label>
                    <textarea
                      rows={5}
                      value={cadRevJson}
                      onChange={(e) => setCadRevJson(e.target.value)}
                      className={`${inputClass} font-mono text-[12px]`}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* WEB & APP DEV METADATA */}
            {section === 'meta' && category === 'webdev' && (
              <div className="space-y-4">
                <div className="rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#141415] px-4 py-3 text-[13px] text-[#A1A1A6]">
                  Screenshot utama, GIF demo, dan Credits proyek diatur di tab{' '}
                  <button
                    type="button"
                    onClick={() => setSection('media')}
                    className="font-medium text-[#EDEDED] underline underline-offset-2 transition-colors duration-150 hover:text-[#C9BFFF]"
                  >
                    2. Media &amp; credits
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Live URL</label>
                    <input
                      type="url"
                      value={webMeta.liveUrl || ''}
                      onChange={(e) => setWebMeta({ ...webMeta, liveUrl: e.target.value })}
                      placeholder="https://my-app.netlify.app"
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>GitHub repo URL</label>
                    <input
                      type="url"
                      value={webMeta.repoUrl || ''}
                      onChange={(e) => setWebMeta({ ...webMeta, repoUrl: e.target.value })}
                      placeholder="https://github.com/username/repo"
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Tech stack (pisahkan koma)</label>
                    <input
                      type="text"
                      value={webStackText}
                      onChange={(e) => setWebStackText(e.target.value)}
                      placeholder="Next.js, React, TypeScript, Tailwind CSS, SQLite"
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Penjelasan arsitektur</label>
                    <textarea
                      rows={5}
                      value={webMeta.architecture}
                      onChange={(e) => setWebMeta({ ...webMeta, architecture: e.target.value })}
                      placeholder="Arsitektur aplikasi, alur data, dan keputusan teknis utama"
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Key highlights (satu poin per baris)</label>
                    <textarea
                      rows={4}
                      value={webHighlightsText}
                      onChange={(e) => setWebHighlightsText(e.target.value)}
                      placeholder="Static Export ke Netlify&#10;Real-time 3D STL/GLB Viewer&#10;SQLite + JSON Mirror CMS"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* DOKUMEN PDF / CSV METADATA */}
            {section === 'meta' && category === 'admin-docs' && (
              <div className="space-y-4">
                {/* PDF / CSV Type Selector */}
                <div className="space-y-4 rounded-[12px] border border-[#EDEDED]/[0.08] bg-[#141415] p-4">
                  <div>
                    <label className={labelClass}>Tipe dokumen *</label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setDocAppType('pdf')}
                        className={`flex items-center gap-3 rounded-[8px] border px-4 py-3 text-left transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF] ${
                          docAppType === 'pdf'
                            ? 'border-[#E5484D]/50 bg-[#E5484D]/10 text-[#EDEDED]'
                            : 'border-[#EDEDED]/[0.08] bg-[#19191B] text-[#A1A1A6] hover:border-[#EDEDED]/[0.16] hover:text-[#EDEDED]'
                        }`}
                      >
                        <FileText
                          className={`h-4 w-4 shrink-0 ${
                            docAppType === 'pdf' ? 'text-[#E5484D]' : 'text-[#A1A1A6]'
                          }`}
                          strokeWidth={1.5}
                        />
                        <div>
                          <p className="text-[13px] font-medium">PDF Document</p>
                          <p className="font-mono text-[12px] text-[#85858B]">
                            Native PDF viewer (.pdf)
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDocAppType('csv')}
                        className={`flex items-center gap-3 rounded-[8px] border px-4 py-3 text-left transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF] ${
                          docAppType === 'csv'
                            ? 'border-[#4CC38A]/50 bg-[#4CC38A]/10 text-[#EDEDED]'
                            : 'border-[#EDEDED]/[0.08] bg-[#19191B] text-[#A1A1A6] hover:border-[#EDEDED]/[0.16] hover:text-[#EDEDED]'
                        }`}
                      >
                        <FileSpreadsheet
                          className={`h-4 w-4 shrink-0 ${
                            docAppType === 'csv' ? 'text-[#4CC38A]' : 'text-[#A1A1A6]'
                          }`}
                          strokeWidth={1.5}
                        />
                        <div>
                          <p className="text-[13px] font-medium">CSV Spreadsheet</p>
                          <p className="font-mono text-[12px] text-[#85858B]">
                            Interactive table viewer (.csv)
                          </p>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Document File URL + Picker + Upload */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-[12px] font-medium text-[#A1A1A6]">
                        Document file URL (officeMeta.fileUrl)
                      </label>
                      {docFileUrl && (
                        <span
                          className={`rounded-[4px] border px-2 py-0.5 font-mono text-[12px] tabular-nums ${
                            docAppType === 'csv'
                              ? 'border-[#4CC38A]/30 bg-[#4CC38A]/10 text-[#4CC38A]'
                              : 'border-[#E5484D]/30 bg-[#E5484D]/10 text-[#E5484D]'
                          }`}
                        >
                          {docAppType.toUpperCase()} terhubung
                          {docFileSize ? ` · ${docFileSize}` : ''}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <input
                        type="text"
                        value={docFileUrl}
                        onChange={(e) => {
                          const nextUrl = e.target.value;
                          setDocFileUrl(nextUrl);
                          if (isCsvUrl(nextUrl)) setDocAppType('csv');
                          else if (/\.pdf(\?.*)?$/i.test(nextUrl)) setDocAppType('pdf');
                        }}
                        placeholder="/docs/sop-engineering.pdf"
                        className={`${inputClass} flex-1 font-mono`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPicker((prev) => (prev === 'doc' ? null : 'doc'))}
                        className={secondaryBtnClass}
                      >
                        <FolderOpen className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
                        Pilih file ({docAssets.length})
                      </button>
                      <button
                        type="button"
                        disabled={uploadingDoc}
                        onClick={() => docFileRef.current?.click()}
                        className={primaryBtnClass}
                      >
                        <Upload className="h-4 w-4" strokeWidth={1.5} />
                        {uploadingDoc ? 'Uploading' : 'Upload .pdf / .csv'}
                      </button>
                      <input
                        ref={docFileRef}
                        type="file"
                        accept=".pdf,.csv"
                        className="hidden"
                        onChange={(e) => void handleDocUpload(e.target.files?.[0])}
                      />
                    </div>
                    <p className="mt-1.5 font-mono text-[12px] text-[#85858B]">
                      Disimpan ke public/docs/ (maks 20 MB) dan otomatis mengisi downloadUrl
                    </p>
                  </div>

                  {showPicker === 'doc' && (
                    <div className="space-y-2 rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#19191B] p-2">
                      {docAssets.length === 0 ? (
                        <p className="py-4 text-center text-[13px] text-[#85858B]">
                          Belum ada file .pdf / .csv di public/docs/
                        </p>
                      ) : (
                        <div className="grid max-h-44 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
                          {docAssets.map((a) => {
                            const isCsv = isCsvUrl(a.url);
                            return (
                              <button
                                key={a.url}
                                type="button"
                                onClick={() => {
                                  setDocFileUrl(a.url);
                                  setDocAppType(isCsv ? 'csv' : 'pdf');
                                  setDocFileSize(formatBytes(a.size));
                                  setDownloadUrl(a.url);
                                  setShowPicker(null);
                                }}
                                className={`flex items-center justify-between gap-2 rounded-[8px] border px-3 py-2 text-left transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                  docFileUrl === a.url
                                    ? 'border-[#C9BFFF] bg-[#232325]'
                                    : 'border-[#EDEDED]/[0.08] bg-[#141415] hover:border-[#EDEDED]/[0.16]'
                                }`}
                              >
                                <div className="min-w-0">
                                  <p className="truncate font-mono text-[12px] text-[#EDEDED]">
                                    {a.name}
                                  </p>
                                  <p className="truncate font-mono text-[12px] text-[#85858B]">
                                    {a.url}
                                  </p>
                                </div>
                                <span
                                  className={`shrink-0 rounded-[4px] border px-2 py-0.5 font-mono text-[12px] tabular-nums ${
                                    isCsv
                                      ? 'border-[#4CC38A]/30 bg-[#4CC38A]/10 text-[#4CC38A]'
                                      : 'border-[#E5484D]/30 bg-[#E5484D]/10 text-[#E5484D]'
                                  }`}
                                >
                                  {isCsv ? 'CSV' : 'PDF'} · {formatBytes(a.size)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Document Metadata Fields */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Kode dokumen (docCode)</label>
                    <input
                      value={docCode}
                      onChange={(e) => setDocCode(e.target.value)}
                      placeholder="DOC-2026-001"
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Versi (version)</label>
                    <input
                      value={docVersion}
                      onChange={(e) => setDocVersion(e.target.value)}
                      placeholder="v1.0"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Penulis (author)</label>
                    <input
                      value={docAuthor}
                      onChange={(e) => setDocAuthor(e.target.value)}
                      placeholder="Raka Pratama"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Departemen (department)</label>
                    <input
                      value={docDepartment}
                      onChange={(e) => setDocDepartment(e.target.value)}
                      placeholder="Engineering"
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Ukuran file (fileSize)</label>
                    <input
                      value={docFileSize}
                      onChange={(e) => setDocFileSize(e.target.value)}
                      placeholder="1.24 MB"
                      className={`${inputClass} font-mono tabular-nums`}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 border-t border-[#EDEDED]/[0.08] bg-[#141415] px-6 py-4">
            <button type="button" onClick={onClose} className={secondaryBtnClass}>
              Batal
            </button>
            <button type="submit" disabled={saving} className={primaryBtnClass}>
              <Save className="h-4 w-4" strokeWidth={1.5} />
              {saving ? 'Menyimpan' : editingProject ? 'Simpan Perubahan' : 'Buat Proyek'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
