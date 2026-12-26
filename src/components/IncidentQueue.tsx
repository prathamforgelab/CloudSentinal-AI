import type { RefObject } from 'react';
import { motion } from 'motion/react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import {
  ALL_CATEGORIES,
  ALL_SEVERITIES,
  ALL_STATUSES,
  SEVERITY_META,
  STATUS_META,
  formatRelativeToAnchor,
} from '../lib/format';
import { hasActiveFilters, type EventFilterCriteria } from '../lib/filterEvents';
import { DEMO_ANCHOR_TIMESTAMP } from '../data/events';
import { SeverityBadge, StatusBadge } from './Badges';
import type {
  EnrichedSecurityEvent,
  EventCategory,
  QueueSortOption,
  Severity,
  TriageStatus,
} from '../types/security';

interface IncidentQueueProps {
  events: ReadonlyArray<EnrichedSecurityEvent>;
  totalCount: number;
  selectedEventId: string;
  filters: EventFilterCriteria;
  searchInputRef: RefObject<HTMLInputElement | null>;
  onSelectEvent: (eventId: string) => void;
  onUpdateFilters: (patch: Partial<EventFilterCriteria>) => void;
  onClearFilters: () => void;
}

export function IncidentQueue({
  events,
  totalCount,
  selectedEventId,
  filters,
  searchInputRef,
  onSelectEvent,
  onUpdateFilters,
  onClearFilters,
}: IncidentQueueProps) {
  const activeFilters = hasActiveFilters(filters);

  return (
    <section
      aria-label="Incident queue"
      className="panel-surface flex min-h-[420px] flex-col rounded-xl xl:h-[calc(100vh-226px)] xl:min-h-[580px]"
    >
      {/* Queue header */}
      <div className="border-b border-[#94b3d1]/12 p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#d6e4f2]">
              Incident Queue
            </h2>
            <span className="rounded bg-[#162132] px-1.5 py-0.5 font-mono text-[10px] text-[#7eeaf7] tabular-nums">
              {events.length}/{totalCount}
            </span>
          </div>
          <span className="font-mono text-[10px] text-[#788fa9]">↑↓ / J K</span>
        </div>

        {/* Search input */}
        <div className="relative mt-2.5">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#788fa9]"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="search"
            value={filters.query}
            onChange={(e) => onUpdateFilters({ query: e.target.value })}
            placeholder="Search ID, title, IP, ARN, rule…"
            aria-label="Search incident queue"
            className="w-full rounded-lg border border-[#94b3d1]/18 bg-[#070c14] py-1.5 pl-8 pr-8 text-xs text-[#e6eef7] placeholder:text-[#6f859e] transition focus:border-[#38e0f2]/60 focus:outline-none"
          />
          {filters.query ? (
            <button
              type="button"
              onClick={() => onUpdateFilters({ query: '' })}
              aria-label="Clear search query"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#8ea5c2] hover:text-[#e6eef7]"
            >
              <X className="h-3 w-3" />
            </button>
          ) : null}
        </div>

        {/* Compact selects */}
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          <label className="sr-only" htmlFor="filter-severity">
            Filter by severity
          </label>
          <select
            id="filter-severity"
            aria-label="Filter by severity"
            value={filters.severity}
            onChange={(e) =>
              onUpdateFilters({ severity: e.target.value as Severity | 'all' })
            }
            className="rounded-md border border-[#94b3d1]/16 bg-[#070c14] px-2 py-1 font-mono text-[11px] text-[#c7d7e8] focus:border-[#38e0f2]/60 focus:outline-none"
          >
            <option value="all">Severity: All</option>
            {ALL_SEVERITIES.map((sev) => (
              <option key={sev} value={sev}>
                {SEVERITY_META[sev].glyph} {SEVERITY_META[sev].label}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="filter-status">
            Filter by status
          </label>
          <select
            id="filter-status"
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) =>
              onUpdateFilters({ status: e.target.value as TriageStatus | 'all' })
            }
            className="rounded-md border border-[#94b3d1]/16 bg-[#070c14] px-2 py-1 font-mono text-[11px] text-[#c7d7e8] focus:border-[#38e0f2]/60 focus:outline-none"
          >
            <option value="all">Status: All</option>
            {ALL_STATUSES.map((st) => (
              <option key={st} value={st}>
                {STATUS_META[st].label}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="filter-category">
            Filter by category
          </label>
          <select
            id="filter-category"
            aria-label="Filter by category"
            value={filters.category}
            onChange={(e) =>
              onUpdateFilters({ category: e.target.value as EventCategory | 'all' })
            }
            className="rounded-md border border-[#94b3d1]/16 bg-[#070c14] px-2 py-1 font-mono text-[11px] text-[#c7d7e8] focus:border-[#38e0f2]/60 focus:outline-none"
          >
            <option value="all">Category: All</option>
            {ALL_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="sort-queue">
            Sort queue
          </label>
          <select
            id="sort-queue"
            aria-label="Sort incident queue"
            value={filters.sort}
            onChange={(e) =>
              onUpdateFilters({ sort: e.target.value as QueueSortOption })
            }
            className="rounded-md border border-[#94b3d1]/16 bg-[#070c14] px-2 py-1 font-mono text-[11px] text-[#c7d7e8] focus:border-[#38e0f2]/60 focus:outline-none"
          >
            <option value="severity-desc">Sort: Risk Score</option>
            <option value="newest">Sort: Newest</option>
            <option value="oldest">Sort: Oldest</option>
          </select>
        </div>
      </div>

      {/* Queue list */}
      <div className="flex-1 overflow-y-auto p-2" role="list" aria-label="Filtered security alerts">
        {events.length === 0 ? (
          <div className="flex h-full min-h-[220px] flex-col items-center justify-center px-4 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#94b3d1]/20 bg-[#0d1624] text-[#8ea5c2]">
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm font-medium text-[#d6e4f2]">
              No matching sample events
            </p>
            <p className="mt-1 max-w-[230px] text-xs leading-relaxed text-[#859bb5]">
              Adjust your search terms or clear active severity, status, or category filters.
            </p>
            {activeFilters ? (
              <button
                type="button"
                onClick={onClearFilters}
                className="mt-3 rounded-lg border border-[#38e0f2]/40 bg-[#38e0f2]/12 px-3 py-1.5 font-mono text-[11px] font-medium text-[#7eeaf7] transition hover:bg-[#38e0f2]/22"
              >
                Reset queue filters
              </button>
            ) : null}
          </div>
        ) : (
          <ul className="space-y-1.5">
            {events.map((event) => {
              const isSelected = event.id === selectedEventId;
              return (
                <li key={event.id}>
                  <button
                    type="button"
                    aria-current={isSelected ? 'true' : undefined}
                    onClick={() => onSelectEvent(event.id)}
                    className={`group relative w-full overflow-hidden rounded-lg border px-3 py-2.5 text-left transition ${
                      isSelected
                        ? 'border-[#38e0f2]/55 bg-[#122033] shadow-[inset_0_1px_0_rgba(126,234,247,0.14)]'
                        : 'border-[#94b3d1]/11 bg-[#090f18]/75 hover:border-[#94b3d1]/28 hover:bg-[#101a28]'
                    }`}
                  >
                    {isSelected ? (
                      <motion.span
                        layoutId="queue-active-rail"
                        className="absolute bottom-0 left-0 top-0 w-[3px] bg-[#38e0f2]"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        aria-hidden="true"
                      />
                    ) : null}

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] font-semibold tracking-wide text-[#d8e6f5]">
                          {event.id}
                        </span>
                        <SeverityBadge severity={event.evaluation.severity} compact />
                      </div>
                      <span className="font-mono text-[10px] text-[#7e95b0] tabular-nums">
                        {formatRelativeToAnchor(event.timestamp, DEMO_ANCHOR_TIMESTAMP)}
                      </span>
                    </div>

                    <p
                      className={`mt-1.5 line-clamp-2 text-[13px] font-medium leading-snug ${
                        isSelected ? 'text-[#f1f6fc]' : 'text-[#cfe0f0] group-hover:text-[#f1f6fc]'
                      }`}
                    >
                      {event.title}
                    </p>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="min-w-0 truncate font-mono text-[10px] text-[#859bb5]">
                        {event.affectedResource}
                      </span>
                      <StatusBadge status={event.status} compact />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
