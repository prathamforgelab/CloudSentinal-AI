import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  Box,
  Compass,
  Filter,
  RotateCcw,
  Search,
  Sliders,
  X,
} from 'lucide-react';
import { SeverityBadge } from './Badges';
import type {
  ActiveNavSection,
  EnrichedSecurityEvent,
  Severity,
} from '../types/security';

interface CommandPaletteProps {
  open: boolean;
  events: ReadonlyArray<EnrichedSecurityEvent>;
  onClose: () => void;
  onSelectEvent: (eventId: string) => void;
  onNavigate: (section: ActiveNavSection) => void;
  onFilterSeverity: (severity: Severity | 'all') => void;
  onToggleViewMode: () => void;
  onRequestReset: () => void;
  viewMode: '3d' | '2d';
  webglAvailable: boolean;
}

interface PaletteItem {
  id: string;
  group: 'Actions' | 'Alerts';
  title: string;
  subtitle: string;
  event?: EnrichedSecurityEvent;
  action: () => void;
}

export function CommandPalette({
  open,
  events,
  onClose,
  onSelectEvent,
  onNavigate,
  onFilterSeverity,
  onToggleViewMode,
  onRequestReset,
  viewMode,
  webglAvailable,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClose = useCallback(() => {
    setQuery('');
    setActiveIndex(0);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(id);
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim().toLowerCase();

    const actionItems: PaletteItem[] = [
      {
        id: 'nav-triage',
        group: 'Actions',
        title: 'Open Triage Queue',
        subtitle: 'Return to queue, constellation, and incident briefing',
        action: () => {
          onNavigate('triage');
          handleClose();
        },
      },
      {
        id: 'nav-rules',
        group: 'Actions',
        title: 'Inspect Severity Rules & Simulator',
        subtitle: 'View rule weights and test fictional signal combinations',
        action: () => {
          onNavigate('rules');
          handleClose();
        },
      },
      {
        id: 'nav-telemetry',
        group: 'Actions',
        title: 'Open Demo Telemetry Overview',
        subtitle: 'Breakdown by severity, status, category, and account',
        action: () => {
          onNavigate('telemetry');
          handleClose();
        },
      },
      ...(webglAvailable
        ? [
            {
              id: 'toggle-map-mode',
              group: 'Actions' as const,
              title:
                viewMode === '3d'
                  ? 'Switch to 2D Signal Map'
                  : 'Switch to 3D Constellation',
              subtitle: 'Toggle interactive graph rendering mode',
              action: () => {
                onToggleViewMode();
                onNavigate('triage');
                handleClose();
              },
            },
          ]
        : []),
      {
        id: 'filter-critical',
        group: 'Actions',
        title: 'Filter: Critical Alerts Only',
        subtitle: 'Jump to triage queue filtered to Critical severity',
        action: () => {
          onFilterSeverity('critical');
          onNavigate('triage');
          handleClose();
        },
      },
      {
        id: 'filter-clear',
        group: 'Actions',
        title: 'Clear Active Queue Filters',
        subtitle: 'Show all fictional security events',
        action: () => {
          onFilterSeverity('all');
          onNavigate('triage');
          handleClose();
        },
      },
      {
        id: 'reset-demo',
        group: 'Actions',
        title: 'Reset Demo Data…',
        subtitle: 'Restore original sample statuses (asks confirmation)',
        action: () => {
          handleClose();
          onRequestReset();
        },
      },
    ];

    const eventItems: PaletteItem[] = events.map((event) => ({
      id: `evt-${event.id}`,
      group: 'Alerts',
      title: `${event.id} · ${event.title}`,
      subtitle: `${event.category} · ${event.affectedResource} · ${event.sourceIp}`,
      event,
      action: () => {
        onSelectEvent(event.id);
        onNavigate('triage');
        handleClose();
      },
    }));

    const combined = [...eventItems, ...actionItems];
    if (!q) return combined.slice(0, 14);
    return combined.filter((item) =>
      `${item.title} ${item.subtitle} ${item.event?.evaluation.severity ?? ''} ${item.event?.status ?? ''}`
        .toLowerCase()
        .includes(q),
    );
  }, [
    events,
    handleClose,
    onFilterSeverity,
    onNavigate,
    onRequestReset,
    onSelectEvent,
    onToggleViewMode,
    query,
    viewMode,
    webglAvailable,
  ]);

  const safeIndex = items.length === 0 ? 0 : Math.min(activeIndex, items.length - 1);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleClose();
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex((prev) => (items.length === 0 ? 0 : (prev + 1) % items.length));
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((prev) =>
          items.length === 0 ? 0 : (prev - 1 + items.length) % items.length,
        );
      } else if (event.key === 'Enter' && items[safeIndex]) {
        event.preventDefault();
        items[safeIndex].action();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [handleClose, items, open, safeIndex]);

  const getIcon = (item: PaletteItem) => {
    if (item.id === 'nav-triage') return Compass;
    if (item.id === 'nav-rules') return Sliders;
    if (item.id === 'nav-telemetry') return Activity;
    if (item.id === 'toggle-map-mode') return Box;
    if (item.id === 'reset-demo') return RotateCcw;
    return Filter;
  };

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center bg-[#04070c]/78 px-4 pt-[12vh] backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={handleClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Quick search and command palette"
            className="panel-surface w-full max-w-xl overflow-hidden rounded-xl"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-[#94b3d1]/15 px-4 py-3">
              <Search className="h-4 w-4 shrink-0 text-[#38e0f2]" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                placeholder="Jump to alert ID, resource, IP, or run a command…"
                aria-label="Search alerts and commands"
                className="w-full bg-transparent text-sm text-[#e6eef7] placeholder:text-[#7a90ab] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close command palette"
                className="rounded p-1 text-[#8ea5c2] transition hover:bg-[#1e2c40] hover:text-[#e6eef7]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[380px] overflow-y-auto p-2" role="listbox">
              {items.length === 0 ? (
                <div className="px-4 py-10 text-center text-sm text-[#8ea5c2]">
                  No matching demo alerts or commands for &ldquo;{query}&rdquo;.
                </div>
              ) : (
                items.map((item, idx) => {
                  const active = idx === safeIndex;
                  const ActionIcon = getIcon(item);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={item.action}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition ${
                        active
                          ? 'bg-[#38e0f2]/12 text-[#e6eef7]'
                          : 'text-[#b7c8db] hover:bg-[#162132]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          {item.event ? (
                            <SeverityBadge
                              severity={item.event.evaluation.severity}
                              compact
                            />
                          ) : (
                            <ActionIcon
                              className="h-3.5 w-3.5 shrink-0 text-[#38e0f2]"
                              aria-hidden="true"
                            />
                          )}
                          <span className="truncate text-sm font-medium">
                            {item.title}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate pl-0.5 font-mono text-[11px] text-[#859bb5]">
                          {item.subtitle}
                        </p>
                      </div>
                      <ArrowRight
                        className={`h-3.5 w-3.5 shrink-0 transition ${
                          active ? 'translate-x-0.5 text-[#38e0f2]' : 'text-[#5b718c]'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[#94b3d1]/12 bg-[#080d15]/80 px-4 py-2 font-mono text-[10px] text-[#859bb5]">
              <span>↑↓ navigate · Enter open · Esc close</span>
              <span>Simulated local workspace</span>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
