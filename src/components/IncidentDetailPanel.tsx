import { useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock,
  Crosshair,
  Eye,
  FileCode2,
  Lightbulb,
  Scale,
  Server,
  ShieldCheck,
  X,
} from 'lucide-react';
import { CONSTELLATION_NODE_MAP } from '../data/events';
import {
  ALL_STATUSES,
  SEVERITY_META,
  STATUS_META,
  formatShortTime,
  formatUtcTimestamp,
} from '../lib/format';
import { NodeKindBadge, SeverityBadge, StatusBadge } from './Badges';
import type { EnrichedSecurityEvent, TriageStatus } from '../types/security';

type DetailTab = 'briefing' | 'timeline' | 'rules';

interface IncidentDetailPanelProps {
  event: EnrichedSecurityEvent | null;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  onChangeStatus: (eventId: string, status: TriageStatus) => void;
  onOpenRulesView: () => void;
  relatedEventsForNode: ReadonlyArray<EnrichedSecurityEvent>;
  onSelectEvent: (eventId: string) => void;
}

export function IncidentDetailPanel({
  event,
  selectedNodeId,
  onSelectNode,
  onChangeStatus,
  onOpenRulesView,
  relatedEventsForNode,
  onSelectEvent,
}: IncidentDetailPanelProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>('briefing');
  const [showRawJson, setShowRawJson] = useState(false);

  if (!event) {
    return (
      <aside
        aria-label="Incident details"
        className="panel-surface flex min-h-[320px] flex-col items-center justify-center rounded-xl p-6 text-center"
      >
        <ShieldCheck className="h-8 w-8 text-[#5f7894]" aria-hidden="true" />
        <h2 className="mt-3 text-sm font-semibold text-[#d6e4f2]">
          Select an alert to inspect
        </h2>
        <p className="mt-1 max-w-xs text-xs text-[#859bb5]">
          Choose any fictional AWS event from the queue to review its observed evidence, severity rules, and constellation path.
        </p>
      </aside>
    );
  }

  const selectedNode = selectedNodeId ? CONSTELLATION_NODE_MAP[selectedNodeId] : null;
  const nodeBelongsToEvent = selectedNodeId ? event.nodeIds.includes(selectedNodeId) : false;

  const matchingEvidence = selectedNodeId
    ? event.evidence.filter((item) => item.nodeIds.includes(selectedNodeId))
    : event.evidence;

  const otherEvidence = selectedNodeId
    ? event.evidence.filter((item) => !item.nodeIds.includes(selectedNodeId))
    : [];

  const sevMeta = SEVERITY_META[event.evaluation.severity];

  return (
    <aside
      aria-label="Incident detail panel"
      className="panel-surface flex flex-col rounded-xl xl:h-[calc(100vh-226px)] xl:min-h-[580px]"
    >
      {/* Header */}
      <div className="border-b border-[#94b3d1]/12 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-xs font-semibold tracking-wider text-[#7eeaf7]">
              {event.id}
            </span>
            <SeverityBadge
              severity={event.evaluation.severity}
              score={event.evaluation.score}
            />
          </div>
          <span className="rounded border border-[#94b3d1]/16 bg-[#080d15] px-2 py-0.5 font-mono text-[10px] text-[#9db0c7]">
            {event.category}
          </span>
        </div>

        <h2 className="mt-2.5 text-[15px] font-semibold leading-snug tracking-tight text-[#f0f6fc]">
          {event.title}
        </h2>

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] text-[#8ea5c2]">
          <span>{formatUtcTimestamp(event.timestamp)}</span>
          <span aria-hidden="true" className="text-[#4f6580]">
            ·
          </span>
          <span>{event.region}</span>
          <span aria-hidden="true" className="text-[#4f6580]">
            ·
          </span>
          <span>{event.awsAccountLabel}</span>
        </div>

        {/* Status selector */}
        <div className="mt-3">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#859bb5]">
              Triage Status
            </span>
            {event.statusUpdatedAt ? (
              <span className="font-mono text-[10px] text-[#7eeaf7]">
                Saved {formatShortTime(event.statusUpdatedAt)}
              </span>
            ) : (
              <span className="font-mono text-[10px] text-[#6d84a0]">
                Default sample state
              </span>
            )}
          </div>
          <div
            role="radiogroup"
            aria-label={`Set status for ${event.id}`}
            className="grid grid-cols-3 gap-1 rounded-lg border border-[#94b3d1]/14 bg-[#070c14] p-1"
          >
            {ALL_STATUSES.map((st) => {
              const meta = STATUS_META[st];
              const active = event.status === st;
              const Icon =
                st === 'resolved'
                  ? CheckCircle2
                  : st === 'investigating'
                    ? Clock
                    : Circle;
              return (
                <button
                  key={st}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onChangeStatus(event.id, st)}
                  className={`inline-flex items-center justify-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-medium transition ${
                    active
                      ? `${meta.bgClass} ${meta.borderClass} ${meta.textClass} border`
                      : 'border border-transparent text-[#8ea5c2] hover:bg-[#121c2b] hover:text-[#e6eef7]'
                  }`}
                >
                  <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Section tabs */}
        <div
          role="tablist"
          aria-label="Incident detail sections"
          className="mt-3 flex gap-1 border-t border-[#94b3d1]/10 pt-2.5"
        >
          {(
            [
              { id: 'briefing', label: 'Briefing' },
              { id: 'timeline', label: `Timeline (${event.edges.length})` },
              {
                id: 'rules',
                label: `Rules (${event.evaluation.triggeredRules.length})`,
              },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`relative rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  active
                    ? 'bg-[#38e0f2]/14 text-[#aef3fc]'
                    : 'text-[#8ea5c2] hover:bg-[#121c2b] hover:text-[#e6eef7]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto p-4">
        {/* Focused constellation node banner */}
        {selectedNode ? (
          <div className="mb-3.5 rounded-lg border border-[#38e0f2]/40 bg-[#38e0f2]/8 p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Crosshair className="h-3.5 w-3.5 text-[#38e0f2]" aria-hidden="true" />
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#7eeaf7]">
                    Selected Node
                  </span>
                  <NodeKindBadge kind={selectedNode.kind} />
                </div>
                <p className="mt-1 text-xs font-semibold text-[#e6eef7]">
                  {selectedNode.label}
                </p>
                <p className="mt-0.5 break-all font-mono text-[10px] text-[#9db0c7]">
                  {selectedNode.identifier}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-[#b7c8db]">
                  {selectedNode.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectNode(null)}
                aria-label="Clear selected node filter"
                className="shrink-0 rounded p-1 text-[#9db0c7] transition hover:bg-[#1e2c40] hover:text-[#e6eef7]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {!nodeBelongsToEvent && relatedEventsForNode.length > 0 ? (
              <div className="mt-2.5 border-t border-[#38e0f2]/20 pt-2">
                <p className="font-mono text-[10px] text-[#f8c15e]">
                  This node belongs to other demo alerts:
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {relatedEventsForNode.map((rel) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => onSelectEvent(rel.id)}
                      className="rounded border border-[#f5a524]/35 bg-[#f5a524]/12 px-2 py-0.5 font-mono text-[10px] text-[#ffd487] transition hover:bg-[#f5a524]/25"
                    >
                      Open {rel.id}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {activeTab === 'briefing' ? (
          <motion.div
            key={`${event.id}-briefing`}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16 }}
            className="space-y-4"
          >
            {/* Summary */}
            <p className="text-[13px] leading-relaxed text-[#c6d6e8]">{event.summary}</p>

            {/* Key Resource Metadata */}
            <div className="panel-inset rounded-lg p-3">
              <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#859bb5]">
                <Server className="h-3 w-3 text-[#f5a524]" aria-hidden="true" />
                Fictional Resource &amp; Source
              </div>
              <dl className="space-y-1.5 text-[11px]">
                <div className="flex items-baseline justify-between gap-2">
                  <dt className="shrink-0 text-[#859bb5]">Resource</dt>
                  <dd className="truncate font-mono text-[#e6eef7]">
                    {event.affectedResource}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <dt className="shrink-0 text-[#859bb5]">Event Source</dt>
                  <dd className="truncate font-mono text-[#c5d4e6]">
                    {event.eventSource} · {event.eventName}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <dt className="shrink-0 text-[#859bb5]">Source IP</dt>
                  <dd className="truncate font-mono text-[#ff9b8f]">
                    {event.sourceIp} ({event.sourceAsn})
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <dt className="shrink-0 text-[#859bb5]">Principal</dt>
                  <dd className="truncate font-mono text-[#7eeaf7]" title={event.principal}>
                    {event.principal.split('/').pop()?.split(':').pop() ?? event.principal}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Why Severity Was Assigned */}
            <div className="rounded-lg border border-[#94b3d1]/16 bg-[#0a111c] p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#d6e4f2]">
                  <Scale className="h-3.5 w-3.5 text-[#38e0f2]" aria-hidden="true" />
                  Why Severity Was Assigned
                </div>
                <button
                  type="button"
                  onClick={onOpenRulesView}
                  className="font-mono text-[10px] text-[#7eeaf7] underline-offset-2 hover:underline"
                >
                  Inspect rules
                </button>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#162132]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${event.evaluation.score}%`,
                    backgroundColor: sevMeta.dotColor,
                  }}
                />
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#b7c8db]">
                {event.evaluation.rationale}
              </p>
              <div className="mt-2 flex flex-wrap gap-1">
                {event.evaluation.triggeredRules.map((rule) => (
                  <span
                    key={rule.id}
                    className="rounded border border-[#94b3d1]/20 bg-[#121c2b] px-1.5 py-0.5 font-mono text-[10px] text-[#d2dfee]"
                  >
                    {rule.id}: {rule.shortLabel} (+{rule.weight})
                  </span>
                ))}
              </div>
            </div>

            {/* Observed Evidence (distinct section) */}
            <section aria-labelledby="observed-evidence-heading">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3
                  id="observed-evidence-heading"
                  className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#7eeaf7]"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Observed Evidence
                </h3>
                <span className="font-mono text-[10px] text-[#788fa9]">
                  {selectedNodeId && nodeBelongsToEvent
                    ? `${matchingEvidence.length} matching node`
                    : `${event.evidence.length} signals · demo`}
                </span>
              </div>

              {selectedNodeId && nodeBelongsToEvent && matchingEvidence.length === 0 ? (
                <p className="rounded-lg border border-[#94b3d1]/14 bg-[#080d15] p-3 text-xs text-[#9db0c7]">
                  No specific evidence rows are pinned solely to {selectedNode?.shortLabel}. View all event evidence below.
                </p>
              ) : null}

              <div className="space-y-2">
                {matchingEvidence.map((item) => (
                  <div
                    key={item.id}
                    className={`rounded-lg border p-2.5 ${
                      item.emphasis === 'critical'
                        ? 'border-[#ff5f6d]/38 bg-[#ff5f6d]/8'
                        : item.emphasis === 'warning'
                          ? 'border-[#f5a524]/34 bg-[#f5a524]/7'
                          : 'border-[#94b3d1]/14 bg-[#080d15]/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-medium text-[#e6eef7]">{item.title}</p>
                      <span className="shrink-0 font-mono text-[10px] text-[#859bb5]">
                        {formatShortTime(item.timestamp)}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#a8bdd4]">
                      {item.detail}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 font-mono text-[10px]">
                      <span className="rounded bg-[#0d1624] px-1.5 py-0.5 text-[#7eeaf7]">
                        {item.field}: {item.value}
                      </span>
                      <span className="text-[#788fa9]">{item.source}</span>
                    </div>
                  </div>
                ))}

                {selectedNodeId && otherEvidence.length > 0 ? (
                  <details className="rounded-lg border border-[#94b3d1]/12 bg-[#070c14]/60 p-2">
                    <summary className="cursor-pointer font-mono text-[10px] text-[#8ea5c2] hover:text-[#e6eef7]">
                      Show {otherEvidence.length} other evidence item
                      {otherEvidence.length > 1 ? 's' : ''} in {event.id}
                    </summary>
                    <div className="mt-2 space-y-2">
                      {otherEvidence.map((item) => (
                        <div
                          key={item.id}
                          className="rounded border border-[#94b3d1]/10 bg-[#0b121e] p-2 text-[11px]"
                        >
                          <p className="font-medium text-[#c5d4e6]">{item.title}</p>
                          <p className="mt-0.5 font-mono text-[10px] text-[#7e95b0]">
                            {item.field}: {item.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  </details>
                ) : null}
              </div>
            </section>

            {/* Suggested Next Steps (distinct section) */}
            <section
              aria-labelledby="suggested-steps-heading"
              className="rounded-lg border border-[#b7f34d]/22 bg-[#b7f34d]/5 p-3"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3
                  id="suggested-steps-heading"
                  className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#caf977]"
                >
                  <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                  Suggested Next Steps
                </h3>
                <span className="font-mono text-[9px] uppercase tracking-wider text-[#9ec75b]">
                  Manual · Simulated
                </span>
              </div>
              <ol className="space-y-1.5 text-xs leading-relaxed text-[#d2dfee]">
                {event.suggestedNextSteps.map((step, index) => (
                  <li key={step} className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[#b7f34d]/35 bg-[#b7f34d]/10 font-mono text-[9px] font-semibold text-[#caf977]">
                      {index + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-2.5 border-t border-[#b7f34d]/14 pt-2 font-mono text-[10px] text-[#8ca86b]">
                Rule-based demo guidance only — no automatic remediation or live AWS calls.
              </p>
            </section>

            {/* Connected Constellation Nodes quick jump */}
            <div>
              <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#859bb5]">
                Related Constellation Nodes
              </p>
              <div className="flex flex-wrap gap-1.5">
                {event.nodeIds.map((nid) => {
                  const node = CONSTELLATION_NODE_MAP[nid];
                  if (!node) return null;
                  const active = selectedNodeId === nid;
                  return (
                    <button
                      key={nid}
                      type="button"
                      onClick={() => onSelectNode(active ? null : nid)}
                      className={`rounded-md border px-2 py-1 font-mono text-[10px] transition ${
                        active
                          ? 'border-[#38e0f2]/60 bg-[#38e0f2]/18 text-[#e6eef7]'
                          : 'border-[#94b3d1]/16 bg-[#080d15] text-[#b7c8db] hover:border-[#38e0f2]/40'
                      }`}
                    >
                      {node.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Raw simulated payload */}
            <div className="rounded-lg border border-[#94b3d1]/14 bg-[#070c14]">
              <button
                type="button"
                aria-expanded={showRawJson}
                onClick={() => setShowRawJson((prev) => !prev)}
                className="flex w-full items-center justify-between px-3 py-2 text-left font-mono text-[11px] text-[#9db0c7] transition hover:text-[#e6eef7]"
              >
                <span className="flex items-center gap-1.5">
                  <FileCode2 className="h-3.5 w-3.5 text-[#38e0f2]" aria-hidden="true" />
                  Simulated JSON Snippet
                </span>
                {showRawJson ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
              </button>
              {showRawJson ? (
                <pre className="overflow-x-auto border-t border-[#94b3d1]/12 p-3 font-mono text-[10px] leading-relaxed text-[#9eeaf5]">
                  {JSON.stringify(event.rawPayloadSnippet, null, 2)}
                </pre>
              ) : null}
            </div>
          </motion.div>
        ) : null}

        {activeTab === 'timeline' ? (
          <motion.div
            key={`${event.id}-timeline`}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16 }}
            className="space-y-3"
          >
            <p className="text-xs leading-relaxed text-[#9db0c7]">
              Ordered fictional event path mirroring the numbered hops inside the Incident Constellation. Click any hop to spotlight its destination node.
            </p>
            <ol className="relative space-y-3 border-l border-[#38e0f2]/25 pl-4">
              {event.edges.map((edge) => {
                const fromNode = CONSTELLATION_NODE_MAP[edge.from];
                const toNode = CONSTELLATION_NODE_MAP[edge.to];
                const active = selectedNodeId === edge.to;
                return (
                  <li key={edge.id} className="relative">
                    <span
                      className={`absolute -left-[22px] top-1 flex h-4 w-4 items-center justify-center rounded-full border font-mono text-[9px] font-bold ${
                        active
                          ? 'border-[#38e0f2] bg-[#38e0f2] text-[#05080d]'
                          : 'border-[#38e0f2]/50 bg-[#0c1624] text-[#7eeaf7]'
                      }`}
                      aria-hidden="true"
                    >
                      {edge.step}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectNode(edge.to)}
                      className={`w-full rounded-lg border p-3 text-left transition ${
                        active
                          ? 'border-[#38e0f2]/55 bg-[#122033]'
                          : 'border-[#94b3d1]/14 bg-[#080d15]/80 hover:border-[#38e0f2]/35'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-[#e6eef7]">
                          {edge.action}
                        </span>
                        <span className="font-mono text-[10px] text-[#859bb5]">
                          {formatShortTime(edge.timestamp)}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-[10px] text-[#7eeaf7]">
                        {fromNode?.shortLabel ?? edge.from} → {toNode?.shortLabel ?? edge.to}
                      </p>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-[#a8bdd4]">
                        {edge.detail}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ol>
          </motion.div>
        ) : null}

        {activeTab === 'rules' ? (
          <motion.div
            key={`${event.id}-rules`}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16 }}
            className="space-y-3"
          >
            <div className="flex items-center justify-between rounded-lg border border-[#94b3d1]/16 bg-[#080d15] p-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#859bb5]">
                  Rule Score Total
                </p>
                <p className="mt-0.5 font-mono text-xl font-semibold text-[#e6eef7] tabular-nums">
                  {event.evaluation.score}
                  <span className="text-xs font-normal text-[#859bb5]"> / 100 pts</span>
                </p>
                {event.evaluation.capped ? (
                  <p className="font-mono text-[10px] text-[#f8c15e]">
                    Raw sum: {event.evaluation.rawScore} pts (capped at 100)
                  </p>
                ) : null}
              </div>
              <StatusBadge status={event.status} />
            </div>

            <div className="space-y-1.5">
              {event.evaluation.evaluatedRules.map((rule) => (
                <div
                  key={rule.id}
                  className={`rounded-lg border px-3 py-2 text-xs ${
                    rule.matched
                      ? 'border-[#38e0f2]/40 bg-[#38e0f2]/8'
                      : 'border-[#94b3d1]/10 bg-[#070c14]/60 opacity-70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#e6eef7]">
                      <span className="mr-1.5 font-mono text-[10px] text-[#7eeaf7]">
                        {rule.id}
                      </span>
                      {rule.label}
                    </span>
                    <span
                      className={`font-mono text-[11px] font-semibold tabular-nums ${
                        rule.matched ? 'text-[#caf977]' : 'text-[#6e849f]'
                      }`}
                    >
                      {rule.matched ? `+${rule.pointsAwarded}` : '+0'}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[10px] text-[#859bb5]">
                    {rule.signalKey} ={' '}
                    <span className={rule.matched ? 'text-[#caf977]' : 'text-[#8ea5c2]'}>
                      {String(event.signals[rule.signalKey])}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </motion.div>
        ) : null}
      </div>
    </aside>
  );
}
