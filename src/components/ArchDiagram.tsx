"use client";

import { motion } from "framer-motion";
import { useMemo, useState } from "react";
import type { DiagramEdge, DiagramNode, NodeKind } from "@/data/projectDetails";

const KIND: Record<NodeKind, { color: string; label: string }> = {
  client: { color: "#7aa2ff", label: "Client" },
  service: { color: "#ffb547", label: "Service" },
  data: { color: "#5ef2c6", label: "Data" },
  external: { color: "#b9a6ff", label: "External" },
  agent: { color: "#ff5d73", label: "Agent" },
  device: { color: "#ff9f6b", label: "Device" },
};

const NODE_W = 190;
const NODE_H = 60;
const COL_W = 270;
const ROW_H = 84;
const PAD = 24;

type Pt = { x: number; y: number };

function edgeGeometry(a: DiagramNode, b: DiagramNode) {
  const ax = PAD + a.col * COL_W;
  const ay = PAD + a.row * ROW_H;
  const bx = PAD + b.col * COL_W;
  const by = PAD + b.row * ROW_H;
  let p0: Pt, p3: Pt, p1: Pt, p2: Pt;
  if (b.col > a.col) {
    p0 = { x: ax + NODE_W, y: ay + NODE_H / 2 };
    p3 = { x: bx, y: by + NODE_H / 2 };
    const dx = (p3.x - p0.x) / 2;
    p1 = { x: p0.x + dx, y: p0.y };
    p2 = { x: p3.x - dx, y: p3.y };
  } else if (b.col < a.col) {
    p0 = { x: ax, y: ay + NODE_H / 2 };
    p3 = { x: bx + NODE_W, y: by + NODE_H / 2 };
    const dx = (p0.x - p3.x) / 2;
    p1 = { x: p0.x - dx, y: p0.y };
    p2 = { x: p3.x + dx, y: p3.y };
  } else {
    const down = b.row > a.row;
    p0 = { x: ax + NODE_W / 2, y: down ? ay + NODE_H : ay };
    p3 = { x: bx + NODE_W / 2, y: down ? by : by + NODE_H };
    const dy = (p3.y - p0.y) / 2;
    p1 = { x: p0.x, y: p0.y + dy };
    p2 = { x: p3.x, y: p3.y - dy };
  }
  const d = `M${p0.x},${p0.y} C${p1.x},${p1.y} ${p2.x},${p2.y} ${p3.x},${p3.y}`;
  const mid = { x: (p0.x + 3 * p1.x + 3 * p2.x + p3.x) / 8, y: (p0.y + 3 * p1.y + 3 * p2.y + p3.y) / 8 };
  // labels on straight horizontal runs sit just above the line
  const flat = Math.abs(p3.y - p0.y) < 1;
  return { d, mid: flat ? { x: mid.x, y: mid.y - 13 } : mid };
}

export default function ArchDiagram({ nodes, edges }: { nodes: DiagramNode[]; edges: DiagramEdge[] }) {
  const [hover, setHover] = useState<string | null>(null);
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const cols = Math.max(...nodes.map((n) => n.col)) + 1;
  const rows = Math.max(...nodes.map((n) => n.row)) + 1;
  const W = PAD * 2 + (cols - 1) * COL_W + NODE_W;
  const H = PAD * 2 + (rows - 1) * ROW_H + NODE_H;
  const kinds = [...new Set(nodes.map((n) => n.kind))];

  const geo = edges
    .map((e) => {
      const a = byId.get(e.from);
      const b = byId.get(e.to);
      return a && b ? { e, ...edgeGeometry(a, b) } : null;
    })
    .filter((g): g is NonNullable<typeof g> => g !== null);

  const active = (e: DiagramEdge) => !hover || e.from === hover || e.to === hover;

  return (
    <div>
      <div className="overflow-x-auto pb-2" data-lenis-prevent>
        <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block h-auto w-full" style={{ minWidth: Math.min(W, 760) }} role="img">
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#ffb547" />
            </marker>
            <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {geo.map(({ e, d }, i) => (
            <g key={`${e.from}-${e.to}`} style={{ opacity: active(e) ? 1 : 0.15, transition: "opacity .3s" }}>
              <motion.path
                d={d}
                fill="none"
                stroke="rgba(255,181,71,0.45)"
                strokeWidth={1.6}
                strokeDasharray={e.dashed ? "5 6" : undefined}
                markerEnd="url(#arrow)"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.9, delay: 0.35 + i * 0.12, ease: "easeInOut" }}
              />
              {!e.dashed && (
                <circle r={3.5} fill="#ffd27a" filter="url(#glow)">
                  <animateMotion dur="2.6s" repeatCount="indefinite" path={d} begin={`${1 + i * 0.35}s`} />
                </circle>
              )}
            </g>
          ))}

          {geo.map(({ e, mid }) =>
            e.label ? (
              <g key={`l-${e.from}-${e.to}`} style={{ opacity: active(e) ? 1 : 0.15, transition: "opacity .3s" }}>
                <rect
                  x={mid.x - (e.label.length * 6 + 12) / 2}
                  y={mid.y - 10}
                  width={e.label.length * 6 + 12}
                  height={20}
                  rx={10}
                  fill="#0d0f1a"
                  stroke="rgba(255,255,255,0.08)"
                />
                <text x={mid.x} y={mid.y + 3.5} textAnchor="middle" fontSize={10} fill="#ffcf8a" fontFamily="var(--font-jetbrains), monospace">
                  {e.label}
                </text>
              </g>
            ) : null,
          )}

          {nodes.map((n, i) => {
            const k = KIND[n.kind];
            const x = PAD + n.col * COL_W;
            const y = PAD + n.row * ROW_H;
            const dim = hover && hover !== n.id && !edges.some((e) => (e.from === hover && e.to === n.id) || (e.to === hover && e.from === n.id));
            return (
              <motion.g
                key={n.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: dim ? 0.3 : 1, y: 0 }}
                animate={{ opacity: dim ? 0.3 : 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.07 }}
                onMouseEnter={() => setHover(n.id)}
                onMouseLeave={() => setHover(null)}
                style={{ cursor: "default" }}
              >
                <rect x={x} y={y} width={NODE_W} height={NODE_H} rx={14} fill={`${k.color}14`} stroke={hover === n.id ? k.color : `${k.color}70`} strokeWidth={hover === n.id ? 2 : 1.2} />
                <rect x={x + 12} y={y + 14} width={4} height={NODE_H - 28} rx={2} fill={k.color} />
                <text x={x + 26} y={n.sub ? y + 26 : y + NODE_H / 2 + 5} fontSize={14} fontWeight={700} fill="#f4ede2" fontFamily="var(--font-manrope), sans-serif">
                  {n.label}
                </text>
                {n.sub && (
                  <text x={x + 26} y={y + 44} fontSize={10.5} fill="#9aa0b4" fontFamily="var(--font-manrope), sans-serif">
                    {n.sub}
                  </text>
                )}
              </motion.g>
            );
          })}
        </svg>
      </div>
      <div className="mt-4 flex flex-wrap gap-4 text-xs text-mute">
        {kinds.map((k) => (
          <span key={k} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: KIND[k].color }} />
            {KIND[k].label}
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-amber shadow-[0_0_6px_#ffb547]" /> data in flight
        </span>
        <span className="ml-auto hidden md:inline">hover a box to trace its connections</span>
        <span className="ml-auto md:hidden">swipe the diagram →</span>
      </div>
    </div>
  );
}
