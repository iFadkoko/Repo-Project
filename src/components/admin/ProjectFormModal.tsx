'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Box,
  FileCode,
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
  GalleryMeta,
  OfficeAppType,
  OfficeMeta,
  ProjectCredit,
  ProjectItem,
  ProjectStatus,
  WebMeta,
  WorkspaceCategory,
} from '@/types/portfolio';
import {
  CATEGORY_LABELS,
  formatBytes,
  isImageUrl,
  isStlUrl,
  OFFICE_TEMPLATES,
  type ExtendedCadMeta,
  type MediaAsset,
} from './types';

interface ProjectFormModalProps {
  open: boolean;
  editingProject: ProjectItem | null;
  defaultCategory?: WorkspaceCategory;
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
  stack: ['Next.js 15', 'TypeScript', 'Tailwind CSS'],
  liveUrl: '',
  repoUrl: 'https://github.com/iFadkoko/Repo-Project',
  architecture: 'App Router + Modular Storage Adapter + Static Export',
  metrics: [
    { label: 'Lighthouse', value: '99' },
    { label: 'Build Time', value: '18s' },
  ],
  endpoints: [{ method: 'GET', path: '/api/projects', description: 'List projects' }],
  codeSnippet: {
    filename: 'example.ts',
    language: 'typescript',
    code: 'export const status = "ready";',
  },
  previewColor: '#2F81F7',
  highlights: ['Responsive UI', 'Strict TypeScript'],
};

const DEFAULT_OFFICE_META: OfficeMeta = {
  appType: 'word',
  docCode: 'DOC-2026-001',
  version: 'v1.0',
  author: 'Raka Pratama',
  department: 'Engineering',
  ...(OFFICE_TEMPLATES.word as Partial<OfficeMeta>),
};

