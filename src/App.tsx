import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  AlertCircle,
  Compass,
  Keyboard,
  RotateCcw,
  Search,
  Sliders,
  X,
} from 'lucide-react';
import { SECURITY_EVENTS } from './data/events';
import { evaluateSeverity } from './lib/severityRules';
import {
  clearPersistedState,
  loadPersistedState,
  savePersistedState,
} from './lib/storage';
import {
  DEFAULT_FILTERS,
  computeSummaryCounts,
  filterAndSortEvents,
  type EventFilterCriteria,
} from './lib/filterEvents';
import { STATUS_META } from './lib/format';
import {
  detectWebGLSupport,
  useIsNarrowViewport,
  usePrefersReducedMotion,
} from './lib/webgl';
import { DemoBadge } from './components/Badges';
import { OverviewStrip } from './components/OverviewStrip';
import { IncidentQueue } from './components/IncidentQueue';
import { ConstellationStage } from './components/ConstellationStage';
import { IncidentDetailPanel } from './components/IncidentDetailPanel';
import { RulesView } from './components/RulesView';
import { TelemetryView } from './components/TelemetryView';
import { CommandPalette } from './components/CommandPalette';
import { ConfirmResetDialog } from './components/ConfirmResetDialog';
import { ShortcutsModal } from './components/ShortcutsModal';
import type {
  ActiveNavSection,
  EnrichedSecurityEvent,
  EventCategory,
  Severity,
  StatusOverride,
  TriageStatus,
} from './types/security';

type MobilePane = 'queue' | 'map' | 'detail';

const BASE_EVALUATIONS = new Map(
  SECURITY_EVENTS.map((evt) => [evt.id, evaluateSeverity(evt.signals)]),
);

function SignalBrandMark() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        width="32"
        height="32"
        rx="8"
        fill="#0b1523"
        stroke="rgba(56,224,242,0.4)"
        strokeWidth="1.2"
      />
      <path
        d="M8.5 21.5L16 8.5L23.5 21.5L16 17.2L8.5 21.5Z"
        stroke="#38e0f2"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="8.5" r="2.3" fill="#b7f34d" />
      <circle cx="8.5" cy="21.5" r="2" fill="#38e0f2" />
      <circle cx="23.5" cy="21.5" r="2" fill="#ff5f6d" />
    </svg>
  );
}

