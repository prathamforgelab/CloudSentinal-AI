import type {
  EvaluatedRule,
  EventSignals,
  Severity,
  SeverityEvaluation,
  SeverityRuleDefinition,
} from '../types/security';

export const SEVERITY_BANDS: ReadonlyArray<{
  severity: Severity;
  min: number;
  max: number;
  label: string;
  description: string;
}> = [
  {
    severity: 'critical',
    min: 75,
    max: 100,
    label: 'Critical',
    description: 'Immediate simulated escalation: high-impact combinations of privilege, exposure, or defense tampering.',
  },
  {
    severity: 'high',
    min: 50,
    max: 74,
    label: 'High',
    description: 'Urgent triage priority: public exposure, secret sweeps, or suspicious privileged sessions.',
  },
  {
    severity: 'medium',
    min: 25,
    max: 49,
    label: 'Medium',
    description: 'Targeted review needed: policy drift, unusual API sweeps, or unexpected data access.',
  },
  {
    severity: 'low',
    min: 0,
    max: 24,
    label: 'Low',
    description: 'Informational hygiene finding or scheduled simulation drill inside non-critical scope.',
  },
];

export const SEVERITY_RULES: ReadonlyArray<SeverityRuleDefinition> = [
  {
    id: 'R-01',
    signalKey: 'rootOrPrivilegedPrincipal',
    label: 'Privileged or root principal',
    shortLabel: 'Privileged actor',
    weight: 35,
    description:
      'Triggered when the fictional event involves the AWS root account, break-glass role, or an administrative IAM role.',
    fieldExample: 'signals.rootOrPrivilegedPrincipal = true',
    rationaleTemplate: 'a privileged or root principal participated in the event',
  },
  {
    id: 'R-04',
    signalKey: 'defenseEvasion',
    label: 'Audit logging or control disrupted',
    shortLabel: 'Defense evasion',
    weight: 30,
    description:
      'Triggered when CloudTrail logging, notification hooks, or guardrails are stopped, altered, or suppressed.',
    fieldExample: 'signals.defenseEvasion = true',
    rationaleTemplate: 'audit logging or defensive telemetry was modified',
  },
  {
    id: 'R-05',
    signalKey: 'publicExposure',
    label: 'Public internet exposure',
    shortLabel: 'Public exposure',
    weight: 28,
    description:
      'Triggered when a storage bucket policy or network ingress rule grants open access (Principal "*" or 0.0.0.0/0).',
    fieldExample: 'signals.publicExposure = true',
    rationaleTemplate: 'a resource was configured for broad public exposure',
  },
  {
    id: 'R-02',
    signalKey: 'mfaMissingOnInteractive',
    label: 'Interactive session without MFA',
    shortLabel: 'No MFA',
    weight: 25,
    description:
      'Triggered when a human console sign-in or interactive session completes without multi-factor authentication.',
    fieldExample: 'signals.mfaMissingOnInteractive = true',
    rationaleTemplate: 'an interactive login completed without MFA',
  },
  {
    id: 'R-07',
    signalKey: 'apiBurstOrAnomaly',
    label: 'Elevated or multi-region API burst',
    shortLabel: 'API burst',
    weight: 22,
    description:
      'Triggered when call volume exceeds the simulated baseline or sweeps multiple AWS regions in a tight window.',
    fieldExample: 'signals.apiBurstOrAnomaly = true',
    rationaleTemplate: 'API activity spiked beyond baseline or crossed regions',
  },
  {
    id: 'R-03',
    signalKey: 'unrecognizedExternalIp',
    label: 'Unrecognized external source IP',
    shortLabel: 'External IP',
    weight: 20,
    description:
      'Triggered when the fictional RFC 5737 documentation IP does not match known office, VPN, or CI egress ranges.',
    fieldExample: 'signals.unrecognizedExternalIp = true',
    rationaleTemplate: 'the source IP fell outside known egress ranges',
  },
  {
    id: 'R-06',
    signalKey: 'productionEnvironment',
    label: 'Production account impact',
    shortLabel: 'Prod scope',
    weight: 18,
    description:
      'Triggered when the target resource resides inside a simulated production account or customer-facing boundary.',
    fieldExample: 'signals.productionEnvironment = true',
    rationaleTemplate: 'the affected asset belongs to a production environment',
  },
  {
    id: 'R-08',
    signalKey: 'sensitiveDataAccess',
    label: 'Sensitive data or secrets touchpoint',
    shortLabel: 'Sensitive data',
    weight: 16,
    description:
      'Triggered when Secrets Manager values, restricted finance archives, or analytics export stores are accessed or altered.',
    fieldExample: 'signals.sensitiveDataAccess = true',
    rationaleTemplate: 'sensitive secrets or restricted storage objects were touched',
  },
  {
    id: 'R-09',
    signalKey: 'impossibleTravelOrNewAsn',
    label: 'New ASN or compressed travel window',
    shortLabel: 'New ASN',
    weight: 14,
    description:
      'Triggered when consecutive sessions shift autonomous systems or geographies faster than normal travel allows.',
    fieldExample: 'signals.impossibleTravelOrNewAsn = true',
    rationaleTemplate: 'session origin shifted to a new ASN within minutes',
  },
  {
    id: 'R-10',
    signalKey: 'offHoursActivity',
    label: 'Outside maintenance / business window',
    shortLabel: 'Off-hours',
    weight: 12,
    description:
      'Triggered when the action occurred outside the simulated team operating window without a linked change ticket.',
    fieldExample: 'signals.offHoursActivity = true',
    rationaleTemplate: 'activity ran outside the standard operating window',
  },
];

