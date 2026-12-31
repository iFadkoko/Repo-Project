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
    { href: '/cad', label: '3D Design' },
    { href: '/webdev', label: 'Web & App Dev' },
    { href: '/admin-docs', label: 'Dokumen' },
  ];

  return (
    <footer
      className={cn(
        'border-t no-print',
        isLight
          ? 'border-[rgba(23,23,23,0.08)] bg-[#FFFFFF] text-[#737373]'
          : 'border-[rgba(255,255,255,0.10)] bg-[#000000] text-[#85858B]'
      )}
    >
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-6 py-6 font-mono text-[12px] leading-4 tabular-nums sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span
            className={cn(
              'font-medium',
              isLight ? 'text-[#171717]' : 'text-[#EDEDED]'
            )}
          >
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
                'transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]',
                isLight ? 'hover:text-[#171717]' : 'hover:text-[#EDEDED]'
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
              'transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]',
              isLight ? 'hover:text-[#171717]' : 'hover:text-[#EDEDED]'
            )}
          >
            GitHub
          </a>
          <a
            href={`mailto:${email}`}
            className={cn(
              'transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]',
              isLight ? 'hover:text-[#171717]' : 'hover:text-[#EDEDED]'
            )}
          >
            Email
          </a>
        </div>
      </div>
    </footer>
  );
}
