import { SEVERITY_RANK } from './severityRules';
import type {
  EnrichedSecurityEvent,
  EventCategory,
  QueueSortOption,
  Severity,
  TriageStatus,
} from '../types/security';

export interface EventFilterCriteria {
  query: string;
  severity: Severity | 'all';
  status: TriageStatus | 'all';
  category: EventCategory | 'all';
  sort: QueueSortOption;
}

export interface EventSummaryCounts {
  total: number;
  bySeverity: Record<Severity, number>;
  byStatus: Record<TriageStatus, number>;
  byCategory: Record<EventCategory, number>;
}

export const DEFAULT_FILTERS: EventFilterCriteria = {
  query: '',
  severity: 'all',
  status: 'all',
  category: 'all',
  sort: 'severity-desc',
};

export function hasActiveFilters(filters: EventFilterCriteria): boolean {
  return (
    filters.query.trim().length > 0 ||
    filters.severity !== 'all' ||
    filters.status !== 'all' ||
    filters.category !== 'all'
  );
}

export function matchesSearchQuery(event: EnrichedSecurityEvent, rawQuery: string): boolean {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return true;

  const haystack = [
    event.id,
    event.title,
    event.summary,
    event.category,
    event.awsAccountLabel,
    event.environment,
    event.region,
    event.eventSource,
    event.eventName,
    event.principal,
    event.sourceIp,
    event.sourceAsn,
    event.affectedResource,
    event.resourceArn,
    event.evaluation.severity,
    event.status,
    ...event.evidence.map((item) => `${item.title} ${item.detail} ${item.value}`),
    ...event.evaluation.triggeredRules.map((rule) => `${rule.id} ${rule.label}`),
  ]
    .join(' ')
    .toLowerCase();

  const terms = query.split(/\s+/).filter(Boolean);
  return terms.every((term) => haystack.includes(term));
}

export function filterAndSortEvents(
  events: ReadonlyArray<EnrichedSecurityEvent>,
  filters: EventFilterCriteria,
): EnrichedSecurityEvent[] {
  const filtered = events.filter((event) => {
    if (filters.severity !== 'all' && event.evaluation.severity !== filters.severity) {
      return false;
    }
    if (filters.status !== 'all' && event.status !== filters.status) {
      return false;
    }
    if (filters.category !== 'all' && event.category !== filters.category) {
      return false;
    }
    return matchesSearchQuery(event, filters.query);
  });

  return [...filtered].sort((a, b) => {
    if (filters.sort === 'severity-desc') {
      const rankDiff =
        SEVERITY_RANK[b.evaluation.severity] - SEVERITY_RANK[a.evaluation.severity];
      if (rankDiff !== 0) return rankDiff;
      const scoreDiff = b.evaluation.score - a.evaluation.score;
      if (scoreDiff !== 0) return scoreDiff;
      return b.timestamp.localeCompare(a.timestamp);
    }
    if (filters.sort === 'newest') {
      return b.timestamp.localeCompare(a.timestamp);
    }
    return a.timestamp.localeCompare(b.timestamp);
  });
}

export function computeSummaryCounts(
  events: ReadonlyArray<EnrichedSecurityEvent>,
): EventSummaryCounts {
  const counts: EventSummaryCounts = {
    total: events.length,
    bySeverity: {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
    },
    byStatus: {
      new: 0,
      investigating: 0,
      resolved: 0,
    },
    byCategory: {
      'IAM & Login': 0,
      'API Activity': 0,
      'Storage & Network': 0,
      'Compute & Secrets': 0,
      'Logging & Defense': 0,
    },
  };

  for (const event of events) {
    counts.bySeverity[event.evaluation.severity] += 1;
    counts.byStatus[event.status] += 1;
    counts.byCategory[event.category] += 1;
  }

  return counts;
}
