'use client';

import React, { useMemo, useState } from 'react';
import { ArrowRight, Clock, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ProjectItem, VisioEdge, VisioNode } from '@/types/portfolio';

interface VisioViewerProps {
  project: ProjectItem;
  zoom: number;
}

const NODE_W = 148;
const NODE_H = 72;

const STENCIL_LABELS: Record<VisioNode['type'], { label: string; color: string }> = {
  start: { label: 'Start / End', color: '#3955A3' },
  process: { label: 'Process', color: '#2563eb' },
  decision: { label: 'Decision', color: '#d97706' },
  database: { label: 'Database', color: '#059669' },
  document: { label: 'Document', color: '#0284c7' },
  output: { label: 'Output', color: '#10b981' },
};

function getNodeSize(node: VisioNode) {
  return {
    w: node.width ?? NODE_W,
    h: node.height ?? (node.type === 'decision' ? 84 : NODE_H),
  };
}

function getNodeCenter(node: VisioNode) {
  const { w, h } = getNodeSize(node);
  return { cx: node.x + w / 2, cy: node.y + h / 2, w, h };
}

function computeEdgePath(from: VisioNode, to: VisioNode, edge: VisioEdge) {
  const a = getNodeCenter(from);
  const b = getNodeCenter(to);

  if (
    Math.abs(a.cy - b.cy) < 40 &&
    b.cx < a.cx &&
    /revise|retry|reject|loop/i.test(edge.label || '')
  ) {
    const startX = a.cx;
    const startY = from.y;
    const endX = b.cx;
    const endY = to.y;
    const liftY = Math.min(startY, endY) - 52;
    return {
      d: `M ${startX} ${startY} L ${startX} ${liftY} L ${endX} ${liftY} L ${endX} ${endY - 2}`,
      lx: (startX + endX) / 2,
      ly: liftY,
    };
  }

  if (Math.abs(a.cy - b.cy) < 35 && b.cx > a.cx) {
    const sx = from.x + a.w;
    const sy = a.cy;
    const ex = to.x - 2;
    const ey = b.cy;
    return {
      d: `M ${sx} ${sy} L ${ex} ${ey}`,
      lx: (sx + ex) / 2,
      ly: sy - 10,
    };
  }

  if (Math.abs(a.cy - b.cy) < 35 && b.cx < a.cx) {
    const sx = from.x;
    const sy = a.cy;
    const ex = to.x + b.w + 2;
    const ey = b.cy;
    return {
      d: `M ${sx} ${sy} L ${ex} ${ey}`,
      lx: (sx + ex) / 2,
      ly: sy - 10,
    };
  }

  if (Math.abs(a.cx - b.cx) < 35 && b.cy > a.cy) {
    const sx = a.cx;
    const sy = from.y + a.h;
    const ex = b.cx;
    const ey = to.y - 2;
    return {
      d: `M ${sx} ${sy} L ${ex} ${ey}`,
      lx: sx + 28,
      ly: (sy + ey) / 2,
    };
  }

  const sx = b.cx >= a.cx ? from.x + a.w : from.x;
  const sy = a.cy;
  const ex = b.cx >= a.cx ? to.x - 2 : to.x + b.w + 2;
  const ey = b.cy;
  const midX = (sx + ex) / 2;
  return {
    d: `M ${sx} ${sy} L ${midX} ${sy} L ${midX} ${ey} L ${ex} ${ey}`,
    lx: midX,
    ly: (sy + ey) / 2 - 8,
  };
}

