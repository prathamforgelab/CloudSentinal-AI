import { RotateCcw } from 'lucide-react';
import {
  ALL_CATEGORIES,
  ALL_SEVERITIES,
  ALL_STATUSES,
  SEVERITY_META,
  STATUS_META,
} from '../lib/format';
import { hasActiveFilters, type EventFilterCriteria, type EventSummaryCounts } from '../lib/filterEvents';
import type { EventCategory, Severity, TriageStatus } from '../types/security';

interface OverviewStripProps {
  counts: EventSummaryCounts;
  filteredCount: number;
  filters: EventFilterCriteria;
  onToggleSeverity: (severity: Severity) => void;
  onToggleStatus: (status: TriageStatus) => void;
  onToggleCategory: (category: EventCategory) => void;
  onClearFilters: () => void;
}

export function OverviewStrip({
  counts,
  filteredCount,
  filters,
  onToggleSeverity,
  onToggleStatus,
  onToggleCategory,
  onClearFilters,
}: OverviewStripProps) {
  const active = hasActiveFilters(filters);

  return (
    <section
      aria-label="Alert totals overview"
      className="panel-surface rounded-xl px-4 py-3"
    >
      <div className="grid gap-3 lg:grid-cols-[auto_1fr_1fr_auto] lg:items-center lg:gap-5">
        {/* Total */}
        <div className="flex items-baseline gap-2.5 border-b border-[#94b3d1]/12 pb-2.5 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-5">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#859bb5]">
              Sample Alerts
            </p>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-semibold leading-none text-[#e6eef7] tabular-nums">
                {counts.total}
              </span>
              <span className="font-mono text-[11px] text-[#7eeaf7] tabular-nums">
                {filteredCount === counts.total
                  ? 'all visible'
                  : `${filteredCount} shown`}
              </span>
            </div>
          </div>
        </div>

        {/* By Severity */}
        <div className="min-w-0">
          <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#859bb5]">
            By Severity <span className="text-[#667d99]">(click to filter)</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {ALL_SEVERITIES.map((severity) => {
              const meta = SEVERITY_META[severity];
              const isSelected = filters.severity === severity;
              return (
                <button
                  key={severity}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onToggleSeverity(severity)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[11px] transition ${
                    isSelected
                      ? `${meta.bgClass} ${meta.borderClass} ${meta.textClass} ring-1 ring-current/40`
                      : 'border-[#94b3d1]/14 bg-[#080d15]/70 text-[#b7c8db] hover:border-[#94b3d1]/30 hover:bg-[#121c2b]'
                  }`}
                >
                  <span aria-hidden="true" style={{ color: meta.dotColor }}>
                    {meta.glyph}
                  </span>
                  <span>{meta.label}</span>
                  <span className="font-semibold text-[#e6eef7] tabular-nums">
                    {counts.bySeverity[severity]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* By Status */}
        <div className="min-w-0">
          <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#859bb5]">
            By Status
          </p>
          <div className="flex flex-wrap gap-1.5">
            {ALL_STATUSES.map((status) => {
              const meta = STATUS_META[status];
              const isSelected = filters.status === status;
              return (
                <button
                  key={status}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onToggleStatus(status)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[11px] transition ${
                    isSelected
                      ? `${meta.bgClass} ${meta.borderClass} ${meta.textClass} ring-1 ring-current/40`
                      : 'border-[#94b3d1]/14 bg-[#080d15]/70 text-[#b7c8db] hover:border-[#94b3d1]/30 hover:bg-[#121c2b]'
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: meta.dotColor }}
                    aria-hidden="true"
                  />
                  <span>{meta.label}</span>
                  <span className="font-semibold text-[#e6eef7] tabular-nums">
                    {counts.byStatus[status]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Clear Filters */}
        <div className="flex items-center justify-start lg:justify-end">
          {active ? (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#38e0f2]/40 bg-[#38e0f2]/10 px-2.5 py-1.5 font-mono text-[11px] font-medium text-[#7eeaf7] transition hover:bg-[#38e0f2]/20"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Clear filters
            </button>
          ) : (
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#7288a3]">
              Rule-scored
            </span>
          )}
        </div>
      </div>

      {/* Category chips row */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#94b3d1]/10 pt-2.5">
        <span className="mr-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#859bb5]">
          Categories:
        </span>
        {ALL_CATEGORIES.map((category) => {
          const isSelected = filters.category === category;
          return (
            <button
              key={category}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onToggleCategory(category)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] transition ${
                isSelected
                  ? 'border-[#38e0f2]/50 bg-[#38e0f2]/14 text-[#aef3fc]'
                  : 'border-[#94b3d1]/14 bg-[#080d15]/60 text-[#9db0c7] hover:border-[#94b3d1]/28 hover:text-[#e6eef7]'
              }`}
            >
              <span>{category}</span>
              <span className="font-mono text-[10px] opacity-80 tabular-nums">
                {counts.byCategory[category]}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
