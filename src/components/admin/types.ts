import type {
  CadMeta,
  CategoryCounts,
  OfficeAppType,
  WorkspaceCategory,
} from '@/types/portfolio';

export type AdminTab =
  | 'dashboard'
  | 'projects'
  | 'media'
  | 'profile'
  | 'deploy';

export interface MediaAsset {
  url: string;
  name: string;
  folder: string;
  size: number;
  modifiedAt: string;
  source: 'uploads' | 'samples' | 'models';
}

export interface ExtendedCadMeta extends CadMeta {
  stlUrl?: string;
  modelSize?: string;
  triangleCount?: number;
  bodyCount?: number;
}

export interface DataFileStat {
  name: string;
  sizeBytes: number;
  lastModified: string | null;
  exists: boolean;
}

export interface ExportInfo {
  storageDriver: 'sqlite' | 'json' | 'supabase';
  configuredDriver: string;
  counts: CategoryCounts & { featured: number };
  dataFiles: DataFileStat[];
  uploads: { count: number; totalBytes: number };
  samples: { count: number; totalBytes: number };
  netlify: {
    buildCommand: string;
    publishDir: string;
    excludedRoutes: string[];
    repoUrl: string;
    netlifySiteUrl: string;
  };
  generatedAt: string;
}

export const CATEGORY_LABELS: Record<WorkspaceCategory, string> = {
  cad: '3D CAD Engineering',
  webdev: 'Web Dev Studio',
  'admin-docs': 'Dokumen Office',
  gallery: '3D Gallery',
};

export const CATEGORY_SHORT_LABELS: Record<WorkspaceCategory, string> = {
  cad: 'CAD',
  webdev: 'WebDev',
  'admin-docs': 'Office',
  gallery: 'Gallery',
};

export const CATEGORY_BADGE_CLASSES: Record<WorkspaceCategory, string> = {
  cad: 'bg-[#2F81F7]/10 text-[#79C0FF] border-[#2F81F7]/30',
  webdev: 'bg-[#238636]/15 text-[#3FB950] border-[#238636]/35',
  'admin-docs': 'bg-[#8957E5]/15 text-[#D2A8FF] border-[#8957E5]/35',
  gallery: 'bg-[#D29922]/15 text-[#E3B341] border-[#D29922]/35',
};

export const STATUS_BADGE_CLASSES: Record<string, string> = {
  completed: 'bg-[#238636]/15 text-[#3FB950] border-[#238636]/35',
  'in-progress': 'bg-[#D29922]/15 text-[#E3B341] border-[#D29922]/35',
  archived: 'bg-[#21262D] text-[#8B949E] border-[#30363D]',
  concept: 'bg-[#8957E5]/15 text-[#D2A8FF] border-[#8957E5]/35',
};

export const OFFICE_TEMPLATES: Record<
  OfficeAppType,
  Record<string, unknown>
> = {
  word: {
    wordSections: [
      {
        id: 'sec-1',
        heading: '1. Tujuan & Ruang Lingkup',
        content: 'Menetapkan standar penyusunan dokumentasi teknik dan prosedur revisi.',
        bullets: [
          'Berlaku untuk seluruh gambar kerja produksi.',
          'Wajib verifikasi QC sebelum rilis.',
        ],
        callout: 'Pastikan kode revisi sesuai dengan Master Register Excel.',
      },
      {
        id: 'sec-2',
        heading: '2. Matriks Revisi',
        content: 'Berikut klasifikasi perubahan teknis yang memerlukan persetujuan.',
        table: {
          headers: ['Kode Rev', 'Jenis Perubahan', 'Approval'],
          rows: [
            ['A', 'Rilis perdana untuk prototipe', 'Engineer'],
            ['B', 'Revisi toleransi & material', 'Lead Engineer'],
          ],
        },
      },
    ],
  },
  excel: {
    excelSheets: [
      {
        name: 'Master Register',
        columns: ['No', 'Kode Dok', 'Nama Proyek', 'Qty', 'Biaya (IDR)', 'Status'],
        rows: [
          [1, 'DWG-001', 'Gearbox Housing', 2, 1850000, 'Approved'],
          [2, 'DWG-002', 'Mounting Bracket', 6, 420000, 'Review'],
        ],
        formulas: {
          E4: '=SUM(E2:E3)',
          D4: '=SUM(D2:D3)',
        },
        summaryNote: 'Total dihitung otomatis pada baris ringkasan.',
      },
    ],
  },
  powerpoint: {
    pptSlides: [
      {
        id: 'slide-1',
        title: 'Design Review: Nama Proyek',
        subtitle: 'Q1 2026 • Engineering Summary',
        layout: 'title',
        notes: 'Pembukaan presentasi dan konteks proyek.',
        accent: '#C43E1C',
      },
      {
        id: 'slide-2',
        title: 'Key Metrics & Target',
        layout: 'metrics',
        metrics: [
          { label: 'Safety Factor', value: '2.8x', delta: '+0.4' },
          { label: 'Mass Reduction', value: '14%', delta: '-1.2 kg' },
          { label: 'Cycle Time', value: '3.2 d', delta: '-18%' },
        ],
        notes: 'Highlight pencapaian performa terhadap baseline.',
      },
      {
        id: 'slide-3',
        title: 'Rekomendasi & Next Steps',
        layout: 'summary',
        bullets: [
          'Finalisasi toleransi ISO 2768-mK.',
          'Ekspor PDF & STEP untuk vendor CNC.',
          'Update dokumentasi di portal My Repo.',
        ],
      },
    ],
  },
  visio: {
    visioNodes: [
      {
        id: 'n1',
        label: 'Start: Input Brief',
        type: 'start',
        x: 60,
        y: 120,
        owner: 'Client / Lead',
        duration: '0.5d',
      },
      {
        id: 'n2',
        label: '3D CAD Modeling',
        type: 'process',
        x: 260,
        y: 120,
        owner: 'CAD Engineer',
        duration: '3d',
      },
      {
        id: 'n3',
        label: 'QC Passed?',
        type: 'decision',
        x: 470,
        y: 120,
        owner: 'QA Lead',
        duration: '0.5d',
      },
      {
        id: 'n4',
        label: 'Release to GitHub & Netlify',
        type: 'output',
        x: 690,
        y: 120,
        owner: 'CI/CD',
        duration: '2m',
      },
    ],
    visioEdges: [
      { id: 'e1', from: 'n1', to: 'n2' },
      { id: 'e2', from: 'n2', to: 'n3' },
      { id: 'e3', from: 'n3', to: 'n4', label: 'Ya' },
      { id: 'e4', from: 'n3', to: 'n2', label: 'Revisi' },
    ],
  },
};

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function isImageUrl(url: string): boolean {
  return /\.(png|jpe?g|webp|svg|gif)(\?.*)?$/i.test(url);
}

export function isStlUrl(url: string): boolean {
  return /\.stl(\?.*)?$/i.test(url);
}
