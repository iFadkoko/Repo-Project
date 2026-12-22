-- My Repo Portfolio — SQLite 3 Schema (node:sqlite)
-- File database default: data/my-repo.sqlite
-- Aktif secara default dengan STORAGE_DRIVER=sqlite
-- Setiap perubahan lewat Admin Panel otomatis disinkronkan ke data/*.json

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL CHECK (category IN ('cad', 'webdev', 'admin-docs', 'gallery')),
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
