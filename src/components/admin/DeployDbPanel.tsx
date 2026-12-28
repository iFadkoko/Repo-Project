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
      onNotify(`${label} disalin ke clipboard`, 'success');
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      onNotify('Gagal menyalin teks', 'error');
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
    <div className="space-y-6">
      {/* Live data/*.json stats */}
      <div className="rounded-[12px] border border-[#EDEDED]/[0.08] bg-[#19191B] p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <FileJson className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
            <div>
              <h2 className="text-[14px] font-medium text-[#EDEDED]">
                Status data JSON &amp; export backup
              </h2>
              <p className="mt-1 text-[13px] text-[#A1A1A6]">
                Active driver:{' '}
                <span className="rounded-[4px] border border-[#EDEDED]/[0.08] bg-[#232325] px-2 py-0.5 font-mono text-[12px] text-[#EDEDED]">
                  {exportInfo?.storageDriver ?? 'sqlite'}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void onRefresh()}
            className="inline-flex items-center gap-2 rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#232325] px-3 py-2 text-[13px] font-medium text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#EDEDED]/[0.16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
          >
            <RefreshCw className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
            Refresh stats
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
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
                className="flex flex-col justify-between rounded-[12px] border border-[#EDEDED]/[0.08] bg-[#141415] p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[12px] font-medium text-[#EDEDED]">
                      data/{file.name}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 font-mono text-[12px] ${
                        file.exists
                          ? 'border-[#4CC38A]/30 bg-[#4CC38A]/10 text-[#4CC38A]'
                          : 'border-[#E5484D]/30 bg-[#E5484D]/10 text-[#E5484D]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          file.exists ? 'bg-[#4CC38A]' : 'bg-[#E5484D]'
                        }`}
                      />
                      {file.exists ? 'OK' : 'Missing'}
                    </span>
                  </div>
                  <p className="mt-3 font-mono text-lg font-medium tabular-nums text-[#EDEDED]">
                    {formatBytes(file.sizeBytes)}
                  </p>
                  <p className="mt-1 font-mono text-[12px] tabular-nums text-[#85858B]">
                    Modified:{' '}
                    {file.lastModified
                      ? new Date(file.lastModified).toLocaleString('id-ID')
                      : '-'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void downloadJson(meta.endpoint, file.name, meta.unwrap)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#232325] px-3 py-2 text-[13px] font-medium text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#EDEDED]/[0.16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
                >
                  <Download className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
                  Download {file.name}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Deploy Workflow PC -> GitHub -> Netlify */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-[12px] border border-[#EDEDED]/[0.08] bg-[#19191B] p-6">
          <div className="flex items-center gap-3">
            <GitBranch className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
            <div>
              <h2 className="text-[14px] font-medium text-[#EDEDED]">
                Alur deploy: PC → GitHub → Netlify
              </h2>
              <p className="font-mono text-[12px] text-[#85858B]">iFadkoko/Repo-Project</p>
            </div>
          </div>

          <ol className="space-y-3 text-[13px] text-[#A1A1A6]">
            <li className="flex gap-3 rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#141415] p-4">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[#EDEDED]/[0.08] bg-[#232325] font-mono text-[12px] font-medium tabular-nums text-[#EDEDED]">
                1
              </span>
              <div>
                <p className="font-medium text-[#EDEDED]">Edit konten di localhost</p>
                <p className="mt-1 text-[#A1A1A6]">
                  Kelola proyek, upload aset/STL, profil, dan settings melalui{' '}
                  <code className="font-mono text-[12px] text-[#EDEDED]">
                    http://localhost:3000/admin
                  </code>
                </p>
              </div>
            </li>
            <li className="flex gap-3 rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#141415] p-4">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[#EDEDED]/[0.08] bg-[#232325] font-mono text-[12px] font-medium tabular-nums text-[#EDEDED]">
                2
              </span>
              <div>
                <p className="font-medium text-[#EDEDED]">Commit &amp; push ke GitHub</p>
                <p className="mt-1 text-[#A1A1A6]">
                  Pastikan <code className="font-mono text-[12px] text-[#EDEDED]">data/</code>,{' '}
                  <code className="font-mono text-[12px] text-[#EDEDED]">public/models/</code>, dan{' '}
                  <code className="font-mono text-[12px] text-[#EDEDED]">public/uploads/</code>{' '}
                  ikut ter-commit
                </p>
              </div>
            </li>
            <li className="flex gap-3 rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#141415] p-4">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[#4CC38A]/30 bg-[#4CC38A]/10 font-mono text-[12px] font-medium tabular-nums text-[#4CC38A]">
                3
              </span>
              <div>
                <p className="font-medium text-[#EDEDED]">Netlify auto-deploy static export</p>
                <p className="mt-1 text-[#A1A1A6]">
                  Build command:{' '}
                  <code className="font-mono text-[12px] text-[#4CC38A]">
                    npm run build:static
                  </code>{' '}
                  · Publish dir: <code className="font-mono text-[12px] text-[#4CC38A]">out</code>
                </p>
              </div>
            </li>
          </ol>

          <div className="rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#141415] p-4">
            <div className="mb-2 flex items-center justify-between text-[12px] text-[#A1A1A6]">
              <span className="inline-flex items-center gap-2 font-mono">
                <Terminal className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
                Git push commands
              </span>
              <button
                type="button"
                onClick={() => void copyText('git', DEPLOY_COMMANDS, 'Perintah Git')}
                className="inline-flex items-center gap-2 rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#232325] px-2.5 py-1 text-[12px] font-medium text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#EDEDED]/[0.16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
              >
                {copiedKey === 'git' ? (
                  <Check className="h-4 w-4 text-[#4CC38A]" strokeWidth={1.5} />
                ) : (
                  <Copy className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
                )}
                {copiedKey === 'git' ? 'Disalin' : 'Copy'}
              </button>
            </div>
            <pre className="overflow-x-auto font-mono text-[12px] leading-relaxed text-[#EDEDED]">
              {DEPLOY_COMMANDS}
            </pre>
          </div>

          <div className="flex items-start gap-3 rounded-[8px] border border-[#4CC38A]/30 bg-[#4CC38A]/10 p-4 text-[13px] text-[#A1A1A6]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#4CC38A]" strokeWidth={1.5} />
            <p>
              Saat build di Netlify,{' '}
              <code className="font-mono text-[12px] text-[#EDEDED]">
                scripts/build-static.mjs
              </code>{' '}
              otomatis memindahkan sementara{' '}
              <code className="font-mono text-[12px] text-[#EDEDED]">/admin</code> dan{' '}
              <code className="font-mono text-[12px] text-[#EDEDED]">/api</code> sehingga folder{' '}
              <code className="font-mono text-[12px] text-[#EDEDED]">out/</code> tetap statis dan
              aman.
            </p>
          </div>
        </div>

        {/* Optional DB & .env.local */}
        <div className="space-y-4 rounded-[12px] border border-[#EDEDED]/[0.08] bg-[#19191B] p-6">
          <div className="flex items-center gap-3">
            <Database className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
            <div>
              <h2 className="text-[14px] font-medium text-[#EDEDED]">
                SQLite lokal &amp; opsional Supabase
              </h2>
              <p className="text-[13px] text-[#A1A1A6]">
                SQLite otomatis sync ke data/*.json saat edit, atau jalankan npm run sync:db
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#141415] p-4 text-[13px]">
              <p className="font-medium text-[#EDEDED]">SQLite (Lokal — Default)</p>
              <p className="mt-1 text-[#A1A1A6]">Auto-seed dari data/*.json ke:</p>
              <code className="mt-2 block rounded-[4px] border border-[#EDEDED]/[0.08] bg-[#232325] px-2 py-1 font-mono text-[12px] text-[#EDEDED]">
                data/my-repo.sqlite
              </code>
              <p className="mt-2 font-mono text-[12px] text-[#85858B]">
                database/sqlite-schema.sql
              </p>
              <button
                type="button"
                onClick={() => void copyText('sqlite-sync', 'npm run sync:db', 'Perintah sync SQLite')}
                className="mt-3 inline-flex items-center gap-2 text-[12px] font-medium text-[#A1A1A6] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-[#EDEDED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
              >
                {copiedKey === 'sqlite-sync' ? (
                  <Check className="h-4 w-4 text-[#4CC38A]" strokeWidth={1.5} />
                ) : (
                  <Copy className="h-4 w-4 text-[#85858B]" strokeWidth={1.5} />
                )}
                Copy npm run sync:db
              </button>
            </div>
            <div className="rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#141415] p-4 text-[13px]">
              <p className="font-medium text-[#EDEDED]">Supabase (Postgres)</p>
              <p className="mt-1 text-[#A1A1A6]">Jalankan di SQL Editor:</p>
              <code className="mt-2 block rounded-[4px] border border-[#EDEDED]/[0.08] bg-[#232325] px-2 py-1 font-mono text-[12px] text-[#EDEDED]">
                database/supabase-schema.sql
              </code>
              <p className="mt-2 font-mono text-[12px] text-[#85858B]">Opsional untuk cloud sync</p>
              <button
                type="button"
                onClick={() => void copyText('sync', 'npm run sync:db', 'Perintah sync:db')}
                className="mt-3 inline-flex items-center gap-2 text-[12px] font-medium text-[#A1A1A6] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-[#EDEDED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
              >
                {copiedKey === 'sync' ? (
                  <Check className="h-4 w-4 text-[#4CC38A]" strokeWidth={1.5} />
                ) : (
                  <Copy className="h-4 w-4 text-[#85858B]" strokeWidth={1.5} />
                )}
                Copy npm run sync:db
              </button>
            </div>
          </div>

          <div className="rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#141415] p-4">
            <div className="mb-2 flex items-center justify-between text-[12px] text-[#A1A1A6]">
              <span className="inline-flex items-center gap-2 font-mono">
                <Globe className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
                Template .env.local
              </span>
              <button
                type="button"
                onClick={() => void copyText('env', ENV_TEMPLATE, 'Template .env.local')}
                className="inline-flex items-center gap-2 rounded-[8px] border border-[#EDEDED]/[0.08] bg-[#232325] px-2.5 py-1 text-[12px] font-medium text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#EDEDED]/[0.16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
              >
                {copiedKey === 'env' ? (
                  <Check className="h-4 w-4 text-[#4CC38A]" strokeWidth={1.5} />
                ) : (
                  <Copy className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
                )}
                {copiedKey === 'env' ? 'Disalin' : 'Copy'}
              </button>
            </div>
            <pre className="max-h-56 overflow-auto font-mono text-[12px] leading-relaxed text-[#A1A1A6]">
              {ENV_TEMPLATE}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
