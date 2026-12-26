import { useMemo, useState } from 'react';
import { RotateCcw, Scale, SlidersHorizontal } from 'lucide-react';
import {
  SEVERITY_BANDS,
  SEVERITY_RULES,
  countRuleHits,
  evaluateSeverity,
} from '../lib/severityRules';
import { SEVERITY_META } from '../lib/format';
import { DemoBadge, SeverityBadge } from './Badges';
import type { EnrichedSecurityEvent, EventSignals } from '../types/security';

const EMPTY_SIGNALS: EventSignals = {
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

interface RulesViewProps {
  events: ReadonlyArray<EnrichedSecurityEvent>;
}

export function RulesView({ events }: RulesViewProps) {
  const [simSignals, setSimSignals] = useState<EventSignals>({
    ...EMPTY_SIGNALS,
    unrecognizedExternalIp: true,
    productionEnvironment: true,
    publicExposure: true,
  });

  const ruleHits = useMemo(() => countRuleHits(events), [events]);
  const simResult = useMemo(() => evaluateSeverity(simSignals), [simSignals]);
  const simMeta = SEVERITY_META[simResult.severity];

  const toggleSignal = (key: keyof EventSignals) => {
    setSimSignals((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-4">
      {/* Intro & Threshold Bands */}
      <section className="panel-surface rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-[#38e0f2]" aria-hidden="true" />
              <h2 className="text-base font-semibold tracking-tight text-[#e6eef7]">
                Transparent Severity Rule Engine
              </h2>
            </div>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[#9db0c7]">
              Every sample alert&apos;s severity is computed deterministically in the browser from
              its structured fictional signal fields. No external APIs, AWS connections, or AI models
              are called.
            </p>
          </div>
          <DemoBadge subtle />
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {SEVERITY_BANDS.map((band) => {
            const meta = SEVERITY_META[band.severity];
            return (
              <div
                key={band.severity}
                className={`rounded-lg border p-3 ${meta.bgClass} ${meta.borderClass}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-mono text-xs font-semibold uppercase ${meta.textClass}`}>
                    {meta.glyph} {band.label}
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-[#e6eef7] tabular-nums">
                    {band.min}–{band.max} pts
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#c5d4e6]">
                  {band.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
        {/* Rules table */}
        <section
          aria-label="Severity rule definitions"
          className="panel-surface overflow-hidden rounded-xl"
        >
          <div className="flex items-center justify-between border-b border-[#94b3d1]/12 px-5 py-3.5">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#d6e4f2]">
              Active Scoring Rules ({SEVERITY_RULES.length})
            </h3>
            <span className="font-mono text-[10px] text-[#859bb5]">
              Scores summed · capped at 100
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-xs">
              <thead className="border-b border-[#94b3d1]/12 bg-[#080d15] font-mono text-[10px] uppercase tracking-wider text-[#859bb5]">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Rule</th>
                  <th className="px-4 py-2.5 font-medium">Signal Expression</th>
                  <th className="px-4 py-2.5 text-right font-medium">Weight</th>
                  <th className="px-4 py-2.5 text-right font-medium">Demo Hits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#94b3d1]/10">
                {SEVERITY_RULES.map((rule) => (
                  <tr key={rule.id} className="transition hover:bg-[#121c2b]/60">
                    <td className="px-4 py-3 align-top">
                      <p className="font-medium text-[#e6eef7]">
                        <span className="mr-2 font-mono text-[11px] text-[#7eeaf7]">
                          {rule.id}
                        </span>
                        {rule.label}
                      </p>
                      <p className="mt-1 max-w-md text-[11px] leading-relaxed text-[#95aac2]">
                        {rule.description}
                      </p>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <code className="rounded bg-[#070c14] px-2 py-1 font-mono text-[10px] text-[#aef3fc]">
                        {rule.fieldExample}
                      </code>
                    </td>
                    <td className="px-4 py-3 text-right align-top font-mono font-semibold text-[#caf977] tabular-nums">
                      +{rule.weight}
                    </td>
                    <td className="px-4 py-3 text-right align-top font-mono text-[#c5d4e6] tabular-nums">
                      {ruleHits[rule.id] ?? 0} / {events.length}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Interactive Rule Sandbox */}
        <section
          aria-label="Rule score simulator"
          className="panel-surface flex flex-col rounded-xl p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[#38e0f2]" aria-hidden="true" />
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#e6eef7]">
                Rule Simulator
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSimSignals({ ...EMPTY_SIGNALS })}
              className="inline-flex items-center gap-1 rounded-md border border-[#94b3d1]/18 bg-[#080d15] px-2 py-1 font-mono text-[10px] text-[#9db0c7] transition hover:text-[#e6eef7]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Clear all
            </button>
          </div>

          <p className="mt-1.5 text-xs text-[#9db0c7]">
            Toggle fictional signal flags to verify how the rule engine assigns severity.
          </p>

          <div className="mt-3 rounded-lg border border-[#94b3d1]/18 bg-[#080d15] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <SeverityBadge severity={simResult.severity} score={simResult.score} />
              {simResult.capped ? (
                <span className="font-mono text-[10px] text-[#f8c15e]">
                  raw {simResult.rawScore} → capped 100
                </span>
              ) : null}
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#162132]">
              <div
                className="h-full rounded-full transition-all duration-200"
                style={{
                  width: `${simResult.score}%`,
                  backgroundColor: simMeta.dotColor,
                }}
              />
            </div>
            <p className="mt-2.5 text-[11px] leading-relaxed text-[#b7c8db]">
              {simResult.rationale}
            </p>
          </div>

          <div className="mt-3 space-y-1.5">
            {SEVERITY_RULES.map((rule) => {
              const checked = simSignals[rule.signalKey];
              return (
                <label
                  key={rule.id}
                  className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-2 text-xs transition ${
                    checked
                      ? 'border-[#38e0f2]/45 bg-[#38e0f2]/10 text-[#e6eef7]'
                      : 'border-[#94b3d1]/12 bg-[#070c14]/70 text-[#9db0c7] hover:border-[#94b3d1]/26'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSignal(rule.signalKey)}
                      className="h-3.5 w-3.5 rounded border-[#94b3d1]/40 accent-[#38e0f2]"
                    />
                    <span>
                      <span className="mr-1.5 font-mono text-[10px] text-[#7eeaf7]">
                        {rule.id}
                      </span>
                      {rule.shortLabel}
                    </span>
                  </span>
                  <span className="font-mono text-[10px] font-semibold text-[#caf977] tabular-nums">
                    +{rule.weight}
                  </span>
                </label>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
