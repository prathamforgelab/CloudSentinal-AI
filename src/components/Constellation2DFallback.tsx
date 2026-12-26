import { motion } from 'motion/react';
import {
  ALL_CONSTELLATION_EDGES,
  CONSTELLATION_NODE_MAP,
  CONSTELLATION_NODES,
} from '../data/events';
import { NODE_KIND_META, SEVERITY_META } from '../lib/format';
import type { EnrichedSecurityEvent, NodeKind } from '../types/security';

interface Constellation2DFallbackProps {
  event: EnrichedSecurityEvent;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  showAllNodes: boolean;
  reducedMotion: boolean;
  replayNonce: number;
}

function nodeShapePath(kind: NodeKind, x: number, y: number, r: number) {
  if (kind === 'identity') {
    return (
      <polygon
        points={`${x},${y - r} ${x + r},${y} ${x},${y + r} ${x - r},${y}`}
      />
    );
  }
  if (kind === 'resource') {
    return (
      <rect
        x={x - r * 0.82}
        y={y - r * 0.82}
        width={r * 1.64}
        height={r * 1.64}
        rx={r * 0.25}
      />
    );
  }
  if (kind === 'control') {
    return (
      <g>
        <circle cx={x} cy={y} r={r} fillOpacity={0.18} strokeWidth={2.4} />
        <circle cx={x} cy={y} r={r * 0.36} />
      </g>
    );
  }
  return <circle cx={x} cy={y} r={r * 0.85} />;
}

