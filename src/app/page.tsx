import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { WorkspaceNav } from '@/components/shared/WorkspaceNav';
import { OverviewSilkBg } from '@/components/shared/OverviewSilkBg';

export default function HomePage() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#141415] text-[#EDEDED]">
      <OverviewSilkBg />
      <WorkspaceNav active="hub" transparent />

      <main className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-end px-6 pb-12 pt-24 sm:px-8 sm:pb-16 lg:px-10 lg:pb-20">
        <div className="max-w-2xl">
          <h1 className="text-[36px] font-medium leading-[1.06] tracking-[-0.03em] text-[#EDEDED] sm:text-[48px] lg:text-[56px]">
            3D CAD, Web &amp; App Dev
            <br />
            and Technical Docs
          </h1>

          <p className="mt-4 max-w-xl text-[16px] leading-6 text-[#A1A1A6] sm:mt-6">
            Interactive GLB and STL assemblies, web applications, and ISO technical documentation by iFad-DeV.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/cad"
              className="inline-flex w-full items-center justify-center gap-2 rounded-[8px] bg-[#EDEDED] px-5 py-3 text-[14px] font-medium text-[#141415] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#DCDCE0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9BFFF] sm:w-auto"
            >
              <span>Explore 3D Design</span>
              <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
            </Link>

            <Link
              href="/webdev"
              className="inline-flex w-full items-center justify-center rounded-[8px] border border-[rgba(237,237,237,0.12)] bg-[#19191B] px-5 py-3 text-[14px] font-medium text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(237,237,237,0.2)] hover:bg-[#232325] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9BFFF] sm:w-auto"
            >
              Browse Web &amp; App Dev
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
