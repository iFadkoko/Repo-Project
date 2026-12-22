'use client';

import { useState } from 'react';
import {
  Check,
  Copy,
  Database,
  Download,
  FileJson,
  GitBranch,
  Globe,
  RefreshCw,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { formatBytes, type ExportInfo } from './types';

interface DeployDbPanelProps {
  exportInfo: ExportInfo | null;
  onRefresh: () => Promise<void>;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

const ENV_TEMPLATE = `# Driver aktif: sqlite | json | supabase
STORAGE_DRIVER=sqlite

# Default: SQLite lokal (auto-create & auto-seed dari data/*.json)
SQLITE_PATH=data/my-repo.sqlite

# Opsional: Supabase (gunakan database/supabase-schema.sql)
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key`;

const DEPLOY_COMMANDS = `git status
git add .
git commit -m "chore: update portfolio content"
git push origin main`;

export function DeployDbPanel({
  exportInfo,
  onRefresh,
  onNotify,
}: DeployDbPanelProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyText = async (key: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onNotify(`${label} disalin ke clipboard.`, 'success');
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      onNotify('Gagal menyalin teks.', 'error');
    }
  };

  const downloadJson = async (endpoint: string, filename: string, unwrapKey?: string) => {
    try {
      const res = await fetch(endpoint);
      if (!res.ok) throw new Error('Request failed');
      const raw = await res.json();
      const payload = unwrapKey && raw[unwrapKey] ? raw[unwrapKey] : raw;
      const blob = new Blob([JSON.stringify(payload, null, 2) + '\n'], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onNotify(`Berhasil mengunduh ${filename}`, 'success');
    } catch {
      onNotify(`Gagal mengunduh ${filename}`, 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* Live data/*.json stats */}
      <div className="rounded-[8px] border border-[#21262D] bg-[#14171D] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileJson className="h-4 w-4 text-[#8B949E]" />
            <div>
              <h2 className="text-sm font-semibold text-[#F0F2F5]">
                Status Data JSON & Export Backup
              </h2>
              <p className="mt-0.5 text-xs text-[#8B949E]">
                Active Driver:{' '}
                <span className="rounded-[4px] border border-[#30363D] bg-[#161B22] px-1.5 py-0.5 font-mono text-[11px] text-[#79C0FF]">
                  {exportInfo?.storageDriver ?? 'sqlite'}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void onRefresh()}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#161B22] px-3 py-1.5 text-xs font-medium text-[#F0F2F5] transition hover:border-[#8B949E]/40"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#8B949E]" />
            Refresh Stats
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
          {(exportInfo?.dataFiles ?? []).map((file) => {
            const meta =
              file.name === 'projects.json'
                ? { endpoint: '/api/projects', unwrap: 'projects' }
                : file.name === 'profile.json'
                ? { endpoint: '/api/profile', unwrap: undefined }
                : { endpoint: '/api/settings', unwrap: undefined };
            return (
              <div
                key={file.name}
                className="flex flex-col justify-between rounded-[8px] border border-[#21262D] bg-[#0D1117] p-4"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-medium text-[#F0F2F5]">
                      data/{file.name}
                    </span>
                    <span
                      className={`rounded-[4px] border px-1.5 py-0.5 font-mono text-[10px] font-medium ${
                        file.exists
                          ? 'border-[#238636]/35 bg-[#238636]/15 text-[#3FB950]'
                          : 'border-[#F85149]/35 bg-[#F85149]/15 text-[#F85149]'
                      }`}
                    >
                      {file.exists ? 'OK' : 'Missing'}
                    </span>
                  </div>
                  <p className="mt-2.5 font-mono text-lg font-semibold text-[#F0F2F5]">
                    {formatBytes(file.sizeBytes)}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-[#6E7681]">
                    Modified:{' '}
                    {file.lastModified
                      ? new Date(file.lastModified).toLocaleString('id-ID')
                      : '-'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void downloadJson(meta.endpoint, file.name, meta.unwrap)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#161B22] px-3 py-1.5 text-xs font-medium text-[#F0F2F5] transition hover:border-[#8B949E]/40"
                >
                  <Download className="h-3.5 w-3.5 text-[#8B949E]" />
                  Download {file.name}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Deploy Workflow PC -> GitHub -> Netlify */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="space-y-4 rounded-[8px] border border-[#21262D] bg-[#14171D] p-5">
          <div className="flex items-center gap-2.5">
            <GitBranch className="h-4 w-4 text-[#8B949E]" />
            <div>
              <h2 className="text-sm font-semibold text-[#F0F2F5]">
                Alur Deploy: PC → GitHub → Netlify
              </h2>
              <p className="font-mono text-[11px] text-[#6E7681]">
                iFadkoko/Repo-Project
              </p>
            </div>
          </div>

          <ol className="space-y-2.5 text-xs text-[#8B949E]">
            <li className="flex gap-3 rounded-[6px] border border-[#21262D] bg-[#0D1117] p-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] border border-[#30363D] bg-[#161B22] font-mono text-[11px] font-semibold text-[#F0F2F5]">
                1
              </span>
              <div>
                <p className="font-medium text-[#F0F2F5]">Edit konten di localhost</p>
                <p className="mt-0.5 text-[#8B949E]">
                  Kelola proyek, upload aset/STL, profil, dan settings melalui{' '}
                  <code className="font-mono text-[11px] text-[#79C0FF]">http://localhost:3000/admin</code>.
                </p>
              </div>
            </li>
            <li className="flex gap-3 rounded-[6px] border border-[#21262D] bg-[#0D1117] p-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] border border-[#30363D] bg-[#161B22] font-mono text-[11px] font-semibold text-[#F0F2F5]">
                2
              </span>
              <div>
                <p className="font-medium text-[#F0F2F5]">Commit & Push ke GitHub</p>
                <p className="mt-0.5 text-[#8B949E]">
                  Pastikan <code className="font-mono text-[11px] text-[#F0F2F5]">data/</code>,{' '}
                  <code className="font-mono text-[11px] text-[#F0F2F5]">public/models/</code>, dan{' '}
                  <code className="font-mono text-[11px] text-[#F0F2F5]">public/uploads/</code> ikut ter-commit.
                </p>
              </div>
            </li>
            <li className="flex gap-3 rounded-[6px] border border-[#21262D] bg-[#0D1117] p-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] border border-[#238636]/40 bg-[#238636]/15 font-mono text-[11px] font-semibold text-[#3FB950]">
                3
              </span>
              <div>
                <p className="font-medium text-[#F0F2F5]">Netlify Auto-Deploy Static Export</p>
                <p className="mt-0.5 text-[#8B949E]">
                  Build command: <code className="font-mono text-[11px] text-[#3FB950]">npm run build:static</code> · Publish dir:{' '}
                  <code className="font-mono text-[11px] text-[#3FB950]">out</code>.
                </p>
              </div>
            </li>
          </ol>

          <div className="rounded-[6px] border border-[#21262D] bg-[#0D1117] p-3">
            <div className="mb-2 flex items-center justify-between text-[11px] text-[#8B949E]">
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Terminal className="h-3.5 w-3.5 text-[#8B949E]" />
                Git Push Commands
              </span>
              <button
                type="button"
                onClick={() => void copyText('git', DEPLOY_COMMANDS, 'Perintah Git')}
                className="inline-flex items-center gap-1 rounded-[4px] border border-[#30363D] bg-[#161B22] px-2 py-0.5 text-[11px] text-[#F0F2F5] transition hover:border-[#8B949E]/40"
              >
                {copiedKey === 'git' ? <Check className="h-3 w-3 text-[#3FB950]" /> : <Copy className="h-3 w-3 text-[#8B949E]" />}
                Copy
              </button>
            </div>
            <pre className="overflow-x-auto font-mono text-xs text-[#3FB950]">
              {DEPLOY_COMMANDS}
            </pre>
          </div>

          <div className="flex items-start gap-2.5 rounded-[6px] border border-[#238636]/30 bg-[#238636]/10 p-3 text-xs text-[#8B949E]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#3FB950]" />
            <p>
              Saat build di Netlify, <code className="font-mono text-[#F0F2F5]">scripts/build-static.mjs</code> otomatis memindahkan sementara{' '}
              <code className="font-mono text-[#F0F2F5]">/admin</code> dan <code className="font-mono text-[#F0F2F5]">/api</code> sehingga folder{' '}
              <code className="font-mono text-[#F0F2F5]">out/</code> 100% statis dan aman.
            </p>
          </div>
        </div>

        {/* Optional DB & .env.local */}
        <div className="space-y-4 rounded-[8px] border border-[#21262D] bg-[#14171D] p-5">
          <div className="flex items-center gap-2.5">
            <Database className="h-4 w-4 text-[#8B949E]" />
            <div>
              <h2 className="text-sm font-semibold text-[#F0F2F5]">
                SQLite Lokal & Opsional Supabase
              </h2>
              <p className="text-xs text-[#8B949E]">
                SQLite otomatis sync ke data/*.json saat edit, atau jalankan npm run sync:db
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-[6px] border border-[#21262D] bg-[#0D1117] p-3 text-xs">
              <p className="font-semibold text-[#F0F2F5]">SQLite (Lokal — Default)</p>
              <p className="mt-1 text-[#8B949E]">Auto-seed dari data/*.json ke:</p>
              <code className="mt-1.5 block rounded-[4px] border border-[#21262D] bg-[#161B22] px-2 py-1 font-mono text-[11px] text-[#79C0FF]">
                data/my-repo.sqlite
              </code>
              <p className="mt-1.5 font-mono text-[10px] text-[#6E7681]">
                database/sqlite-schema.sql
              </p>
              <button
                type="button"
                onClick={() => void copyText('sqlite-sync', 'npm run sync:db', 'Perintah sync SQLite')}
                className="mt-2 inline-flex items-center gap-1 text-[11px] text-[#2F81F7] hover:underline"
              >
                {copiedKey === 'sqlite-sync' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                Copy npm run sync:db
              </button>
            </div>
            <div className="rounded-[6px] border border-[#21262D] bg-[#0D1117] p-3 text-xs">
              <p className="font-semibold text-[#F0F2F5]">Supabase (Postgres)</p>
              <p className="mt-1 text-[#8B949E]">Jalankan di SQL Editor:</p>
              <code className="mt-1.5 block rounded-[4px] border border-[#21262D] bg-[#161B22] px-2 py-1 font-mono text-[11px] text-[#3FB950]">
                database/supabase-schema.sql
              </code>
              <p className="mt-1.5 font-mono text-[10px] text-[#6E7681]">
                Opsional untuk cloud sync
              </p>
              <button
                type="button"
                onClick={() => void copyText('sync', 'npm run sync:db', 'Perintah sync:db')}
                className="mt-2 inline-flex items-center gap-1 text-[11px] text-[#2F81F7] hover:underline"
              >
                {copiedKey === 'sync' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                Copy npm run sync:db
              </button>
            </div>
          </div>

          <div className="rounded-[6px] border border-[#21262D] bg-[#0D1117] p-3">
            <div className="mb-2 flex items-center justify-between text-[11px] text-[#8B949E]">
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Globe className="h-3.5 w-3.5 text-[#8B949E]" />
                Template .env.local
              </span>
              <button
                type="button"
                onClick={() => void copyText('env', ENV_TEMPLATE, 'Template .env.local')}
                className="inline-flex items-center gap-1 rounded-[4px] border border-[#30363D] bg-[#161B22] px-2 py-0.5 text-[11px] text-[#F0F2F5] transition hover:border-[#8B949E]/40"
              >
                {copiedKey === 'env' ? <Check className="h-3 w-3 text-[#3FB950]" /> : <Copy className="h-3 w-3 text-[#8B949E]" />}
                Copy
              </button>
            </div>
            <pre className="max-h-56 overflow-auto font-mono text-[11px] leading-relaxed text-[#8B949E]">
              {ENV_TEMPLATE}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
