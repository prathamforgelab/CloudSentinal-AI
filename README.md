# Signal Room — CloudSentinal-AI

**Signal Room** is an interactive, portfolio-quality security operations demo for triaging **fictional AWS security events**. It runs entirely in the browser with **no AWS credentials, no paid APIs, no external services, and no backend**.

> **Demo Data Disclaimer:** All events, AWS account IDs (`0000-4821-0000`, `0000-7390-0000`, `0000-2104-0000`), IAM ARNs, IP addresses (RFC 5737 documentation ranges `192.0.2.x`, `198.51.100.x`, `203.0.113.x`), telemetry payloads, and rule-based explanations are fictional/simulated for demonstration purposes. Signal Room does **not** perform live AWS monitoring, verified incident detection, real AI inference, credential collection, or automatic remediation.

## Features

- **Operations Triage Workspace:** Compact navigation rail, operations header, interactive alert overview strip (totals by severity, status, and category), searchable/filterable incident queue, prominent constellation canvas, and contextual briefing panel.
- **Interactive 3D Incident Constellation (Three.js + React Three Fiber):**
  - Procedural geometric node silhouettes distinguish `Source`, `Identity`, `Resource`, and `Account / Region` nodes.
  - Selecting an alert highlights its ordered event path (`1 → N`), dims unrelated context, and plays a brief bounded sequence pulse.
  - Selecting any node spotlights its matching evidence inside the detail panel (with a keyboard-accessible node strip alongside the canvas).
  - Lazy-loaded via `React.lazy` + `Suspense`, guarded by an `ErrorBoundary` and `webglcontextlost` recovery, uses `frameloop="demand"` to stop continuous rendering when idle, and respects `prefers-reduced-motion`.
  - Automatically falls back to an interactive **2D SVG Signal Map** on compact viewports (`< 768px`) or browsers without WebGL support, and users can toggle between 3D and 2D manually.
- **Transparent Rule-Based Severity Engine (`src/lib/severityRules.ts`):**
  - Computes severity (`Critical`, `High`, `Medium`, `Low`) deterministically from 10 inspectable sample-event signal fields (`R-01` through `R-10`).
  - Explains *why* each severity was assigned with exact point breakdowns and rule expressions.
  - Includes a dedicated **Rules** view with an interactive rule-score simulator.
- **Structured Incident Explanations:** Separates **Observed Evidence** (linked directly to constellation nodes) from **Suggested Next Steps** (manual, simulated guidance only) alongside an ordered **Timeline** tab and collapsible simulated JSON snippet.
- **Local Triage Workflow & Reset:** Supports `New`, `Investigating`, and `Resolved` status transitions persisted in versioned `localStorage` (`signal-room:state:v1`). Includes a confirmation dialog before discarding local changes and restoring demo defaults.
- **Demo Telemetry View:** Real aggregations computed directly from the 10 sample events and current local status overrides, with clickable drill-down filters into the queue.
- **Accessibility & Keyboard Controls:**
  - `Ctrl/Cmd + K` — Open quick search & command palette
  - `/` — Focus incident queue search
  - `↑` / `↓` or `J` / `K` — Move between alerts in the filtered queue
  - `1` / `2` / `3` — Mark selected alert `New` / `Investigating` / `Resolved`
  - `G` — Toggle 3D Constellation / 2D Signal Map (when WebGL is available)
  - `?` — Show keyboard shortcuts reference
  - `Esc` — Close dialogs or clear focused constellation node
  - Severity and status always combine icon/glyph + text label (never color alone).

## Stack & Key Implementation Choices

| Layer | Choice | Why |
| --- | --- | --- |
| UI Framework | React 19 + TypeScript 6 + Vite 8 | Fast static build, strict types, zero backend runtime needed |
| Styling | Tailwind CSS v4 + custom design tokens | Crisp deep-ink/graphite surfaces, blueprint grid, accessible focus rings |
| Motion | Motion for React (`motion/react`) | Purposeful transitions wrapped in `<MotionConfig reducedMotion="user">` |
| 3D Graph | Three.js + `@react-three/fiber` + minimal `@react-three/drei` (`OrbitControls`, `Line`, `Html`) | Procedural geometry, lazy-loaded chunk, bounded camera, on-demand rendering |
| Testing | Vitest + React Testing Library + jsdom | Covers rule scoring, filtering, sorting, persistence, reset dialog, node linking, and keyboard flows |
| Deployment | Vercel static Vite build (`vercel.json`) | SPA fallback rewrite + baseline security headers |

## Local Development

Prerequisites: Node.js `>= 22.12.0` and `pnpm`.

```bash
# Install dependencies
pnpm install

# Start local dev server
pnpm run dev

# Run automated tests
pnpm test

# Run type-checking and lint
pnpm run typecheck
pnpm run lint

# Build production bundle
pnpm run build

# Preview production build locally
pnpm run preview
```

## Testing Coverage

Automated tests live in:
- `src/lib/__tests__/signalRoom.test.ts` — Severity threshold bands, score capping, deterministic demo distribution, search/filter/sort behavior, and versioned `localStorage` persistence & corruption recovery.
- `src/__tests__/App.test.tsx` — Demo-data labeling, 2D SVG fallback when WebGL is unavailable, queue search & empty-state recovery, reload persistence + reset confirmation flow, constellation node-to-evidence linking, live Rules simulator calculation, and `Ctrl+K` command palette navigation.

## Limitations

- All data is static and fictional (10 curated sample incidents across 5 categories).
- No real AWS SDK calls, CloudTrail ingestion, LLM calls, authentication, or backend database exist in this demo.
- Changes persist only in the current browser via `localStorage` and are resettable at any time.
- Suggested next steps are informational triage checklists only; no remediation action is executed.

## License

MIT — see [LICENSE](LICENSE).
