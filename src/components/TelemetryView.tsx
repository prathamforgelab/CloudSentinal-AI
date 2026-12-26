import { useMemo } from 'react';
import { Activity, ArrowRight, Globe2, Server } from 'lucide-react';
import {
  ALL_CATEGORIES,
  ALL_SEVERITIES,
  ALL_STATUSES,
  SEVERITY_META,
  STATUS_META,
  formatShortTime,
} from '../lib/format';
import { computeSummaryCounts } from '../lib/filterEvents';
import { DemoBadge, SeverityBadge, StatusBadge } from './Badges';
import type {
  EnrichedSecurityEvent,
  EventCategory,
  Severity,
  TriageStatus,
} from '../types/security';

interface TelemetryViewProps {
  events: ReadonlyArray<EnrichedSecurityEvent>;
  onJumpToFilter: (patch: {
    severity?: Severity | 'all';
    status?: TriageStatus | 'all';
    category?: EventCategory | 'all';
  }) => void;
  onSelectEvent: (eventId: string) => void;
}

export function TelemetryView({
  events,
  onJumpToFilter,
  onSelectEvent,
}: TelemetryViewProps) {
  const counts = useMemo(() => computeSummaryCounts(events), [events]);

  const byAccount = useMemo(() => {
    const map = new Map<string, { label: string; count: number; criticalHigh: number }>();
    for (const evt of events) {
      const existing = map.get(evt.awsAccountLabel) ?? {
        label: evt.awsAccountLabel,
        count: 0,
        criticalHigh: 0,
      };
      existing.count += 1;
      if (evt.evaluation.severity === 'critical' || evt.evaluation.severity === 'high') {
        existing.criticalHigh += 1;
      }
      map.set(evt.awsAccountLabel, existing);
    }
    return [...map.values()].sort((a, b) => b.count - a.count);
  }, [events]);

  const avgScore = useMemo(() => {
    if (events.length === 0) return 0;
    const sum = events.reduce((acc, e) => acc + e.evaluation.score, 0);
    return Math.round(sum / events.length);
  }, [events]);

  const chronological = useMemo(
    () => [...events].sort((a, b) => a.timestamp.localeCompare(b.timestamp)),
    [events],
  );

  return (
    <div className="space-y-4">
      <section className="panel-surface rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#38e0f2]" aria-hidden="true" />
              <h2 className="text-base font-semibold tracking-tight text-[#e6eef7]">
                Sample Telemetry Distribution
              </h2>
            </div>
            <p className="mt-1 max-w-2xl text-sm text-[#9db0c7]">
              Aggregations derived directly from the {events.length} fictional AWS demo alerts and
              your current local triage statuses. Click any bar to filter the triage queue.
            </p>
          </div>
          <DemoBadge subtle />
        </div>

        {/* Summary metrics row */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="panel-inset rounded-lg p-3.5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#859bb5]">
              Total Demo Alerts
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#e6eef7] tabular-nums">
              {counts.total}
            </p>
          </div>
          <div className="panel-inset rounded-lg p-3.5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#859bb5]">
              Mean Rule Score
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#7eeaf7] tabular-nums">
              {avgScore} <span className="text-xs font-normal text-[#859bb5]">/ 100</span>
            </p>
          </div>
          <div className="panel-inset rounded-lg p-3.5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#859bb5]">
              Open Critical + High
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#ff838d] tabular-nums">
              {
                events.filter(
                  (e) =>
                    e.status !== 'resolved' &&
                    (e.evaluation.severity === 'critical' ||
                      e.evaluation.severity === 'high'),
                ).length
              }
            </p>
          </div>
          <div className="panel-inset rounded-lg p-3.5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#859bb5]">
              Resolved in Demo
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#caf977] tabular-nums">
              {counts.byStatus.resolved}
              <span className="text-xs font-normal text-[#859bb5]"> / {counts.total}</span>
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Severity Breakdown */}
        <section className="panel-surface rounded-xl p-5">
          <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#d6e4f2]">
            Severity Mix
          </h3>
          <div className="mt-4 space-y-3">
            {ALL_SEVERITIES.map((sev) => {
              const meta = SEVERITY_META[sev];
              const count = counts.bySeverity[sev];
              const pct = counts.total === 0 ? 0 : Math.round((count / counts.total) * 100);
              return (
                <button
                  key={sev}
                  type="button"
                  onClick={() => onJumpToFilter({ severity: sev, status: 'all', category: 'all' })}
                  className="group block w-full text-left"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className={`font-mono font-medium ${meta.textClass}`}>
                      {meta.glyph} {meta.label}
                    </span>
                    <span className="font-mono text-[#c5d4e6] tabular-nums">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#131d2c]">
                    <div
                      className="h-full rounded-full transition-all group-hover:brightness-110"
                      style={{ width: `${pct}%`, backgroundColor: meta.dotColor }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Status Breakdown */}
        <section className="panel-surface rounded-xl p-5">
          <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#d6e4f2]">
            Triage Workflow Status
          </h3>
          <div className="mt-4 space-y-3">
            {ALL_STATUSES.map((st) => {
              const meta = STATUS_META[st];
              const count = counts.byStatus[st];
              const pct = counts.total === 0 ? 0 : Math.round((count / counts.total) * 100);
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => onJumpToFilter({ status: st, severity: 'all', category: 'all' })}
                  className="group block w-full text-left"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className={`font-mono font-medium ${meta.textClass}`}>
                      ● {meta.label}
                    </span>
                    <span className="font-mono text-[#c5d4e6] tabular-nums">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#131d2c]">
                    <div
                      className="h-full rounded-full transition-all group-hover:brightness-110"
                      style={{ width: `${pct}%`, backgroundColor: meta.dotColor }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-5 border-t border-[#94b3d1]/12 pt-4">
            <h4 className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#859bb5]">
              <Server className="h-3 w-3 text-[#38e0f2]" aria-hidden="true" />
              Simulated Accounts
            </h4>
            <div className="mt-2.5 space-y-2">
              {byAccount.map((acc) => (
                <div
                  key={acc.label}
                  className="flex items-center justify-between rounded-md border border-[#94b3d1]/12 bg-[#080d15] px-2.5 py-1.5 text-[11px]"
                >
                  <span className="font-mono text-[#d2dfee]">{acc.label}</span>
                  <span className="font-mono text-[10px] text-[#8ea5c2] tabular-nums">
                    {acc.count} alerts · {acc.criticalHigh} high+
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Category Breakdown */}
        <section className="panel-surface rounded-xl p-5">
          <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#d6e4f2]">
            Category Coverage
          </h3>
          <div className="mt-4 space-y-2.5">
            {ALL_CATEGORIES.map((category) => {
              const count = counts.byCategory[category];
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() =>
                    onJumpToFilter({ category, severity: 'all', status: 'all' })
                  }
                  className="flex w-full items-center justify-between rounded-lg border border-[#94b3d1]/14 bg-[#080d15]/80 px-3 py-2 text-left text-xs transition hover:border-[#38e0f2]/45 hover:bg-[#111d2e]"
                >
                  <span className="text-[#d2dfee]">{category}</span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#7eeaf7] tabular-nums">
                    {count}
                    <ArrowRight className="h-3 w-3 opacity-60" aria-hidden="true" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Chronological Alert Ledger */}
      <section className="panel-surface overflow-hidden rounded-xl">
        <div className="flex items-center justify-between border-b border-[#94b3d1]/12 px-5 py-3">
          <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#d6e4f2]">
            <Globe2 className="h-3.5 w-3.5 text-[#38e0f2]" aria-hidden="true" />
            Chronological Demo Event Score Profile
          </h3>
          <span className="font-mono text-[10px] text-[#859bb5]">
            Click any row to inspect in Triage
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-[#94b3d1]/12 bg-[#080d15] font-mono text-[10px] uppercase tracking-wider text-[#859bb5]">
              <tr>
                <th className="px-4 py-2 font-medium">Timestamp</th>
                <th className="px-4 py-2 font-medium">ID &amp; Event</th>
                <th className="px-4 py-2 font-medium">Severity &amp; Score</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium">Score Bar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#94b3d1]/10">
              {chronological.map((evt) => {
                const meta = SEVERITY_META[evt.evaluation.severity];
                return (
                  <tr
                    key={evt.id}
                    className="cursor-pointer transition hover:bg-[#121c2b]/75"
                    onClick={() => onSelectEvent(evt.id)}
                  >
                    <td className="px-4 py-2.5 font-mono text-[11px] text-[#8ea5c2] tabular-nums">
                      {formatShortTime(evt.timestamp)}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="mr-2 font-mono text-[11px] font-semibold text-[#7eeaf7]">
                        {evt.id}
                      </span>
                      <span className="text-[#d6e4f2]">{evt.title}</span>
                    </td>
                    <td className="px-4 py-2.5">
                      <SeverityBadge
                        severity={evt.evaluation.severity}
                        score={evt.evaluation.score}
                        compact
                      />
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={evt.status} compact />
                    </td>
                    <td className="w-40 px-4 py-2.5">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#131d2c]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${evt.evaluation.score}%`,
                            backgroundColor: meta.dotColor,
                          }}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
