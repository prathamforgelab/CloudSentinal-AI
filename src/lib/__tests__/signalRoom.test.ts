import { describe, expect, it } from 'vitest';
import { SECURITY_EVENTS } from '../../data/events';
import {
  DEFAULT_FILTERS,
  computeSummaryCounts,
  filterAndSortEvents,
} from '../filterEvents';
import { evaluateSeverity, scoreToSeverity } from '../severityRules';
import {
  STORAGE_KEY,
  loadPersistedState,
  parsePersistedState,
  savePersistedState,
} from '../storage';
import type { EnrichedSecurityEvent, EventSignals } from '../../types/security';

function makeEmptySignals(): EventSignals {
  return {
    rootOrPrivilegedPrincipal: false,
    mfaMissingOnInteractive: false,
    unrecognizedExternalIp: false,
    defenseEvasion: false,
    publicExposure: false,
    productionEnvironment: false,
    apiBurstOrAnomaly: false,
    sensitiveDataAccess: false,
    impossibleTravelOrNewAsn: false,
    offHoursActivity: false,
  };
}

function enrichAll(): EnrichedSecurityEvent[] {
  return SECURITY_EVENTS.map((evt) => ({
    ...evt,
    status: evt.defaultStatus,
    statusUpdatedAt: null,
    evaluation: evaluateSeverity(evt.signals),
  }));
}

describe('severity rule engine', () => {
  it('maps score thresholds accurately across all four bands', () => {
    expect(scoreToSeverity(0)).toBe('low');
    expect(scoreToSeverity(24)).toBe('low');
    expect(scoreToSeverity(25)).toBe('medium');
    expect(scoreToSeverity(49)).toBe('medium');
    expect(scoreToSeverity(50)).toBe('high');
    expect(scoreToSeverity(74)).toBe('high');
    expect(scoreToSeverity(75)).toBe('critical');
    expect(scoreToSeverity(100)).toBe('critical');
  });

  it('caps scores at 100 while preserving raw score metadata', () => {
    const result = evaluateSeverity({
      ...makeEmptySignals(),
      rootOrPrivilegedPrincipal: true,
      mfaMissingOnInteractive: true,
      unrecognizedExternalIp: true,
      defenseEvasion: true,
      productionEnvironment: true,
    });

    expect(result.rawScore).toBe(128);
    expect(result.score).toBe(100);
    expect(result.capped).toBe(true);
    expect(result.severity).toBe('critical');
    expect(result.triggeredRules).toHaveLength(5);
    expect(result.rationale).toContain('capped at 100');
  });

  it('produces a balanced severity distribution from fictional sample signals', () => {
    const counts = computeSummaryCounts(enrichAll());
    expect(counts.total).toBe(10);
    expect(counts.bySeverity).toEqual({
      critical: 2,
      high: 3,
      medium: 3,
      low: 2,
    });
    expect(counts.byStatus).toEqual({
      new: 5,
      investigating: 3,
      resolved: 2,
    });
  });

  it('returns Low with clear rationale when zero rules match', () => {
    const result = evaluateSeverity(makeEmptySignals());
    expect(result.severity).toBe('low');
    expect(result.score).toBe(0);
    expect(result.triggeredRules).toHaveLength(0);
    expect(result.rationale).toContain('no simulated risk rules matched');
  });
});

describe('search, filtering, and sorting', () => {
  const events = enrichAll();

  it('filters by severity, status, and category independently and together', () => {
    expect(
      filterAndSortEvents(events, { ...DEFAULT_FILTERS, severity: 'critical' }).map(
        (e) => e.id,
      ),
    ).toEqual(['SIG-1042', 'SIG-1041']);

    expect(
      filterAndSortEvents(events, { ...DEFAULT_FILTERS, status: 'resolved' }).map(
        (e) => e.id,
      ),
    ).toEqual(['SIG-1028', 'SIG-1019']);

    expect(
      filterAndSortEvents(events, {
        ...DEFAULT_FILTERS,
        category: 'Storage & Network',
        severity: 'high',
      }).map((e) => e.id),
    ).toEqual(['SIG-1039']);
  });

  it('searches across title, ID, IP, ARN, evidence, and triggered rule IDs', () => {
    expect(
      filterAndSortEvents(events, { ...DEFAULT_FILTERS, query: '203.0.113.19' }).map(
        (e) => e.id,
      ),
    ).toEqual(['SIG-1041']);

    expect(
      filterAndSortEvents(events, { ...DEFAULT_FILTERS, query: 'bucket policy' }).map(
        (e) => e.id,
      ),
    ).toEqual(['SIG-1039']);

    expect(
      filterAndSortEvents(events, { ...DEFAULT_FILTERS, query: 'nonexistent-xyz' }),
    ).toEqual([]);
  });

  it('sorts by risk score descending, newest, and oldest', () => {
    const byScore = filterAndSortEvents(events, {
      ...DEFAULT_FILTERS,
      sort: 'severity-desc',
    });
    expect(byScore[0].evaluation.score).toBeGreaterThanOrEqual(byScore[1].evaluation.score);
    expect(byScore[byScore.length - 1].id).toBe('SIG-1019');

    const byNewest = filterAndSortEvents(events, { ...DEFAULT_FILTERS, sort: 'newest' });
    expect(byNewest[0].id).toBe('SIG-1042');
    expect(byNewest[byNewest.length - 1].id).toBe('SIG-1019');

    const byOldest = filterAndSortEvents(events, { ...DEFAULT_FILTERS, sort: 'oldest' });
    expect(byOldest[0].id).toBe('SIG-1019');
    expect(byOldest[byOldest.length - 1].id).toBe('SIG-1042');
  });
});

describe('local storage persistence', () => {
  it('saves and restores versioned status overrides and selected alert', () => {
    const err = savePersistedState({
      version: 1,
      selectedEventId: 'SIG-1039',
      statuses: {
        'SIG-1042': { status: 'resolved', updatedAt: '2026-12-26T06:00:00Z' },
      },
    });
    expect(err).toBeNull();

    const loaded = loadPersistedState();
    expect(loaded.error).toBeNull();
    expect(loaded.state.selectedEventId).toBe('SIG-1039');
    expect(loaded.state.statuses['SIG-1042']?.status).toBe('resolved');
  });

  it('recovers gracefully from corrupt or invalid JSON', () => {
    window.localStorage.setItem(STORAGE_KEY, '{not-valid-json');
    const corrupt = loadPersistedState();
    expect(corrupt.error).toBeTruthy();
    expect(corrupt.state.statuses).toEqual({});

    const wrongVersion = parsePersistedState(JSON.stringify({ version: 99, statuses: {} }));
    expect(wrongVersion.error).toBeTruthy();
    expect(wrongVersion.state.statuses).toEqual({});
  });
});
