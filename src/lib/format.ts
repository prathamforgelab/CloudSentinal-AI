import type { EventCategory, NodeKind, Severity, TriageStatus } from '../types/security';

export const SEVERITY_META: Record<
  Severity,
  {
    label: string;
    glyph: string;
    textClass: string;
    bgClass: string;
    borderClass: string;
    dotColor: string;
  }
> = {
  critical: {
    label: 'Critical',
    glyph: '◆',
    textClass: 'text-[#ff838d]',
    bgClass: 'bg-[#ff5f6d]/12',
    borderClass: 'border-[#ff5f6d]/40',
    dotColor: '#ff5f6d',
  },
  high: {
    label: 'High',
    glyph: '▲',
    textClass: 'text-[#f8bc54]',
    bgClass: 'bg-[#f5a524]/12',
    borderClass: 'border-[#f5a524]/38',
    dotColor: '#f5a524',
  },
  medium: {
    label: 'Medium',
    glyph: '●',
    textClass: 'text-[#74dcfa]',
    bgClass: 'bg-[#38e0f2]/10',
    borderClass: 'border-[#38e0f2]/32',
    dotColor: '#38e0f2',
  },
  low: {
    label: 'Low',
    glyph: '▪',
    textClass: 'text-[#a6bdd6]',
    bgClass: 'bg-[#8ea5c2]/12',
    borderClass: 'border-[#8ea5c2]/30',
    dotColor: '#8ea5c2',
  },
};

export const STATUS_META: Record<
  TriageStatus,
  {
    label: string;
    textClass: string;
    bgClass: string;
    borderClass: string;
    dotColor: string;
  }
> = {
  new: {
    label: 'New',
    textClass: 'text-[#7eeaf7]',
    bgClass: 'bg-[#38e0f2]/10',
    borderClass: 'border-[#38e0f2]/35',
    dotColor: '#38e0f2',
  },
  investigating: {
    label: 'Investigating',
    textClass: 'text-[#f8c15e]',
    bgClass: 'bg-[#f5a524]/12',
    borderClass: 'border-[#f5a524]/35',
    dotColor: '#f5a524',
  },
  resolved: {
    label: 'Resolved',
    textClass: 'text-[#caf977]',
    bgClass: 'bg-[#b7f34d]/10',
    borderClass: 'border-[#b7f34d]/35',
    dotColor: '#b7f34d',
  },
};

export const NODE_KIND_META: Record<
  NodeKind,
  {
    label: string;
    color: string;
    shapeLabel: string;
    badgeClass: string;
  }
> = {
  source: {
    label: 'Source',
    color: '#ff7b6b',
    shapeLabel: 'Beacon',
    badgeClass: 'border-[#ff7b6b]/35 bg-[#ff7b6b]/12 text-[#ff9b8f]',
  },
  identity: {
    label: 'Identity',
    color: '#38e0f2',
    shapeLabel: 'Diamond',
    badgeClass: 'border-[#38e0f2]/35 bg-[#38e0f2]/12 text-[#7eeaf7]',
  },
  resource: {
    label: 'Resource',
    color: '#f5a524',
    shapeLabel: 'Block',
    badgeClass: 'border-[#f5a524]/35 bg-[#f5a524]/12 text-[#f8c15e]',
  },
  control: {
    label: 'Account / Region',
    color: '#b7f34d',
    shapeLabel: 'Ring',
    badgeClass: 'border-[#b7f34d]/35 bg-[#b7f34d]/12 text-[#caf977]',
  },
};

export const ALL_CATEGORIES: ReadonlyArray<EventCategory> = [
  'IAM & Login',
  'API Activity',
  'Storage & Network',
  'Compute & Secrets',
  'Logging & Defense',
];

export const ALL_SEVERITIES: ReadonlyArray<Severity> = [
  'critical',
  'high',
  'medium',
  'low',
];

export const ALL_STATUSES: ReadonlyArray<TriageStatus> = [
  'new',
  'investigating',
  'resolved',
];

export function formatUtcTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
}

export function formatShortTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const month = date.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
  const day = String(date.getUTCDate()).padStart(2, '0');
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');
  return `${month} ${day} · ${hh}:${mm}Z`;
}

export function formatRelativeToAnchor(iso: string, anchorIso = '2026-12-26T06:20:00Z'): string {
  const target = new Date(iso).getTime();
  const anchor = new Date(anchorIso).getTime();
  if (Number.isNaN(target) || Number.isNaN(anchor)) return iso;
  const diffMin = Math.max(0, Math.round((anchor - target) / 60000));
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.round(diffMin / 60);
  if (diffHours < 48) return `${diffHours}h ago`;
  return `${Math.round(diffHours / 24)}d ago`;
}

export function truncateMiddle(text: string, maxLength = 34): string {
  if (text.length <= maxLength) return text;
  const keep = Math.floor((maxLength - 1) / 2);
  return `${text.slice(0, keep)}…${text.slice(text.length - keep)}`;
}
