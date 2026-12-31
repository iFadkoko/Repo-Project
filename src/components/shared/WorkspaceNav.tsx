'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, ShieldCheck, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type WorkspaceNavActive =
  | 'hub'
  | 'cad'
  | 'webdev'
  | 'admin-docs'
  | 'admin';

interface WorkspaceNavProps {
  active?: WorkspaceNavActive;
  transparent?: boolean;
}

const NAV_ITEMS: {
  id: Exclude<WorkspaceNavActive, 'admin'>;
  label: string;
  href: string;
}[] = [
    { id: 'hub', label: 'Overview', href: '/' },
    { id: 'cad', label: '3D Design', href: '/cad' },
    { id: 'webdev', label: 'Web & App Dev', href: '/webdev' },
    { id: 'admin-docs', label: 'Dokumen', href: '/admin-docs' },
  ];

function resolveActive(
  pathname: string | null,
  activeProp?: WorkspaceNavActive
): WorkspaceNavActive {
  if (activeProp) return activeProp;
  if (!pathname || pathname === '/') return 'hub';
  if (pathname.startsWith('/cad')) return 'cad';
  if (pathname.startsWith('/webdev')) return 'webdev';
  if (pathname.startsWith('/admin-docs')) return 'admin-docs';
  if (pathname.startsWith('/admin')) return 'admin';
  return 'hub';
}

