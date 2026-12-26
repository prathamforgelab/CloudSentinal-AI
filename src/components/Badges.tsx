import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Clock,
  Info,
  ShieldAlert,
} from 'lucide-react';
import { NODE_KIND_META, SEVERITY_META, STATUS_META } from '../lib/format';
import type { NodeKind, Severity, TriageStatus } from '../types/security';

export function SeverityBadge({
  severity,
  score,
  compact = false,
}: {
  severity: Severity;
  score?: number;
  compact?: boolean;
}) {
  const meta = SEVERITY_META[severity];
  const Icon =
    severity === 'critical'
      ? ShieldAlert
      : severity === 'high'
        ? AlertTriangle
        : severity === 'medium'
          ? Circle
          : Info;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded border font-mono font-medium uppercase tracking-wider whitespace-nowrap ${
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
      } ${meta.bgClass} ${meta.borderClass} ${meta.textClass}`}
      aria-label={`Severity ${meta.label}${typeof score === 'number' ? `, score ${score}` : ''}`}
    >
      <Icon className={compact ? 'h-3 w-3 shrink-0' : 'h-3.5 w-3.5 shrink-0'} aria-hidden="true" />
      <span>{meta.label}</span>
      {typeof score === 'number' ? (
        <span className="opacity-80 tabular-nums">· {score}</span>
      ) : null}
    </span>
  );
}

export function StatusBadge({
  status,
  compact = false,
}: {
  status: TriageStatus;
  compact?: boolean;
}) {
  const meta = STATUS_META[status];
  const Icon =
    status === 'resolved' ? CheckCircle2 : status === 'investigating' ? Clock : Circle;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-medium whitespace-nowrap ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
      } ${meta.bgClass} ${meta.borderClass} ${meta.textClass}`}
      aria-label={`Status ${meta.label}`}
    >
      <Icon className={compact ? 'h-2.5 w-2.5 shrink-0' : 'h-3 w-3 shrink-0'} aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

export function NodeKindBadge({ kind }: { kind: NodeKind }) {
  const meta = NODE_KIND_META[kind];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${meta.badgeClass}`}
    >
      <span
        className="inline-block h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: meta.color }}
        aria-hidden="true"
      />
      {meta.label}
    </span>
  );
}

export function DemoBadge({ subtle = false }: { subtle?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-mono text-[10px] font-medium uppercase tracking-[0.12em] whitespace-nowrap ${
        subtle
          ? 'border-[#b7f34d]/25 bg-[#b7f34d]/6 px-2 py-0.5 text-[#caf977]'
          : 'border-[#b7f34d]/40 bg-[#b7f34d]/10 px-2.5 py-1 text-[#d4fa8c]'
      }`}
      title="All events, AWS identifiers, and rule explanations are fictional demo data."
    >
      <span className="h-1.5 w-1.5 rounded-full bg-[#b7f34d]" aria-hidden="true" />
      Demo Data · Simulated
    </span>
  );
}
