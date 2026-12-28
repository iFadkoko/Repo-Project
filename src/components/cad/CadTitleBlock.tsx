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
      aria-label="Third angle projection symbol"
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
    <div className="w-full overflow-hidden rounded-[12px] border border-[rgba(237,237,237,0.08)] bg-[#0F0F10] font-mono text-[12px] leading-4 tracking-normal text-[#EDEDED]">
      <div className="grid grid-cols-12 border-b border-[rgba(237,237,237,0.08)]">
        <div className="col-span-7 border-r border-[rgba(237,237,237,0.08)] p-4 sm:col-span-8">
          <div className="text-[12px] leading-4 text-[#85858B]">
            Title / description
          </div>
          <div className="mt-1 font-sans text-[14px] font-medium leading-5 text-[#EDEDED]">
            {project.title}
          </div>
          <div className="mt-1 truncate font-sans text-[13px] leading-5 text-[#A1A1A6]">
            {project.subtitle}
          </div>
        </div>
        <div className="col-span-5 bg-[#19191B] p-4 text-right sm:col-span-4">
          <div className="text-[12px] leading-4 text-[#85858B]">
            Drawing no.
          </div>
          <div className="mt-1 break-all font-mono text-[13px] font-medium leading-5 tabular-nums text-[#EDEDED]">
            {cadMeta.drawingNumber}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 border-b border-[rgba(237,237,237,0.08)] sm:grid-cols-4">
        <div className="border-b border-r border-[rgba(237,237,237,0.08)] p-4 sm:border-b-0">
          <div className="text-[12px] leading-4 text-[#85858B]">Material</div>
          <div className="mt-1 font-medium text-[#EDEDED]">
            {cadMeta.material}
          </div>
        </div>
        <div className="border-b border-[rgba(237,237,237,0.08)] p-4 text-right sm:border-b-0 sm:border-r">
          <div className="text-[12px] leading-4 text-[#85858B]">Scale</div>
          <div className="mt-1 font-medium tabular-nums text-[#EDEDED]">
            {cadMeta.scale}
          </div>
        </div>
        <div className="border-r border-[rgba(237,237,237,0.08)] p-4">
          <div className="text-[12px] leading-4 text-[#85858B]">
            General tolerance
          </div>
          <div className="mt-1 font-medium tabular-nums text-[#EDEDED]">
            {cadMeta.tolerance}
          </div>
        </div>
        <div className="p-4 text-right">
          <div className="text-[12px] leading-4 text-[#85858B]">Revision</div>
          <div className="mt-1 inline-flex rounded-[4px] border border-[#C9BFFF]/40 bg-[#232325] px-2 py-1 text-[12px] font-medium leading-4 tabular-nums text-[#EDEDED]">
            Rev {cadMeta.revision}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4">
        <div className="flex items-center gap-3 border-b border-r border-[rgba(237,237,237,0.08)] p-4 sm:border-b-0">
          <ThirdAngleProjectionSymbol className="h-5 shrink-0 text-[#A1A1A6]" />
          <div className="min-w-0">
            <div className="text-[12px] leading-4 text-[#85858B]">
              Projection
            </div>
            <div className="mt-1 truncate font-medium text-[#EDEDED]">
              {cadMeta.projection}
            </div>
          </div>
        </div>
        <div className="border-b border-[rgba(237,237,237,0.08)] p-4 sm:border-b-0 sm:border-r">
          <div className="text-[12px] leading-4 text-[#85858B]">Drawn by</div>
          <div className="mt-1 truncate font-medium text-[#EDEDED]">
            {project.credits[0]?.name ?? authorName}
          </div>
          <div className="mt-1 text-[12px] leading-4 tabular-nums text-[#85858B]">
            {formatDateID(project.date)}
          </div>
        </div>
        <div className="border-r border-[rgba(237,237,237,0.08)] p-4">
          <div className="text-[12px] leading-4 text-[#85858B]">
            Checked by
          </div>
          <div className="mt-1 truncate font-medium text-[#EDEDED]">
            {latestRev?.by ?? project.credits[1]?.name ?? 'QA Eng'}
          </div>
          <div className="mt-1 truncate text-[12px] leading-4 text-[#85858B]">
            {cadMeta.software}
          </div>
        </div>
        <div className="flex flex-col justify-between bg-[#19191B] p-4 text-right">
          <div className="text-[12px] leading-4 text-[#85858B]">
            Sheet / size
          </div>
          <div className="mt-1 flex items-baseline justify-end gap-3 font-medium tabular-nums text-[#EDEDED]">
            <span>1 of 1</span>
            <span className="text-[#A1A1A6]">A3</span>
          </div>
        </div>
      </div>
    </div>
  );
}