function DiagramShape({
  node,
  selected,
  dimmed,
  onSelect,
}: {
  node: VisioNode;
  selected: boolean;
  dimmed: boolean;
  onSelect: () => void;
}) {
  const { w, h } = getNodeSize(node);
  const stroke = node.color || '#3955A3';
  const cx = node.x + w / 2;
  const cy = node.y + h / 2;

  return (
    <g
      onClick={onSelect}
      className="cursor-pointer transition-opacity duration-150"
      style={{ opacity: dimmed ? 0.3 : 1 }}
    >
      {selected && (
        <rect
          x={node.x - 6}
          y={node.y - 6}
          width={w + 12}
          height={h + 12}
          rx={10}
          fill="none"
          stroke="#3955A3"
          strokeWidth="2"
          strokeDasharray="5 3"
        />
      )}

      {(node.type === 'start' || node.type === 'output') && (
        <rect
          x={node.x}
          y={node.y}
          width={w}
          height={h}
          rx={h / 2}
          fill={selected ? `${stroke}20` : '#ffffff'}
          stroke={stroke}
          strokeWidth={selected ? 2.6 : 1.9}
          filter="url(#visioShadow)"
        />
      )}

      {node.type === 'process' && (
        <g filter="url(#visioShadow)">
          <rect
            x={node.x}
            y={node.y}
            width={w}
            height={h}
            rx={6}
            fill={selected ? `${stroke}18` : '#ffffff'}
            stroke={stroke}
            strokeWidth={selected ? 2.6 : 1.9}
          />
          <rect
            x={node.x + 1}
            y={node.y + 1}
            width={w - 2}
            height={7}
            rx={5}
            fill={stroke}
          />
        </g>
      )}

      {node.type === 'decision' && (
        <polygon
          points={`${cx},${node.y - 4} ${node.x + w + 6},${cy} ${cx},${node.y + h + 4} ${node.x - 6},${cy}`}
          fill={selected ? `${stroke}20` : '#fffdf7'}
          stroke={stroke}
          strokeWidth={selected ? 2.6 : 1.9}
          filter="url(#visioShadow)"
        />
      )}

      {node.type === 'database' && (
        <g filter="url(#visioShadow)">
          <path
            d={`M ${node.x} ${node.y + 12} v ${h - 22} c 0 8 ${w} 8 ${w} 0 V ${node.y + 12}`}
            fill={selected ? `${stroke}20` : '#ffffff'}
            stroke={stroke}
            strokeWidth={selected ? 2.6 : 1.9}
          />
          <ellipse
            cx={cx}
            cy={node.y + 12}
            rx={w / 2}
            ry={10}
            fill={`${stroke}28`}
            stroke={stroke}
            strokeWidth={selected ? 2.6 : 1.9}
          />
        </g>
      )}

      {node.type === 'document' && (
        <path
          d={`M ${node.x} ${node.y} H ${node.x + w} V ${node.y + h - 10} C ${node.x + w * 0.72} ${node.y + h - 22}, ${node.x + w * 0.3} ${node.y + h + 8}, ${node.x} ${node.y + h - 8} Z`}
          fill={selected ? `${stroke}20` : '#f8fcff'}
          stroke={stroke}
          strokeWidth={selected ? 2.6 : 1.9}
          filter="url(#visioShadow)"
        />
      )}

      <text
        x={cx}
        y={node.type === 'database' ? cy + 5 : cy - (node.duration ? 5 : 0)}
        textAnchor="middle"
        dominantBaseline="middle"
        className="select-none text-[11.5px] font-bold"
        fill="#1F2328"
      >
        {node.label}
      </text>

      {node.duration && node.type !== 'decision' && (
        <text
          x={cx}
          y={node.type === 'database' ? cy + 20 : cy + 12}
          textAnchor="middle"
          dominantBaseline="middle"
          className="select-none font-mono text-[9.5px] font-medium"
          fill="#656D76"
        >
          {node.duration}
        </text>
      )}
    </g>
  );
}

