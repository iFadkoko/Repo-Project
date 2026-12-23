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
  const [uploadingModel, setUploadingModel] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const quickFileRef = useRef<HTMLInputElement>(null);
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

  // Web & App Dev Meta (simplified)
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
        onNotify(data.error || 'Gagal mengunggah gambar.', 'error');
        return;
      }
      setThumbnail(data.url);
      if (category === 'cad') {
        setCadMeta((prev) => ({ ...prev, blueprintSvg: data.url }));
      }
      onNotify(`Berhasil upload: ${data.url}`, 'success');
      await onAssetUploaded();
    } catch {
      onNotify('Kesalahan jaringan saat upload.', 'error');
    } finally {
      setUploadingQuick(false);
      if (quickFileRef.current) quickFileRef.current.value = '';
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
        onNotify(data.error || 'Gagal mengunggah model 3D.', 'error');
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
      onNotify('Kesalahan jaringan saat upload model 3D.', 'error');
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
        onNotify(data.error || 'Gagal mengunggah dokumen PDF/CSV.', 'error');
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
      onNotify('Kesalahan jaringan saat upload dokumen.', 'error');
    } finally {
      setUploadingDoc(false);
      if (docFileRef.current) docFileRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setSection('base');
      onNotify('Judul proyek wajib diisi.', 'error');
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
      thumbnail: thumbnail.trim() || '/samples/cad-planetary-gearbox.svg',
      images: imagesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      credits: credits.filter((c) => c.name.trim()),
      downloadUrl: downloadUrl.trim() || undefined,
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
        onNotify(data.error || 'Gagal menyimpan proyek.', 'error');
        return;
      }

      onSaved(data as ProjectItem, isNew);
      onNotify(
        isNew ? `Proyek "${data.title}" berhasil dibuat.` : `Proyek "${data.title}" diperbarui.`,
        'success'
      );
      onClose();
    } catch {
      onNotify('Terjadi kesalahan jaringan saat menyimpan proyek.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const modelAssets = assets.filter((a) => a.source === 'models' || isModelUrl(a.url));
  const docAssets = assets.filter((a) => a.source === 'docs' || isDocUrl(a.url));

  const inputClass =
    'w-full rounded-[6px] border border-[#30363D] bg-[#0D1117] px-3 py-2 text-xs text-[#F0F2F5] placeholder-[#6E7681] focus:border-[#2F81F7] focus:outline-none';
  const labelClass = 'mb-1 block text-[11px] font-medium text-[#8B949E]';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[8px] border border-[#30363D] bg-[#14171D] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#21262D] bg-[#161B22] px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-[#F0F2F5]">
              {editingProject ? `Edit Proyek: ${editingProject.title}` : 'Buat Proyek Baru'}
            </h2>
            <p className="mt-0.5 font-mono text-[11px] text-[#8B949E]">
              Workspace:{' '}
              <span className="text-[#79C0FF]">{CATEGORY_LABELS[category] ?? category}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[6px] p-1.5 text-[#8B949E] transition hover:bg-[#21262D] hover:text-[#F0F2F5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="flex gap-1 border-b border-[#21262D] bg-[#0D1117] px-5">
          {[
            { id: 'base' as const, label: '1. Info Dasar', icon: Layers },
            { id: 'media' as const, label: '2. Media & Credits', icon: ImageIcon },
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
                className={`-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-medium transition ${
                  section === tab.id
                    ? 'border-[#2F81F7] text-[#F0F2F5]'
                    : 'border-transparent text-[#8B949E] hover:text-[#F0F2F5]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {section === 'base' && (
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className={labelClass}>Judul Proyek *</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Contoh: WRC Steering Wheel"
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
                      className="inline-flex shrink-0 items-center gap-1 rounded-[6px] border border-[#30363D] bg-[#161B22] px-2.5 text-xs text-[#F0F2F5] transition hover:border-[#8B949E]/40"
                      title="Generate slug dari judul"
                    >
                      <Wand2 className="h-3.5 w-3.5 text-[#79C0FF]" />
                      Auto
                    </button>
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Workspace Kategori *</label>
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
                    placeholder="Ringkasan teknis singkat satu baris"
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
                    <option value="completed">completed</option>
                    <option value="in-progress">in-progress</option>
                    <option value="concept">concept</option>
                    <option value="archived">archived</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Tanggal</label>
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Urutan (Order)</label>
                    <input
                      type="number"
                      value={order}
                      onChange={(e) => setOrder(Number(e.target.value))}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Summary</label>
                  <textarea
                    rows={2}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Ringkasan pendek untuk kartu preview..."
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Description (Lengkap)</label>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Penjelasan lengkap tentang arsitektur, proses desain, atau hasil..."
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Tags (pisahkan dengan koma)</label>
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
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-[6px] border border-[#21262D] bg-[#0D1117] px-3 py-2 text-xs text-[#F0F2F5]">
                    <input
                      type="checkbox"
                      checked={featured}
                      onChange={(e) => setFeatured(e.target.checked)}
                      className="h-3.5 w-3.5 rounded-[4px] border-[#30363D] bg-[#161B22] accent-[#2F81F7]"
                    />
                    Tandai sebagai Featured Project (tampil di halaman Hub /)
                  </label>
                </div>
              </div>
            )}

            {section === 'media' && (
              <div className="space-y-4">
                {/* Thumbnail + Picker + Quick Upload */}
                <div className="rounded-[8px] border border-[#21262D] bg-[#0D1117] p-4">
                  <label className={labelClass}>Thumbnail Utama / Preview Screenshot / GIF</label>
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
                      className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#161B22] px-3 py-2 text-xs text-[#F0F2F5] transition hover:border-[#8B949E]/40"
                    >
                      <FolderOpen className="h-3.5 w-3.5 text-[#8B949E]" />
                      Pilih Aset
                    </button>
                    <button
                      type="button"
                      disabled={uploadingQuick}
                      onClick={() => quickFileRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#2F81F7] px-3 py-2 text-xs font-medium text-white transition hover:bg-[#388BFD] disabled:opacity-50"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      {uploadingQuick ? 'Uploading...' : 'Upload'}
                    </button>
                    <input
                      ref={quickFileRef}
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,.svg,.gif"
                      className="hidden"
                      onChange={(e) => void handleQuickUpload(e.target.files?.[0])}
                    />
                  </div>

                  {thumbnail && isImageUrl(thumbnail) && (
                    <div className="mt-3 flex h-36 items-center justify-center overflow-hidden rounded-[6px] border border-[#21262D] bg-[#161B22]">
                      <img
                        src={thumbnail}
                        alt="Thumbnail preview"
                        className="h-full w-full object-contain p-2"
                      />
                    </div>
                  )}

                  {showPicker === 'thumbnail' && (
                    <div className="mt-3 grid max-h-48 grid-cols-3 gap-2 overflow-y-auto rounded-[6px] border border-[#30363D] bg-[#14171D] p-2 sm:grid-cols-5">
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
                            className={`overflow-hidden rounded-[6px] border p-1 text-left transition ${
                              thumbnail === a.url
                                ? 'border-[#2F81F7] bg-[#2F81F7]/15'
                                : 'border-[#21262D] hover:border-[#30363D]'
                            }`}
                          >
                            <img src={a.url} alt={a.name} className="h-14 w-full object-contain" />
                            <p className="mt-1 truncate text-[9px] text-[#8B949E]">{a.name}</p>
                          </button>
                        ))}
                    </div>
                  )}
                </div>

                {/* Additional Images / Screenshots / GIFs */}
                <div>
                  <label className={labelClass}>
                    Screenshots / GIFs Tambahan (satu URL per baris)
                  </label>
                  <textarea
                    rows={3}
                    value={imagesText}
                    onChange={(e) => setImagesText(e.target.value)}
                    placeholder="/uploads/webdev/preview-1.png&#10;/uploads/webdev/demo.gif"
                    className={`${inputClass} font-mono`}
                  />
                </div>

                {/* Credits */}
                <div className="space-y-2.5 rounded-[8px] border border-[#21262D] bg-[#0D1117] p-4">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-[#F0F2F5]">
                      Credits / Kontributor
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setCredits((prev) => [...prev, { name: '', role: '', url: '' }])
                      }
                      className="inline-flex items-center gap-1 rounded-[6px] border border-[#30363D] bg-[#161B22] px-2.5 py-1 text-xs text-[#F0F2F5] transition hover:border-[#8B949E]/40"
                    >
                      <Plus className="h-3.5 w-3.5 text-[#8B949E]" />
                      Tambah
                    </button>
                  </div>
                  {credits.length === 0 ? (
                    <p className="text-xs text-[#6E7681]">Belum ada credit ditambahkan.</p>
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
                          className="flex items-center justify-center rounded-[6px] border border-[#F85149]/30 bg-[#F85149]/10 text-[#F85149] transition hover:bg-[#F85149]/20 sm:col-span-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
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
                <div className="space-y-3 rounded-[8px] border border-[#30363D] bg-[#0D1117] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Box className="h-4 w-4 text-[#79C0FF]" />
                      <div>
                        <p className="text-xs font-semibold text-[#F0F2F5]">
                          3D Model (.GLB / .STL) — Three.js Viewport
                        </p>
                        <p className="font-mono text-[10px] text-[#6E7681]">
                          Disimpan di public/models/ (maks. 50 MB)
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {cadMeta.glbUrl && (
                        <span className="rounded-[4px] border border-[#238636]/35 bg-[#238636]/15 px-2 py-0.5 font-mono text-[10px] text-[#3FB950]">
                          GLB Terhubung
                        </span>
                      )}
                      {cadMeta.stlUrl && (
                        <span className="rounded-[4px] border border-[#2F81F7]/35 bg-[#2F81F7]/15 px-2 py-0.5 font-mono text-[10px] text-[#79C0FF]">
                          STL Terhubung
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>GLB Color URL (cadMeta.glbUrl — berwarna)</label>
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
                        className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#161B22] px-3 py-2 text-xs text-[#F0F2F5] transition hover:border-[#8B949E]/40"
                      >
                        <FolderOpen className="h-3.5 w-3.5 text-[#8B949E]" />
                        Pilih Model ({modelAssets.length})
                      </button>
                      <button
                        type="button"
                        disabled={uploadingModel}
                        onClick={() => modelFileRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#2F81F7] px-3 py-2 text-xs font-medium text-white transition hover:bg-[#388BFD] disabled:opacity-50"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {uploadingModel ? 'Uploading...' : 'Upload .GLB / .STL'}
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
                    <div className="space-y-1.5 rounded-[6px] border border-[#30363D] bg-[#14171D] p-2">
                      {modelAssets.length === 0 ? (
                        <p className="py-3 text-center text-xs text-[#6E7681]">
                          Belum ada file .glb/.stl di public/models/. Klik &quot;Upload .GLB /
                          .STL&quot; untuk menambahkan.
                        </p>
                      ) : (
                        <div className="grid max-h-44 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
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
                                className={`flex items-center justify-between gap-2 rounded-[6px] border px-2.5 py-2 text-left transition ${
                                  isSelected
                                    ? 'border-[#2F81F7] bg-[#2F81F7]/15'
                                    : 'border-[#21262D] bg-[#0D1117] hover:border-[#30363D]'
                                }`}
                              >
                                <div className="min-w-0">
                                  <p className="truncate font-mono text-xs text-[#F0F2F5]">
                                    {a.name}
                                  </p>
                                  <p className="truncate font-mono text-[10px] text-[#6E7681]">
                                    {a.url}
                                  </p>
                                </div>
                                <span className="shrink-0 font-mono text-[10px] text-[#8B949E]">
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
                      <label className={labelClass}>Model Size (opsional)</label>
                      <input
                        type="text"
                        value={cadMeta.modelSize || ''}
                        onChange={(e) => setCadMeta({ ...cadMeta, modelSize: e.target.value })}
                        placeholder="Contoh: 3.87 MB"
                        className={`${inputClass} font-mono`}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Triangle Count (opsional)</label>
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
                        placeholder="Contoh: 79342"
                        className={`${inputClass} font-mono`}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Body Count (opsional)</label>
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
                        placeholder="Contoh: 1"
                        className={`${inputClass} font-mono`}
                      />
                    </div>
                  </div>
                </div>

                {/* Standard CAD Engineering Metadata */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className={labelClass}>Software</label>
                    <input
                      value={cadMeta.software}
                      onChange={(e) => setCadMeta({ ...cadMeta, software: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Drawing Number</label>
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
                    <label className={labelClass}>Software Theme</label>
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

                <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
                  <div>
                    <label className={labelClass}>Dimensions (JSON array)</label>
                    <textarea
                      rows={5}
                      value={cadDimensionsJson}
                      onChange={(e) => setCadDimensionsJson(e.target.value)}
                      className={`${inputClass} font-mono text-[11px]`}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Feature Tree (JSON array)</label>
                    <textarea
                      rows={5}
                      value={cadTreeJson}
                      onChange={(e) => setCadTreeJson(e.target.value)}
                      className={`${inputClass} font-mono text-[11px]`}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>BOM Rows (JSON array)</label>
                    <textarea
                      rows={5}
                      value={cadBomJson}
                      onChange={(e) => setCadBomJson(e.target.value)}
                      className={`${inputClass} font-mono text-[11px]`}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Revision History (JSON array)</label>
                    <textarea
                      rows={5}
                      value={cadRevJson}
                      onChange={(e) => setCadRevJson(e.target.value)}
                      className={`${inputClass} font-mono text-[11px]`}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* WEB & APP DEV METADATA (SIMPLIFIED v3) */}
            {section === 'meta' && category === 'webdev' && (
              <div className="space-y-4">
                <div className="rounded-[8px] border border-[#21262D] bg-[#0D1117] px-3.5 py-2.5 text-[11px] text-[#8B949E]">
                  Screenshot utama, GIF demo, dan Credits proyek diatur di tab{' '}
                  <button
                    type="button"
                    onClick={() => setSection('media')}
                    className="font-medium text-[#79C0FF] hover:underline"
                  >
                    2. Media &amp; Credits
                  </button>
                  .
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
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
                    <label className={labelClass}>GitHub Repo URL</label>
                    <input
                      type="url"
                      value={webMeta.repoUrl || ''}
                      onChange={(e) => setWebMeta({ ...webMeta, repoUrl: e.target.value })}
                      placeholder="https://github.com/username/repo"
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>
                      Tech Stack (pisahkan koma — ikon otomatis tampil)
                    </label>
                    <input
                      type="text"
                      value={webStackText}
                      onChange={(e) => setWebStackText(e.target.value)}
                      placeholder="Next.js, React, TypeScript, Tailwind CSS, SQLite"
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Penjelasan Arsitektur</label>
                    <textarea
                      rows={5}
                      value={webMeta.architecture}
                      onChange={(e) => setWebMeta({ ...webMeta, architecture: e.target.value })}
                      placeholder="Jelaskan arsitektur aplikasi, alur data, dan keputusan teknis utama..."
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Key Highlights (satu poin per baris)</label>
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

            {/* DOKUMEN PDF / CSV METADATA (CLEAN v3) */}
            {section === 'meta' && category === 'admin-docs' && (
              <div className="space-y-4">
                {/* PDF / CSV Type Selector */}
                <div className="rounded-[8px] border border-[#30363D] bg-[#0D1117] p-4 space-y-4">
                  <div>
                    <label className={labelClass}>Tipe Dokumen *</label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setDocAppType('pdf')}
                        className={`flex items-center gap-2.5 rounded-[6px] border px-3.5 py-2.5 text-left transition ${
                          docAppType === 'pdf'
                            ? 'border-[#DC2626] bg-[#DC2626]/15 text-[#F0F2F5]'
                            : 'border-[#21262D] bg-[#161B22] text-[#8B949E] hover:border-[#30363D] hover:text-[#F0F2F5]'
                        }`}
                      >
                        <FileText className="h-4 w-4 shrink-0 text-[#F87171]" />
                        <div>
                          <p className="text-xs font-semibold">PDF Document</p>
                          <p className="font-mono text-[10px] text-[#8B949E]">
                            Native PDF Viewer (.pdf)
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDocAppType('csv')}
                        className={`flex items-center gap-2.5 rounded-[6px] border px-3.5 py-2.5 text-left transition ${
                          docAppType === 'csv'
                            ? 'border-[#107C41] bg-[#107C41]/15 text-[#F0F2F5]'
                            : 'border-[#21262D] bg-[#161B22] text-[#8B949E] hover:border-[#30363D] hover:text-[#F0F2F5]'
                        }`}
                      >
                        <FileSpreadsheet className="h-4 w-4 shrink-0 text-[#3FB950]" />
                        <div>
                          <p className="text-xs font-semibold">CSV Spreadsheet</p>
                          <p className="font-mono text-[10px] text-[#8B949E]">
                            Interactive Table Viewer (.csv)
                          </p>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Document File URL + Picker + Upload */}
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-[11px] font-medium text-[#8B949E]">
                        Document File URL (officeMeta.fileUrl)
                      </label>
                      {docFileUrl && (
                        <span
                          className={`rounded-[4px] border px-1.5 py-0.5 font-mono text-[10px] ${
                            docAppType === 'csv'
                              ? 'border-[#107C41]/40 bg-[#107C41]/15 text-[#3FB950]'
                              : 'border-[#DC2626]/40 bg-[#DC2626]/15 text-[#F87171]'
                          }`}
                        >
                          {docAppType.toUpperCase()} Terhubung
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
                        placeholder="/docs/sop-engineering.pdf atau /docs/bom-register.csv"
                        className={`${inputClass} flex-1 font-mono`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPicker((prev) => (prev === 'doc' ? null : 'doc'))}
                        className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#161B22] px-3 py-2 text-xs text-[#F0F2F5] transition hover:border-[#8B949E]/40"
                      >
                        <FolderOpen className="h-3.5 w-3.5 text-[#8B949E]" />
                        Pilih File ({docAssets.length})
                      </button>
                      <button
                        type="button"
                        disabled={uploadingDoc}
                        onClick={() => docFileRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#2F81F7] px-3 py-2 text-xs font-medium text-white transition hover:bg-[#388BFD] disabled:opacity-50"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {uploadingDoc ? 'Uploading...' : 'Upload .PDF / .CSV'}
                      </button>
                      <input
                        ref={docFileRef}
                        type="file"
                        accept=".pdf,.csv"
                        className="hidden"
                        onChange={(e) => void handleDocUpload(e.target.files?.[0])}
                      />
                    </div>
                    <p className="mt-1 font-mono text-[10px] text-[#6E7681]">
                      Disimpan otomatis ke public/docs/ (maks. 20 MB) &amp; mengisi downloadUrl +
                      fileSize.
                    </p>
                  </div>

                  {showPicker === 'doc' && (
                    <div className="space-y-1.5 rounded-[6px] border border-[#30363D] bg-[#14171D] p-2">
                      {docAssets.length === 0 ? (
                        <p className="py-3 text-center text-xs text-[#6E7681]">
                          Belum ada file .pdf / .csv di public/docs/. Klik &quot;Upload .PDF /
                          .CSV&quot; untuk menambahkan.
                        </p>
                      ) : (
                        <div className="grid max-h-44 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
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
                                className={`flex items-center justify-between gap-2 rounded-[6px] border px-2.5 py-2 text-left transition ${
                                  docFileUrl === a.url
                                    ? 'border-[#2F81F7] bg-[#2F81F7]/15'
                                    : 'border-[#21262D] bg-[#0D1117] hover:border-[#30363D]'
                                }`}
                              >
                                <div className="min-w-0">
                                  <p className="truncate font-mono text-xs text-[#F0F2F5]">
                                    {a.name}
                                  </p>
                                  <p className="truncate font-mono text-[10px] text-[#6E7681]">
                                    {a.url}
                                  </p>
                                </div>
                                <span
                                  className={`shrink-0 rounded-[4px] px-1.5 py-0.5 font-mono text-[10px] font-medium ${
                                    isCsv
                                      ? 'bg-[#107C41]/15 text-[#3FB950]'
                                      : 'bg-[#DC2626]/15 text-[#F87171]'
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
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Kode Dokumen (docCode)</label>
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
                    <label className={labelClass}>Ukuran File (fileSize — otomatis saat upload)</label>
                    <input
                      value={docFileSize}
                      onChange={(e) => setDocFileSize(e.target.value)}
                      placeholder="Contoh: 1.24 MB"
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2.5 border-t border-[#21262D] bg-[#161B22] px-5 py-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[6px] border border-[#30363D] bg-[#0D1117] px-3.5 py-1.5 text-xs font-medium text-[#F0F2F5] transition hover:border-[#8B949E]/40"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#2F81F7] px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#388BFD] disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Menyimpan...' : editingProject ? 'Simpan Perubahan' : 'Buat Proyek'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
