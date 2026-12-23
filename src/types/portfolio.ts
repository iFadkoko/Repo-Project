export type WorkspaceCategory = 'cad' | 'webdev' | 'admin-docs';

export type OfficeAppType = 'pdf' | 'csv';

export type CadThemeMode = 'autocad' | 'solidworks';

export type ProjectStatus = 'completed' | 'in-progress' | 'archived' | 'concept';

export interface ProjectCredit {
  name: string;
  role: string;
  url?: string;
}

export interface CadDimension {
  label: string;
  value: string;
  unit?: string;
}

export interface CadBomRow {
  itemNo: string;
  partNumber: string;
  description: string;
  material: string;
  qty: number;
  weight?: string;
}

export interface CadFeatureNode {
  name: string;
  type:
    | 'part'
    | 'sketch'
    | 'extrude'
    | 'revolve'
    | 'fillet'
    | 'mate'
    | 'plane'
    | 'assembly';
  detail?: string;
}

export interface CadRevisionEntry {
  rev: string;
  date: string;
  description: string;
  by: string;
}

export interface CadMeta {
  software: string;
  drawingNumber: string;
  scale: string;
  material: string;
  tolerance: string;
  revision: string;
  projection: string;
  softwareTheme: CadThemeMode;
  dimensions: CadDimension[];
  bomRows: CadBomRow[];
  featureTree: CadFeatureNode[];
  blueprintSvg: string;
  revisionHistory?: CadRevisionEntry[];
  glbUrl?: string;
  stlUrl?: string;
  modelSize?: string;
  triangleCount?: number;
  bodyCount?: number;
}

export interface WebEndpoint {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  description: string;
}

export interface WebMetric {
  label: string;
  value: string;
}

export interface WebMeta {
  stack: string[];
  liveUrl?: string;
  repoUrl?: string;
  architecture: string;
  metrics: WebMetric[];
  endpoints?: WebEndpoint[];
  codeSnippet?: {
    filename: string;
    language: string;
    code: string;
  };
  previewColor?: string;
  highlights?: string[];
}

export interface WordSection {
  id: string;
  heading: string;
  content: string;
  bullets?: string[];
  table?: {
    headers: string[];
    rows: string[][];
  };
  callout?: string;
}

export interface ExcelSheet {
  name: string;
  columns: string[];
  rows: (string | number)[][];
  formulas?: Record<string, string>;
  summaryNote?: string;
}

export interface PptSlide {
  id: string;
  title: string;
  subtitle?: string;
  layout: 'title' | 'bullets' | 'metrics' | 'split' | 'summary';
  bullets?: string[];
  metrics?: {
    label: string;
    value: string;
    delta?: string;
  }[];
  notes?: string;
  accent?: string;
}

export interface VisioNode {
  id: string;
  label: string;
  type: 'start' | 'process' | 'decision' | 'database' | 'document' | 'output';
  x: number;
  y: number;
  width?: number;
  height?: number;
  owner?: string;
  duration?: string;
  description?: string;
  color?: string;
}

export interface VisioEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
}

export interface OfficeMeta {
  appType: OfficeAppType;
  docCode: string;
  version: string;
  author: string;
  department: string;
  fileUrl?: string;
  fileSize?: string;
  pageCount?: number;
  rowCount?: number;
  wordSections?: WordSection[];
  excelSheets?: ExcelSheet[];
  pptSlides?: PptSlide[];
  visioNodes?: VisioNode[];
  visioEdges?: VisioEdge[];
}

export interface GalleryMeta {
  renderEngine: string;
  resolution: string;
  polycount?: string;
  lighting?: string;
  creditRole: string;
  camera?: string;
  softwareUsed?: string[];
  aspectRatio?: string;
}

export interface ProjectItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: WorkspaceCategory;
  summary: string;
  description: string;
  featured: boolean;
  status: ProjectStatus;
  date: string;
  tags: string[];
  thumbnail: string;
  images: string[];
  credits: ProjectCredit[];
  downloadUrl?: string;
  order: number;
  cadMeta?: CadMeta;
  webMeta?: WebMeta;
  officeMeta?: OfficeMeta;
  galleryMeta?: GalleryMeta;
}

export interface PortfolioSkillGroup {
  group: string;
  items: string[];
}

export interface PortfolioProfile {
  name: string;
  role: string;
  tagline: string;
  bio: string;
  location: string;
  email: string;
  github: string;
  dribbble: string;
  linkedin: string;
  website: string;
  skills: PortfolioSkillGroup[];
  availability?: string;
}

export interface SiteSettings {
  siteName: string;
  siteSubtitle: string;
  defaultCadTheme: CadThemeMode;
  storageDriver: 'sqlite' | 'json' | 'supabase';
  repoUrl: string;
  netlifySiteUrl: string;
  footerNote: string;
  drawingStandard: 'ISO' | 'ANSI';
}

export type ProjectInput = Omit<ProjectItem, 'id'> & { id?: string };

export interface CategoryCounts {
  all: number;
  cad: number;
  webdev: number;
  'admin-docs': number;
}