export const SEVERITY_RANK: Record<Severity, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

export function scoreToSeverity(score: number): Severity {
  if (score >= 75) return 'critical';
  if (score >= 50) return 'high';
  if (score >= 25) return 'medium';
  return 'low';
}

export function evaluateSeverity(signals: EventSignals): SeverityEvaluation {
  const evaluatedRules: EvaluatedRule[] = SEVERITY_RULES.map((rule) => {
    const matched = Boolean(signals[rule.signalKey]);
    return {
      ...rule,
      matched,
      pointsAwarded: matched ? rule.weight : 0,
    };
  });

  const triggeredRules = evaluatedRules.filter((rule) => rule.matched);
  const rawScore = triggeredRules.reduce((sum, rule) => sum + rule.pointsAwarded, 0);
  const score = Math.min(100, rawScore);
  const capped = rawScore > 100;
  const severity = scoreToSeverity(score);

  let rationale: string;
  if (triggeredRules.length === 0) {
    rationale =
      'Assigned Low (0 pts) because no simulated risk rules matched this event record.';
  } else {
    const topReasons = triggeredRules
      .slice(0, 3)
      .map((r) => r.rationaleTemplate)
      .join('; ');
    const remaining = triggeredRules.length - 3;
    const capNote = capped ? ` (raw ${rawScore} pts, capped at 100)` : '';
    const extraNote = remaining > 0 ? ` plus ${remaining} additional rule${remaining > 1 ? 's' : ''}` : '';
    rationale = `Assigned ${severity[0].toUpperCase()}${severity.slice(1)} (${score} pts${capNote}) because ${topReasons}${extraNote}.`;
  }

  return {
    severity,
    score,
    rawScore,
    capped,
    triggeredRules,
    evaluatedRules,
    rationale,
  };
}

export function countRuleHits(events: ReadonlyArray<{ signals: EventSignals }>): Record<string, number> {
  const hits: Record<string, number> = {};
  for (const rule of SEVERITY_RULES) {
    hits[rule.id] = 0;
  }
  for (const evt of events) {
    for (const rule of SEVERITY_RULES) {
      if (evt.signals[rule.signalKey]) {
        hits[rule.id] += 1;
      }
    }
  }
  return hits;
}
