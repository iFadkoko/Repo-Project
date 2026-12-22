import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const APP_DIR = path.join(ROOT, 'src', 'app');
const BACKUP_DIR = path.join(ROOT, '.admin-backup');
const NEXT_DIR = path.join(ROOT, '.next');
const OUT_DIR = path.join(ROOT, 'out');

const EXCLUDED_ROUTES = ['admin', 'api'];

function exists(target) {
  try {
    fs.accessSync(target);
    return true;
  } catch {
    return false;
  }
}

function removeDirSafe(target) {
  if (!exists(target)) return;
  fs.rmSync(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 });
}

function moveDirSafe(src, dest) {
  if (!exists(src)) return false;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  try {
    fs.renameSync(src, dest);
    return true;
  } catch (err) {
    // Windows EPERM / EXDEV fallback: recursive copy then remove source
    if (err && (err.code === 'EPERM' || err.code === 'EXDEV' || err.code === 'EBUSY')) {
      fs.cpSync(src, dest, { recursive: true, force: true });
      removeDirSafe(src);
      return true;
    }
    throw err;
  }
}

function restoreBackedUpRoutes() {
  for (const route of EXCLUDED_ROUTES) {
    const backed = path.join(BACKUP_DIR, route);
    const original = path.join(APP_DIR, route);
    if (exists(backed)) {
      if (exists(original)) {
        // Prefer keeping backed copy if original is empty/partial
        removeDirSafe(original);
      }
      moveDirSafe(backed, original);
      console.log(`[build-static] Restored src/app/${route}`);
    }
  }
  if (exists(BACKUP_DIR)) {
    removeDirSafe(BACKUP_DIR);
  }
}

// 1. Recover from any prior crashed static build
for (const route of EXCLUDED_ROUTES) {
  if (exists(path.join(BACKUP_DIR, route))) {
    console.warn(`[build-static] Detected leftover backup for ${route}; restoring first...`);
  }
}
restoreBackedUpRoutes();

let restored = false;
function cleanupAndRestore() {
  if (restored) return;
  restored = true;
  restoreBackedUpRoutes();
}

process.on('SIGINT', () => {
  console.warn('\n[build-static] Caught SIGINT — restoring routes before exit.');
  cleanupAndRestore();
  process.exit(130);
});

process.on('SIGTERM', () => {
  console.warn('\n[build-static] Caught SIGTERM — restoring routes before exit.');
  cleanupAndRestore();
  process.exit(143);
});

// 2. Clean previous .next and out folders
console.log('[build-static] Cleaning .next and out...');
removeDirSafe(NEXT_DIR);
removeDirSafe(OUT_DIR);

let buildStatus = 0;

try {
  // 3. Temporarily relocate admin & api routes out of src/app
  for (const route of EXCLUDED_ROUTES) {
    const src = path.join(APP_DIR, route);
    const dest = path.join(BACKUP_DIR, route);
    if (exists(src)) {
      moveDirSafe(src, dest);
      console.log(`[build-static] Temporarily moved src/app/${route} -> .admin-backup/${route}`);
    }
  }

  // 4. Run Next.js static export build
  console.log('[build-static] Running Next.js static export (STATIC_EXPORT=true)...');
  const isWin = process.platform === 'win32';
  const result = spawnSync(isWin ? 'npx.cmd' : 'npx', ['next', 'build'], {
    cwd: ROOT,
    stdio: 'inherit',
    shell: isWin,
    env: {
      ...process.env,
      STATIC_EXPORT: 'true',
      NEXT_PUBLIC_STATIC_EXPORT: 'true',
    },
  });

  buildStatus = result.status ?? 1;
} finally {
  // 5. ALWAYS restore admin & api routes and remove .admin-backup
  cleanupAndRestore();
}

if (buildStatus !== 0) {
  console.error(`[build-static] Build failed with exit code ${buildStatus}`);
  process.exit(buildStatus);
}

// 6. Verify static output integrity
const indexHtml = path.join(OUT_DIR, 'index.html');
if (!exists(indexHtml)) {
  console.error('[build-static] ERROR: out/index.html was not generated!');
  process.exit(1);
}

for (const route of EXCLUDED_ROUTES) {
  const leaked = path.join(OUT_DIR, route);
  if (exists(leaked)) {
    console.error(`[build-static] ERROR: Restricted route leaked into static export: out/${route}`);
    process.exit(1);
  }
}

console.log('[build-static] Static export verified successfully -> out/ (admin & api excluded).');

