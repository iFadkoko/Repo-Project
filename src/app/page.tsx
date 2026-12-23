import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { WorkspaceNav } from '@/components/shared/WorkspaceNav';
import { OverviewSilkBg } from '@/components/shared/OverviewSilkBg';

export default function HomePage() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#0A0814] text-white">
      <OverviewSilkBg />
      <WorkspaceNav active="hub" transparent />

      <main className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-end px-5 pb-12 pt-24 sm:px-8 sm:pb-16 lg:px-10 lg:pb-20">
        <div className="max-w-2xl">
          <h1 className="text-[36px] font-semibold leading-[1.08] tracking-[-0.03em] text-white sm:text-5xl lg:text-[56px]">
            Engineering, 3D CAD
            <br />
            &amp; Web Portfolio.
          </h1>

          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-white/75 sm:mt-5 sm:text-[17px]">
            One clean space to inspect interactive 3D SolidCraft models, read
            web architecture notes, and browse technical PDF &amp; CSV
            documents.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:items-center">
            <Link
              href="/cad"
              className="inline-flex w-full items-center justify-center gap-2 rounded-[10px] bg-white px-5 py-3 text-[14px] font-semibold text-[#0D1117] transition-colors hover:bg-white/90 sm:w-auto"
            >
              <span>Explore 3D Design</span>
              <ChevronRight className="h-4 w-4" />
            </Link>

            <Link
              href="/webdev"
              className="inline-flex w-full items-center justify-center rounded-[10px] border border-white/15 bg-white/12 px-5 py-3 text-[14px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/20 sm:w-auto"
            >
              Browse Projects
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
