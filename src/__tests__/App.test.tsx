import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '../App';
import { STORAGE_KEY } from '../lib/storage';

describe('Signal Room interactive triage workspace', () => {
  it('renders demo labeling, alert summary, 2D fallback without WebGL, and detail sections', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: /signal room/i })).toBeInTheDocument();
    expect(screen.getByText(/demo data · simulated/i)).toBeInTheDocument();
    expect(screen.getByText(/2D fallback \(WebGL unavailable\)/i)).toBeInTheDocument();

    // Distinct required explanation sections
    expect(
      screen.getByRole('heading', { name: /observed evidence/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /suggested next steps/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/why severity was assigned/i)).toBeInTheDocument();
  });

  it('filters alerts by search query and recovers from empty state', async () => {
    const user = userEvent.setup();
    render(<App />);

    const search = screen.getByLabelText(/search incident queue/i);
    await user.type(search, 'CloudTrail');

    const queue = screen.getByRole('region', { name: /incident queue/i });
    expect(within(queue).getByText('SIG-1041')).toBeInTheDocument();
    expect(within(queue).queryByText('SIG-1039')).not.toBeInTheDocument();

    await user.clear(search);
    await user.type(search, 'definitely-missing-alert');
    expect(within(queue).getByText(/no matching sample events/i)).toBeInTheDocument();

    await user.click(within(queue).getByRole('button', { name: /reset queue filters/i }));
    expect(within(queue).getByText('SIG-1042')).toBeInTheDocument();
    expect(within(queue).getByText('SIG-1019')).toBeInTheDocument();
  });

  it('persists triage status updates across remounts and resets only after confirmation', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    const detail = screen.getByRole('complementary', { name: /incident detail panel/i });
    const investigatingBtn = within(detail).getByRole('radio', { name: /investigating/i });
    await user.click(investigatingBtn);

    expect(investigatingBtn).toHaveAttribute('aria-checked', 'true');
    const rawSaved = window.localStorage.getItem(STORAGE_KEY);
    expect(rawSaved).toContain('investigating');

    // Remount simulates browser reload
    unmount();
    render(<App />);

    const detailAfterReload = screen.getByRole('complementary', {
      name: /incident detail panel/i,
    });
    expect(
      within(detailAfterReload).getByRole('radio', { name: /investigating/i }),
    ).toHaveAttribute('aria-checked', 'true');

    // Open reset dialog and cancel first (state must stay)
    const headerReset = screen.getAllByRole('button', { name: /reset/i })[0];
    await user.click(headerReset);
    const dialog = screen.getByRole('alertdialog');
    expect(dialog).toHaveTextContent(/1 local status change/i);

    await user.click(within(dialog).getByRole('button', { name: /keep changes/i }));
    expect(
      within(
        screen.getByRole('complementary', { name: /incident detail panel/i }),
      ).getByRole('radio', { name: /investigating/i }),
    ).toHaveAttribute('aria-checked', 'true');

    // Confirm reset restores original default status (New for SIG-1042)
    await user.click(screen.getAllByRole('button', { name: /reset/i })[0]);
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: /discard & reset/i,
      }),
    );

    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(
      within(
        screen.getByRole('complementary', { name: /incident detail panel/i }),
      ).getByRole('radio', { name: /^new$/i }),
    ).toHaveAttribute('aria-checked', 'true');
  });

  it('links constellation node selection to matching evidence inside the detail panel', async () => {
    const user = userEvent.setup();
    render(<App />);

    const stage = screen.getByRole('region', { name: /incident constellation/i });
    const svgNode = within(stage).getByRole('button', {
      name: /select node 198\.51\.100\.44 \(source\)/i,
    });
    await user.click(svgNode);

    expect(svgNode).toHaveAttribute('aria-pressed', 'true');
    expect(
      within(stage).getByRole('button', { name: /^\.100\.44$/i }),
    ).toHaveAttribute('aria-pressed', 'true');

    const detail = screen.getByRole('complementary', { name: /incident detail panel/i });
    expect(within(detail).getByText(/selected node/i)).toBeInTheDocument();
    expect(within(detail).getByText(/1 matching node/i)).toBeInTheDocument();
    expect(
      within(detail).getByText(/external source ip bypassed corporate allowlist/i),
    ).toBeInTheDocument();
  });

  it('supports keyboard queue traversal and quick status shortcuts', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Default selected is SIG-1042; ArrowDown selects SIG-1041
    await user.keyboard('{ArrowDown}');
    const detail = screen.getByRole('complementary', { name: /incident detail panel/i });
    expect(
      within(detail).getByRole('heading', {
        name: /cloudtrail multi-region logging suspended/i,
      }),
    ).toBeInTheDocument();

    // Key '3' marks selected alert as Resolved
    await user.keyboard('3');
    expect(
      within(detail).getByRole('radio', { name: /resolved/i }),
    ).toHaveAttribute('aria-checked', 'true');
  });

  it('drills down from Telemetry view into filtered queue', async () => {
    const user = userEvent.setup();
    render(<App />);

    const nav = screen.getByRole('navigation', {
      name: /primary workspace navigation/i,
    });
    await user.click(within(nav).getByRole('button', { name: /^telemetry$/i }));
    expect(
      screen.getByRole('heading', { name: /sample telemetry distribution/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /logging & defense/i }));
    const queue = screen.getByRole('region', { name: /incident queue/i });
    expect(within(queue).getByText('SIG-1041')).toBeInTheDocument();
    expect(within(queue).getByText('SIG-1019')).toBeInTheDocument();
    expect(within(queue).queryByText('SIG-1042')).not.toBeInTheDocument();
  });

  it('navigates to Rules view and recalculates simulator score live', async () => {
    const user = userEvent.setup();
    render(<App />);

    const nav = screen.getByRole('navigation', {
      name: /primary workspace navigation/i,
    });
    await user.click(within(nav).getByRole('button', { name: /^rules$/i }));

    expect(
      screen.getByRole('heading', { name: /transparent severity rule engine/i }),
    ).toBeInTheDocument();

    const simulator = screen.getByRole('region', { name: /rule score simulator/i });
    await user.click(within(simulator).getByRole('button', { name: /clear all/i }));
    expect(within(simulator).getByText(/0 pts/i)).toBeInTheDocument();

    await user.click(within(simulator).getByLabelText(/privileged actor/i));
    await user.click(within(simulator).getByLabelText(/defense evasion/i));
    await user.click(within(simulator).getByLabelText(/prod scope/i));
    expect(within(simulator).getByText(/83 pts/i)).toBeInTheDocument();
  });

  it('supports Ctrl+K command palette search and keyboard alert switching', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.keyboard('{Control>}k{/Control}');
    const palette = screen.getByRole('dialog', {
      name: /quick search and command palette/i,
    });
    const input = within(palette).getByRole('textbox', {
      name: /search alerts and commands/i,
    });
    await user.type(input, 'SIG-1039');
    await user.keyboard('{Enter}');

    const detail = screen.getByRole('complementary', { name: /incident detail panel/i });
    expect(
      within(detail).getByRole('heading', {
        name: /s3 bucket policy opened to public read/i,
      }),
    ).toBeInTheDocument();
  });
});
