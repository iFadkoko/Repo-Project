import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { DatabaseSync as NodeDatabaseSync } from 'node:sqlite';
import type {
  PortfolioProfile,
  ProjectInput,
  ProjectItem,
  SiteSettings,
  WorkspaceCategory,
} from '@/types/portfolio';
import { slugify } from '@/lib/utils';
import type { StorageAdapter } from './types';

type SqliteModule = {
  DatabaseSync?: new (location: string) => NodeDatabaseSync;
};

function getSqliteModule(): SqliteModule | undefined {
  const proc = process as unknown as {
    getBuiltinModule?: (name: string) => SqliteModule | undefined;
  };
  return proc.getBuiltinModule?.('node:sqlite');
}

export function isSqliteAvailable(): boolean {
  try {
    return typeof getSqliteModule()?.DatabaseSync === 'function';
  } catch {
    return false;
  }
}

const DATA_DIR = path.join(process.cwd(), 'data');

export function resolveSqlitePath(): string {
  const envPath = process.env.SQLITE_PATH?.trim();
  if (envPath) {
    return path.isAbsolute(envPath) ? envPath : path.resolve(process.cwd(), envPath);
  }
  return path.join(DATA_DIR, 'my-repo.sqlite');
}

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL CHECK (category IN ('cad', 'webdev', 'admin-docs')),
  summary TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  featured INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'in-progress', 'archived', 'concept')),
  project_date TEXT NOT NULL DEFAULT '',
  tags TEXT NOT NULL DEFAULT '[]',
  thumbnail TEXT NOT NULL DEFAULT '',
  images TEXT NOT NULL DEFAULT '[]',
  credits TEXT NOT NULL DEFAULT '[]',
  download_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 100,
  metadata TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_projects_category ON projects(category);
CREATE INDEX IF NOT EXISTS idx_projects_slug ON projects(slug);
CREATE INDEX IF NOT EXISTS idx_projects_sort ON projects(sort_order ASC, project_date DESC);

CREATE TABLE IF NOT EXISTS profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  payload TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  payload TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS app_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;

function atomicWriteJson(filename: string, data: unknown): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const target = path.join(DATA_DIR, filename);
  const tmp = `${target}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf-8');
  try {
    fs.renameSync(tmp, target);
  } catch {
    if (fs.existsSync(target)) {
      fs.unlinkSync(target);
    }
    fs.renameSync(tmp, target);
  }
}

function readJsonIfExists<T>(filename: string): T | null {
  const filePath = path.join(DATA_DIR, filename);
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T;
  } catch {
    return null;
  }
}

function parseJson<T>(value: unknown, fallback: T): T {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'string') {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value as T;
}

interface ProjectRow {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: WorkspaceCategory;
  summary: string;
  description: string;
  featured: number;
  status: ProjectItem['status'];
  project_date: string;
  tags: string;
  thumbnail: string;
  images: string;
  credits: string;
  download_url: string | null;
  sort_order: number;
  metadata: string;
}

function rowToProject(row: ProjectRow): ProjectItem {
  const meta = parseJson<Record<string, unknown>>(row.metadata, {});
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    category: row.category,
    summary: row.summary,
    description: row.description,
    featured: Boolean(row.featured),
    status: row.status,
    date: row.project_date,
    tags: parseJson<string[]>(row.tags, []),
    thumbnail: row.thumbnail,
    images: parseJson<string[]>(row.images, []),
    credits: parseJson<ProjectItem['credits']>(row.credits, []),
    ...(row.download_url ? { downloadUrl: row.download_url } : {}),
    order: Number(row.sort_order ?? 0),
    ...(meta.cadMeta ? { cadMeta: meta.cadMeta as ProjectItem['cadMeta'] } : {}),
    ...(meta.webMeta ? { webMeta: meta.webMeta as ProjectItem['webMeta'] } : {}),
    ...(meta.officeMeta ? { officeMeta: meta.officeMeta as ProjectItem['officeMeta'] } : {}),
    ...(meta.galleryMeta ? { galleryMeta: meta.galleryMeta as ProjectItem['galleryMeta'] } : {}),
  };
}

function packMetadata(item: Partial<ProjectItem>): string {
  return JSON.stringify({
    ...(item.cadMeta ? { cadMeta: item.cadMeta } : {}),
    ...(item.webMeta ? { webMeta: item.webMeta } : {}),
    ...(item.officeMeta ? { officeMeta: item.officeMeta } : {}),
    ...(item.galleryMeta ? { galleryMeta: item.galleryMeta } : {}),
  });
}

let dbInstance: NodeDatabaseSync | null = null;
let dbFilePathLoaded: string | null = null;

function insertProjectRow(db: NodeDatabaseSync, item: ProjectItem): void {
  db.prepare(
    `INSERT OR REPLACE INTO projects
      (id, slug, title, subtitle, category, summary, description, featured, status, project_date, tags, thumbnail, images, credits, download_url, sort_order, metadata, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
  ).run(
    item.id,
    item.slug,
    item.title,
    item.subtitle ?? '',
    item.category,
    item.summary ?? '',
    item.description ?? '',
    item.featured ? 1 : 0,
    item.status,
    item.date ?? '',
    JSON.stringify(item.tags ?? []),
    item.thumbnail ?? '',
    JSON.stringify(item.images ?? []),
    JSON.stringify(item.credits ?? []),
    item.downloadUrl ?? null,
    item.order ?? 100,
    packMetadata(item)
  );
}

