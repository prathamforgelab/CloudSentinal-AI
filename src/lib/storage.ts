import type { PersistedState, StatusOverride, TriageStatus } from '../types/security';

export const STORAGE_KEY = 'signal-room:state:v1';

const VALID_STATUSES = new Set<TriageStatus>(['new', 'investigating', 'resolved']);

export interface StorageLoadResult {
  state: PersistedState;
  error: string | null;
}

export function createEmptyState(): PersistedState {
  return {
    version: 1,
    statuses: {},
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parsePersistedState(raw: string | null): StorageLoadResult {
  if (!raw) {
    return { state: createEmptyState(), error: null };
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || parsed.version !== 1 || !isRecord(parsed.statuses)) {
      return {
        state: createEmptyState(),
        error: 'Saved demo state had an unrecognized format and was restored to defaults.',
      };
    }

    const validStatuses: Record<string, StatusOverride> = {};
    for (const [eventId, entry] of Object.entries(parsed.statuses)) {
      if (
        isRecord(entry) &&
        typeof entry.status === 'string' &&
        VALID_STATUSES.has(entry.status as TriageStatus) &&
        typeof entry.updatedAt === 'string'
      ) {
        validStatuses[eventId] = {
          status: entry.status as TriageStatus,
          updatedAt: entry.updatedAt,
        };
      }
    }

    const selectedEventId =
      typeof parsed.selectedEventId === 'string' ? parsed.selectedEventId : undefined;

    return {
      state: {
        version: 1,
        statuses: validStatuses,
        selectedEventId,
      },
      error: null,
    };
  } catch {
    return {
      state: createEmptyState(),
      error: 'Saved demo state could not be read and was safely reset in memory.',
    };
  }
}

export function loadPersistedState(): StorageLoadResult {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { state: createEmptyState(), error: null };
    }
    return parsePersistedState(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return {
      state: createEmptyState(),
      error: 'Local browser storage is unavailable. Changes will stay active only for this session.',
    };
  }
}

export function savePersistedState(state: PersistedState): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return null;
  } catch {
    return 'Unable to persist triage updates to local storage in this browser context.';
  }
}

export function clearPersistedState(): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    window.localStorage.removeItem(STORAGE_KEY);
    return null;
  } catch {
    return 'Could not clear local browser storage. Session state was reset instead.';
  }
}
