'use client';

import type { CadMeta, ProjectItem } from '@/types/portfolio';
import { cn, formatDateID } from '@/lib/utils';

interface CadTitleBlockProps {
  project: ProjectItem;
  cadMeta: CadMeta;
  authorName?: string;
}

export function ThirdAngleProjectionSymbol({
  className,
  stroke = 'currentColor',
}: {
  className?: string;
  stroke?: string;
}) {
  return (
    <svg
      viewBox="0 0 84 32"
      className={cn('h-5 w-auto', className)}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Third Angle Projection Symbol"
    >
      <line
        x1="4"
        y1="16"
        x2="80"
        y2="16"
        stroke={stroke}
        strokeWidth="0.7"
        strokeDasharray="6 2 1.5 2"
        opacity="0.6"
      />
      <line
        x1="60"
        y1="3"
        x2="60"
        y2="29"
        stroke={stroke}
        strokeWidth="0.7"
        strokeDasharray="6 2 1.5 2"
        opacity="0.6"
      />
      <polygon
        points="10,11 36,6 36,26 10,21"
        stroke={stroke}
        strokeWidth="1.4"
        fill="none"
      />
      <circle cx="60" cy="16" r="10" stroke={stroke} strokeWidth="1.4" />
      <circle cx="60" cy="16" r="5" stroke={stroke} strokeWidth="1.4" />
    </svg>
  );
}

export function CadTitleBlock({
  project,
  cadMeta,
  authorName = 'Raka Pratama',
}: CadTitleBlockProps) {
  const latestRev =
    cadMeta.revisionHistory && cadMeta.revisionHistory.length > 0
      ? cadMeta.revisionHistory[cadMeta.revisionHistory.length - 1]
      : null;

  return (
    <div className="w-full overflow-hidden rounded-xl border border-[#484556]/50 bg-[#0E0D17] font-mono text-[10px] text-[#E5E0EF]">
      <div className="grid grid-cols-12 border-b border-[#484556]/35">
        <div className="col-span-7 border-r border-[#484556]/35 p-3 sm:col-span-8">
          <div className="text-[9px] uppercase tracking-[0.12em] text-[#938EA2]">
            Title / Description
          </div>
          <div className="mt-0.5 font-display text-[14px] leading-tight text-[#E5E0EF]">
            {project.title}
          </div>
          <div className="mt-0.5 truncate font-sans text-[11px] text-[#C9C4D9]">
            {project.subtitle}
          </div>
        </div>
        <div className="col-span-5 bg-[#1C1A24] p-3 sm:col-span-4">
          <div className="text-[9px] uppercase tracking-[0.12em] text-[#938EA2]">
            Drawing No.
          </div>
          <div className="mt-0.5 break-all text-[12px] font-medium tracking-wide text-[#C9BFFF]">
            {cadMeta.drawingNumber}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 border-b border-[#484556]/35 sm:grid-cols-4">
        <div className="border-b border-r border-[#484556]/35 p-3 sm:border-b-0">
          <div className="text-[9px] uppercase tracking-[0.1em] text-[#938EA2]">
            Material
          </div>
          <div className="mt-0.5 font-medium text-[#E5E0EF]">
            {cadMeta.material}
          </div>
        </div>
        <div className="border-b border-[#484556]/35 p-3 sm:border-b-0 sm:border-r">
          <div className="text-[9px] uppercase tracking-[0.1em] text-[#938EA2]">
            Scale
          </div>
          <div className="mt-0.5 font-medium text-[#E5E0EF]">
            {cadMeta.scale}
          </div>
        </div>
        <div className="border-r border-[#484556]/35 p-3">
          <div className="text-[9px] uppercase tracking-[0.1em] text-[#938EA2]">
            General Tolerance
          </div>
          <div className="mt-0.5 font-medium text-[#E5E0EF]">
            {cadMeta.tolerance}
          </div>
        </div>
        <div className="p-3">
          <div className="text-[9px] uppercase tracking-[0.1em] text-[#938EA2]">
            Revision
          </div>
          <div className="mt-0.5 inline-flex rounded-full border border-[#C9BFFF]/30 bg-[#6D4AFF]/20 px-2 py-0.5 text-[10px] font-medium text-[#C9BFFF]">
            REV {cadMeta.revision}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4">
        <div className="flex items-center gap-2 border-b border-r border-[#484556]/35 p-3 sm:border-b-0">
          <ThirdAngleProjectionSymbol className="h-5 shrink-0 text-[#C9BFFF]" />
          <div className="min-w-0">
            <div className="text-[9px] uppercase text-[#938EA2]">Projection</div>
            <div className="truncate font-medium text-[#E5E0EF]">
              {cadMeta.projection}
            </div>
          </div>
        </div>
        <div className="border-b border-[#484556]/35 p-3 sm:border-b-0 sm:border-r">
          <div className="text-[9px] uppercase text-[#938EA2]">Drawn By</div>
          <div className="mt-0.5 truncate font-medium text-[#E5E0EF]">
            {project.credits[0]?.name ?? authorName}
          </div>
          <div className="text-[9px] text-[#938EA2]">
            {formatDateID(project.date)}
          </div>
        </div>
        <div className="border-r border-[#484556]/35 p-3">
          <div className="text-[9px] uppercase text-[#938EA2]">Checked By</div>
          <div className="mt-0.5 truncate font-medium text-[#E5E0EF]">
            {latestRev?.by ?? project.credits[1]?.name ?? 'QA ENG'}
          </div>
          <div className="truncate text-[9px] text-[#938EA2]">
            {cadMeta.software}
          </div>
        </div>
        <div className="flex flex-col justify-between bg-[#1C1A24] p-3">
          <div className="text-[9px] uppercase text-[#938EA2]">Sheet / Size</div>
          <div className="mt-0.5 flex items-baseline justify-between font-medium text-[#E5E0EF]">
            <span>1 OF 1</span>
            <span>A3</span>
          </div>
        </div>
      </div>
    </div>
  );
}