function seedIfEmpty(db: NodeDatabaseSync): void {
  const seededRow = db
    .prepare("SELECT value FROM app_meta WHERE key = 'seeded_v1' LIMIT 1")
    .get() as unknown as { value: string } | undefined;

  if (!seededRow) {
    const projCountRow = db
      .prepare('SELECT COUNT(*) AS cnt FROM projects')
      .get() as unknown as { cnt: number } | undefined;
    if (!projCountRow || Number(projCountRow.cnt) === 0) {
      const seedProjects = readJsonIfExists<ProjectItem[]>('projects.json');
      if (Array.isArray(seedProjects) && seedProjects.length > 0) {
        db.exec('BEGIN');
        try {
          for (const item of seedProjects) {
            insertProjectRow(db, item);
          }
          db.exec('COMMIT');
        } catch (err) {
          db.exec('ROLLBACK');
          throw err;
        }
      }
    }
    db.prepare(
      "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('seeded_v1', '1')"
    ).run();
  }

  const profileRow = db
    .prepare('SELECT id FROM profile WHERE id = 1')
    .get() as unknown as { id: number } | undefined;
  if (!profileRow) {
    const seedProfile = readJsonIfExists<PortfolioProfile>('profile.json');
    if (seedProfile) {
      db.prepare(
        "INSERT OR REPLACE INTO profile (id, payload, updated_at) VALUES (1, ?, datetime('now'))"
      ).run(JSON.stringify(seedProfile));
    }
  }

  const settingsRow = db
    .prepare('SELECT id FROM settings WHERE id = 1')
    .get() as unknown as { id: number } | undefined;
  if (!settingsRow) {
    const seedSettings = readJsonIfExists<SiteSettings>('settings.json');
    if (seedSettings) {
      db.prepare(
        "INSERT OR REPLACE INTO settings (id, payload, updated_at) VALUES (1, ?, datetime('now'))"
      ).run(JSON.stringify(seedSettings));
    }
  }
}

const globalForSqlite = globalThis as unknown as {
  __myRepoSqliteDb?: NodeDatabaseSync;
  __myRepoSqlitePath?: string;
};