export default function App() {
  const initialLoad = useMemo(() => loadPersistedState(), []);
  const webglAvailable = useMemo(() => detectWebGLSupport(), []);
  const isNarrowViewport = useIsNarrowViewport(768);
  const reducedMotion = usePrefersReducedMotion();

  const [statusOverrides, setStatusOverrides] = useState<
    Record<string, StatusOverride>
  >(initialLoad.state.statuses);
  const [storageError, setStorageError] = useState<string | null>(initialLoad.error);

  const [activeNav, setActiveNav] = useState<ActiveNavSection>('triage');
  const [filters, setFilters] = useState<EventFilterCriteria>(DEFAULT_FILTERS);
  const [selectedEventId, setSelectedEventId] = useState<string>(() => {
    const persistedId = initialLoad.state.selectedEventId;
    if (persistedId && SECURITY_EVENTS.some((e) => e.id === persistedId)) {
      return persistedId;
    }
    return SECURITY_EVENTS[0].id;
  });
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [mobilePane, setMobilePane] = useState<MobilePane>('map');
  const [preferredViewMode, setPreferredViewMode] = useState<'3d' | '2d' | null>(
    null,
  );
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const viewMode: '3d' | '2d' = !webglAvailable
    ? '2d'
    : preferredViewMode ?? (isNarrowViewport ? '2d' : '3d');

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Enrich fictional events with deterministic rule evaluation and local status overrides
  const enrichedEvents = useMemo<EnrichedSecurityEvent[]>(() => {
    return SECURITY_EVENTS.map((evt) => {
      const override = statusOverrides[evt.id];
      return {
        ...evt,
        status: override?.status ?? evt.defaultStatus,
        statusUpdatedAt: override?.updatedAt ?? null,
        evaluation: BASE_EVALUATIONS.get(evt.id) ?? evaluateSeverity(evt.signals),
      };
    });
  }, [statusOverrides]);

  const modifiedCount = useMemo(() => {
    return SECURITY_EVENTS.reduce((acc, evt) => {
      const override = statusOverrides[evt.id];
      return override && override.status !== evt.defaultStatus ? acc + 1 : acc;
    }, 0);
  }, [statusOverrides]);

  const summaryCounts = useMemo(
    () => computeSummaryCounts(enrichedEvents),
    [enrichedEvents],
  );

  const filteredEvents = useMemo(
    () => filterAndSortEvents(enrichedEvents, filters),
    [enrichedEvents, filters],
  );

  const selectedEvent = useMemo(() => {
    return (
      enrichedEvents.find((e) => e.id === selectedEventId) ??
      filteredEvents[0] ??
      enrichedEvents[0] ??
      null
    );
  }, [enrichedEvents, filteredEvents, selectedEventId]);

  const relatedEventsForNode = useMemo(() => {
    if (!selectedNodeId) return [];
    return enrichedEvents.filter((evt) => evt.nodeIds.includes(selectedNodeId));
  }, [enrichedEvents, selectedNodeId]);

  // Persist triage statuses & selected alert locally
  const persistState = useCallback(
    (nextStatuses: Record<string, StatusOverride>, nextSelectedId: string) => {
      const err = savePersistedState({
        version: 1,
        statuses: nextStatuses,
        selectedEventId: nextSelectedId,
      });
      if (err) {
        setStorageError(err);
      }
    },
    [],
  );

  const handleSelectEvent = useCallback(
    (eventId: string, focusDetailOnMobile = false) => {
      setSelectedEventId(eventId);
      setSelectedNodeId(null);
      if (focusDetailOnMobile) {
        setMobilePane('detail');
      }
      persistState(statusOverrides, eventId);
    },
    [persistState, statusOverrides],
  );

  const handleChangeStatus = useCallback(
    (eventId: string, nextStatus: TriageStatus) => {
      const baseEvent = SECURITY_EVENTS.find((e) => e.id === eventId);
      if (!baseEvent) return;

      const updatedAt = new Date().toISOString();
      const nextOverrides: Record<string, StatusOverride> = { ...statusOverrides };
      if (nextStatus === baseEvent.defaultStatus) {
        delete nextOverrides[eventId];
      } else {
        nextOverrides[eventId] = {
          status: nextStatus,
          updatedAt,
        };
      }

      setStatusOverrides(nextOverrides);
      persistState(nextOverrides, selectedEventId);
      showToast(
        `Marked ${eventId} as ${STATUS_META[nextStatus].label} · Saved locally`,
      );
    },
    [persistState, selectedEventId, showToast, statusOverrides],
  );

  const handleConfirmReset = useCallback(() => {
    const err = clearPersistedState();
    setStatusOverrides({});
    setFilters(DEFAULT_FILTERS);
    setSelectedEventId(SECURITY_EVENTS[0].id);
    setSelectedNodeId(null);
    setResetDialogOpen(false);
    if (err) {
      setStorageError(err);
    } else {
      setStorageError(null);
    }
    showToast('Demo data restored to original sample defaults');
  }, [showToast]);

  const handleUpdateFilters = useCallback((patch: Partial<EventFilterCriteria>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleClearFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    showToast('Cleared active queue filters');
  }, [showToast]);

  const handleToggleSeverity = useCallback((severity: Severity) => {
    setFilters((prev) => ({
      ...prev,
      severity: prev.severity === severity ? 'all' : severity,
    }));
  }, []);

  const handleToggleStatus = useCallback((status: TriageStatus) => {
    setFilters((prev) => ({
      ...prev,
      status: prev.status === status ? 'all' : status,
    }));
  }, []);

  const handleToggleCategory = useCallback((category: EventCategory) => {
    setFilters((prev) => ({
      ...prev,
      category: prev.category === category ? 'all' : category,
    }));
  }, []);

  const handleToggleViewMode = useCallback(() => {
    if (!webglAvailable) return;
    setPreferredViewMode((prev) => {
      const current = prev ?? (isNarrowViewport ? '2d' : '3d');
      return current === '3d' ? '2d' : '3d';
    });
  }, [isNarrowViewport, webglAvailable]);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        Boolean(target?.isContentEditable);

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((prev) => !prev);
        return;
      }

      if (paletteOpen || resetDialogOpen || shortcutsOpen) {
        return;
      }

      if (event.key === 'Escape' && selectedNodeId) {
        setSelectedNodeId(null);
        return;
      }

      if (isTyping) return;

      if (event.key === '/') {
        event.preventDefault();
        setActiveNav('triage');
        setMobilePane('queue');
        window.setTimeout(() => searchInputRef.current?.focus(), 20);
      } else if (event.key === '?') {
        event.preventDefault();
        setShortcutsOpen(true);
      } else if (event.key.toLowerCase() === 'g' && webglAvailable) {
        event.preventDefault();
        handleToggleViewMode();
      } else if (
        activeNav === 'triage' &&
        (event.key === 'ArrowDown' || event.key.toLowerCase() === 'j')
      ) {
        if (filteredEvents.length === 0) return;
        event.preventDefault();
        const currentIdx = filteredEvents.findIndex((e) => e.id === selectedEvent?.id);
        const nextIdx = currentIdx < 0 ? 0 : (currentIdx + 1) % filteredEvents.length;
        handleSelectEvent(filteredEvents[nextIdx].id);
      } else if (
        activeNav === 'triage' &&
        (event.key === 'ArrowUp' || event.key.toLowerCase() === 'k')
      ) {
        if (filteredEvents.length === 0) return;
        event.preventDefault();
        const currentIdx = filteredEvents.findIndex((e) => e.id === selectedEvent?.id);
        const nextIdx =
          currentIdx < 0
            ? 0
            : (currentIdx - 1 + filteredEvents.length) % filteredEvents.length;
        handleSelectEvent(filteredEvents[nextIdx].id);
      } else if (activeNav === 'triage' && selectedEvent) {
        if (event.key === '1') {
          handleChangeStatus(selectedEvent.id, 'new');
        } else if (event.key === '2') {
          handleChangeStatus(selectedEvent.id, 'investigating');
        } else if (event.key === '3') {
          handleChangeStatus(selectedEvent.id, 'resolved');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activeNav,
    filteredEvents,
    handleChangeStatus,
    handleSelectEvent,
    handleToggleViewMode,
    paletteOpen,
    resetDialogOpen,
    selectedEvent,
    selectedNodeId,
    shortcutsOpen,
    webglAvailable,
  ]);

  const navItems: ReadonlyArray<{
    id: ActiveNavSection;
    label: string;
    icon: typeof Compass;
  }> = [
    { id: 'triage', label: 'Triage', icon: Compass },
    { id: 'rules', label: 'Rules', icon: Sliders },
    { id: 'telemetry', label: 'Telemetry', icon: Activity },
  ];

  return (
    <div className="signal-grid-bg min-h-screen text-[#e6eef7]">
      <a
        href="#main-content"
        className="sr-only-focusable fixed left-3 top-3 z-[60] rounded-lg border border-[#38e0f2] bg-[#07111e] px-3 py-2 font-mono text-xs text-[#aef3fc]"
      >
        Skip to workspace
      </a>

      <div className="flex min-h-screen flex-col lg:flex-row">
        {/* Compact desktop navigation rail */}
        <nav
          aria-label="Primary workspace navigation"
          className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[74px] lg:shrink-0 lg:flex-col lg:items-center lg:justify-between lg:border-r lg:border-[#94b3d1]/14 lg:bg-[#080e17]/95 lg:py-4"
        >
          <div className="flex flex-col items-center gap-6">
            <button
              type="button"
              onClick={() => setActiveNav('triage')}
              aria-label="Signal Room home"
              className="rounded-lg transition hover:brightness-110"
            >
              <SignalBrandMark />
            </button>

            <div className="flex flex-col gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setActiveNav(item.id)}
                    className={`relative flex w-14 flex-col items-center gap-1 rounded-lg px-1 py-2 text-[10px] font-medium transition ${
                      active
                        ? 'bg-[#38e0f2]/14 text-[#aef3fc]'
                        : 'text-[#8ea5c2] hover:bg-[#131e2f] hover:text-[#e6eef7]'
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="nav-active-dot"
                        className="absolute -left-[9px] top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r bg-[#38e0f2]"
                        transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                        aria-hidden="true"
                      />
                    ) : null}
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Open command palette"
              title="Search & commands (Ctrl/Cmd+K)"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#94b3d1]/16 bg-[#0b1320] text-[#9db0c7] transition hover:border-[#38e0f2]/45 hover:text-[#e6eef7]"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              aria-label="Show keyboard shortcuts"
              title="Keyboard shortcuts (?)"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#94b3d1]/16 bg-[#0b1320] text-[#9db0c7] transition hover:border-[#38e0f2]/45 hover:text-[#e6eef7]"
            >
              <Keyboard className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setResetDialogOpen(true)}
              aria-label="Reset demo data"
              title="Reset demo data"
              className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-[#94b3d1]/16 bg-[#0b1320] text-[#9db0c7] transition hover:border-[#ff5f6d]/50 hover:text-[#ff9aa3]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              {modifiedCount > 0 ? (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#38e0f2] px-1 font-mono text-[9px] font-bold text-[#05080d]">
                  {modifiedCount}
                </span>
              ) : null}
            </button>
          </div>
        </nav>

        {/* Main Workspace Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Operations Header */}
          <header className="sticky top-0 z-30 border-b border-[#94b3d1]/14 bg-[#070c14]/92 px-3.5 py-2.5 backdrop-blur-md sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-3">
                <div className="lg:hidden">
                  <SignalBrandMark />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-base font-semibold tracking-tight text-[#f2f7fc] sm:text-lg">
                      Signal Room
                    </h1>
                    <DemoBadge />
                  </div>
                  <p className="hidden text-[11px] text-[#8ea5c2] sm:block">
                    CloudSentinal-AI · Fictional AWS security-event triage &amp; rule-based explanation lab
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPaletteOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#94b3d1]/20 bg-[#0d1624] px-2.5 py-1.5 text-xs text-[#b7c8db] transition hover:border-[#38e0f2]/50 hover:text-[#f0f6fc]"
                >
                  <Search className="h-3.5 w-3.5 text-[#38e0f2]" aria-hidden="true" />
                  <span className="hidden sm:inline">Search / Commands</span>
                  <kbd className="hidden rounded border border-[#94b3d1]/22 bg-[#070c14] px-1.5 py-0.5 font-mono text-[10px] text-[#7eeaf7] md:inline">
                    Ctrl K
                  </kbd>
                </button>

                <button
                  type="button"
                  onClick={() => setResetDialogOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#94b3d1]/20 bg-[#0d1624] px-2.5 py-1.5 text-xs font-medium text-[#c5d4e6] transition hover:border-[#ff5f6d]/50 hover:bg-[#ff5f6d]/10 hover:text-[#ffd1d5]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset</span>
                  {modifiedCount > 0 ? (
                    <span className="rounded bg-[#38e0f2]/18 px-1.5 py-0.5 font-mono text-[10px] text-[#7eeaf7] tabular-nums">
                      {modifiedCount}
                    </span>
                  ) : null}
                </button>

                <button
                  type="button"
                  onClick={() => setShortcutsOpen(true)}
                  aria-label="Open keyboard shortcuts"
                  className="hidden h-8 w-8 items-center justify-center rounded-lg border border-[#94b3d1]/18 bg-[#0d1624] text-[#9db0c7] transition hover:border-[#38e0f2]/45 hover:text-[#e6eef7] sm:inline-flex lg:hidden"
                >
                  <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Compact mobile/tablet top nav */}
            <nav
              aria-label="Section switcher"
              className="mt-2.5 flex items-center gap-1.5 lg:hidden"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setActiveNav(item.id)}
                    className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'border-[#38e0f2]/50 bg-[#38e0f2]/14 text-[#aef3fc]'
                        : 'border-[#94b3d1]/14 bg-[#090f18] text-[#9db0c7]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </header>

          {/* Storage error / recovery notice */}
          {storageError ? (
            <div
              role="alert"
              className="mx-3.5 mt-3 flex items-center justify-between gap-3 rounded-lg border border-[#f5a524]/40 bg-[#f5a524]/12 px-3.5 py-2 text-xs text-[#fde2ae] sm:mx-5"
            >
              <span className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{storageError}</span>
              </span>
              <button
                type="button"
                onClick={() => setStorageError(null)}
                aria-label="Dismiss storage notice"
                className="rounded p-0.5 hover:bg-[#f5a524]/20"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : null}

          {/* Main content */}
          <main
            id="main-content"
            className="flex-1 space-y-3.5 px-3.5 py-3.5 sm:px-5 sm:py-4"
          >
            {activeNav === 'triage' ? (
              <>
                <OverviewStrip
                  counts={summaryCounts}
                  filteredCount={filteredEvents.length}
                  filters={filters}
                  onToggleSeverity={handleToggleSeverity}
                  onToggleStatus={handleToggleStatus}
                  onToggleCategory={handleToggleCategory}
                  onClearFilters={handleClearFilters}
                />

                {/* Mobile/tablet pane switcher (< xl) */}
                <div
                  role="tablist"
                  aria-label="Triage workspace panels"
                  className="grid grid-cols-3 gap-1.5 rounded-xl border border-[#94b3d1]/14 bg-[#080e17] p-1 xl:hidden"
                >
                  {(
                    [
                      { id: 'queue', label: `Queue (${filteredEvents.length})` },
                      { id: 'map', label: 'Constellation' },
                      { id: 'detail', label: 'Details' },
                    ] as const
                  ).map((pane) => {
                    const active = mobilePane === pane.id;
                    return (
                      <button
                        key={pane.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setMobilePane(pane.id)}
                        className={`rounded-lg px-2 py-1.5 text-xs font-medium transition ${
                          active
                            ? 'bg-[#38e0f2]/18 text-[#aef3fc]'
                            : 'text-[#8ea5c2] hover:text-[#e6eef7]'
                        }`}
                      >
                        {pane.label}
                      </button>
                    );
                  })}
                </div>

                {/* 3-pane operations grid on xl+, focused tabbed pane on narrow screens */}
                <div className="grid gap-3.5 xl:grid-cols-[324px_minmax(0,1fr)_376px]">
                  <div className={mobilePane === 'queue' ? 'block' : 'hidden xl:block'}>
                    <IncidentQueue
                      events={filteredEvents}
                      totalCount={enrichedEvents.length}
                      selectedEventId={selectedEvent?.id ?? ''}
                      filters={filters}
                      searchInputRef={searchInputRef}
                      onSelectEvent={(id) => handleSelectEvent(id, isNarrowViewport)}
                      onUpdateFilters={handleUpdateFilters}
                      onClearFilters={handleClearFilters}
                    />
                  </div>

                  <div className={mobilePane === 'map' ? 'block' : 'hidden xl:block'}>
                    {selectedEvent ? (
                      <ConstellationStage
                        event={selectedEvent}
                        selectedNodeId={selectedNodeId}
                        onSelectNode={(nid) => {
                          setSelectedNodeId(nid);
                          if (nid && isNarrowViewport) {
                            showToast('Filtered evidence in Details tab');
                          }
                        }}
                        viewMode={viewMode}
                        onChangeViewMode={(mode) => setPreferredViewMode(mode)}
                        webglAvailable={webglAvailable}
                        isNarrowViewport={isNarrowViewport}
                        reducedMotion={reducedMotion}
                      />
                    ) : null}
                  </div>

                  <div className={mobilePane === 'detail' ? 'block' : 'hidden xl:block'}>
                    <IncidentDetailPanel
                      event={selectedEvent}
                      selectedNodeId={selectedNodeId}
                      onSelectNode={setSelectedNodeId}
                      onChangeStatus={handleChangeStatus}
                      onOpenRulesView={() => setActiveNav('rules')}
                      relatedEventsForNode={relatedEventsForNode}
                      onSelectEvent={(id) => handleSelectEvent(id)}
                    />
                  </div>
                </div>
              </>
            ) : null}

            {activeNav === 'rules' ? <RulesView events={enrichedEvents} /> : null}

            {activeNav === 'telemetry' ? (
              <TelemetryView
                events={enrichedEvents}
                onJumpToFilter={(patch) => {
                  setFilters({
                    ...DEFAULT_FILTERS,
                    ...patch,
                  });
                  setActiveNav('triage');
                  setMobilePane('queue');
                }}
                onSelectEvent={(id) => {
                  handleSelectEvent(id);
                  setActiveNav('triage');
                  setMobilePane('detail');
                }}
              />
            ) : null}
          </main>

          {/* Subtle disclaimer footer */}
          <footer className="border-t border-[#94b3d1]/10 bg-[#060a10]/80 px-4 py-2.5 text-[11px] text-[#7f95af] sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                Signal Room uses fictional AWS events, RFC 5737 documentation IPs, and
                transparent client-side rule explanations. Not connected to live AWS, AI APIs, or
                automated remediation.
              </span>
              <span className="font-mono text-[10px] text-[#6d84a0]">
                CloudSentinal-AI · Local browser state only
              </span>
            </div>
          </footer>
        </div>
      </div>

      {/* Live status toast */}
      <AnimatePresence>
        {toast ? (
          <motion.div
            key={toast.id}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-lg border border-[#38e0f2]/45 bg-[#091525]/96 px-3.5 py-2 font-mono text-xs text-[#d6f5fb] shadow-[0_14px_30px_-14px_rgba(0,0,0,0.9)]"
          >
            <span className="h-2 w-2 rounded-full bg-[#b7f34d]" aria-hidden="true" />
            <span>{toast.message}</span>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Modals & Command Palette */}
      <CommandPalette
        open={paletteOpen}
        events={enrichedEvents}
        onClose={() => setPaletteOpen(false)}
        onSelectEvent={(id) => handleSelectEvent(id, isNarrowViewport)}
        onNavigate={setActiveNav}
        onFilterSeverity={(severity) => {
          setFilters({ ...DEFAULT_FILTERS, severity });
          setMobilePane('queue');
        }}
        onToggleViewMode={handleToggleViewMode}
        onRequestReset={() => setResetDialogOpen(true)}
        viewMode={viewMode}
        webglAvailable={webglAvailable}
      />

      <ConfirmResetDialog
        open={resetDialogOpen}
        modifiedCount={modifiedCount}
        onCancel={() => setResetDialogOpen(false)}
        onConfirm={handleConfirmReset}
      />

      <ShortcutsModal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />
    </div>
  );
}
