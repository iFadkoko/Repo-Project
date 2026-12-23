'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Box,
  Code2,
  Database,
  FileText,
  FolderKanban,
  Image as ImageIcon,
  LayoutDashboard,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  ShieldAlert,
  Star,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import type {
  PortfolioProfile,
  ProjectItem,
  SiteSettings,
} from '@/types/portfolio';
import { DeployDbPanel } from './DeployDbPanel';
import { MediaLibrary } from './MediaLibrary';
import { ProfileSettingsEditor } from './ProfileSettingsEditor';
import { ProjectFormModal } from './ProjectFormModal';
import {
  CATEGORY_BADGE_CLASSES,
  CATEGORY_SHORT_LABELS,
  formatBytes,
  isDocUrl,
  isImageUrl,
  isModelUrl,
  STATUS_BADGE_CLASSES,
  type AdminCategory,
  type AdminTab,
  type DocOfficeMeta,
  type ExportInfo,
  type ExtendedCadMeta,
  type MediaAsset,
} from './types';

interface ToastState {
  id: number;
  message: string;
  type: 'success' | 'error';
}

const DEFAULT_PROFILE: PortfolioProfile = {
  name: '',
  role: '',
  tagline: '',
  bio: '',
  location: '',
  email: '',
  github: '',
  dribbble: '',
  linkedin: '',
  website: '',
  skills: [],
};

const DEFAULT_SETTINGS: SiteSettings = {
  siteName: 'My Repo',
  siteSubtitle: '',
  defaultCadTheme: 'autocad',
  storageDriver: 'sqlite',
  repoUrl: 'https://github.com/iFadkoko/Repo-Project.git',
  netlifySiteUrl: '',
  footerNote: '',
  drawingStandard: 'ISO',
};

function toAdminCategory(cat: string): AdminCategory {
  if (cat === 'cad' || cat === 'webdev' || cat === 'admin-docs') return cat;
  return 'cad';
}

