import type { ProjectItem } from '@/types/portfolio';

export type DocumentType = 'pdf' | 'csv';

export interface DocumentTheme {
  id: DocumentType;
  label: string;
  filterLabel: string;
  badgeLabel: string;
  fullName: string;
  color: string;
  colorDark: string;
  colorLight: string;
  colorBorder: string;
  colorText: string;
  extension: string;
  downloadLabel: string;
}

export interface ExtendedOfficeMeta {
  appType?: string;
  docCode?: string;
  version?: string;
  author?: string;
  department?: string;
  fileUrl?: string;
  fileSize?: string;
  pageCount?: number;
  rowCount?: number;
}

export const DOC_THEMES: Record<DocumentType, DocumentTheme> = {
  pdf: {
    id: 'pdf',
    label: 'PDF',
    filterLabel: 'PDF',
    badgeLabel: 'PDF',
    fullName: 'Dokumen PDF',
    color: '#DC2626',
    colorDark: '#B91C1C',
    colorLight: 'rgba(220,38,38,0.08)',
    colorBorder: 'rgba(220,38,38,0.22)',
    colorText: '#B91C1C',
    extension: '.pdf',
    downloadLabel: 'Unduh PDF',
  },
  csv: {
    id: 'csv',
    label: 'CSV',
    filterLabel: 'CSV',
    badgeLabel: 'CSV',
    fullName: 'Tabel data CSV',
    color: '#107C41',
    colorDark: '#0B5D30',
    colorLight: 'rgba(16,124,65,0.08)',
    colorBorder: 'rgba(16,124,65,0.22)',
    colorText: '#0B5D30',
    extension: '.csv',
    downloadLabel: 'Unduh CSV',
  },
};

export const OFFICE_THEMES = DOC_THEMES;

export const DOC_TYPE_ORDER: DocumentType[] = ['pdf', 'csv'];

export function getOfficeMeta(project: ProjectItem): ExtendedOfficeMeta {
  return (project.officeMeta as ExtendedOfficeMeta | undefined) ?? {};
}

export function getDocumentFileUrl(project: ProjectItem): string | undefined {
  const meta = getOfficeMeta(project);
  return meta.fileUrl || project.downloadUrl || undefined;
}

export function getDocumentType(project: ProjectItem): DocumentType {
  const meta = getOfficeMeta(project);
  const rawType = meta.appType?.toLowerCase();
  if (rawType === 'csv') return 'csv';
  if (rawType === 'pdf') return 'pdf';

  const fileUrl = getDocumentFileUrl(project)?.toLowerCase() ?? '';
  if (fileUrl.endsWith('.csv') || fileUrl.includes('.csv?')) {
    return 'csv';
  }
  return 'pdf';
}

export function getDocumentMonoSubtitle(project: ProjectItem): string {
  const meta = getOfficeMeta(project);
  const docType = getDocumentType(project);

  if (docType === 'csv') {
    if (typeof meta.rowCount === 'number' && meta.rowCount > 0) {
      return `CSV · ${meta.rowCount} baris`;
    }
    if (meta.fileSize) {
      return `CSV · ${meta.fileSize}`;
    }
    if (meta.docCode) {
      return `CSV · ${meta.docCode}`;
    }
    return 'CSV · Tabel data';
  }

  if (typeof meta.pageCount === 'number' && meta.pageCount > 0) {
    return `PDF · ${meta.pageCount} hal`;
  }
  if (meta.fileSize) {
    return `PDF · ${meta.fileSize}`;
  }
  if (meta.docCode) {
    return `PDF · ${meta.docCode}`;
  }
  return 'PDF · Dokumen';
}

export function getDownloadFilename(
  project: ProjectItem,
  docType: DocumentType,
  fileUrl?: string
): string {
  if (fileUrl) {
    const cleanPath = fileUrl.split('?')[0]?.split('#')[0] ?? '';
    const segment = cleanPath.split('/').pop();
    if (segment && segment.includes('.')) {
      return segment;
    }
  }
  return `${project.slug}${DOC_THEMES[docType].extension}`;
}