function getDb(): NodeDatabaseSync {
  const targetPath = resolveSqlitePath();
  if (globalForSqlite.__myRepoSqliteDb && globalForSqlite.__myRepoSqlitePath === targetPath) {
    dbInstance = globalForSqlite.__myRepoSqliteDb;
    dbFilePathLoaded = targetPath;
    return globalForSqlite.__myRepoSqliteDb;
  }
  if (dbInstance && dbFilePathLoaded === targetPath) {
    globalForSqlite.__myRepoSqliteDb = dbInstance;
    globalForSqlite.__myRepoSqlitePath = targetPath;
    return dbInstance;
  }

  const mod = getSqliteModule();
  if (!mod?.DatabaseSync) {
    throw new Error('node:sqlite DatabaseSync tidak tersedia pada versi Node.js ini.');
  }

  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  const db = new mod.DatabaseSync(targetPath);
  db.exec('PRAGMA busy_timeout = 5000;');
  try {
    db.exec('PRAGMA journal_mode = WAL;');
  } catch {
    // Another worker may already be switching WAL mode; busy_timeout handles contention.
  }
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA_SQL);
  seedIfEmpty(db);

  dbInstance = db;
  dbFilePathLoaded = targetPath;
  globalForSqlite.__myRepoSqliteDb = db;
  globalForSqlite.__myRepoSqlitePath = targetPath;
  return db;
}

function queryAllProjects(db: NodeDatabaseSync, category?: WorkspaceCategory): ProjectItem[] {
  const rows = category
    ? (db
        .prepare(
          'SELECT * FROM projects WHERE category = ? ORDER BY sort_order ASC, project_date DESC'
        )
        .all(category) as unknown as ProjectRow[])
    : (db
        .prepare('SELECT * FROM projects ORDER BY sort_order ASC, project_date DESC')
        .all() as unknown as ProjectRow[]);
  return rows.map(rowToProject);
}

function mirrorProjectsToJson(db: NodeDatabaseSync): void {
  atomicWriteJson('projects.json', queryAllProjects(db));
}