export function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [profile, setProfile] = useState<PortfolioProfile>(DEFAULT_PROFILE);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [exportInfo, setExportInfo] = useState<ExportInfo | null>(null);

  // Filters
  const [filterCategory, setFilterCategory] = useState<'all' | AdminCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectItem | null>(null);
  const [defaultModalCategory, setDefaultModalCategory] = useState<AdminCategory>('cad');

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<ProjectItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Toast
  const [toast, setToast] = useState<ToastState | null>(null);

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToast({ id, message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3500);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [projRes, profRes, setRes, mediaRes, expRes] = await Promise.all([
        fetch('/api/projects'),
        fetch('/api/profile'),
        fetch('/api/settings'),
        fetch('/api/upload'),
        fetch('/api/export-info'),
      ]);

      if (projRes.ok) {
        const d = await projRes.json();
        setProjects(Array.isArray(d.projects) ? d.projects : []);
      }
      if (profRes.ok) {
        setProfile(await profRes.json());
      }
      if (setRes.ok) {
        setSettings(await setRes.json());
      }
      if (mediaRes.ok) {
        const d = await mediaRes.json();
        setAssets(Array.isArray(d.assets) ? d.assets : []);
      }
      if (expRes.ok) {
        setExportInfo(await expRes.json());
      }
    } catch {
      notify('Gagal memuat data dari API lokal.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  const refreshMedia = useCallback(async () => {
    const res = await fetch('/api/upload');
    if (res.ok) {
      const d = await res.json();
      setAssets(Array.isArray(d.assets) ? d.assets : []);
    }
  }, []);

  const refreshExportInfo = useCallback(async () => {
    const res = await fetch('/api/export-info');
    if (res.ok) {
      setExportInfo(await res.json());
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const counts = useMemo(() => {
    return projects.reduce(
      (acc, p) => {
        if (p.category === 'cad' || p.category === 'webdev' || p.category === 'admin-docs') {
          acc.all += 1;
          acc[p.category] += 1;
          if (p.featured) acc.featured += 1;
        }
        return acc;
      },
      { all: 0, cad: 0, webdev: 0, 'admin-docs': 0, featured: 0 }
    );
  }, [projects]);

  const modelAssetsCount = useMemo(
    () => assets.filter((a) => a.source === 'models' || isModelUrl(a.url)).length,
    [assets]
  );

  const docAssetsCount = useMemo(
    () => assets.filter((a) => a.source === 'docs' || isDocUrl(a.url)).length,
    [assets]
  );

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      if (p.category !== 'cad' && p.category !== 'webdev' && p.category !== 'admin-docs') {
        return false;
      }
      if (filterCategory !== 'all' && p.category !== filterCategory) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [projects, filterCategory, searchQuery]);

  const openNewModal = (category: AdminCategory) => {
    setEditingProject(null);
    setDefaultModalCategory(category);
    setModalOpen(true);
  };

  const openEditModal = (project: ProjectItem) => {
    setEditingProject(project);
    setDefaultModalCategory(toAdminCategory(project.category));
    setModalOpen(true);
  };

  const handleToggleFeatured = async (project: ProjectItem) => {
    const nextValue = !project.featured;
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ featured: nextValue }),
      });
      if (!res.ok) {
        notify('Gagal memperbarui status featured.', 'error');
        return;
      }
      const updated = (await res.json()) as ProjectItem;
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      void refreshExportInfo();
      notify(
        nextValue
          ? `"${updated.title}" dijadikan Featured.`
          : `"${updated.title}" dihapus dari Featured.`,
        'success'
      );
    } catch {
      notify('Kesalahan jaringan.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/projects/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        notify('Gagal menghapus proyek.', 'error');
        return;
      }
      setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      void refreshExportInfo();
      notify(`Proyek "${deleteTarget.title}" dihapus.`, 'success');
      setDeleteTarget(null);
    } catch {
      notify('Kesalahan jaringan saat menghapus.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const tabs: { id: AdminTab; label: string; count?: number; icon: typeof LayoutDashboard }[] = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { id: 'projects', label: 'Projects', count: counts.all, icon: FolderKanban },
    { id: 'media', label: 'Media, 3D & Docs', count: assets.length, icon: ImageIcon },
    { id: 'profile', label: 'Profile & Settings', icon: Settings2 },
    { id: 'deploy', label: 'Database & Deploy', icon: Database },
  ];

  return (
    <div className="min-h-screen bg-[#0D1117] text-[#F0F2F5]">
      {/* Local-Only Status Strip */}
      <div className="border-b border-[#21262D] bg-[#161B22] px-4 py-2">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-[#8B949E]">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#D29922]" />
            <span>
              Local Admin Mode — Otomatis dikecualikan dari static export{' '}
              <code className="rounded-[4px] border border-[#30363D] bg-[#0D1117] px-1 py-0.5 font-mono text-[11px] text-[#F0F2F5]">
                out/
              </code>{' '}
              di Netlify.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-[4px] border border-[#30363D] bg-[#0D1117] px-2 py-0.5 font-mono text-[10px] font-medium uppercase text-[#8B949E]">
              Driver:{' '}
              <span className="text-[#79C0FF]">
                {exportInfo?.storageDriver ?? settings.storageDriver}
              </span>
            </span>
            <button
              type="button"
              onClick={() => void loadAll()}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#0D1117] px-2.5 py-1 text-[11px] font-medium text-[#F0F2F5] transition hover:border-[#8B949E]/40"
            >
              <RefreshCw className={`h-3 w-3 text-[#8B949E] ${loading ? 'animate-spin' : ''}`} />
              Sync
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Header & Primer-style Tab Bar */}
        <div className="mb-6 border-b border-[#21262D]">
          <div className="flex flex-col gap-3 pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#6E7681]">
                LOCAL CMS · SQLITE + JSON MIRROR
              </p>
              <h1 className="mt-1 text-xl font-semibold tracking-tight text-[#F0F2F5]">
                My Repo CMS Studio
              </h1>
              <p className="mt-0.5 text-xs text-[#8B949E]">
                Kelola model 3D (.glb/.stl), proyek Web &amp; App Dev, dokumen PDF/CSV, dan konfigurasi deploy.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openNewModal('cad')}
              className="inline-flex items-center gap-1.5 self-start rounded-[6px] bg-[#2F81F7] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#388BFD] sm:self-auto"
            >
              <Plus className="h-3.5 w-3.5" />
              Proyek Baru
            </button>
          </div>

          <div className="-mb-px flex flex-wrap gap-1 overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-medium transition ${
                    isActive
                      ? 'border-[#2F81F7] text-[#F0F2F5]'
                      : 'border-transparent text-[#8B949E] hover:border-[#30363D] hover:text-[#F0F2F5]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                  {typeof tab.count === 'number' && (
                    <span className="rounded-[4px] border border-[#21262D] bg-[#161B22] px-1.5 py-0.5 font-mono text-[10px] text-[#8B949E]">
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Loading skeleton */}
        {loading && projects.length === 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-[8px] border border-[#21262D] bg-[#14171D]"
              />
            ))}
          </div>
        ) : (
          <>
            {/* TAB 1: DASHBOARD */}
            {activeTab === 'dashboard' && (
              <div className="space-y-5">
                {/* Workspace KPI cards — 3 categories + Featured */}
                <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
                  <div className="rounded-[8px] border border-[#21262D] bg-[#14171D] p-4">
                    <div className="flex items-center justify-between text-[#8B949E]">
                      <span className="font-mono text-[11px] uppercase">3D Design</span>
                      <Box className="h-3.5 w-3.5 text-[#79C0FF]" />
                    </div>
                    <p className="mt-2 font-mono text-2xl font-semibold text-[#F0F2F5]">
                      {counts.cad}
                    </p>
                    <p className="mt-1 text-[11px] text-[#6E7681]">
                      {modelAssetsCount} model .glb/.stl lokal
                    </p>
                  </div>
                  <div className="rounded-[8px] border border-[#21262D] bg-[#14171D] p-4">
                    <div className="flex items-center justify-between text-[#8B949E]">
                      <span className="font-mono text-[11px] uppercase">Web &amp; App Dev</span>
                      <Code2 className="h-3.5 w-3.5 text-[#3FB950]" />
                    </div>
                    <p className="mt-2 font-mono text-2xl font-semibold text-[#F0F2F5]">
                      {counts.webdev}
                    </p>
                    <p className="mt-1 text-[11px] text-[#6E7681]">Gallery &amp; Engineering Blog</p>
                  </div>
                  <div className="rounded-[8px] border border-[#21262D] bg-[#14171D] p-4">
                    <div className="flex items-center justify-between text-[#8B949E]">
                      <span className="font-mono text-[11px] uppercase">Dokumen</span>
                      <FileText className="h-3.5 w-3.5 text-[#D2A8FF]" />
                    </div>
                    <p className="mt-2 font-mono text-2xl font-semibold text-[#F0F2F5]">
                      {counts['admin-docs']}
                    </p>
                    <p className="mt-1 text-[11px] text-[#6E7681]">
                      {docAssetsCount} file PDF &amp; CSV lokal
                    </p>
                  </div>
                  <div className="rounded-[8px] border border-[#21262D] bg-[#14171D] p-4">
                    <div className="flex items-center justify-between text-[#8B949E]">
                      <span className="font-mono text-[11px] uppercase">Featured</span>
                      <Star className="h-3.5 w-3.5 text-[#E3B341]" />
                    </div>
                    <p className="mt-2 font-mono text-2xl font-semibold text-[#F0F2F5]">
                      {counts.featured}
                    </p>
                    <p className="mt-1 text-[11px] text-[#6E7681]">Dari {counts.all} total proyek</p>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="rounded-[8px] border border-[#21262D] bg-[#14171D] p-5">
                  <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#8B949E]">
                    Quick Actions
                  </h2>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <button
                      type="button"
                      onClick={() => openNewModal('cad')}
                      className="flex items-center gap-3 rounded-[6px] border border-[#21262D] bg-[#161B22] p-3.5 text-left transition hover:border-[#30363D] hover:bg-[#1C2128]"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[#2F81F7]/30 bg-[#2F81F7]/10 text-[#79C0FF]">
                        <Plus className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-[#F0F2F5]">New 3D Design</p>
                        <p className="text-[11px] text-[#8B949E]">GLB/STL Model, Blueprint, BOM</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => openNewModal('webdev')}
                      className="flex items-center gap-3 rounded-[6px] border border-[#21262D] bg-[#161B22] p-3.5 text-left transition hover:border-[#30363D] hover:bg-[#1C2128]"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[#238636]/35 bg-[#238636]/15 text-[#3FB950]">
                        <Plus className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-[#F0F2F5]">New Web &amp; App Dev</p>
                        <p className="text-[11px] text-[#8B949E]">
                          Screenshots/GIF, Architecture, Stack
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => openNewModal('admin-docs')}
                      className="flex items-center gap-3 rounded-[6px] border border-[#21262D] bg-[#161B22] p-3.5 text-left transition hover:border-[#30363D] hover:bg-[#1C2128]"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[#8957E5]/35 bg-[#8957E5]/15 text-[#D2A8FF]">
                        <Plus className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-[#F0F2F5]">New Dokumen PDF/CSV</p>
                        <p className="text-[11px] text-[#8B949E]">Upload file .PDF atau .CSV</p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Export & Storage Summary */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <div className="rounded-[8px] border border-[#21262D] bg-[#14171D] p-5">
                    <div className="mb-3 flex items-center justify-between">
                      <h2 className="text-sm font-semibold text-[#F0F2F5]">Ringkasan Data JSON</h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('deploy')}
                        className="text-xs text-[#2F81F7] hover:underline"
                      >
                        Deploy &amp; DB →
                      </button>
                    </div>
                    <div className="space-y-2">
                      {(exportInfo?.dataFiles ?? []).map((f) => (
                        <div
                          key={f.name}
                          className="flex items-center justify-between rounded-[6px] border border-[#21262D] bg-[#0D1117] px-3 py-2 text-xs"
                        >
                          <span className="font-mono text-[#F0F2F5]">data/{f.name}</span>
                          <span className="font-mono text-[#8B949E]">
                            {formatBytes(f.sizeBytes)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-[8px] border border-[#21262D] bg-[#14171D] p-5">
                    <div className="mb-3 flex items-center justify-between">
                      <h2 className="text-sm font-semibold text-[#F0F2F5]">
                        Aset Media &amp; Build Target
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('media')}
                        className="text-xs text-[#2F81F7] hover:underline"
                      >
                        Media Library →
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
                      <div className="rounded-[6px] border border-[#21262D] bg-[#0D1117] p-3">
                        <p className="text-[11px] text-[#8B949E]">3D Models</p>
                        <p className="mt-1 font-mono text-base font-semibold text-[#79C0FF]">
                          {modelAssetsCount}
                        </p>
                        <p className="font-mono text-[10px] text-[#6E7681]">public/models</p>
                      </div>
                      <div className="rounded-[6px] border border-[#21262D] bg-[#0D1117] p-3">
                        <p className="text-[11px] text-[#8B949E]">Docs</p>
                        <p className="mt-1 font-mono text-base font-semibold text-[#D2A8FF]">
                          {docAssetsCount}
                        </p>
                        <p className="font-mono text-[10px] text-[#6E7681]">public/docs</p>
                      </div>
                      <div className="rounded-[6px] border border-[#21262D] bg-[#0D1117] p-3">
                        <p className="text-[11px] text-[#8B949E]">Uploads</p>
                        <p className="mt-1 font-mono text-base font-semibold text-[#3FB950]">
                          {exportInfo?.uploads.count ?? 0}
                        </p>
                        <p className="font-mono text-[10px] text-[#6E7681]">
                          {formatBytes(exportInfo?.uploads.totalBytes ?? 0)}
                        </p>
                      </div>
                      <div className="rounded-[6px] border border-[#21262D] bg-[#0D1117] p-3">
                        <p className="text-[11px] text-[#8B949E]">Samples</p>
                        <p className="mt-1 font-mono text-base font-semibold text-[#F0F2F5]">
                          {exportInfo?.samples.count ?? 0}
                        </p>
                        <p className="font-mono text-[10px] text-[#6E7681]">
                          {formatBytes(exportInfo?.samples.totalBytes ?? 0)}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center gap-2 rounded-[6px] border border-[#21262D] bg-[#0D1117] px-3 py-2 text-[11px] text-[#8B949E]">
                      <UploadCloud className="h-3.5 w-3.5 shrink-0 text-[#3FB950]" />
                      <span>
                        Netlify:{' '}
                        <code className="font-mono text-[#3FB950]">npm run build:static</code> →{' '}
                        <code className="font-mono text-[#F0F2F5]">out/</code>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: PROJECTS MANAGER */}
            {activeTab === 'projects' && (
              <div className="space-y-4">
                {/* Filter Toolbar */}
                <div className="flex flex-col gap-3 rounded-[8px] border border-[#21262D] bg-[#14171D] p-3.5 md:flex-row md:items-center md:justify-between">
                  <div className="flex flex-wrap gap-1.5">
                    {(['all', 'cad', 'webdev', 'admin-docs'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setFilterCategory(cat)}
                        className={`rounded-[6px] border px-2.5 py-1.5 text-xs font-medium transition ${
                          filterCategory === cat
                            ? 'border-[#2F81F7]/50 bg-[#2F81F7]/15 text-[#F0F2F5]'
                            : 'border-[#21262D] bg-[#161B22] text-[#8B949E] hover:border-[#30363D] hover:text-[#F0F2F5]'
                        }`}
                      >
                        {cat === 'all' ? 'Semua' : CATEGORY_SHORT_LABELS[cat]} (
                        {cat === 'all' ? counts.all : counts[cat]})
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 md:w-64">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6E7681]" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari judul, slug, tag..."
                        className="w-full rounded-[6px] border border-[#30363D] bg-[#0D1117] py-1.5 pl-8 pr-3 text-xs text-[#F0F2F5] placeholder-[#6E7681] focus:border-[#2F81F7] focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        openNewModal(filterCategory === 'all' ? 'cad' : filterCategory)
                      }
                      className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#2F81F7] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#388BFD]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Tambah Proyek
                    </button>
                  </div>
                </div>

                {/* Projects Table */}
                <div className="overflow-hidden rounded-[8px] border border-[#21262D] bg-[#14171D]">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[780px] text-left text-xs">
                      <thead className="border-b border-[#21262D] bg-[#161B22] font-mono text-[11px] uppercase tracking-wider text-[#8B949E]">
                        <tr>
                          <th className="px-4 py-3 font-medium">Proyek</th>
                          <th className="px-4 py-3 font-medium">Workspace</th>
                          <th className="px-4 py-3 font-medium">Status</th>
                          <th className="px-4 py-3 text-center font-medium">Order</th>
                          <th className="px-4 py-3 text-center font-medium">Featured</th>
                          <th className="px-4 py-3 text-right font-medium">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#21262D]">
                        {filteredProjects.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="px-4 py-12 text-center text-[#8B949E]">
                              Tidak ada proyek yang cocok dengan filter saat ini.
                            </td>
                          </tr>
                        ) : (
                          filteredProjects.map((project) => {
                            const cadExtended = project.cadMeta as ExtendedCadMeta | undefined;
                            const hasGlb = Boolean(cadExtended?.glbUrl);
                            const hasStl = Boolean(cadExtended?.stlUrl);
                            const docMeta = project.officeMeta as Partial<DocOfficeMeta> | undefined;
                            const docType =
                              project.category === 'admin-docs'
                                ? docMeta?.appType === 'csv'
                                  ? 'CSV'
                                  : 'PDF'
                                : null;

                            return (
                              <tr
                                key={project.id}
                                className="transition hover:bg-[#161B22]/70"
                              >
                                <td className="px-4 py-3">
                                  <div className="flex items-center gap-3">
                                    <div className="flex h-11 w-15 shrink-0 items-center justify-center overflow-hidden rounded-[6px] border border-[#30363D] bg-[#0D1117]">
                                      {project.thumbnail && isImageUrl(project.thumbnail) ? (
                                        <img
                                          src={project.thumbnail}
                                          alt={project.title}
                                          className="h-full w-full object-contain p-0.5"
                                        />
                                      ) : hasGlb || hasStl ? (
                                        <Box className="h-4 w-4 text-[#79C0FF]" />
                                      ) : docType ? (
                                        <FileText
                                          className={`h-4 w-4 ${
                                            docType === 'CSV'
                                              ? 'text-[#3FB950]'
                                              : 'text-[#60A5FA]'
                                          }`}
                                        />
                                      ) : (
                                        <ImageIcon className="h-4 w-4 text-[#6E7681]" />
                                      )}
                                    </div>
                                    <div className="min-w-0">
                                      <p className="truncate font-medium text-[#F0F2F5]">
                                        {project.title}
                                      </p>
                                      <div className="mt-0.5 flex items-center gap-1.5">
                                        <p className="truncate font-mono text-[11px] text-[#6E7681]">
                                          /{project.category}/{project.slug}
                                        </p>
                                        {hasGlb && (
                                          <span className="inline-flex items-center gap-1 rounded-[4px] border border-[#2F81F7]/30 bg-[#2F81F7]/10 px-1.5 py-0.5 font-mono text-[9px] font-medium text-[#79C0FF]">
                                            GLB
                                          </span>
                                        )}
                                        {hasStl && (
                                          <span className="inline-flex items-center gap-1 rounded-[4px] border border-[#2F81F7]/30 bg-[#2F81F7]/10 px-1.5 py-0.5 font-mono text-[9px] font-medium text-[#79C0FF]">
                                            STL
                                          </span>
                                        )}
                                        {docType && (
                                          <span
                                            className={`inline-flex items-center rounded-[4px] border px-1.5 py-0.5 font-mono text-[9px] font-medium ${
                                              docType === 'CSV'
                                                ? 'border-[#107C41]/40 bg-[#107C41]/15 text-[#3FB950]'
                                                : 'border-[#DC2626]/40 bg-[#DC2626]/15 text-[#F87171]'
                                            }`}
                                          >
                                            {docType}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-4 py-3">
                                  <span
                                    className={`inline-flex rounded-[4px] border px-2 py-0.5 font-mono text-[10px] font-medium ${
                                      CATEGORY_BADGE_CLASSES[project.category] ??
                                      'border-[#30363D] bg-[#21262D] text-[#8B949E]'
                                    }`}
                                  >
                                    {CATEGORY_SHORT_LABELS[project.category] ?? project.category}
                                  </span>
                                </td>
                                <td className="px-4 py-3">
                                  <span
                                    className={`inline-flex rounded-[4px] border px-2 py-0.5 font-mono text-[10px] font-medium capitalize ${
                                      STATUS_BADGE_CLASSES[project.status] ??
                                      STATUS_BADGE_CLASSES.archived
                                    }`}
                                  >
                                    {project.status}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-center font-mono text-[#8B949E]">
                                  {project.order}
                                </td>
                                <td className="px-4 py-3 text-center">
                                  <button
                                    type="button"
                                    onClick={() => void handleToggleFeatured(project)}
                                    className={`inline-flex h-7 w-7 items-center justify-center rounded-[6px] border transition ${
                                      project.featured
                                        ? 'border-[#D29922]/40 bg-[#D29922]/15 text-[#E3B341]'
                                        : 'border-[#30363D] bg-[#0D1117] text-[#6E7681] hover:text-[#F0F2F5]'
                                    }`}
                                    title="Toggle featured"
                                  >
                                    <Star
                                      className="h-3.5 w-3.5"
                                      fill={project.featured ? 'currentColor' : 'none'}
                                    />
                                  </button>
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => openEditModal(project)}
                                      className="inline-flex items-center gap-1 rounded-[6px] border border-[#30363D] bg-[#161B22] px-2.5 py-1.5 text-[11px] font-medium text-[#F0F2F5] transition hover:border-[#8B949E]/40"
                                    >
                                      <Pencil className="h-3 w-3 text-[#8B949E]" />
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDeleteTarget(project)}
                                      className="inline-flex items-center gap-1 rounded-[6px] border border-[#F85149]/30 bg-[#F85149]/10 px-2 py-1.5 text-[11px] font-medium text-[#F85149] transition hover:bg-[#F85149]/20"
                                      title="Hapus proyek"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: MEDIA LIBRARY */}
            {activeTab === 'media' && (
              <MediaLibrary
                assets={assets}
                onRefresh={async () => {
                  await refreshMedia();
                  await refreshExportInfo();
                }}
                onNotify={notify}
              />
            )}

            {/* TAB 4: PROFILE & SETTINGS */}
            {activeTab === 'profile' && (
              <ProfileSettingsEditor
                profile={profile}
                settings={settings}
                onSaved={(nextProfile, nextSettings) => {
                  setProfile(nextProfile);
                  setSettings(nextSettings);
                  void refreshExportInfo();
                }}
                onNotify={notify}
              />
            )}

            {/* TAB 5: DATABASE & DEPLOY */}
            {activeTab === 'deploy' && (
              <DeployDbPanel
                exportInfo={exportInfo}
                onRefresh={refreshExportInfo}
                onNotify={notify}
              />
            )}
          </>
        )}
      </main>

      {/* Create / Edit Project Modal */}
      <ProjectFormModal
        open={modalOpen}
        editingProject={editingProject}
        defaultCategory={defaultModalCategory}
        assets={assets}
        onClose={() => setModalOpen(false)}
        onAssetUploaded={async () => {
          await refreshMedia();
          await refreshExportInfo();
        }}
        onSaved={(saved, isNew) => {
          setProjects((prev) => {
            const next = isNew
              ? [...prev, saved]
              : prev.map((p) => (p.id === saved.id ? saved : p));
            return [...next].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
          });
          void refreshExportInfo();
        }}
        onNotify={notify}
      />

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[8px] border border-[#30363D] bg-[#14171D] p-5 shadow-2xl">
            <div className="mb-3 flex items-center gap-2.5 text-[#F85149]">
              <AlertTriangle className="h-4 w-4" />
              <h3 className="text-sm font-semibold text-[#F0F2F5]">Hapus Proyek?</h3>
            </div>
            <p className="text-xs leading-relaxed text-[#8B949E]">
              Anda yakin ingin menghapus{' '}
              <span className="font-semibold text-[#F0F2F5]">{deleteTarget.title}</span>? Data akan
              dihapus dari penyimpanan aktif secara permanen.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-[6px] border border-[#30363D] bg-[#161B22] px-3 py-1.5 text-xs font-medium text-[#F0F2F5] transition hover:border-[#8B949E]/40"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="rounded-[6px] bg-[#DA3633] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#F85149] disabled:opacity-50"
              >
                {deleting ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-[60] rounded-[6px] border px-3.5 py-2 text-xs font-medium shadow-xl ${
            toast.type === 'success'
              ? 'border-[#238636]/50 bg-[#0D1117] text-[#3FB950]'
              : 'border-[#F85149]/50 bg-[#0D1117] text-[#F85149]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
