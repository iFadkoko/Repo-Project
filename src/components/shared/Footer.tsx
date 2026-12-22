import Link from 'next/link';
import type { PortfolioProfile, SiteSettings } from '@/types/portfolio';
import { cn } from '@/lib/utils';

interface FooterProps {
  profile?: PortfolioProfile;
  settings?: SiteSettings;
  variant?: 'dark' | 'light';
}

export function Footer({ profile, settings, variant = 'dark' }: FooterProps) {
  const isLight = variant === 'light';
  const siteName = settings?.siteName ?? 'My Repo';
  const authorName = profile?.name ?? 'Raka Pratama';
  const email = profile?.email ?? 'raka.pratama@myrepo.dev';
  const github = profile?.github ?? 'https://github.com/my-repo';
  const standard = settings?.drawingStandard ?? 'ISO';

  const navLinks = [
    { href: '/', label: 'Overview' },
    { href: '/cad', label: '3D CAD' },
    { href: '/admin-docs', label: 'Dokumen' },
    { href: '/webdev', label: 'Web Dev' },
    { href: '/gallery', label: 'Galeri' },
  ];

  return (
    <footer
      className={cn(
        'border-t no-print',
        isLight
          ? 'border-[#E5E7EB] bg-[#FFFFFF] text-[#57606A]'
          : 'border-[#21262D] bg-[#0D1117] text-[#6E7681]'
      )}
    >
      <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-6 font-mono text-xs sm:flex-row sm:items-center sm:justify-between lg:px-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className={cn('font-medium', isLight ? 'text-[#1F2328]' : 'text-[#8B949E]')}>
            {siteName}
          </span>
          <span aria-hidden="true">·</span>
          <span>{authorName}</span>
          <span aria-hidden="true">·</span>
          <span>{standard} 2768</span>
          <span aria-hidden="true">·</span>
          <span>© {new Date().getFullYear()}</span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'transition-colors',
                isLight ? 'hover:text-[#1F2328]' : 'hover:text-[#F0F2F5]'
              )}
            >
              {item.label}
            </Link>
          ))}
          <a
            href={github}
            target="_blank"
            rel="noreferrer noopener"
            className={cn(
              'transition-colors',
              isLight ? 'hover:text-[#1F2328]' : 'hover:text-[#F0F2F5]'
            )}
          >
            GitHub
          </a>
          <a
            href={`mailto:${email}`}
            className={cn(
              'transition-colors',
              isLight ? 'hover:text-[#1F2328]' : 'hover:text-[#F0F2F5]'
            )}
          >
            Email
          </a>
        </div>
      </div>
    </footer>
  );
}