const DEFAULT_GALLERY_META: GalleryMeta = {
  renderEngine: 'Blender Cycles',
  resolution: '3840 × 2160 (4K)',
  polycount: '240k tris',
  lighting: '3-Point Studio HDRI',
  creditRole: '3D Modeling, Shading & Lighting',
  camera: '85mm f/4.0',
  softwareUsed: ['SolidWorks', 'Blender 4.2'],
  aspectRatio: '16:9',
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
  const [showPicker, setShowPicker] = useState<'thumbnail' | 'stl' | null>(null);
  const [uploadingQuick, setUploadingQuick] = useState(false);
  const [uploadingStl, setUploadingStl] = useState(false);
  const quickFileRef = useRef<HTMLInputElement>(null);
  const stlFileRef = useRef<HTMLInputElement>(null);

  // Base fields
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState<WorkspaceCategory>(defaultCategory);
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

  // CAD Meta (including 3D .stl fields)
  const [cadMeta, setCadMeta] = useState<ExtendedCadMeta>(DEFAULT_CAD_META);
  const [cadDimensionsJson, setCadDimensionsJson] = useState('');
  const [cadBomJson, setCadBomJson] = useState('');
  const [cadTreeJson, setCadTreeJson] = useState('');
  const [cadRevJson, setCadRevJson] = useState('');

  // Web Meta
  const [webMeta, setWebMeta] = useState<WebMeta>(DEFAULT_WEB_META);
  const [webStackText, setWebStackText] = useState('');
  const [webHighlightsText, setWebHighlightsText] = useState('');
  const [webMetricsJson, setWebMetricsJson] = useState('');
  const [webEndpointsJson, setWebEndpointsJson] = useState('');

  // Office Meta
  const [officeAppType, setOfficeAppType] = useState<OfficeAppType>('word');
  const [officeDocCode, setOfficeDocCode] = useState('DOC-2026-001');
  const [officeVersion, setOfficeVersion] = useState('v1.0');
  const [officeAuthor, setOfficeAuthor] = useState('Raka Pratama');
  const [officeDepartment, setOfficeDepartment] = useState('Engineering');
  const [officeContentJson, setOfficeContentJson] = useState('');

  // Gallery Meta
  const [galleryMeta, setGalleryMeta] = useState<GalleryMeta>(DEFAULT_GALLERY_META);
  const [gallerySoftwareText, setGallerySoftwareText] = useState('');

  useEffect(() => {
    if (!open) return;
    setSection('base');
    setShowPicker(null);

    if (editingProject) {
      setTitle(editingProject.title);
      setSlug(editingProject.slug);
      setSubtitle(editingProject.subtitle);
      setCategory(editingProject.category);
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
      setWebMetricsJson(JSON.stringify(wm.metrics ?? [], null, 2));
      setWebEndpointsJson(JSON.stringify(wm.endpoints ?? [], null, 2));

      const om = editingProject.officeMeta ?? DEFAULT_OFFICE_META;
      setOfficeAppType(om.appType);
      setOfficeDocCode(om.docCode);
      setOfficeVersion(om.version);
      setOfficeAuthor(om.author);
      setOfficeDepartment(om.department);
      const contentOnly: Record<string, unknown> = {};
      if (om.wordSections) contentOnly.wordSections = om.wordSections;
      if (om.excelSheets) contentOnly.excelSheets = om.excelSheets;
      if (om.pptSlides) contentOnly.pptSlides = om.pptSlides;
      if (om.visioNodes) contentOnly.visioNodes = om.visioNodes;
      if (om.visioEdges) contentOnly.visioEdges = om.visioEdges;
      setOfficeContentJson(
        JSON.stringify(
          Object.keys(contentOnly).length > 0 ? contentOnly : OFFICE_TEMPLATES[om.appType],
          null,
          2
        )
      );

      const gm = editingProject.galleryMeta ?? DEFAULT_GALLERY_META;
      setGalleryMeta(gm);
      setGallerySoftwareText((gm.softwareUsed ?? []).join(', '));
    } else {
      const cat = defaultCategory;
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
          : cat === 'admin-docs'
          ? '/samples/office-word-sop.svg'
          : '/samples/gallery-gearbox-render.svg'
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
      setWebMetricsJson(JSON.stringify(DEFAULT_WEB_META.metrics, null, 2));
      setWebEndpointsJson(JSON.stringify(DEFAULT_WEB_META.endpoints ?? [], null, 2));

      setOfficeAppType('word');
      setOfficeDocCode('DOC-2026-NEW');
      setOfficeVersion('v1.0');
      setOfficeAuthor('Raka Pratama');
      setOfficeDepartment('Engineering');
      setOfficeContentJson(JSON.stringify(OFFICE_TEMPLATES.word, null, 2));

      setGalleryMeta(DEFAULT_GALLERY_META);
      setGallerySoftwareText((DEFAULT_GALLERY_META.softwareUsed ?? []).join(', '));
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

  const handleStlUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingStl(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('category', 'cad');
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Gagal mengunggah file .STL.', 'error');
        return;
      }
      const formattedSize = typeof data.size === 'number' ? formatBytes(data.size) : undefined;
      setCadMeta((prev) => ({
        ...prev,
        stlUrl: data.url,
        modelSize: formattedSize || prev.modelSize,
      }));
      if (!downloadUrl.trim()) {
        setDownloadUrl(data.url);
      }
      onNotify(`Model 3D .STL diunggah: ${data.url}`, 'success');
      await onAssetUploaded();
    } catch {
      onNotify('Kesalahan jaringan saat upload .STL.', 'error');
    } finally {
      setUploadingStl(false);
      if (stlFileRef.current) stlFileRef.current.value = '';
    }
  };

  const applyOfficeTemplate = (app: OfficeAppType) => {
    setOfficeAppType(app);
    setOfficeContentJson(JSON.stringify(OFFICE_TEMPLATES[app], null, 2));
    onNotify(`Template starter ${app.toUpperCase()} dimuat.`, 'success');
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
          typeof cadMeta.triangleCount === 'number' && Number.isFinite(cadMeta.triangleCount) && cadMeta.triangleCount > 0
            ? Math.round(cadMeta.triangleCount)
            : undefined,
        bodyCount:
          typeof cadMeta.bodyCount === 'number' && Number.isFinite(cadMeta.bodyCount) && cadMeta.bodyCount > 0
            ? Math.round(cadMeta.bodyCount)
            : undefined,
        dimensions: dims.data,
        bomRows: bom.data,
        featureTree: tree.data,
        revisionHistory: rev.data,
      };
      payload.cadMeta = cleanedCadMeta;
    } else if (category === 'webdev') {
      const metrics = safeParseJson<WebMeta['metrics']>(webMetricsJson, 'Web Metrics');
      const endpoints = safeParseJson<WebMeta['endpoints']>(webEndpointsJson, 'Web Endpoints');
      if (!metrics.ok) return onNotify(metrics.error, 'error');
      if (!endpoints.ok) return onNotify(endpoints.error, 'error');

      payload.webMeta = {
        ...webMeta,
        stack: webStackText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        highlights: webHighlightsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        metrics: metrics.data,
        endpoints: endpoints.data,
      };
    } else if (category === 'admin-docs') {
      const parsed = safeParseJson<Record<string, unknown>>(officeContentJson, 'Office Content');
      if (!parsed.ok) return onNotify(parsed.error, 'error');
      payload.officeMeta = {
        appType: officeAppType,
        docCode: officeDocCode.trim(),
        version: officeVersion.trim(),
        author: officeAuthor.trim(),
        department: officeDepartment.trim(),
        ...parsed.data,
      };
    } else if (category === 'gallery') {
      payload.galleryMeta = {
        ...galleryMeta,
        softwareUsed: gallerySoftwareText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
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

  const stlAssets = assets.filter((a) => isStlUrl(a.url));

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
              Workspace: <span className="text-[#79C0FF]">{CATEGORY_LABELS[category]}</span>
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
                  ? '3D CAD'
                  : category === 'webdev'
                  ? 'WebDev'
                  : category === 'admin-docs'
                  ? 'Office'
                  : 'Gallery'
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
                    onChange={(e) => setCategory(e.target.value as WorkspaceCategory)}
                    className={inputClass}
                  >
                    <option value="cad">3D CAD Engineering (/cad)</option>
                    <option value="webdev">Web Dev Studio (/webdev)</option>
                    <option value="admin-docs">Dokumen Office (/admin-docs)</option>
                    <option value="gallery">3D Gallery (/gallery)</option>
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
                    placeholder="SolidCraft, 3D STL, CNC"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Download URL (opsional)</label>
                  <input
                    type="text"
                    value={downloadUrl}
                    onChange={(e) => setDownloadUrl(e.target.value)}
                    placeholder="/models/wrc-steering-wheel.stl"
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
                  <label className={labelClass}>Thumbnail Utama</label>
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

                {/* Additional Images */}
                <div>
                  <label className={labelClass}>Daftar Gambar Tambahan (satu URL per baris)</label>
                  <textarea
                    rows={3}
                    value={imagesText}
                    onChange={(e) => setImagesText(e.target.value)}
                    placeholder="/samples/gallery-gearbox-render.svg"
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

            {section === 'meta' && category === 'cad' && (
              <div className="space-y-4">
                {/* 3D .STL Model Section */}
                <div className="space-y-3 rounded-[8px] border border-[#30363D] bg-[#0D1117] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Box className="h-4 w-4 text-[#79C0FF]" />
                      <div>
                        <p className="text-xs font-semibold text-[#F0F2F5]">
                          3D Model (.STL) — Three.js Viewport
                        </p>
                        <p className="font-mono text-[10px] text-[#6E7681]">
                          Disimpan di public/models/ (maks. 50 MB)
                        </p>
                      </div>
                    </div>
                    {cadMeta.stlUrl && (
                      <span className="rounded-[4px] border border-[#238636]/35 bg-[#238636]/15 px-2 py-0.5 font-mono text-[10px] text-[#3FB950]">
                        STL Terhubung
                      </span>
                    )}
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
                    <label className={labelClass}>STL / GLB File URL (cadMeta.stlUrl)</label>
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
                        onClick={() => setShowPicker((prev) => (prev === 'stl' ? null : 'stl'))}
                        className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#161B22] px-3 py-2 text-xs text-[#F0F2F5] transition hover:border-[#8B949E]/40"
                      >
                        <FolderOpen className="h-3.5 w-3.5 text-[#8B949E]" />
                        Pilih .STL ({stlAssets.length})
                      </button>
                      <button
                        type="button"
                        disabled={uploadingStl}
                        onClick={() => stlFileRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#2F81F7] px-3 py-2 text-xs font-medium text-white transition hover:bg-[#388BFD] disabled:opacity-50"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {uploadingStl ? 'Uploading...' : 'Upload .STL'}
                      </button>
                      <input
                        ref={stlFileRef}
                        type="file"
                        accept=".stl,.glb,.gltf"
                        className="hidden"
                        onChange={(e) => void handleStlUpload(e.target.files?.[0])}
                      />
                    </div>
                  </div>

                  {showPicker === 'stl' && (
                    <div className="space-y-1.5 rounded-[6px] border border-[#30363D] bg-[#14171D] p-2">
                      {stlAssets.length === 0 ? (
                        <p className="py-3 text-center text-xs text-[#6E7681]">
                          Belum ada file .stl di public/models/. Klik &quot;Upload .STL&quot; untuk menambahkan.
                        </p>
                      ) : (
                        <div className="grid max-h-44 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                          {stlAssets.map((a) => (
                            <button
                              key={a.url}
                              type="button"
                              onClick={() => {
                                setCadMeta((prev) => ({
                                  ...prev,
                                  stlUrl: a.url,
                                  modelSize: formatBytes(a.size),
                                }));
                                if (!downloadUrl.trim()) setDownloadUrl(a.url);
                                setShowPicker(null);
                              }}
                              className={`flex items-center justify-between gap-2 rounded-[6px] border px-2.5 py-2 text-left transition ${
                                cadMeta.stlUrl === a.url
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
                          ))}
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

            {section === 'meta' && category === 'webdev' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Tech Stack (pisahkan koma)</label>
                    <input
                      value={webStackText}
                      onChange={(e) => setWebStackText(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Preview Accent Color</label>
                    <input
                      value={webMeta.previewColor || ''}
                      onChange={(e) => setWebMeta({ ...webMeta, previewColor: e.target.value })}
                      placeholder="#2F81F7"
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Live URL</label>
                    <input
                      value={webMeta.liveUrl || ''}
                      onChange={(e) => setWebMeta({ ...webMeta, liveUrl: e.target.value })}
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Repo URL</label>
                    <input
                      value={webMeta.repoUrl || ''}
                      onChange={(e) => setWebMeta({ ...webMeta, repoUrl: e.target.value })}
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Architecture Summary</label>
                    <textarea
                      rows={2}
                      value={webMeta.architecture}
                      onChange={(e) => setWebMeta({ ...webMeta, architecture: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Highlights (satu per baris)</label>
                    <textarea
                      rows={2}
                      value={webHighlightsText}
                      onChange={(e) => setWebHighlightsText(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
                  <div>
                    <label className={labelClass}>Metrics (JSON array)</label>
                    <textarea
                      rows={5}
                      value={webMetricsJson}
                      onChange={(e) => setWebMetricsJson(e.target.value)}
                      className={`${inputClass} font-mono text-[11px]`}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>API Endpoints (JSON array)</label>
                    <textarea
                      rows={5}
                      value={webEndpointsJson}
                      onChange={(e) => setWebEndpointsJson(e.target.value)}
                      className={`${inputClass} font-mono text-[11px]`}
                    />
                  </div>
                </div>
                <div className="space-y-2.5 rounded-[8px] border border-[#21262D] bg-[#0D1117] p-3.5">
                  <label className="text-xs font-semibold text-[#F0F2F5]">Code Snippet</label>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      placeholder="Filename (e.g. api.ts)"
                      value={webMeta.codeSnippet?.filename || ''}
                      onChange={(e) =>
                        setWebMeta({
                          ...webMeta,
                          codeSnippet: {
                            filename: e.target.value,
                            language: webMeta.codeSnippet?.language || 'typescript',
                            code: webMeta.codeSnippet?.code || '',
                          },
                        })
                      }
                      className={`${inputClass} font-mono`}
                    />
                    <input
                      placeholder="Language (typescript)"
                      value={webMeta.codeSnippet?.language || ''}
                      onChange={(e) =>
                        setWebMeta({
                          ...webMeta,
                          codeSnippet: {
                            filename: webMeta.codeSnippet?.filename || 'snippet.ts',
                            language: e.target.value,
                            code: webMeta.codeSnippet?.code || '',
                          },
                        })
                      }
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                  <textarea
                    rows={4}
                    placeholder="Paste contoh kode di sini..."
                    value={webMeta.codeSnippet?.code || ''}
                    onChange={(e) =>
                      setWebMeta({
                        ...webMeta,
                        codeSnippet: {
                          filename: webMeta.codeSnippet?.filename || 'snippet.ts',
                          language: webMeta.codeSnippet?.language || 'typescript',
                          code: e.target.value,
                        },
                      })
                    }
                    className={`${inputClass} font-mono text-[11px]`}
                  />
                </div>
              </div>
            )}

            {section === 'meta' && category === 'admin-docs' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className={labelClass}>Aplikasi Office</label>
                    <select
                      value={officeAppType}
                      onChange={(e) => setOfficeAppType(e.target.value as OfficeAppType)}
                      className={inputClass}
                    >
                      <option value="word">Microsoft Word (SOP)</option>
                      <option value="excel">Microsoft Excel (Register/Sheet)</option>
                      <option value="powerpoint">Microsoft PowerPoint (Slides)</option>
                      <option value="visio">Microsoft Visio (Flowchart)</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Kode Dokumen</label>
                    <input
                      value={officeDocCode}
                      onChange={(e) => setOfficeDocCode(e.target.value)}
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Versi</label>
                    <input
                      value={officeVersion}
                      onChange={(e) => setOfficeVersion(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Penulis (Author)</label>
                    <input
                      value={officeAuthor}
                      onChange={(e) => setOfficeAuthor(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Departemen</label>
                    <input
                      value={officeDepartment}
                      onChange={(e) => setOfficeDepartment(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* Starter Templates */}
                <div className="flex flex-wrap items-center gap-2 rounded-[6px] border border-[#21262D] bg-[#0D1117] p-3">
                  <span className="text-[11px] font-medium text-[#8B949E]">Starter Template:</span>
                  {(['word', 'excel', 'powerpoint', 'visio'] as const).map((app) => (
                    <button
                      key={app}
                      type="button"
                      onClick={() => applyOfficeTemplate(app)}
                      className={`rounded-[6px] border px-2.5 py-1 text-[11px] font-medium capitalize transition ${
                        officeAppType === app
                          ? 'border-[#2F81F7]/50 bg-[#2F81F7]/15 text-[#F0F2F5]'
                          : 'border-[#30363D] bg-[#161B22] text-[#8B949E] hover:text-[#F0F2F5]'
                      }`}
                    >
                      Muat {app}
                    </button>
                  ))}
                </div>

                <div>
                  <label className={labelClass}>
                    Struktur Konten Office (JSON: wordSections / excelSheets / pptSlides / visioNodes & visioEdges)
                  </label>
                  <textarea
                    rows={12}
                    value={officeContentJson}
                    onChange={(e) => setOfficeContentJson(e.target.value)}
                    className={`${inputClass} font-mono text-[11px] leading-relaxed`}
                  />
                </div>
              </div>
            )}

            {section === 'meta' && category === 'gallery' && (
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Render Engine</label>
                  <input
                    value={galleryMeta.renderEngine}
                    onChange={(e) =>
                      setGalleryMeta({ ...galleryMeta, renderEngine: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Resolusi</label>
                  <input
                    value={galleryMeta.resolution}
                    onChange={(e) =>
                      setGalleryMeta({ ...galleryMeta, resolution: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Polycount</label>
                  <input
                    value={galleryMeta.polycount || ''}
                    onChange={(e) => setGalleryMeta({ ...galleryMeta, polycount: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Aspect Ratio</label>
                  <input
                    value={galleryMeta.aspectRatio || ''}
                    onChange={(e) =>
                      setGalleryMeta({ ...galleryMeta, aspectRatio: e.target.value })
                    }
                    placeholder="16:9"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Lighting Setup</label>
                  <input
                    value={galleryMeta.lighting || ''}
                    onChange={(e) => setGalleryMeta({ ...galleryMeta, lighting: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Camera</label>
                  <input
                    value={galleryMeta.camera || ''}
                    onChange={(e) => setGalleryMeta({ ...galleryMeta, camera: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Credit Role</label>
                  <input
                    value={galleryMeta.creditRole}
                    onChange={(e) =>
                      setGalleryMeta({ ...galleryMeta, creditRole: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Software Used (pisahkan koma)</label>
                  <input
                    value={gallerySoftwareText}
                    onChange={(e) => setGallerySoftwareText(e.target.value)}
                    placeholder="SolidWorks, Blender Cycles, Photoshop"
                    className={inputClass}
                  />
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
