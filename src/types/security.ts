export type Severity = 'critical' | 'high' | 'medium' | 'low';

export type TriageStatus = 'new' | 'investigating' | 'resolved';

export type EventCategory =
  | 'IAM & Login'
  | 'API Activity'
  | 'Storage & Network'
  | 'Compute & Secrets'
  | 'Logging & Defense';

export type NodeKind = 'source' | 'identity' | 'resource' | 'control';

export type EvidenceEmphasis = 'normal' | 'warning' | 'critical';

export interface EventSignals {
  rootOrPrivilegedPrincipal: boolean;
  mfaMissingOnInteractive: boolean;
  unrecognizedExternalIp: boolean;
  defenseEvasion: boolean;
  publicExposure: boolean;
  productionEnvironment: boolean;
  apiBurstOrAnomaly: boolean;
  sensitiveDataAccess: boolean;
  impossibleTravelOrNewAsn: boolean;
  offHoursActivity: boolean;
}

export interface SeverityRuleDefinition {
  id: string;
  signalKey: keyof EventSignals;
  label: string;
  shortLabel: string;
  weight: number;
  description: string;
  fieldExample: string;
  rationaleTemplate: string;
}

export interface EvaluatedRule extends SeverityRuleDefinition {
  matched: boolean;
  pointsAwarded: number;
}

export interface SeverityEvaluation {
  severity: Severity;
  score: number;
  rawScore: number;
  capped: boolean;
  triggeredRules: EvaluatedRule[];
  evaluatedRules: EvaluatedRule[];
  rationale: string;
}

export interface ConstellationNode {
  id: string;
  label: string;
  shortLabel: string;
  kind: NodeKind;
  subtitle: string;
  identifier: string;
  region: string;
  position3D: [number, number, number];
  position2D: [number, number];
  description: string;
}

export interface ConstellationEdge {
  id: string;
  from: string;
  to: string;
  action: string;
  step: number;
  timestamp: string;
  detail: string;
}

export interface EvidenceItem {
  id: string;
  nodeIds: string[];
  title: string;
  detail: string;
  field: string;
  value: string;
  source: string;
  timestamp: string;
  emphasis: EvidenceEmphasis;
}

export interface SecurityEvent {
  id: string;
  title: string;
  summary: string;
  category: EventCategory;
  defaultStatus: TriageStatus;
  timestamp: string;
  awsAccountLabel: string;
  environment: 'production' | 'staging' | 'sandbox';
  region: string;
  eventSource: string;
  eventName: string;
  principal: string;
  sourceIp: string;
  sourceAsn: string;
  affectedResource: string;
  resourceArn: string;
  signals: EventSignals;
  nodeIds: string[];
  edges: ConstellationEdge[];
  evidence: EvidenceItem[];
  suggestedNextSteps: string[];
  rawPayloadSnippet: Record<string, unknown>;
}

export interface EnrichedSecurityEvent extends SecurityEvent {
  status: TriageStatus;
  statusUpdatedAt: string | null;
  evaluation: SeverityEvaluation;
}

export interface StatusOverride {
  status: TriageStatus;
  updatedAt: string;
}

export interface PersistedState {
  version: 1;
  statuses: Record<string, StatusOverride>;
  selectedEventId?: string;
}

export type ActiveNavSection = 'triage' | 'rules' | 'telemetry';

export type QueueSortOption = 'severity-desc' | 'newest' | 'oldest';
