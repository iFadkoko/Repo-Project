import type { OfficeAppType, ProjectItem } from '@/types/portfolio';

export interface OfficeAppTheme {
  id: OfficeAppType;
  label: string;
  filterLabel: string;
  shortLabel: string;
  fullName: string;
  color: string;
  colorDark: string;
  colorLight: string;
  colorBorder: string;
  colorText: string;
  extension: string;
}

export const OFFICE_THEMES: Record<OfficeAppType, OfficeAppTheme> = {
  word: {
    id: 'word',
    label: 'Word',
    filterLabel: 'Word',
    shortLabel: 'W',
    fullName: 'Microsoft Word',
    color: '#185ABD',
    colorDark: '#124694',
    colorLight: '#EBF2FC',
    colorBorder: '#B7D0F5',
    colorText: '#124694',
    extension: '.docx',
  },
  excel: {
    id: 'excel',
    label: 'Excel',
    filterLabel: 'Excel',
    shortLabel: 'X',
    fullName: 'Microsoft Excel',
    color: '#107C41',
    colorDark: '#0B5D30',
    colorLight: '#E8F5EE',
    colorBorder: '#A6D9BC',
    colorText: '#0B5D30',
    extension: '.xlsx',
  },
  powerpoint: {
    id: 'powerpoint',
    label: 'PowerPoint',
    filterLabel: 'PPT',
    shortLabel: 'P',
    fullName: 'Microsoft PowerPoint',
    color: '#C43E1C',
    colorDark: '#9A2E12',
    colorLight: '#FDEEE9',
    colorBorder: '#F2B8A6',
    colorText: '#9A2E12',
    extension: '.pptx',
  },
  visio: {
    id: 'visio',
    label: 'Visio',
    filterLabel: 'Visio',
    shortLabel: 'V',
    fullName: 'Microsoft Visio',
    color: '#3955A3',
    colorDark: '#2A407D',
    colorLight: '#ECEFF9',
    colorBorder: '#B6C3E8',
    colorText: '#2A407D',
    extension: '.vsdx',
  },
};

export const OFFICE_APP_ORDER: OfficeAppType[] = [
  'word',
  'excel',
  'powerpoint',
  'visio',
];

export function getDocumentMonoSubtitle(project: ProjectItem): string {
  const meta = project.officeMeta;
  const app = meta?.appType ?? 'word';
  if (app === 'word') {
    const sections = meta?.wordSections ?? [];
    const count = sections.length;
    return count > 0 ? `Word · ${count} Bagian` : 'Word · Dokumen';
  }
  if (app === 'excel') {
    const sheets = meta?.excelSheets ?? [];
    const count = sheets.length;
    return count > 0 ? `Excel · ${count} Sheet` : 'Excel · Workbook';
  }
  if (app === 'powerpoint') {
    const slides = meta?.pptSlides ?? [];
    const count = slides.length;
    return count > 0 ? `PPT · ${count} Slide` : 'PPT · Presentasi';
  }
  const nodes = meta?.visioNodes ?? [];
  const count = nodes.length;
  return count > 0 ? `Visio · ${count} Node` : 'Visio · Diagram';
}

export function getColumnLetter(index: number): string {
  let result = '';
  let n = index;
  while (n >= 0) {
    result = String.fromCharCode((n % 26) + 65) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result;
}

export function getColumnIndex(letters: string): number {
  let index = 0;
  for (let i = 0; i < letters.length; i += 1) {
    index = index * 26 + (letters.charCodeAt(i) - 64);
  }
  return index - 1;
}

export function parseCellCoord(coord: string): { col: number; row: number } | null {
  const match = /^([A-Z]+)(\d+)$/.exec(coord.toUpperCase());
  if (!match) return null;
  return {
    col: getColumnIndex(match[1]),
    row: parseInt(match[2], 10) - 1, // 0-indexed sheet row (row 1 = header, row 2 = rows[0])
  };
}