export function VisioViewer({ project, zoom }: VisioViewerProps) {
  const nodes = useMemo(
    () => project.officeMeta?.visioNodes ?? [],
    [project.officeMeta?.visioNodes]
  );
  const edges = useMemo(
    () => project.officeMeta?.visioEdges ?? [],
    [project.officeMeta?.visioEdges]
  );

  const [selectedNodeId, setSelectedNodeId] = useState<string>(nodes[0]?.id ?? '');
  const [highlightType, setHighlightType] = useState<VisioNode['type'] | null>(null);

  const nodeMap = useMemo(() => {
    const map = new Map<string, VisioNode>();
    nodes.forEach((n) => map.set(n.id, n));
    return map;
  }, [nodes]);

  const selectedNode = nodeMap.get(selectedNodeId) ?? nodes[0];

  const presentTypes = useMemo(() => {
    const set = new Set<VisioNode['type']>();
    nodes.forEach((n) => set.add(n.type));
    return Array.from(set);
  }, [nodes]);

  const incomingEdges = useMemo(
    () => (selectedNode ? edges.filter((e) => e.to === selectedNode.id) : []),
    [edges, selectedNode]
  );
  const outgoingEdges = useMemo(
    () => (selectedNode ? edges.filter((e) => e.from === selectedNode.id) : []),
    [edges, selectedNode]
  );

  const viewBox = useMemo(() => {
    if (nodes.length === 0) return '0 0 900 460';
    let maxX = 0;
    let maxY = 0;
    nodes.forEach((n) => {
      const { w, h } = getNodeSize(n);
      maxX = Math.max(maxX, n.x + w);
      maxY = Math.max(maxY, n.y + h);
    });
    return `0 0 ${Math.max(880, maxX + 60)} ${Math.max(440, maxY + 70)}`;
  }, [nodes]);

  const scaleFactor = zoom / 100;

  return (
    <div className="mx-auto flex w-full max-w-[960px] flex-col gap-4">
      {/* Main Elevated Diagram Canvas */}
      <div className="overflow-hidden rounded-[6px] border border-[#E5E7EB] bg-white shadow-[0_6px_20px_rgba(0,0,0,0.08)]">
        {/* Compact Filter Bar inside Canvas */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] bg-[#F9FAFB] px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setHighlightType(null)}
              className={cn(
                'rounded-[4px] border px-2 py-0.5 text-[11px] font-medium transition-colors',
                highlightType === null
                  ? 'border-[#3955A3] bg-[#ECEFF9] text-[#2A407D]'
                  : 'border-[#E5E7EB] bg-white text-[#57606A] hover:text-[#1F2328]'
              )}
            >
              Semua ({nodes.length})
            </button>
            {presentTypes.map((type) => {
              const info = STENCIL_LABELS[type];
              const isSelected = highlightType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() =>
                    setHighlightType((prev) => (prev === type ? null : type))
                  }
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 text-[11px] font-medium transition-colors',
                    isSelected
                      ? 'border-[#3955A3] bg-[#ECEFF9] text-[#2A407D]'
                      : 'border-[#E5E7EB] bg-white text-[#57606A] hover:text-[#1F2328]'
                  )}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: info.color }}
                  />
                  {info.label}
                </button>
              );
            })}
          </div>
          <span className="font-mono text-[11px] text-[#656D76]">
            {nodes.length} node · {edges.length} koneksi
          </span>
        </div>

        {/* Dotted Drafting SVG Area */}
        <div className="visio-dot-bg scrollbar-light overflow-auto p-4 sm:p-6">
          <div
            className="mx-auto origin-top transition-transform duration-150"
            style={{
              transform: scaleFactor !== 1 ? `scale(${scaleFactor})` : undefined,
              marginBottom:
                scaleFactor > 1 ? `${(scaleFactor - 1) * 280}px` : undefined,
            }}
          >
            <svg
              viewBox={viewBox}
              className="h-auto w-full"
              role="img"
              aria-label={project.title}
            >
              <defs>
                <marker
                  id="visioArrow"
                  viewBox="0 0 10 10"
                  refX="8.5"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#3955A3" />
                </marker>
                <marker
                  id="visioArrowActive"
                  viewBox="0 0 10 10"
                  refX="8.5"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#d97706" />
                </marker>
                <filter
                  id="visioShadow"
                  x="-12%"
                  y="-12%"
                  width="124%"
                  height="130%"
                >
                  <feDropShadow
                    dx="0"
                    dy="2"
                    stdDeviation="2.5"
                    floodColor="#0f172a"
                    floodOpacity="0.08"
                  />
                </filter>
              </defs>

              {/* Edges */}
              {edges.map((edge) => {
                const fromNode = nodeMap.get(edge.from);
                const toNode = nodeMap.get(edge.to);
                if (!fromNode || !toNode) return null;
                const { d, lx, ly } = computeEdgePath(fromNode, toNode, edge);
                const isRevise = /revise|retry|reject/i.test(edge.label || '');
                const isConnected =
                  selectedNode &&
                  (edge.from === selectedNode.id || edge.to === selectedNode.id);

                return (
                  <g key={edge.id}>
                    <path
                      d={d}
                      fill="none"
                      stroke={isRevise ? '#d97706' : isConnected ? '#3955A3' : '#64748b'}
                      strokeWidth={isConnected ? 2.4 : 1.7}
                      strokeDasharray={isRevise ? '5 4' : undefined}
                      markerEnd={
                        isRevise ? 'url(#visioArrowActive)' : 'url(#visioArrow)'
                      }
                    />
                    {edge.label && (
                      <g transform={`translate(${lx}, ${ly})`}>
                        <rect
                          x={-Math.max(22, edge.label.length * 3.6 + 8)}
                          y={-9}
                          width={Math.max(44, edge.label.length * 7.2 + 16)}
                          height={18}
                          rx={9}
                          fill={isRevise ? '#fef3c7' : '#ffffff'}
                          stroke={isRevise ? '#d97706' : '#cbd5e1'}
                          strokeWidth="1"
                        />
                        <text
                          textAnchor="middle"
                          dominantBaseline="middle"
                          className="select-none text-[9.5px] font-semibold"
                          fill={isRevise ? '#92400e' : '#334155'}
                        >
                          {edge.label}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Nodes */}
              {nodes.map((node) => (
                <DiagramShape
                  key={node.id}
                  node={node}
                  selected={selectedNode?.id === node.id}
                  dimmed={highlightType !== null && node.type !== highlightType}
                  onSelect={() => setSelectedNodeId(node.id)}
                />
              ))}
            </svg>
          </div>
        </div>
      </div>

      {/* Selected Node Detail Card */}
      {selectedNode && (
        <div className="rounded-[6px] border border-[#E5E7EB] bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.04)]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: selectedNode.color || '#3955A3' }}
                />
                <h3 className="text-sm font-bold text-[#1F2328]">
                  {selectedNode.label}
                </h3>
                <span className="rounded-[4px] bg-[#ECEFF9] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#3955A3]">
                  {selectedNode.type}
                </span>
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#57606A]">
                {selectedNode.description || 'Klik node lain pada diagram untuk melihat detail tahapan.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-[#57606A]">
              <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 py-1">
                <User className="h-3.5 w-3.5 text-[#3955A3]" />
                <strong className="font-semibold text-[#1F2328]">
                  {selectedNode.owner || 'Unassigned'}
                </strong>
              </span>
              {selectedNode.duration && (
                <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 py-1 font-mono">
                  <Clock className="h-3.5 w-3.5 text-[#3955A3]" />
                  <strong className="font-semibold text-[#1F2328]">
                    {selectedNode.duration}
                  </strong>
                </span>
              )}
            </div>
          </div>

          {(incomingEdges.length > 0 || outgoingEdges.length > 0) && (
            <div className="no-print mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#E5E7EB] pt-3">
              <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-[#656D76]">
                Navigasi Alur:
              </span>
              {incomingEdges.map((edge) => {
                const src = nodeMap.get(edge.from);
                if (!src) return null;
                return (
                  <button
                    key={edge.id}
                    type="button"
                    onClick={() => setSelectedNodeId(src.id)}
                    className="inline-flex items-center gap-1 rounded-[4px] border border-[#E5E7EB] bg-[#F9FAFB] px-2 py-0.5 text-[11px] text-[#57606A] transition-colors hover:border-[#3955A3] hover:text-[#1F2328]"
                  >
                    <span>← {src.label}</span>
                  </button>
                );
              })}
              {outgoingEdges.map((edge) => {
                const dst = nodeMap.get(edge.to);
                if (!dst) return null;
                return (
                  <button
                    key={edge.id}
                    type="button"
                    onClick={() => setSelectedNodeId(dst.id)}
                    className="inline-flex items-center gap-1 rounded-[4px] border border-[#B6C3E8] bg-[#ECEFF9]/70 px-2 py-0.5 text-[11px] font-medium text-[#2A407D] transition-colors hover:bg-[#ECEFF9]"
                  >
                    <ArrowRight className="h-3 w-3" />
                    <span>{dst.label}</span>
                    {edge.label && (
                      <span className="font-mono text-[9.5px] opacity-75">
                        ({edge.label})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
