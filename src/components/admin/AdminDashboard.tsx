'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Box,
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
  CATEGORY_SHORT_LABELS,
  formatBytes,
  isDocUrl,
  isImageUrl,
  isModelUrl,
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

const STATUS_META: Record<string, { label: string; dotClass: string; textClass: string }> = {
  completed: {
    label: 'Completed',
    dotClass: 'bg-[#4CC38A]',
    textClass: 'text-[#4CC38A]',
  },
  'in-progress': {
    label: 'In progress',
    dotClass: 'bg-[#D29922]',
    textClass: 'text-[#D29922]',
  },
  concept: {
    label: 'Concept',
    dotClass: 'bg-[#85858B]',
    textClass: 'text-[#A1A1A6]',
  },
  archived: {
    label: 'Archived',
    dotClass: 'bg-[#85858B]',
    textClass: 'text-[#85858B]',
  },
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
        fetch('/api/projects', { cache: 'no-store' }),
        fetch('/api/profile', { cache: 'no-store' }),
        fetch('/api/settings', { cache: 'no-store' }),
        fetch('/api/upload', { cache: 'no-store' }),
        fetch('/api/export-info', { cache: 'no-store' }),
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
      notify('Gagal memuat data dari API lokal', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  const refreshMedia = useCallback(async () => {
    const res = await fetch('/api/upload', { cache: 'no-store' });
    if (res.ok) {
      const d = await res.json();
      setAssets(Array.isArray(d.assets) ? d.assets : []);
    }
  }, []);

  const refreshExportInfo = useCallback(async () => {
    const res = await fetch('/api/export-info', { cache: 'no-store' });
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
        notify('Gagal memperbarui status featured', 'error');
        return;
      }
      const updated = (await res.json()) as ProjectItem;
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      void refreshExportInfo();
      notify(
        nextValue
          ? `"${updated.title}" dijadikan Featured`
          : `"${updated.title}" dihapus dari Featured`,
        'success'
      );
    } catch {
      notify('Kesalahan jaringan', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/projects/${deleteTarget.id}`, {
        method: 'DELETE',
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(data?.error || 'Gagal menghapus proyek', 'error');
        return;
      }
      setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      await Promise.all([refreshMedia(), refreshExportInfo()]);
      const deletedCount = Array.isArray(data?.deletedFiles) ? data.deletedFiles.length : 0;
      const msg =
        deletedCount > 0
          ? `Proyek "${deleteTarget.title}" dihapus (${deletedCount} file di public/ ikut dihapus)`
          : `Proyek "${deleteTarget.title}" dihapus`;
      notify(msg, 'success');
      setDeleteTarget(null);
    } catch {
      notify('Kesalahan jaringan saat menghapus', 'error');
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
    <div className="min-h-screen bg-[#141415] text-[#EDEDED]">
      {/* Local-Only Status Strip */}
      <div className="border-b border-[#EDEDED]/[0.08] bg-[#0F0F10]">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 px-6 py-2.5 text-[12px] sm:px-8 lg:px-10">
          <div className="flex items-center gap-2 text-[#A1A1A6]">
            <ShieldAlert className="h-4 w-4 shrink-0 text-[#D29922]" strokeWidth={1.5} />
            <span>
              Local Admin Mode — dikecualikan dari static export{' '}
              <code className="rounded-[4px] border border-[#EDEDED]/[0.08] bg-[#19191B] px-1.5 py-0.5 font-mono text-[12px] text-[#EDEDED]">
                out/
              </code>{' '}
              di Netlify
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-[4px] border border-[#EDEDED]/[0.08] bg-[#19191B] px-2 py-1 font-mono text-[12px] text-[#85858B]">
              Driver:{' '}
              <span className="text-[#EDEDED]">
                {exportInfo?.storageDriver ?? settings.storageDriver}
              </span>
            </span>
            <button
              type="button"
              onClick={() => void loadAll()}
              className="inline-flex items-center gap-2 rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#232325] px-3 py-1.5 text-[12px] font-medium text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#EDEDED]/[0.16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
            >
              <RefreshCw
                className={`h-4 w-4 text-[#A1A1A6] ${loading ? 'animate-spin' : ''}`}
                strokeWidth={1.5}
              />
              Sync
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <main className="mx-auto w-full max-w-[1440px] px-6 py-8 sm:px-8 lg:px-10">
        {/* Header & Tab Bar */}
        <div className="mb-6 border-b border-[#EDEDED]/[0.08]">
          <div className="flex flex-col gap-4 pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[12px] text-[#85858B]">
                Local CMS · SQLite + JSON mirror
              </p>
              <h1 className="mt-1 text-[28px] font-medium leading-[1.15] text-[#EDEDED]">
                My Repo CMS Studio
              </h1>
              <p className="mt-2 text-[14px] text-[#A1A1A6]">
                Kelola model 3D (.glb/.stl), proyek Web &amp; App Dev, dokumen PDF/CSV, dan
                konfigurasi deploy
              </p>
            </div>
            <button
              type="button"
              onClick={() => openNewModal('cad')}
              className="inline-flex items-center gap-2 self-start rounded-[8px] bg-[#EDEDED] px-4 py-2 text-[13px] font-medium text-[#141415] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#DCDCE0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF] sm:self-auto"
            >
              <Plus className="h-4 w-4" strokeWidth={1.5} />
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
                  className={`inline-flex items-center gap-2 border-b-2 px-3 py-3 text-[13px] font-medium transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF] ${
                    isActive
                      ? 'border-[#C9BFFF] text-[#EDEDED]'
                      : 'border-transparent text-[#A1A1A6] hover:border-[#EDEDED]/[0.16] hover:text-[#EDEDED]'
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.5} />
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && (
                    <span className="rounded-[4px] border border-[#EDEDED]/[0.08] bg-[#232325] px-2 py-0.5 font-mono text-[12px] tabular-nums text-[#85858B]">
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Loading skeleton (calm static placeholders) */}
        {loading && projects.length === 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-28 rounded-[12px] border border-[#EDEDED]/[0.08] bg-[#232325]"
              />
            ))}
          </div>
        ) : (
          <>
            {/* TAB 1: DASHBOARD */}
            {activeTab === 'dashboard' && (
              <div className="space-y-6">
                {/* Workspace KPI cards — clean numbers only */}
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  <div className="rounded-[12px] border border-[#EDEDED]/[0.08] bg-[#19191B] p-5">
                    <p className="text-[13px] font-normal text-[#A1A1A6]">3D Design</p>
                    <p className="mt-2 font-mono text-[28px] font-medium leading-none tabular-nums text-[#EDEDED]">
                      {counts.cad}
                    </p>
                    <p className="mt-2 font-mono text-[12px] tabular-nums text-[#85858B]">
                      {modelAssetsCount} model .glb/.stl lokal
                    </p>
                  </div>
                  <div className="rounded-[12px] border border-[#EDEDED]/[0.08] bg-[#19191B] p-5">
                    <p className="text-[13px] font-normal text-[#A1A1A6]">Web &amp; App Dev</p>
                    <p className="mt-2 font-mono text-[28px] font-medium leading-none tabular-nums text-[#EDEDED]">
                      {counts.webdev}
                    </p>
                    <p className="mt-2 font-mono text-[12px] text-[#85858B]">
                      Gallery &amp; Engineering Blog
                    </p>
                  </div>
                  <div className="rounded-[12px] border border-[#EDEDED]/[0.08] bg-[#19191B] p-5">
                    <p className="text-[13px] font-normal text-[#A1A1A6]">Dokumen</p>
                    <p className="mt-2 font-mono text-[28px] font-medium leading-none tabular-nums text-[#EDEDED]">
                      {counts['admin-docs']}
                    </p>
                    <p className="mt-2 font-mono text-[12px] tabular-nums text-[#85858B]">
                      {docAssetsCount} file PDF &amp; CSV lokal
                    </p>
                  </div>
                  <div className="rounded-[12px] border border-[#EDEDED]/[0.08] bg-[#19191B] p-5">
                    <p className="text-[13px] font-normal text-[#A1A1A6]">Featured</p>
                    <p className="mt-2 font-mono text-[28px] font-medium leading-none tabular-nums text-[#EDEDED]">
                      {counts.featured}
                    </p>
                    <p className="mt-2 font-mono text-[12px] tabular-nums text-[#85858B]">
                      Dari {counts.all} total proyek
                    </p>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="rounded-[12px] border border-[#EDEDED]/[0.08] bg-[#19191B] p-6">
                  <h2 className="mb-4 text-[14px] font-medium text-[#EDEDED]">Quick actions</h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <button
                      type="button"
                      onClick={() => openNewModal('cad')}
                      className="flex items-start gap-3 rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#141415] p-4 text-left transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#EDEDED]/[0.16] hover:bg-[#232325] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
                    >
                      <Plus className="mt-0.5 h-4 w-4 shrink-0 text-[#A1A1A6]" strokeWidth={1.5} />
                      <div>
                        <p className="text-[13px] font-medium text-[#EDEDED]">New 3D Design</p>
                        <p className="mt-1 text-[12px] text-[#85858B]">
                          GLB/STL Model, Blueprint, BOM
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => openNewModal('webdev')}
                      className="flex items-start gap-3 rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#141415] p-4 text-left transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#EDEDED]/[0.16] hover:bg-[#232325] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
                    >
                      <Plus className="mt-0.5 h-4 w-4 shrink-0 text-[#A1A1A6]" strokeWidth={1.5} />
                      <div>
                        <p className="text-[13px] font-medium text-[#EDEDED]">
                          New Web &amp; App Dev
                        </p>
                        <p className="mt-1 text-[12px] text-[#85858B]">
                          Screenshots/GIF, Architecture, Stack
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => openNewModal('admin-docs')}
                      className="flex items-start gap-3 rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#141415] p-4 text-left transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#EDEDED]/[0.16] hover:bg-[#232325] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
                    >
                      <Plus className="mt-0.5 h-4 w-4 shrink-0 text-[#A1A1A6]" strokeWidth={1.5} />
                      <div>
                        <p className="text-[13px] font-medium text-[#EDEDED]">
                          New Dokumen PDF/CSV
                        </p>
                        <p className="mt-1 text-[12px] text-[#85858B]">
                          Upload file .pdf atau .csv
                        </p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Export & Storage Summary */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <div className="rounded-[12px] border border-[#EDEDED]/[0.08] bg-[#19191B] p-6">
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="text-[14px] font-medium text-[#EDEDED]">
                        Ringkasan data JSON
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('deploy')}
                        className="text-[13px] font-medium text-[#A1A1A6] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-[#EDEDED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
                      >
                        Deploy &amp; DB →
                      </button>
                    </div>
                    <div className="space-y-2">
                      {(exportInfo?.dataFiles ?? []).map((f) => (
                        <div
                          key={f.name}
                          className="flex items-center justify-between rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#141415] px-4 py-2.5 text-[13px]"
                        >
                          <span className="font-mono text-[12px] text-[#EDEDED]">
                            data/{f.name}
                          </span>
                          <span className="font-mono text-[12px] tabular-nums text-[#85858B]">
                            {formatBytes(f.sizeBytes)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-[12px] border border-[#EDEDED]/[0.08] bg-[#19191B] p-6">
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="text-[14px] font-medium text-[#EDEDED]">
                        Aset media &amp; build target
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('media')}
                        className="text-[13px] font-medium text-[#A1A1A6] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-[#EDEDED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
                      >
                        Media Library →
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div className="rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#141415] p-4">
                        <p className="text-[12px] text-[#A1A1A6]">3D Models</p>
                        <p className="mt-2 font-mono text-lg font-medium tabular-nums text-[#EDEDED]">
                          {modelAssetsCount}
                        </p>
                        <p className="mt-1 font-mono text-[12px] text-[#85858B]">public/models</p>
                      </div>
                      <div className="rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#141415] p-4">
                        <p className="text-[12px] text-[#A1A1A6]">Docs</p>
                        <p className="mt-2 font-mono text-lg font-medium tabular-nums text-[#EDEDED]">
                          {docAssetsCount}
                        </p>
                        <p className="mt-1 font-mono text-[12px] text-[#85858B]">public/docs</p>
                      </div>
                      <div className="rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#141415] p-4">
                        <p className="text-[12px] text-[#A1A1A6]">Uploads</p>
                        <p className="mt-2 font-mono text-lg font-medium tabular-nums text-[#EDEDED]">
                          {exportInfo?.uploads.count ?? 0}
                        </p>
                        <p className="mt-1 font-mono text-[12px] tabular-nums text-[#85858B]">
                          {formatBytes(exportInfo?.uploads.totalBytes ?? 0)}
                        </p>
                      </div>
                      <div className="rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#141415] p-4">
                        <p className="text-[12px] text-[#A1A1A6]">Samples</p>
                        <p className="mt-2 font-mono text-lg font-medium tabular-nums text-[#EDEDED]">
                          {exportInfo?.samples.count ?? 0}
                        </p>
                        <p className="mt-1 font-mono text-[12px] tabular-nums text-[#85858B]">
                          {formatBytes(exportInfo?.samples.totalBytes ?? 0)}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 flex items-center gap-2 rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#141415] px-4 py-2.5 text-[12px] text-[#A1A1A6]">
                      <UploadCloud
                        className="h-4 w-4 shrink-0 text-[#85858B]"
                        strokeWidth={1.5}
                      />
                      <span>
                        Netlify:{' '}
                        <code className="font-mono text-[#EDEDED]">npm run build:static</code> →{' '}
                        <code className="font-mono text-[#EDEDED]">out/</code>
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
                <div className="flex flex-col gap-4 rounded-[12px] border border-[#EDEDED]/[0.08] bg-[#19191B] p-4 md:flex-row md:items-center md:justify-between">
                  <div className="flex flex-wrap gap-2">
                    {(['all', 'cad', 'webdev', 'admin-docs'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setFilterCategory(cat)}
                        className={`inline-flex items-center gap-2 rounded-[8px] border px-3 py-2 text-[13px] font-medium transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF] ${
                          filterCategory === cat
                            ? 'border-[#C9BFFF] bg-[#232325] text-[#EDEDED]'
                            : 'border-[#EDEDED]/[0.08] bg-[#141415] text-[#A1A1A6] hover:border-[#EDEDED]/[0.16] hover:text-[#EDEDED]'
                        }`}
                      >
                        <span>{cat === 'all' ? 'Semua' : CATEGORY_SHORT_LABELS[cat]}</span>
                        <span className="font-mono text-[12px] tabular-nums text-[#85858B]">
                          {cat === 'all' ? counts.all : counts[cat]}
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 md:w-64">
                      <Search
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#85858B]"
                        strokeWidth={1.5}
                      />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari proyek"
                        className="w-full rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#232325] py-2 pl-9 pr-3 text-[13px] text-[#EDEDED] placeholder-[#85858B] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#EDEDED]/[0.16] focus:border-[#C9BFFF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        openNewModal(filterCategory === 'all' ? 'cad' : filterCategory)
                      }
                      className="inline-flex items-center gap-2 rounded-[8px] bg-[#EDEDED] px-4 py-2 text-[13px] font-medium text-[#141415] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#DCDCE0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
                    >
                      <Plus className="h-4 w-4" strokeWidth={1.5} />
                      Tambah Proyek
                    </button>
                  </div>
                </div>

                {/* Projects Table */}
                <div className="overflow-hidden rounded-[12px] border border-[#EDEDED]/[0.08] bg-[#19191B]">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[780px] text-left text-[13px]">
                      <thead className="border-b border-[#EDEDED]/[0.08] bg-[#141415] text-[12px] font-medium text-[#85858B]">
                        <tr>
                          <th className="px-4 py-3 font-medium">Proyek</th>
                          <th className="px-4 py-3 font-medium">Workspace</th>
                          <th className="px-4 py-3 font-medium">Status</th>
                          <th className="px-4 py-3 text-right font-medium">Order</th>
                          <th className="px-4 py-3 text-center font-medium">Featured</th>
                          <th className="px-4 py-3 text-right font-medium">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EDEDED]/[0.08]">
                        {filteredProjects.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="px-4 py-12 text-center text-[#85858B]">
                              Tidak ada proyek yang cocok dengan filter
                            </td>
                          </tr>
                        ) : (
                          filteredProjects.map((project) => {
                            const cadExtended = project.cadMeta as ExtendedCadMeta | undefined;
                            const hasGlb = Boolean(cadExtended?.glbUrl);
                            const hasStl = Boolean(cadExtended?.stlUrl);
                            const docMeta = project.officeMeta as
                              | Partial<DocOfficeMeta>
                              | undefined;
                            const docType =
                              project.category === 'admin-docs'
                                ? docMeta?.appType === 'csv'
                                  ? 'CSV'
                                  : 'PDF'
                                : null;
                            const statusMeta = STATUS_META[project.status] ?? STATUS_META.archived;

                            return (
                              <tr
                                key={project.id}
                                className="transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#232325]/60"
                              >
                                <td className="px-4 py-3">
                                  <div className="flex items-center gap-3">
                                    <div className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#0F0F10]">
                                      {project.thumbnail && isImageUrl(project.thumbnail) ? (
                                        <img
                                          src={project.thumbnail}
                                          alt={project.title}
                                          className="h-full w-full object-contain p-1"
                                        />
                                      ) : hasGlb || hasStl ? (
                                        <Box className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
                                      ) : docType ? (
                                        <FileText
                                          className="h-4 w-4 text-[#A1A1A6]"
                                          strokeWidth={1.5}
                                        />
                                      ) : (
                                        <ImageIcon
                                          className="h-4 w-4 text-[#85858B]"
                                          strokeWidth={1.5}
                                        />
                                      )}
                                    </div>
                                    <div className="min-w-0">
                                      <p className="truncate font-medium text-[#EDEDED]">
                                        {project.title}
                                      </p>
                                      <div className="mt-1 flex flex-wrap items-center gap-2">
                                        <p className="truncate font-mono text-[12px] text-[#85858B]">
                                          /{project.category}/{project.slug}
                                        </p>
                                        {hasGlb && (
                                          <span className="inline-flex items-center rounded-[4px] border border-[#EDEDED]/[0.08] bg-[#232325] px-1.5 py-0.5 font-mono text-[12px] text-[#A1A1A6]">
                                            GLB
                                          </span>
                                        )}
                                        {hasStl && (
                                          <span className="inline-flex items-center rounded-[4px] border border-[#EDEDED]/[0.08] bg-[#232325] px-1.5 py-0.5 font-mono text-[12px] text-[#A1A1A6]">
                                            STL
                                          </span>
                                        )}
                                        {docType && (
                                          <span
                                            className={`inline-flex items-center rounded-[4px] border px-1.5 py-0.5 font-mono text-[12px] ${
                                              docType === 'CSV'
                                                ? 'border-[#4CC38A]/30 bg-[#4CC38A]/10 text-[#4CC38A]'
                                                : 'border-[#E5484D]/30 bg-[#E5484D]/10 text-[#E5484D]'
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
                                  <span className="inline-flex rounded-[4px] border border-[#EDEDED]/[0.08] bg-[#232325] px-2 py-0.5 font-mono text-[12px] text-[#A1A1A6]">
                                    {CATEGORY_SHORT_LABELS[project.category] ?? project.category}
                                  </span>
                                </td>
                                <td className="px-4 py-3">
                                  <span
                                    className={`inline-flex items-center gap-2 rounded-[4px] border border-[#EDEDED]/[0.08] bg-[#141415] px-2 py-0.5 font-mono text-[12px] ${statusMeta.textClass}`}
                                  >
                                    <span
                                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${statusMeta.dotClass}`}
                                    />
                                    {statusMeta.label}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-right font-mono text-[13px] tabular-nums text-[#A1A1A6]">
                                  {project.order}
                                </td>
                                <td className="px-4 py-3 text-center">
                                  <button
                                    type="button"
                                    onClick={() => void handleToggleFeatured(project)}
                                    className={`inline-flex h-8 w-8 items-center justify-center rounded-[8px] border transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF] ${
                                      project.featured
                                        ? 'border-[#D29922]/40 bg-[#D29922]/10 text-[#D29922]'
                                        : 'border-[#EDEDED]/[0.08] bg-[#141415] text-[#85858B] hover:border-[#EDEDED]/[0.16] hover:text-[#EDEDED]'
                                    }`}
                                    title="Toggle featured"
                                    aria-label="Toggle featured"
                                  >
                                    <Star
                                      className="h-4 w-4"
                                      strokeWidth={1.5}
                                      fill={project.featured ? 'currentColor' : 'none'}
                                    />
                                  </button>
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <div className="inline-flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => openEditModal(project)}
                                      className="inline-flex items-center gap-2 rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#232325] px-3 py-1.5 text-[12px] font-medium text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#EDEDED]/[0.16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
                                    >
                                      <Pencil
                                        className="h-4 w-4 text-[#A1A1A6]"
                                        strokeWidth={1.5}
                                      />
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDeleteTarget(project)}
                                      className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#E5484D]/30 bg-[#E5484D]/10 text-[#E5484D] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#E5484D]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
                                      title="Hapus proyek"
                                      aria-label="Hapus proyek"
                                    >
                                      <Trash2 className="h-4 w-4" strokeWidth={1.5} />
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
                onDataChanged={loadAll}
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
          void refreshMedia();
          void refreshExportInfo();
        }}
        onNotify={notify}
      />

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F0F10]/80 p-4">
          <div className="w-full max-w-md rounded-[16px] border border-[#EDEDED]/[0.16] bg-[#19191B] p-6">
            <div className="mb-3 flex items-center gap-2 text-[#E5484D]">
              <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              <h3 className="text-[15px] font-medium text-[#EDEDED]">Hapus proyek?</h3>
            </div>
            <p className="text-[13px] leading-relaxed text-[#A1A1A6]">
              Anda yakin ingin menghapus{' '}
              <span className="font-medium text-[#EDEDED]">{deleteTarget.title}</span>? Data akan
              dihapus dari penyimpanan aktif secara permanen.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#232325] px-4 py-2 text-[13px] font-medium text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#EDEDED]/[0.16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="rounded-[8px] bg-[#E5484D] px-4 py-2 text-[13px] font-medium text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#E5484D]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF] disabled:opacity-50"
              >
                {deleting ? 'Menghapus' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-[60] rounded-[8px] border bg-[#19191B] px-4 py-3 text-[13px] font-medium ${
            toast.type === 'success'
              ? 'border-[#4CC38A]/40 text-[#4CC38A]'
              : 'border-[#E5484D]/40 text-[#E5484D]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