export function WorkspaceNav({ active, transparent = false }: WorkspaceNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const current = resolveActive(pathname, active);
  const isLight =
    !transparent &&
    (Boolean(pathname?.startsWith('/admin-docs')) || current === 'admin-docs');
  const showAdmin = process.env.NEXT_PUBLIC_STATIC_EXPORT !== 'true';

  return (
    <header
      className={cn(
        'z-40 h-16 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] no-print',
        isLight
          ? 'sticky top-0 border-b border-[rgba(23,23,23,0.08)] bg-[#FFFFFF] text-[#171717]'
          : transparent
            ? 'fixed inset-x-0 top-0 border-b border-transparent bg-transparent text-[#EDEDED]'
            : 'fixed inset-x-0 top-0 border-b border-[rgba(255,255,255,0.10)] bg-black/90 text-[#EDEDED] backdrop-blur-md'
      )}
    >
      <div className="mx-auto grid h-full w-full max-w-[1440px] grid-cols-[1fr_auto] items-center gap-4 px-6 sm:px-8 md:grid-cols-[1fr_auto_1fr] lg:px-10">
        {/* Left: Brand Identity (identical across all pages) */}
        <div className="flex items-center">
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className={cn(
              'inline-flex items-center gap-2 whitespace-nowrap rounded-[8px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2',
              isLight
                ? 'focus-visible:outline-[#171717]'
                : 'focus-visible:outline-[#211A2E]'
            )}
          >
            <svg
              viewBox="0 0 32 32"
              className="h-5 w-5 shrink-0"
              fill="none"
              aria-hidden="true"
            >
              <rect
                width="32"
                height="32"
                rx="7"
                fill={isLight ? '#171717' : '#0A0A0A'}
                stroke={isLight ? 'rgba(23,23,23,0.12)' : 'rgba(255,255,255,0.16)'}
                strokeWidth="1"
              />
              <path
                d="M16 6.5L24.5 11.4V20.6L16 25.5L7.5 20.6V11.4L16 6.5Z"
                stroke="#EDEDED"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path
                d="M16 16L24.5 11.4M16 16L7.5 11.4M16 16V25.5"
                stroke="#EDEDED"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="16" cy="16" r="2.2" fill="#C9BFFF" />
            </svg>
            <span
              className={cn(
                'text-[16px] font-semibold leading-none tracking-normal',
                isLight ? 'text-[#171717]' : 'text-[#EDEDED]'
              )}
            >
              iFad-DeV / My Repo
            </span>
          </Link>
        </div>

        {/* Center: Primary 4 Links (identical position & spacing on every page) */}
        <nav
          aria-label="Primary"
          className="hidden items-center justify-center gap-8 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = current === item.id;
            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'relative rounded-[4px] py-1 text-[14px] font-medium leading-5 tracking-normal transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2',
                  isLight
                    ? isActive
                      ? 'text-[#171717] focus-visible:outline-[#171717]'
                      : 'text-[#525252] hover:text-[#171717] focus-visible:outline-[#171717]'
                    : isActive
                      ? 'text-[#EDEDED] focus-visible:outline-[#C9BFFF]'
                      : 'text-[#A1A1A6] hover:text-[#EDEDED] focus-visible:outline-[#C9BFFF]'
                )}
              >
                <span>{item.label}</span>
                {isActive && (
                  <span
                    className={cn(
                      'absolute inset-x-0 -bottom-0.5 h-[1px]',
                      isLight ? 'bg-[#171717]' : 'bg-[#FFFFFF]'
                    )}
                    aria-hidden="true"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right: Actions & Mobile Toggle */}
        <div className="flex items-center justify-end gap-2">
          {showAdmin && (
            <Link
              href="/admin"
              className={cn(
                'hidden items-center gap-2 rounded-[8px] border px-3 py-2 text-[12px] font-medium leading-4 tracking-normal transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 sm:inline-flex',
                isLight
                  ? 'border-[rgba(23,23,23,0.08)] bg-[#F4F4F5] text-[#171717] hover:border-[rgba(23,23,23,0.14)] hover:bg-[#EAEAEF] focus-visible:outline-[#171717]'
                  : current === 'admin'
                    ? 'border-[#C9BFFF]/60 bg-[#161616] text-[#EDEDED] focus-visible:outline-[#C9BFFF]'
                    : 'border-[rgba(255,255,255,0.10)] bg-[#0A0A0A] text-[#EDEDED] hover:border-[rgba(255,255,255,0.20)] hover:bg-[#161616] focus-visible:outline-[#C9BFFF]'
              )}
              title="Local Admin CMS"
            >
              <ShieldCheck
                className={cn(
                  'h-4 w-4 shrink-0',
                  isLight ? 'text-[#525252]' : 'text-[#A1A1A6]'
                )}
                strokeWidth={1.5}
              />
              <span>Admin</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className={cn(
              'inline-flex h-10 w-10 items-center justify-center rounded-[8px] border transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 md:hidden',
              isLight
                ? 'border-[rgba(23,23,23,0.08)] bg-[#F4F4F5] text-[#171717] hover:bg-[#EAEAEF] focus-visible:outline-[#171717]'
                : 'border-[rgba(255,255,255,0.10)] bg-[#0A0A0A] text-[#EDEDED] hover:border-[rgba(255,255,255,0.20)] hover:bg-[#161616] focus-visible:outline-[#C9BFFF]'
            )}
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <X className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Menu className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        isLight ? (
          <div className="border-b border-[rgba(23,23,23,0.08)] bg-[#FFFFFF] px-6 py-4 md:hidden">
            <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const isActive = current === item.id;
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'flex items-center justify-between rounded-[8px] px-3 py-2 text-[14px] font-medium leading-5 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]',
                      isActive
                        ? 'bg-[#F4F4F5] text-[#171717]'
                        : 'text-[#525252] hover:bg-[#F4F4F5] hover:text-[#171717]'
                    )}
                  >
                    <span>{item.label}</span>
                    {isActive && (
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-[#171717]"
                        aria-hidden="true"
                      />
                    )}
                  </Link>
                );
              })}
              {showAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="mt-2 flex items-center gap-2 rounded-[8px] border border-[rgba(23,23,23,0.08)] bg-[#F4F4F5] px-3 py-2 font-mono text-[12px] font-medium leading-4 text-[#171717] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(23,23,23,0.14)]"
                >
                  <ShieldCheck className="h-4 w-4 text-[#525252]" strokeWidth={1.5} />
                  <span>Admin CMS</span>
                </Link>
              )}
            </nav>
          </div>
        ) : (
          <div className="px-6 pt-2 md:hidden">
            <nav
              aria-label="Mobile Navigation"
              className="flex flex-col gap-1 rounded-[16px] border border-[rgba(255,255,255,0.10)] bg-[#0A0A0A] p-2 shadow-panel"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = current === item.id;
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'flex items-center justify-between rounded-[8px] px-3 py-2 text-[14px] font-medium leading-5 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]',
                      isActive
                        ? 'bg-[#161616] text-[#EDEDED]'
                        : 'text-[#A1A1A6] hover:bg-[#161616] hover:text-[#EDEDED]'
                    )}
                  >
                    <span>{item.label}</span>
                    {isActive && (
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-[#C9BFFF]"
                        aria-hidden="true"
                      />
                    )}
                  </Link>
                );
              })}
              {showAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="mt-1 flex items-center gap-2 rounded-[8px] border border-[rgba(255,255,255,0.10)] bg-[#000000] px-3 py-2 font-mono text-[12px] font-medium leading-4 text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(255,255,255,0.20)]"
                >
                  <ShieldCheck className="h-4 w-4 text-[#A1A1A6]" strokeWidth={1.5} />
                  <span>Admin CMS</span>
                </Link>
              )}
            </nav>
          </div>
        )
      )}
    </header>
  );
}