export const sqliteAdapter: StorageAdapter = {
  async listProjects(category?: WorkspaceCategory): Promise<ProjectItem[]> {
    return queryAllProjects(getDb(), category);
  },

  async getProjectById(id: string): Promise<ProjectItem | null> {
    const row = getDb()
      .prepare('SELECT * FROM projects WHERE id = ? LIMIT 1')
      .get(id) as unknown as ProjectRow | undefined;
    return row ? rowToProject(row) : null;
  },

  async getProjectBySlug(slug: string): Promise<ProjectItem | null> {
    const row = getDb()
      .prepare('SELECT * FROM projects WHERE slug = ? LIMIT 1')
      .get(slug) as unknown as ProjectRow | undefined;
    return row ? rowToProject(row) : null;
  },

  async createProject(input: ProjectInput): Promise<ProjectItem> {
    const db = getDb();
    const id = input.id?.trim() || `proj-${crypto.randomUUID().slice(0, 8)}`;
    const baseSlug = input.slug?.trim() || slugify(input.title) || id;

    let slug = baseSlug;
    let suffix = 2;
    while (
      db.prepare('SELECT id FROM projects WHERE slug = ? LIMIT 1').get(slug) !== undefined
    ) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    const item: ProjectItem = {
      ...input,
      id,
      slug,
      tags: input.tags ?? [],
      images: input.images ?? [],
      credits: input.credits ?? [],
      order: input.order ?? 100,
    };

    insertProjectRow(db, item);
    mirrorProjectsToJson(db);

    const created = await this.getProjectById(id);
    if (!created) throw new Error('Gagal memuat proyek baru dari SQLite.');
    return created;
  },

  async updateProject(id: string, patch: Partial<ProjectItem>): Promise<ProjectItem | null> {
    const existing = await this.getProjectById(id);
    if (!existing) return null;

    const db = getDb();
    let nextSlug = patch.slug ? slugify(patch.slug) || existing.slug : existing.slug;
    if (nextSlug !== existing.slug) {
      const baseSlug = nextSlug;
      let suffix = 2;
      while (
        db
          .prepare('SELECT id FROM projects WHERE slug = ? AND id != ? LIMIT 1')
          .get(nextSlug, id) !== undefined
      ) {
        nextSlug = `${baseSlug}-${suffix}`;
        suffix += 1;
      }
    }

    const merged: ProjectItem = {
      ...existing,
      ...patch,
      id: existing.id,
      slug: nextSlug,
      downloadUrl:
        'downloadUrl' in patch
          ? patch.downloadUrl || undefined
          : existing.downloadUrl,
      cadMeta: 'cadMeta' in patch ? patch.cadMeta : existing.cadMeta,
      webMeta: 'webMeta' in patch ? patch.webMeta : existing.webMeta,
      officeMeta: 'officeMeta' in patch ? patch.officeMeta : existing.officeMeta,
      galleryMeta:
        'galleryMeta' in patch ? patch.galleryMeta : existing.galleryMeta,
    };

    if (!merged.downloadUrl) delete merged.downloadUrl;
    if (!merged.cadMeta) delete merged.cadMeta;
    if (!merged.webMeta) delete merged.webMeta;
    if (!merged.officeMeta) delete merged.officeMeta;
    if (!merged.galleryMeta) delete merged.galleryMeta;

    db.prepare(
      `UPDATE projects SET
        slug = ?, title = ?, subtitle = ?, category = ?, summary = ?, description = ?,
        featured = ?, status = ?, project_date = ?, tags = ?, thumbnail = ?, images = ?,
        credits = ?, download_url = ?, sort_order = ?, metadata = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      merged.slug,
      merged.title,
      merged.subtitle ?? '',
      merged.category,
      merged.summary ?? '',
      merged.description ?? '',
      merged.featured ? 1 : 0,
      merged.status,
      merged.date ?? '',
      JSON.stringify(merged.tags ?? []),
      merged.thumbnail ?? '',
      JSON.stringify(merged.images ?? []),
      JSON.stringify(merged.credits ?? []),
      merged.downloadUrl ?? null,
      merged.order ?? 0,
      packMetadata(merged),
      id
    );

    mirrorProjectsToJson(db);
    return merged;
  },

  async deleteProject(id: string): Promise<boolean> {
    const db = getDb();
    const result = db.prepare('DELETE FROM projects WHERE id = ?').run(id);
    const deleted = Number(result.changes ?? 0) > 0;
    if (deleted) {
      mirrorProjectsToJson(db);
      const stillThere = db
        .prepare('SELECT 1 FROM projects WHERE id = ? LIMIT 1')
        .get(id);
      if (stillThere) {
        throw new Error('Verifikasi penghapusan proyek gagal di SQLite.');
      }
    }
    return deleted;
  },

  async getProfile(): Promise<PortfolioProfile> {
    const row = getDb()
      .prepare('SELECT payload FROM profile WHERE id = 1 LIMIT 1')
      .get() as unknown as { payload: string } | undefined;
    if (!row) {
      throw new Error('Data profile (id=1) tidak ditemukan di SQLite.');
    }
    return parseJson<PortfolioProfile>(row.payload, {} as PortfolioProfile);
  },

  async updateProfile(profile: Partial<PortfolioProfile>): Promise<PortfolioProfile> {
    const db = getDb();
    let current: PortfolioProfile;
    try {
      current = await this.getProfile();
    } catch {
      current = {} as PortfolioProfile;
    }
    const merged: PortfolioProfile = { ...current, ...profile };
    db.prepare(
      "INSERT OR REPLACE INTO profile (id, payload, updated_at) VALUES (1, ?, datetime('now'))"
    ).run(JSON.stringify(merged));
    atomicWriteJson('profile.json', merged);
    return merged;
  },

  async getSettings(): Promise<SiteSettings> {
    const row = getDb()
      .prepare('SELECT payload FROM settings WHERE id = 1 LIMIT 1')
      .get() as unknown as { payload: string } | undefined;
    if (!row) {
      throw new Error('Data settings (id=1) tidak ditemukan di SQLite.');
    }
    return parseJson<SiteSettings>(row.payload, {} as SiteSettings);
  },

  async updateSettings(settings: Partial<SiteSettings>): Promise<SiteSettings> {
    const db = getDb();
    let current: SiteSettings;
    try {
      current = await this.getSettings();
    } catch {
      current = {} as SiteSettings;
    }
    const merged: SiteSettings = { ...current, ...settings };
    db.prepare(
      "INSERT OR REPLACE INTO settings (id, payload, updated_at) VALUES (1, ?, datetime('now'))"
    ).run(JSON.stringify(merged));
    atomicWriteJson('settings.json', merged);
    return merged;
  },
};
