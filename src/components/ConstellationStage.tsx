import { lazy, Suspense, useState } from 'react';
import { Box, Crosshair, Layers, Play, RotateCcw, Share2 } from 'lucide-react';
import { CONSTELLATION_NODE_MAP } from '../data/events';
import { NODE_KIND_META } from '../lib/format';
import { Constellation2DFallback } from './Constellation2DFallback';
import { ErrorBoundary } from './ErrorBoundary';
import type { EnrichedSecurityEvent, NodeKind } from '../types/security';

const LazyConstellation3D = lazy(() => import('./Constellation3D'));

interface ConstellationStageProps {
  event: EnrichedSecurityEvent;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  viewMode: '3d' | '2d';
  onChangeViewMode: (mode: '3d' | '2d') => void;
  webglAvailable: boolean;
  isNarrowViewport: boolean;
  reducedMotion: boolean;
}

const LEGEND_KINDS: ReadonlyArray<NodeKind> = ['source', 'identity', 'resource', 'control'];

export function ConstellationStage({
  event,
  selectedNodeId,
  onSelectNode,
  viewMode,
  onChangeViewMode,
  webglAvailable,
  isNarrowViewport,
  reducedMotion,
}: ConstellationStageProps) {
  const [showAllNodes, setShowAllNodes] = useState(false);
  const [cameraResetNonce, setCameraResetNonce] = useState(0);
  const [replayNonce, setReplayNonce] = useState(0);
  const [runtimeFallbackReason, setRuntimeFallbackReason] = useState<string | null>(null);

  const use3D =
    viewMode === '3d' && webglAvailable && !runtimeFallbackReason;

  const fallbackLabel = !webglAvailable
    ? '2D fallback (WebGL unavailable)'
    : runtimeFallbackReason
      ? `2D fallback (${runtimeFallbackReason})`
      : isNarrowViewport && viewMode === '2d'
        ? '2D map (compact screen)'
        : null;

  return (
    <section
      aria-label="Incident Constellation visualization"
      className="panel-surface flex flex-col overflow-hidden rounded-xl xl:h-[calc(100vh-226px)] xl:min-h-[580px]"
    >
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#94b3d1]/12 px-3.5 py-2.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#e6eef7]">
              Incident Constellation
            </h2>
            <span className="rounded border border-[#38e0f2]/30 bg-[#38e0f2]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#7eeaf7]">
              {event.id}
            </span>
            {fallbackLabel ? (
              <span className="rounded border border-[#f5a524]/30 bg-[#f5a524]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#f8c15e]">
                {fallbackLabel}
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 truncate text-[11px] text-[#8ea5c2]">
            {use3D
              ? 'Drag to orbit · Scroll to zoom · Click any node to isolate its evidence'
              : 'Select any node or step to spotlight its matching evidence in the detail panel'}
          </p>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-pressed={showAllNodes}
            onClick={() => setShowAllNodes((prev) => !prev)}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-[10px] transition ${
              showAllNodes
                ? 'border-[#38e0f2]/45 bg-[#38e0f2]/14 text-[#aef3fc]'
                : 'border-[#94b3d1]/16 bg-[#080d15] text-[#9db0c7] hover:border-[#94b3d1]/32 hover:text-[#e6eef7]'
            }`}
            title="Toggle visibility of unrelated nodes across other sample alerts"
          >
            <Layers className="h-3 w-3" aria-hidden="true" />
            <span>{showAllNodes ? 'All nodes' : 'Focus path'}</span>
          </button>

          {!reducedMotion ? (
            <button
              type="button"
              onClick={() => setReplayNonce((n) => n + 1)}
              className="inline-flex items-center gap-1 rounded-md border border-[#94b3d1]/16 bg-[#080d15] px-2 py-1 font-mono text-[10px] text-[#b7c8db] transition hover:border-[#38e0f2]/45 hover:text-[#e6eef7]"
              title="Replay bounded event sequence along active path"
            >
              <Play className="h-3 w-3" aria-hidden="true" />
              <span>Replay</span>
            </button>
          ) : null}

          {use3D ? (
            <button
              type="button"
              onClick={() => setCameraResetNonce((n) => n + 1)}
              className="inline-flex items-center gap-1 rounded-md border border-[#94b3d1]/16 bg-[#080d15] px-2 py-1 font-mono text-[10px] text-[#b7c8db] transition hover:border-[#38e0f2]/45 hover:text-[#e6eef7]"
              title="Reset camera angle"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Reset view</span>
            </button>
          ) : null}

          {/* Mode toggle */}
          {webglAvailable && !runtimeFallbackReason ? (
            <div
              role="group"
              aria-label="Constellation rendering mode"
              className="flex rounded-md border border-[#94b3d1]/18 bg-[#070c14] p-0.5"
            >
              <button
                type="button"
                aria-pressed={use3D}
                onClick={() => onChangeViewMode('3d')}
                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] transition ${
                  use3D
                    ? 'bg-[#38e0f2]/18 text-[#aef3fc]'
                    : 'text-[#8ea5c2] hover:text-[#e6eef7]'
                }`}
              >
                <Box className="h-3 w-3" aria-hidden="true" />
                3D
              </button>
              <button
                type="button"
                aria-pressed={!use3D}
                onClick={() => onChangeViewMode('2d')}
                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] transition ${
                  !use3D
                    ? 'bg-[#38e0f2]/18 text-[#aef3fc]'
                    : 'text-[#8ea5c2] hover:text-[#e6eef7]'
                }`}
              >
                <Share2 className="h-3 w-3" aria-hidden="true" />
                2D
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {/* Main visual stage */}
      <div className="signal-stage-bg relative min-h-[310px] flex-1 sm:min-h-[360px]">
        {/* Corner telemetry callout */}
        <div className="pointer-events-none absolute left-3 top-3 z-10 flex items-center gap-2 rounded border border-[#94b3d1]/16 bg-[#070c14]/82 px-2 py-1 font-mono text-[10px] text-[#9db0c7] backdrop-blur-sm">
          <span>
            {event.edges.length} hop{event.edges.length > 1 ? 's' : ''} · {event.nodeIds.length}{' '}
            nodes
          </span>
          <span aria-hidden="true" className="text-[#455a73]">
            |
          </span>
          <span className="text-[#7eeaf7]">
            {use3D ? 'On-demand WebGL' : 'Interactive SVG'}
          </span>
        </div>

        {reducedMotion ? (
          <div className="pointer-events-none absolute right-3 top-3 z-10 rounded border border-[#94b3d1]/18 bg-[#070c14]/82 px-2 py-1 font-mono text-[10px] text-[#b7c8db]">
            Reduced motion
          </div>
        ) : null}

        {use3D ? (
          <ErrorBoundary
            onError={() => setRuntimeFallbackReason('3D renderer error')}
            fallback={
              <Constellation2DFallback
                event={event}
                selectedNodeId={selectedNodeId}
                onSelectNode={onSelectNode}
                showAllNodes={showAllNodes}
                reducedMotion={reducedMotion}
                replayNonce={replayNonce}
              />
            }
          >
            <Suspense
              fallback={
                <div className="flex h-full min-h-[310px] flex-col items-center justify-center gap-2 text-xs text-[#9db0c7]">
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#38e0f2]/25 border-t-[#38e0f2]" />
                  <span className="font-mono text-[11px]">
                    Loading 3D Incident Constellation…
                  </span>
                </div>
              }
            >
              <LazyConstellation3D
                event={event}
                selectedNodeId={selectedNodeId}
                onSelectNode={onSelectNode}
                showAllNodes={showAllNodes}
                reducedMotion={reducedMotion}
                cameraResetNonce={cameraResetNonce}
                replayNonce={replayNonce}
                onContextLost={() => setRuntimeFallbackReason('WebGL context lost')}
              />
            </Suspense>
          </ErrorBoundary>
        ) : (
          <Constellation2DFallback
            event={event}
            selectedNodeId={selectedNodeId}
            onSelectNode={onSelectNode}
            showAllNodes={showAllNodes}
            reducedMotion={reducedMotion}
            replayNonce={replayNonce}
          />
        )}
      </div>

      {/* Keyboard-accessible node strip & legend */}
      <div className="border-t border-[#94b3d1]/12 bg-[#080e17]/90 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5" aria-label="Select alert constellation node">
            <span className="mr-0.5 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[#859bb5]">
              <Crosshair className="h-3 w-3 text-[#38e0f2]" aria-hidden="true" />
              Nodes:
            </span>
            {event.nodeIds.map((nid) => {
              const node = CONSTELLATION_NODE_MAP[nid];
              if (!node) return null;
              const isSelected = selectedNodeId === nid;
              const meta = NODE_KIND_META[node.kind];
              return (
                <button
                  key={nid}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectNode(isSelected ? null : nid)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] transition ${
                    isSelected
                      ? 'border-[#38e0f2] bg-[#38e0f2]/18 text-[#f0f8ff]'
                      : 'border-[#94b3d1]/16 bg-[#0b1320] text-[#b7c8db] hover:border-[#38e0f2]/45 hover:text-[#e6eef7]'
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: meta.color }}
                    aria-hidden="true"
                  />
                  {node.shortLabel}
                </button>
              );
            })}
            {selectedNodeId ? (
              <button
                type="button"
                onClick={() => onSelectNode(null)}
                className="ml-1 font-mono text-[10px] text-[#7eeaf7] underline-offset-2 hover:underline"
              >
                Clear
              </button>
            ) : null}
          </div>

          {/* Compact legend */}
          <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] text-[#8ea5c2]">
            {LEGEND_KINDS.map((kind) => {
              const meta = NODE_KIND_META[kind];
              return (
                <span key={kind} className="inline-flex items-center gap-1">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: meta.color }}
                    aria-hidden="true"
                  />
                  <span>{meta.label}</span>
                </span>
              );
            })}
            <span className="inline-flex items-center gap-1 text-[#7eeaf7]">
              <span className="inline-block h-0.5 w-3 bg-[#38e0f2]" aria-hidden="true" />
              Event Path (1→N)
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
