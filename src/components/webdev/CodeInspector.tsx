'use client';

import { useState, type ReactNode } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  FileJson,
  GitBranch,
  Globe,
  Layers,
  Mail,
  MapPin,
  Server,
  UserCheck,
  WrapText,
} from 'lucide-react';
import type {
  PortfolioProfile,
  ProjectItem,
  SiteSettings,
  WebEndpoint,
} from '@/types/portfolio';
import { cn, formatDateID } from '@/lib/utils';

type TokenKind = 'comment' | 'string' | 'keyword' | 'type' | 'number' | 'func' | 'plain';

const KEYWORDS = new Set([
  'export',
  'import',
  'from',
  'function',
  'const',
  'let',
  'var',
  'return',
  'if',
  'else',
  'async',
  'await',
  'try',
  'catch',
  'new',
  'true',
  'false',
  'null',
  'undefined',
  'interface',
  'type',
  'SELECT',
  'FROM',
  'WHERE',
  'GROUP',
  'ORDER',
  'BY',
  'DESC',
  'ASC',
  'AS',
  'AND',
  'OR',
  'SUM',
]);

const TYPES = new Set([
  'StorageAdapter',
  'THREE',
  'Plane',
  'Promise',
  'Record',
  'string',
  'number',
  'boolean',
  'void',
]);

/* GitHub Primer Dark syntax palette */
const TOKEN_CLASSES: Record<TokenKind, string> = {
  comment: 'italic text-[#8B949E]',
  string: 'text-[#A5D6FF]',
  keyword: 'text-[#FF7B72]',
  type: 'text-[#FFA657]',
  number: 'text-[#79C0FF]',
  func: 'text-[#D2A8FF]',
  plain: 'text-[#E6EDF3]',
};

const TOKEN_REGEX =
  /(\/\/.*$|\/\*[\s\S]*?\*\/|`[^`]*`|'[^']*'|"[^"]*"|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;

function highlightLine(line: string, lineIndex: number): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  TOKEN_REGEX.lastIndex = 0;

  while ((match = TOKEN_REGEX.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(
        <span key={`p-${lineIndex}-${lastIndex}`} className={TOKEN_CLASSES.plain}>
          {line.slice(lastIndex, match.index)}
        </span>
      );
    }

    const token = match[0];
    let kind: TokenKind = 'plain';

    if (token.startsWith('//') || token.startsWith('/*')) {
      kind = 'comment';
    } else if (
      token.startsWith('`') ||
      token.startsWith("'") ||
      token.startsWith('"')
    ) {
      kind = 'string';
    } else if (/^\d/.test(token)) {
      kind = 'number';
    } else if (KEYWORDS.has(token)) {
      kind = 'keyword';
    } else if (TYPES.has(token)) {
      kind = 'type';
    } else if (line[match.index + token.length] === '(') {
      kind = 'func';
    }

    nodes.push(
      <span key={`t-${lineIndex}-${match.index}`} className={TOKEN_CLASSES[kind]}>
        {token}
      </span>
    );
    lastIndex = match.index + token.length;
  }

  if (lastIndex < line.length) {
    nodes.push(
      <span key={`e-${lineIndex}-${lastIndex}`} className={TOKEN_CLASSES.plain}>
        {line.slice(lastIndex)}
      </span>
    );
  }

  return nodes.length > 0 ? nodes : [<span key={`empty-${lineIndex}`}>&nbsp;</span>];
}

const METHOD_STYLES: Record<WebEndpoint['method'], string> = {
  GET: 'border-[#238636]/50 bg-[#238636]/15 text-[#3FB950]',
  POST: 'border-[#2F81F7]/50 bg-[#2F81F7]/15 text-[#58A6FF]',
  PUT: 'border-[#9E6A03]/50 bg-[#9E6A03]/15 text-[#D29922]',
  DELETE: 'border-[#F85149]/50 bg-[#F85149]/15 text-[#F85149]',
};

function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[6px] border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors',
        copied
          ? 'border-[#238636]/60 bg-[#238636]/15 text-[#3FB950]'
          : 'border-[#30363D] bg-[#161B22] text-[#8B949E] hover:border-[#8B949E]/60 hover:text-[#F0F2F5]'
      )}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? 'Copied' : label}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* Architecture View                                                          */
