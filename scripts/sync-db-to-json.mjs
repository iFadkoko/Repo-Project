import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'data');

function loadEnvFile(filename) {
  const fullPath = path.join(ROOT, filename);
  if (!fs.existsSync(fullPath)) return;
  const lines = fs.readFileSync(fullPath, 'utf-8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let val = trimmed.slice(eqIndex + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvFile('.env.local');
loadEnvFile('.env');

const driver = (process.env.STORAGE_DRIVER || 'sqlite').toLowerCase().trim();

function writeJson(name, data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const target = path.join(DATA_DIR, name);
  const tmp = `${target}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf-8');
  try {
    fs.renameSync(tmp, target);
  } catch {
    if (fs.existsSync(target)) fs.unlinkSync(target);
    fs.renameSync(tmp, target);
  }
  console.log(`[sync:db] Wrote ${path.relative(ROOT, target)}`);
}

function parseJson(value, fallback) {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch {
      return fallback;
    }
  }
  return value;
}

function rowToProject(row) {
  const meta = parseJson(row.metadata, {});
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
    tags: parseJson(row.tags, []),
    thumbnail: row.thumbnail,
    images: parseJson(row.images, []),
    credits: parseJson(row.credits, []),
    ...(row.download_url ? { downloadUrl: row.download_url } : {}),
    order: Number(row.sort_order ?? 0),
    ...(meta.cadMeta ? { cadMeta: meta.cadMeta } : {}),
    ...(meta.webMeta ? { webMeta: meta.webMeta } : {}),
    ...(meta.officeMeta ? { officeMeta: meta.officeMeta } : {}),
    ...(meta.galleryMeta ? { galleryMeta: meta.galleryMeta } : {}),
  };
}

function resolveSqlitePath() {
  const envPath = process.env.SQLITE_PATH?.trim();
  if (envPath) {
    return path.isAbsolute(envPath) ? envPath : path.resolve(ROOT, envPath);
  }
  return path.join(DATA_DIR, 'my-repo.sqlite');
}

async function syncFromSqlite() {
  const sqlitePath = resolveSqlitePath();
  if (!fs.existsSync(sqlitePath)) {
    console.log(`[sync:db] SQLite file not found at ${path.relative(ROOT, sqlitePath)}.`);
    console.log('[sync:db] Run "npm run dev" and open /admin once to auto-create and seed it from data/*.json.');
    return;
  }

  let sqliteMod = process.getBuiltinModule?.('node:sqlite');
  if (!sqliteMod?.DatabaseSync) {
    sqliteMod = await import('node:sqlite');
  }

  const db = new sqliteMod.DatabaseSync(sqlitePath, { readOnly: true });
  try {
    const projectRows = db
      .prepare('SELECT * FROM projects ORDER BY sort_order ASC, project_date DESC')
      .all();
    writeJson('projects.json', projectRows.map(rowToProject));

    const profileRow = db.prepare('SELECT payload FROM profile WHERE id = 1 LIMIT 1').get();
    if (profileRow?.payload) {
      writeJson('profile.json', parseJson(profileRow.payload, {}));
    }

    const settingsRow = db.prepare('SELECT payload FROM settings WHERE id = 1 LIMIT 1').get();
    if (settingsRow?.payload) {
      writeJson('settings.json', parseJson(settingsRow.payload, {}));
    }
    console.log(`[sync:db] Synced from SQLite (${path.relative(ROOT, sqlitePath)}) successfully.`);
  } finally {
    db.close();
  }
}

async function syncFromSupabase() {
  const { createClient } = await import('@supabase/supabase-js');
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    console.error('[sync:db] Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
    process.exit(1);
  }

  const sb = createClient(url, key, { auth: { persistSession: false } });

  const { data: projects, error: projErr } = await sb
    .from('projects')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('project_date', { ascending: false });
  if (projErr) throw projErr;
  writeJson('projects.json', (projects ?? []).map(rowToProject));

  const { data: profileRow, error: profErr } = await sb
    .from('profile')
    .select('payload')
    .eq('id', 1)
    .maybeSingle();
  if (profErr) throw profErr;
  if (profileRow?.payload) writeJson('profile.json', profileRow.payload);

  const { data: settingsRow, error: setErr } = await sb
    .from('settings')
    .select('payload')
    .eq('id', 1)
    .maybeSingle();
  if (setErr) throw setErr;
  if (settingsRow?.payload) writeJson('settings.json', settingsRow.payload);

  console.log('[sync:db] Synced from Supabase successfully.');
}

async function main() {
  if (driver === 'sqlite') {
    await syncFromSqlite();
  } else if (driver === 'supabase') {
    await syncFromSupabase();
  } else {
    console.log('[sync:db] STORAGE_DRIVER is set to "json".');
    console.log('[sync:db] data/*.json is already the primary source of truth — nothing to sync.');
    console.log('[sync:db] To export from a database, set STORAGE_DRIVER=sqlite or supabase in .env.local.');
  }
}

main().catch((err) => {
  console.error('[sync:db] Failed:', err);
  process.exit(1);
});
