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
        'sticky top-0 z-40 transition-colors no-print',
        transparent
          ? 'h-[64px] border-b border-transparent bg-transparent text-white'
          : isLight
          ? 'h-[52px] border-b border-[#E5E7EB] bg-[#FFFFFF] text-[#1F2328]'
          : 'h-[52px] border-b border-[#21262D] bg-[#0D1117]/95 text-[#F0F2F5] backdrop-blur-sm'
      )}
    >
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-5 lg:px-10">
        {/* Left: Brand Identity */}
        <div className="flex h-full items-center gap-6">
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 whitespace-nowrap focus:outline-none"
          >
            <span
              className={cn(
                'flex h-7 w-7 items-center justify-center rounded-[6px] border font-mono text-[11px] font-semibold',
                transparent
                  ? 'border-white/25 bg-white/15 text-white backdrop-blur-md'
                  : isLight
                  ? 'border-[#E5E7EB] bg-[#F6F8FA] text-[#1F2328]'
                  : 'border-[#30363D] bg-[#161B22] text-[#F0F2F5]'
              )}
              aria-hidden="true"
            >
              M
            </span>
            <span className="flex items-center gap-1.5 text-[14px] tracking-tight">
              <span
                className={cn(
                  'font-semibold',
                  transparent
                    ? 'text-white'
                    : isLight
                    ? 'text-[#1F2328]'
                    : 'text-[#F0F2F5]'
                )}
              >
                My Repo
              </span>
              {!transparent && (
                <>
                  <span
                    className={cn(
                      'font-mono text-xs',
                      isLight ? 'text-[#8C959F]' : 'text-[#6E7681]'
                    )}
                  >
                    /
                  </span>
                  <span
                    className={cn(
                      'font-mono text-xs font-medium',
                      isLight ? 'text-[#57606A]' : 'text-[#8B949E]'
                    )}
                  >
                    portfolio
                  </span>
                </>
              )}
            </span>
          </Link>

          {/* Desktop Navigation Tabs */}
          {!transparent && (
            <nav
              aria-label="Workspace Navigation"
              className="hidden h-full items-center gap-1 md:flex"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = current === item.id;
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className={cn(
                      'relative flex h-full items-center px-3 text-[13px] font-medium transition-colors',
                      isActive
                        ? isLight
                          ? 'text-[#1F2328]'
                          : 'text-[#F0F2F5]'
                        : isLight
                        ? 'text-[#57606A] hover:text-[#1F2328]'
                        : 'text-[#8B949E] hover:text-[#F0F2F5]'
                    )}
                  >
                    <span>{item.label}</span>
                    {isActive && (
                      <span
                        className="absolute inset-x-2 bottom-0 h-[2px] rounded-t-[1px] bg-[#2F81F7]"
                        aria-hidden="true"
                      />
                    )}
                  </Link>
                );
              })}
            </nav>
          )}
        </div>

        {/* Center Navigation for Transparent Overview Header */}
        {transparent && (
          <nav
            aria-label="Workspace Navigation"
            className="hidden items-center gap-6 md:flex"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = current === item.id;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className={cn(
                    'text-[13px] font-medium transition-colors',
                    isActive
                      ? 'text-white'
                      : 'text-white/75 hover:text-white'
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}

        {/* Right: Primary Pill (transparent) / Local Admin & Mobile Toggle */}
        <div className="flex items-center gap-2.5">
          {transparent && (
            <Link
              href="/cad"
              className="hidden rounded-[8px] bg-white px-4 py-2 text-[13px] font-semibold text-[#0D1117] transition-colors hover:bg-white/90 md:inline-flex"
            >
              Get started
            </Link>
          )}

          {showAdmin && (
            <Link
              href="/admin"
              className={cn(
                'hidden items-center gap-1.5 rounded-[6px] border px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors sm:inline-flex',
                transparent
                  ? 'border-white/20 bg-white/10 text-white backdrop-blur-md hover:bg-white/20'
                  : current === 'admin'
                  ? 'border-[#2F81F7] bg-[#2F81F7]/15 text-[#2F81F7]'
                  : isLight
                  ? 'border-[#E5E7EB] bg-[#F6F8FA] text-[#1F2328] hover:border-[#D0D7DE] hover:bg-[#EFF2F5]'
                  : 'border-[#30363D] bg-[#161B22] text-[#8B949E] hover:border-[#8B949E]/50 hover:text-[#F0F2F5]'
              )}
              title="Local Admin CMS"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Admin</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className={cn(
              'inline-flex h-9 w-9 items-center justify-center rounded-[8px] border transition-colors md:hidden',
              transparent
                ? 'border-white/20 bg-white/15 text-white backdrop-blur-md hover:bg-white/25'
                : isLight
                ? 'border-[#E5E7EB] text-[#1F2328] hover:bg-[#F6F8FA]'
                : 'border-[#30363D] text-[#8B949E] hover:bg-[#161B22] hover:text-[#F0F2F5]'
            )}
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className={cn(
            'border-b px-4 py-3 md:hidden',
            isLight
              ? 'border-[#E5E7EB] bg-[#FFFFFF]'
              : 'border-[#21262D] bg-[#14171D]'
          )}
        >
          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = current === item.id;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'flex items-center justify-between rounded-[6px] px-3 py-2 text-[13px] font-medium transition-colors',
                    isActive
                      ? isLight
                        ? 'bg-[#F6F8FA] text-[#1F2328]'
                        : 'bg-[#161B22] text-[#F0F2F5]'
                      : isLight
                      ? 'text-[#57606A] hover:bg-[#F6F8FA] hover:text-[#1F2328]'
                      : 'text-[#8B949E] hover:bg-[#161B22] hover:text-[#F0F2F5]'
                  )}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#2F81F7]" />
                  )}
                </Link>
              );
            })}
            {showAdmin && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'mt-1 flex items-center gap-2 rounded-[6px] border px-3 py-2 font-mono text-xs font-medium',
                  isLight
                    ? 'border-[#E5E7EB] bg-[#F6F8FA] text-[#1F2328]'
                    : 'border-[#30363D] bg-[#161B22] text-[#F0F2F5]'
                )}
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#2F81F7]" />
                <span>Admin CMS</span>
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