/* -------------------------------------------------------------------------- */

export function ArchitectureView({ project }: { project: ProjectItem }) {
  const webMeta = project.webMeta;
  const layers = (webMeta?.architecture ?? 'Frontend + API + Storage')
    .split('+')
    .map((part) => part.trim())
    .filter(Boolean);

  return (
    <div className="space-y-4">
      {/* Architecture Overview */}
      <div className="rounded-[8px] border border-[#21262D] bg-[#14171D] p-5">
        <div className="mb-2 flex items-center gap-2 font-mono text-[11px] text-[#6E7681]">
          <Layers className="h-3.5 w-3.5 text-[#8B949E]" />
          <span>{project.slug} / architecture.md</span>
        </div>
        <h2 className="text-[16px] font-semibold text-[#F0F2F5]">
          System Architecture
        </h2>
        <p className="mt-1.5 max-w-3xl text-[13px] leading-relaxed text-[#8B949E]">
          {project.description}
        </p>

        {/* Pipeline Layers */}
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {layers.map((layer, index) => (
            <div
              key={`${layer}-${index}`}
              className="flex flex-col justify-between rounded-[6px] border border-[#21262D] bg-[#0D1117] p-3.5"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="rounded-[4px] border border-[#30363D] bg-[#161B22] px-1.5 py-0.5 font-mono text-[10px] text-[#8B949E]">
                  LAYER 0{index + 1}
                </span>
                {index < layers.length - 1 ? (
                  <ArrowRight className="hidden h-3.5 w-3.5 text-[#6E7681] md:block" />
                ) : null}
              </div>
              <div className="text-[13px] font-medium leading-snug text-[#F0F2F5]">
                {layer}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Decisions & Stack */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-[8px] border border-[#21262D] bg-[#14171D] p-5">
          <h3 className="mb-3 font-mono text-[11px] font-medium uppercase tracking-wider text-[#6E7681]">
            Engineering Highlights
          </h3>
          {webMeta?.highlights && webMeta.highlights.length > 0 ? (
            <ul className="space-y-2">
              {webMeta.highlights.map((item, idx) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 rounded-[6px] border border-[#21262D] bg-[#0D1117] px-3 py-2.5 text-[12px] text-[#F0F2F5]"
                >
                  <span className="font-mono text-[11px] text-[#2F81F7]">
                    0{idx + 1}
                  </span>
                  <span className="leading-relaxed text-[#8B949E]">{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[13px] text-[#8B949E]">{project.summary}</p>
          )}
        </div>

        <div className="rounded-[8px] border border-[#21262D] bg-[#14171D] p-5">
          <h3 className="mb-3 font-mono text-[11px] font-medium uppercase tracking-wider text-[#6E7681]">
            Technology Stack
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {(webMeta?.stack ?? project.tags).map((tech) => (
              <span
                key={tech}
                className="rounded-[4px] border border-[#30363D] bg-[#161B22] px-2.5 py-1 font-mono text-[11px] text-[#F0F2F5]"
              >
                {tech}
              </span>
            ))}
          </div>

          {webMeta?.metrics && webMeta.metrics.length > 0 ? (
            <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-[#21262D] pt-4">
              {webMeta.metrics.map((metric) => (
                <div
                  key={metric.label}
                  className="rounded-[6px] border border-[#21262D] bg-[#0D1117] px-3 py-2"
                >
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#6E7681]">
                    {metric.label}
                  </div>
                  <div className="mt-0.5 font-mono text-[14px] font-semibold text-[#F0F2F5]">
                    {metric.value}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Code Snippet Inspector                                                     */
/* -------------------------------------------------------------------------- */

export function CodeSnippetView({ project }: { project: ProjectItem }) {
  const [wrap, setWrap] = useState(false);

  const snippet = project.webMeta?.codeSnippet ?? {
    filename: `src/projects/${project.slug}/manifest.json`,
    language: 'json',
    code: JSON.stringify(
      {
        slug: project.slug,
        title: project.title,
        status: project.status,
        stack: project.webMeta?.stack ?? project.tags,
        architecture: project.webMeta?.architecture ?? '',
      },
      null,
      2
    ),
  };

  const lines = snippet.code.split('\n');

  return (
    <div className="overflow-hidden rounded-[8px] border border-[#21262D] bg-[#0D1117]">
      {/* File Header Chrome */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#21262D] bg-[#161B22] px-3.5 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <FileCode2 className="h-3.5 w-3.5 shrink-0 text-[#8B949E]" />
          <span className="truncate font-mono text-[12px] font-medium text-[#F0F2F5]">
            {snippet.filename}
          </span>
          <span className="rounded-[4px] border border-[#30363D] bg-[#0D1117] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#8B949E]">
            {snippet.language}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setWrap((prev) => !prev)}
            className={cn(
              'inline-flex items-center gap-1 rounded-[6px] border px-2 py-1 font-mono text-[11px] transition-colors',
              wrap
                ? 'border-[#2F81F7]/60 bg-[#2F81F7]/15 text-[#F0F2F5]'
                : 'border-[#30363D] bg-[#161B22] text-[#8B949E] hover:text-[#F0F2F5]'
            )}
            title="Toggle line wrapping"
          >
            <WrapText className="h-3.5 w-3.5" />
            Wrap
          </button>
          <CopyButton text={snippet.code} label="Copy" />
        </div>
      </div>

      {/* Line-Numbered Code Surface */}
      <div className="overflow-x-auto bg-[#0D1117] py-3 font-mono text-[12px] leading-6">
        <div className="min-w-max">
          {lines.map((line, index) => (
            <div
              key={`ln-${index}`}
              className="group flex px-2 transition-colors hover:bg-[#161B22]"
            >
              <span className="mr-4 inline-block w-9 shrink-0 select-none border-r border-[#21262D] pr-3 text-right text-[#6E7681] group-hover:text-[#8B949E]">
                {index + 1}
              </span>
              <span
                className={cn(
                  'flex-1 pr-4',
                  wrap ? 'whitespace-pre-wrap break-all' : 'whitespace-pre'
                )}
              >
                {highlightLine(line, index)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Metadata */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#21262D] bg-[#14171D] px-3.5 py-1.5 font-mono text-[11px] text-[#6E7681]">
        <span>
          {lines.length} lines · {snippet.code.length} chars · UTF-8
        </span>
        <span>read-only snapshot</span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* API Endpoints Explorer                                                     */
/* -------------------------------------------------------------------------- */

export function ApiEndpointsView({ project, siteUrl }: { project: ProjectItem; siteUrl: string }) {
  const endpoints = project.webMeta?.endpoints ?? [];
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0);
  const [viewMode, setViewMode] = useState<'explorer' | 'json'>('explorer');

  const specJson = JSON.stringify(
    {
      openapi: '3.1.0',
      info: {
        title: `${project.title} API`,
        version: '1.0.0',
        status: project.status,
      },
      servers: [{ url: project.webMeta?.liveUrl || siteUrl }],
      endpoints,
    },
    null,
    2
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[#21262D] bg-[#14171D] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <FileJson className="h-3.5 w-3.5 text-[#8B949E]" />
          <span className="font-mono text-[12px] font-medium text-[#F0F2F5]">api.spec.json</span>
          <span className="rounded-[4px] border border-[#30363D] bg-[#161B22] px-1.5 py-0.5 font-mono text-[10px] text-[#8B949E]">
            {endpoints.length} endpoints
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-[6px] border border-[#21262D] bg-[#0D1117] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('explorer')}
              className={cn(
                'rounded-[4px] px-2.5 py-1 font-mono text-[11px] transition-colors',
                viewMode === 'explorer'
                  ? 'bg-[#161B22] text-[#F0F2F5]'
                  : 'text-[#6E7681] hover:text-[#8B949E]'
              )}
            >
              Explorer
            </button>
            <button
              type="button"
              onClick={() => setViewMode('json')}
              className={cn(
                'rounded-[4px] px-2.5 py-1 font-mono text-[11px] transition-colors',
                viewMode === 'json'
                  ? 'bg-[#161B22] text-[#F0F2F5]'
                  : 'text-[#6E7681] hover:text-[#8B949E]'
              )}
            >
              Raw JSON
            </button>
          </div>
          <CopyButton text={specJson} label="Copy Spec" />
        </div>
      </div>

      {viewMode === 'json' ? (
        <div className="overflow-hidden rounded-[8px] border border-[#21262D] bg-[#0D1117] py-3 font-mono text-[12px] leading-6">
          <div className="overflow-x-auto">
            {specJson.split('\n').map((line, index) => (
              <div key={`spec-${index}`} className="flex px-2 hover:bg-[#161B22]">
                <span className="mr-4 inline-block w-9 shrink-0 select-none border-r border-[#21262D] pr-3 text-right text-[#6E7681]">
                  {index + 1}
                </span>
                <span className="whitespace-pre pr-4">{highlightLine(line, index)}</span>
              </div>
            ))}
          </div>
        </div>
      ) : endpoints.length === 0 ? (
        <div className="rounded-[8px] border border-[#21262D] bg-[#14171D] p-8 text-center">
          <Server className="mx-auto mb-2 h-5 w-5 text-[#6E7681]" />
          <p className="text-[13px] font-medium text-[#F0F2F5]">Belum ada spesifikasi endpoint</p>
          <p className="mt-1 text-[12px] text-[#8B949E]">
            Proyek ini beroperasi sebagai aplikasi statis tanpa endpoint REST tambahan.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#21262D] overflow-hidden rounded-[8px] border border-[#21262D] bg-[#14171D]">
          {endpoints.map((ep, idx) => {
            const expanded = expandedIndex === idx;
            const base = (project.webMeta?.liveUrl || siteUrl).replace(/\/$/, '');
            const curlCmd = `curl -X ${ep.method} "${base}${ep.path}" -H "Accept: application/json"`;
            const samplePayload = JSON.stringify(
              {
                ok: true,
                status: ep.method === 'POST' ? 201 : 200,
                route: ep.path,
                project: project.slug,
                data: {
                  summary: ep.description,
                },
              },
              null,
              2
            );

            return (
              <div key={`${ep.method}-${ep.path}`}>
                <button
                  type="button"
                  onClick={() => setExpandedIndex(expanded ? null : idx)}
                  className={cn(
                    'flex w-full flex-wrap items-center gap-3 px-4 py-3 text-left transition-colors',
                    expanded ? 'bg-[#161B22]' : 'hover:bg-[#161B22]/60'
                  )}
                >
                  <span
                    className={cn(
                      'inline-flex w-14 shrink-0 items-center justify-center rounded-[4px] border px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                      METHOD_STYLES[ep.method]
                    )}
                  >
                    {ep.method}
                  </span>
                  <code className="font-mono text-[12px] font-medium text-[#F0F2F5]">{ep.path}</code>
                  <span className="min-w-0 flex-1 truncate text-[12px] text-[#8B949E]">
                    {ep.description}
                  </span>
                  {expanded ? (
                    <ChevronDown className="h-4 w-4 text-[#8B949E]" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-[#6E7681]" />
                  )}
                </button>

                {expanded ? (
                  <div className="space-y-3 border-t border-[#21262D] bg-[#0D1117] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-[#6E7681]">cURL</span>
                      <CopyButton text={curlCmd} label="Copy cURL" />
                    </div>
                    <div className="overflow-x-auto rounded-[6px] border border-[#21262D] bg-[#14171D] px-3 py-2 font-mono text-[11px] text-[#A5D6FF]">
                      {curlCmd}
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] text-[#6E7681]">Response</span>
                      <span className="rounded-[4px] border border-[#238636]/40 bg-[#238636]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#3FB950]">
                        {ep.method === 'POST' ? '201 Created' : '200 OK'}
                      </span>
                    </div>
                    <pre className="overflow-x-auto rounded-[6px] border border-[#21262D] bg-[#14171D] p-3 font-mono text-[11px] leading-5 text-[#E6EDF3]">
                      {samplePayload}
                    </pre>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Credits & Links View                                                       */
/* -------------------------------------------------------------------------- */

export function CreditsLinksView({
  project,
  profile,
  settings,
}: {
  project: ProjectItem;
  profile: PortfolioProfile;
  settings: SiteSettings;
}) {
  const webMeta = project.webMeta;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Credits */}
        <div className="rounded-[8px] border border-[#21262D] bg-[#14171D] p-5">
          <h3 className="mb-3 flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-wider text-[#6E7681]">
            <UserCheck className="h-3.5 w-3.5" />
            Contributors & Credits
          </h3>
          <div className="divide-y divide-[#21262D] overflow-hidden rounded-[6px] border border-[#21262D] bg-[#0D1117]">
            {project.credits.map((credit) => (
              <div
                key={`${credit.name}-${credit.role}`}
                className="flex items-center justify-between px-3.5 py-2.5"
              >
                <div>
                  <div className="text-[13px] font-medium text-[#F0F2F5]">{credit.name}</div>
                  <div className="font-mono text-[11px] text-[#8B949E]">{credit.role}</div>
                </div>
                {credit.url ? (
                  <a
                    href={credit.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-[6px] border border-[#30363D] bg-[#161B22] p-1.5 text-[#8B949E] hover:text-[#F0F2F5]"
                    aria-label={`Open link for ${credit.name}`}
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : null}
              </div>
            ))}
          </div>
        </div>

        {/* External Links */}
        <div className="rounded-[8px] border border-[#21262D] bg-[#14171D] p-5">
          <h3 className="mb-3 flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-wider text-[#6E7681]">
            <Globe className="h-3.5 w-3.5" />
            Repository & Deployment
          </h3>
          <div className="space-y-2">
            {webMeta?.liveUrl ? (
              <a
                href={webMeta.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-[6px] border border-[#30363D] bg-[#161B22] px-3.5 py-2.5 text-[#F0F2F5] transition-colors hover:border-[#8B949E]/60"
              >
                <div className="min-w-0">
                  <div className="text-[12px] font-medium">Live Deployment</div>
                  <div className="truncate font-mono text-[11px] text-[#8B949E]">
                    {webMeta.liveUrl}
                  </div>
                </div>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#8B949E]" />
              </a>
            ) : null}

            {webMeta?.repoUrl ? (
              <a
                href={webMeta.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-[6px] border border-[#21262D] bg-[#0D1117] px-3.5 py-2.5 text-[#F0F2F5] transition-colors hover:border-[#30363D]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[12px] font-medium">
                    <GitBranch className="h-3.5 w-3.5 text-[#8B949E]" />
                    Git Repository
                  </div>
                  <div className="truncate font-mono text-[11px] text-[#8B949E]">
                    {webMeta.repoUrl}
                  </div>
                </div>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#6E7681]" />
              </a>
            ) : null}

            {project.downloadUrl ? (
              <a
                href={project.downloadUrl}
                download
                className="flex items-center justify-between rounded-[6px] border border-[#21262D] bg-[#0D1117] px-3.5 py-2.5 text-[#F0F2F5] transition-colors hover:border-[#30363D]"
              >
                <div>
                  <div className="text-[12px] font-medium">Download Asset</div>
                  <div className="font-mono text-[11px] text-[#8B949E]">{project.downloadUrl}</div>
                </div>
                <Download className="h-3.5 w-3.5 shrink-0 text-[#8B949E]" />
              </a>
            ) : null}

            <div className="flex flex-wrap gap-x-4 gap-y-1 rounded-[6px] border border-[#21262D] bg-[#0D1117] px-3.5 py-2.5 font-mono text-[11px] text-[#6E7681]">
              <span>
                updated: <span className="text-[#8B949E]">{formatDateID(project.date)}</span>
              </span>
              <span>
                driver: <span className="text-[#8B949E]">{settings.storageDriver}</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Maintainer Footer */}
      <div className="flex flex-col justify-between gap-3 rounded-[8px] border border-[#21262D] bg-[#14171D] px-5 py-4 sm:flex-row sm:items-center">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#6E7681]">
            Maintainer
          </div>
          <div className="mt-0.5 text-[14px] font-semibold text-[#F0F2F5]">{profile.name}</div>
          <div className="text-[12px] text-[#8B949E]">{profile.role}</div>
        </div>
        <div className="flex flex-wrap gap-2 text-[12px] text-[#8B949E]">
          <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#21262D] bg-[#0D1117] px-2.5 py-1">
            <MapPin className="h-3.5 w-3.5 text-[#6E7681]" />
            {profile.location}
          </span>
          <a
            href={`mailto:${profile.email}`}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#21262D] bg-[#0D1117] px-2.5 py-1 hover:border-[#30363D] hover:text-[#F0F2F5]"
          >
            <Mail className="h-3.5 w-3.5 text-[#6E7681]" />
            {profile.email}
          </a>
        </div>
      </div>
    </div>
  );
}
