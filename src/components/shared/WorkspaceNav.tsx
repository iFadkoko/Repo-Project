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
        'z-40 h-[64px] transition-colors duration-150 no-print',
        isLight
          ? 'sticky top-0 border-b border-[#E5E7EB] bg-[#FFFFFF]/95 text-[#1F2328] backdrop-blur-md'
          : 'fixed inset-x-0 top-0 border-b border-transparent bg-transparent text-white'
      )}
    >
      <div className="mx-auto grid h-full max-w-[1440px] grid-cols-[1fr_auto] items-center gap-4 px-5 sm:px-8 md:grid-cols-[1fr_auto_1fr] lg:px-10">
        {/* Left: Brand Identity (identical across all pages) */}
        <div className="flex items-center">
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="inline-flex items-center gap-2.5 whitespace-nowrap rounded-[6px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]"
          >
            <span
              className={cn(
                'text-[15px] font-semibold tracking-tight',
                isLight ? 'text-[#1F2328]' : 'text-white'
              )}
            >
              iFad-DeV / My Repo
            </span>
          </Link>
        </div>

        {/* Center: Primary 4 Links (identical position & spacing on every page) */}
        <nav
          aria-label="Primary"
          className="hidden items-center justify-center gap-7 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = current === item.id;
            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'relative py-1 text-[14px] font-medium transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF]',
                  isLight
                    ? isActive
                      ? 'text-[#1F2328]'
                      : 'text-[#57606A] hover:text-[#1F2328]'
                    : isActive
                      ? 'text-white'
                      : 'text-white/75 hover:text-white'
                )}
              >
                <span>{item.label}</span>
                {isActive && (
                  <span
                    className={cn(
                      'absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full',
                      isLight ? 'bg-[#DC2626]' : 'bg-[#C9BFFF]'
                    )}
                    aria-hidden="true"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right: Actions & Mobile Toggle */}
        <div className="flex items-center justify-end gap-2.5">
          {showAdmin && (
            <Link
              href="/admin"
              className={cn(
                'hidden items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition-colors duration-150 sm:inline-flex',
                isLight
                  ? 'border-[#E5E7EB] bg-[#F6F8FA] text-[#1F2328] hover:border-[#D0D7DE] hover:bg-[#EFF2F5]'
                  : current === 'admin'
                    ? 'border-[#C9BFFF]/60 bg-[#6D4AFF]/25 text-[#C9BFFF] backdrop-blur-md'
                    : 'border-white/20 bg-white/10 text-white backdrop-blur-md hover:bg-white/20'
              )}
              title="Local Admin CMS"
            >
              <ShieldCheck
                className={cn(
                  'h-3.5 w-3.5',
                  isLight ? 'text-[#57606A]' : 'text-[#C9BFFF]'
                )}
              />
              <span>Admin</span>
            </Link>
          )}

          {transparent && (
            <Link
              href="/cad"
              className="hidden items-center justify-center rounded-full bg-white px-4 py-1.5 text-[12px] font-semibold text-[#0E0D17] transition-opacity duration-150 hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9BFFF] md:inline-flex"
            >
              Get started
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className={cn(
              'inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors duration-150 md:hidden',
              isLight
                ? 'border-[#E5E7EB] bg-[#F6F8FA] text-[#1F2328] hover:bg-[#EFF2F5]'
                : 'border-white/20 bg-white/10 text-white backdrop-blur-md hover:bg-white/20'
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
        isLight ? (
          <div className="border-b border-[#E5E7EB] bg-[#FFFFFF] px-4 py-3 md:hidden">
            <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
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
                        ? 'bg-[#F6F8FA] text-[#1F2328]'
                        : 'text-[#57606A] hover:bg-[#F6F8FA] hover:text-[#1F2328]'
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
                  className="mt-1 flex items-center gap-2 rounded-[6px] border border-[#E5E7EB] bg-[#F6F8FA] px-3 py-2 font-mono text-xs font-medium text-[#1F2328]"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#2F81F7]" />
                  <span>Admin CMS</span>
                </Link>
              )}
            </nav>
          </div>
        ) : (
          <div className="px-4 pt-2 md:hidden">
            <nav
              aria-label="Mobile Navigation"
              className="flex flex-col gap-1 rounded-[16px] border border-[#484556]/50 bg-[#201E29]/95 p-3 shadow-2xl backdrop-blur-xl"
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
                      'flex items-center justify-between rounded-[12px] px-3.5 py-2.5 text-[14px] font-medium transition-colors duration-150',
                      isActive
                        ? 'bg-[#36333E] text-[#E5E0EF]'
                        : 'text-[#C9C4D9] hover:bg-[#2B2933]/70 hover:text-[#E5E0EF]'
                    )}
                  >
                    <span>{item.label}</span>
                    {isActive && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#C9BFFF]" />
                    )}
                  </Link>
                );
              })}
              {showAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="mt-1.5 flex items-center gap-2 rounded-[12px] border border-[#484556]/50 bg-[#14121C]/75 px-3.5 py-2.5 text-[13px] font-medium text-[#E5E0EF] transition-colors hover:border-[#C9BFFF]/40"
                >
                  <ShieldCheck
                    className={cn(
                      'h-3.5 w-3.5',
                      isLight ? 'text-[#57606A]' : 'text-[#C9BFFF]'
                    )}
                  />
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