export function Constellation2DFallback({
  event,
  selectedNodeId,
  onSelectNode,
  showAllNodes,
  reducedMotion,
  replayNonce,
}: Constellation2DFallbackProps) {
  const eventNodeSet = new Set(event.nodeIds);
  const activeEdgeIds = new Set(event.edges.map((e) => e.id));
  const accent = SEVERITY_META[event.evaluation.severity].dotColor;

  const toX = (pct: number) => (pct / 100) * 1000;
  const toY = (pct: number) => (pct / 100) * 520;

  return (
    <div className="relative h-full w-full select-none overflow-hidden">
      <svg
        viewBox="0 0 1000 520"
        preserveAspectRatio="xMidYMid meet"
        className="h-full w-full"
        role="img"
        aria-label={`Interactive 2D Signal Map for ${event.id}: ${event.title}`}
      >
        <defs>
          <marker
            id="signal-arrow"
            markerWidth="8"
            markerHeight="8"
            refX="7"
            refY="4"
            orient="auto"
          >
            <path d="M0,1 L7,4 L0,7 z" fill={accent} />
          </marker>
        </defs>

        {/* Column lane labels */}
        <g fontFamily="IBM Plex Mono, monospace" fontSize="11" fill="#5e7691">
          <text x="140" y="28" textAnchor="middle">
            SOURCES
          </text>
          <text x="440" y="28" textAnchor="middle">
            IDENTITIES
          </text>
          <text x="720" y="28" textAnchor="middle">
            RESOURCES
          </text>
          <text x="910" y="28" textAnchor="middle">
            ACCOUNTS
          </text>
        </g>

        {/* Lane dividers */}
        {[280, 600, 860].map((lx) => (
          <line
            key={lx}
            x1={lx}
            y1="42"
            x2={lx}
            y2="496"
            stroke="rgba(148, 179, 209, 0.08)"
            strokeDasharray="4 6"
          />
        ))}

        {/* Background edges */}
        {ALL_CONSTELLATION_EDGES.filter((edge) => !activeEdgeIds.has(edge.id)).map((edge) => {
          const from = CONSTELLATION_NODE_MAP[edge.from];
          const to = CONSTELLATION_NODE_MAP[edge.to];
          if (!from || !to) return null;
          const x1 = toX(from.position2D[0]);
          const y1 = toY(from.position2D[1]);
          const x2 = toX(to.position2D[0]);
          const y2 = toY(to.position2D[1]);
          const cx = (x1 + x2) / 2;
          const cy = (y1 + y2) / 2 - 22;
          return (
            <path
              key={edge.id}
              d={`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`}
              fill="none"
              stroke="rgba(148,179,209,0.22)"
              strokeWidth={1.2}
              opacity={showAllNodes ? 0.55 : 0.14}
            />
          );
        })}

        {/* Active alert event path edges */}
        {event.edges.map((edge, index) => {
          const from = CONSTELLATION_NODE_MAP[edge.from];
          const to = CONSTELLATION_NODE_MAP[edge.to];
          if (!from || !to) return null;
          const x1 = toX(from.position2D[0]);
          const y1 = toY(from.position2D[1]);
          const x2 = toX(to.position2D[0]);
          const y2 = toY(to.position2D[1]);
          const cx = (x1 + x2) / 2;
          const cy = (y1 + y2) / 2 - 34;
          const mx = 0.25 * x1 + 0.5 * cx + 0.25 * x2;
          const my = 0.25 * y1 + 0.5 * cy + 0.25 * y2;
          const pathD = `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;

          return (
            <g key={`${edge.id}-${replayNonce}`}>
              <motion.path
                d={pathD}
                fill="none"
                stroke={accent}
                strokeWidth={2.8}
                strokeLinecap="round"
                markerEnd="url(#signal-arrow)"
                initial={reducedMotion ? false : { pathLength: 0, opacity: 0.35 }}
                animate={{ pathLength: 1, opacity: 0.95 }}
                transition={{
                  duration: reducedMotion ? 0 : 0.55,
                  delay: reducedMotion ? 0 : index * 0.22,
                  ease: [0.22, 1, 0.36, 1],
                }}
              />
              <circle
                cx={mx}
                cy={my}
                r="11"
                fill="#07101d"
                stroke="#38e0f2"
                strokeWidth="1.6"
              />
              <text
                x={mx}
                y={my + 4}
                textAnchor="middle"
                fontFamily="IBM Plex Mono, monospace"
                fontSize="10"
                fontWeight="700"
                fill="#aef3fc"
              >
                {edge.step}
              </text>
            </g>
          );
        })}

        {/* Interactive nodes */}
        {CONSTELLATION_NODES.map((node) => {
          const isInEvent = eventNodeSet.has(node.id);
          const isSelected = selectedNodeId === node.id;
          const color = NODE_KIND_META[node.kind].color;
          const x = toX(node.position2D[0]);
          const y = toY(node.position2D[1]);
          const radius = isSelected ? 19 : isInEvent ? 15 : 10;
          const dimmed = !isInEvent && !isSelected;

          return (
            <g
              key={node.id}
              role="button"
              tabIndex={isInEvent || showAllNodes ? 0 : -1}
              aria-label={`Select node ${node.label} (${NODE_KIND_META[node.kind].label})`}
              aria-pressed={isSelected}
              onClick={() => onSelectNode(isSelected ? null : node.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectNode(isSelected ? null : node.id);
                }
              }}
              className="cursor-pointer focus:outline-none"
              opacity={dimmed ? (showAllNodes ? 0.55 : 0.16) : 1}
              style={{
                color,
                fill: color,
                stroke: isSelected ? '#38e0f2' : color,
              }}
            >
              {isSelected ? (
                <circle
                  cx={x}
                  cy={y}
                  r={radius + 8}
                  fill="none"
                  stroke="#38e0f2"
                  strokeWidth={2}
                  strokeDasharray="4 3"
                />
              ) : null}
              <g
                stroke={isSelected ? '#e6f9ff' : '#09111d'}
                strokeWidth={isSelected ? 2 : 1.5}
              >
                {nodeShapePath(node.kind, x, y, radius)}
              </g>
              {isInEvent || isSelected || showAllNodes ? (
                <text
                  x={x}
                  y={y + radius + 16}
                  textAnchor="middle"
                  fontFamily="IBM Plex Mono, monospace"
                  fontSize={isInEvent || isSelected ? '12' : '10'}
                  fontWeight={isSelected ? '700' : '500'}
                  fill={isSelected ? '#e6eef7' : isInEvent ? '#d4e4f4' : '#7d95b0'}
                  stroke="#060a10"
                  strokeWidth="3"
                  paintOrder="stroke"
                >
                  {node.shortLabel}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
