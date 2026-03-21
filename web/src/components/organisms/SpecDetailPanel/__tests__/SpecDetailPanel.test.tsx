import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Spec } from '@/api/specs';
import { SpecDetailPanel } from '../SpecDetailPanel';

vi.mock('@/hooks/queries/useSpec', () => ({
  useSpec: vi.fn(),
}));

vi.mock('@/components/organisms/PipelineBreakdown', () => ({
  PipelineBreakdown: ({
    specId,
    repositoryFullName,
  }: {
    specId: string;
    repositoryFullName: string;
  }) => (
    <div
      data-testid="pipeline-breakdown"
      data-spec-id={specId}
      data-repo={repositoryFullName}
    />
  ),
}));

import { useSpec } from '@/hooks/queries/useSpec';

const mockSpec: Spec = {
  id: 'spec-123',
  title: 'Auth Flow',
  pipeline_status: null,
  iteration_count: 3,
  inner_steps_count: 2,
  cost: 15.5,
  created_at: '2026-03-20T10:00:00Z',
  owner_id: 'owner-001',
  content: 'As a user, I want to log in.',
  figma: null,
  sort: null,
  depends_on: null,
  inner_steps: [
    { name: 'Step A', status: 'done', cost: 5.0 },
    { name: 'Step B', status: 'in_progress', cost: 10.5 },
  ],
};

describe('SpecDetailPanel', () => {
  it('renders nothing (no panel) when specId is null', () => {
    vi.mocked(useSpec).mockReturnValue({
      data: undefined,
      isLoading: false,
    } as unknown as ReturnType<typeof useSpec>);
    const { container } = render(
      <SpecDetailPanel specId={null} onClose={vi.fn()} />
    );
    expect(container.querySelector('[data-testid="side-panel"]')).toBeNull();
  });

  it('shows loading state while fetching', () => {
    vi.mocked(useSpec).mockReturnValue({
      data: undefined,
      isLoading: true,
    } as unknown as ReturnType<typeof useSpec>);
    render(<SpecDetailPanel specId="123" onClose={vi.fn()} />);
    expect(screen.getByTestId('spec-detail-loading')).toBeInTheDocument();
  });

  it('renders spec header (date, status) when loaded', () => {
    vi.mocked(useSpec).mockReturnValue({
      data: mockSpec,
      isLoading: false,
    } as unknown as ReturnType<typeof useSpec>);
    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);
    expect(screen.getByTestId('spec-detail-header')).toBeInTheDocument();
    expect(screen.getByText('Backlog')).toBeInTheDocument();
  });

  it('renders spec content', () => {
    vi.mocked(useSpec).mockReturnValue({
      data: mockSpec,
      isLoading: false,
    } as unknown as ReturnType<typeof useSpec>);
    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);
    expect(screen.getByTestId('spec-detail-content')).toBeInTheDocument();
    expect(
      screen.getByText('As a user, I want to log in.')
    ).toBeInTheDocument();
  });

  it('renders pipeline execution summary with iteration count and cost', () => {
    vi.mocked(useSpec).mockReturnValue({
      data: mockSpec,
      isLoading: false,
    } as unknown as ReturnType<typeof useSpec>);
    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);
    expect(screen.getByTestId('spec-detail-pipeline')).toBeInTheDocument();
    expect(screen.getByText(/Iterations: 3/)).toBeInTheDocument();
    expect(screen.getByText(/\$15\.50/)).toBeInTheDocument();
  });

  it('renders inner steps list when available', () => {
    vi.mocked(useSpec).mockReturnValue({
      data: mockSpec,
      isLoading: false,
    } as unknown as ReturnType<typeof useSpec>);
    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);
    expect(screen.getByTestId('spec-detail-steps')).toBeInTheDocument();
    expect(screen.getByText('Step A')).toBeInTheDocument();
    expect(screen.getByText('Step B')).toBeInTheDocument();
  });

  it('shows empty message when inner_steps is empty', () => {
    vi.mocked(useSpec).mockReturnValue({
      data: { ...mockSpec, inner_steps: [] },
      isLoading: false,
    } as unknown as ReturnType<typeof useSpec>);
    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);
    expect(screen.getByText('No steps recorded yet')).toBeInTheDocument();
  });

  it('renders Figma references section when spec has figma entries', () => {
    vi.mocked(useSpec).mockReturnValue({
      data: {
        ...mockSpec,
        figma: [
          { name: 'Design overview', url: 'https://figma.com/design/abc123' },
        ],
      },
      isLoading: false,
    } as unknown as ReturnType<typeof useSpec>);
    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);
    expect(screen.getByTestId('spec-detail-figma')).toBeInTheDocument();
    expect(screen.getByText('Figma')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'Design overview' });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', 'https://figma.com/design/abc123');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('does not render Figma section when spec has no figma entries', () => {
    vi.mocked(useSpec).mockReturnValue({
      data: { ...mockSpec, figma: null },
      isLoading: false,
    } as unknown as ReturnType<typeof useSpec>);
    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);
    expect(screen.queryByTestId('spec-detail-figma')).not.toBeInTheDocument();
  });

  it('calls onClose when panel close button is clicked', async () => {
    const user = userEvent.setup();
    vi.mocked(useSpec).mockReturnValue({
      data: mockSpec,
      isLoading: false,
    } as unknown as ReturnType<typeof useSpec>);
    const onClose = vi.fn();
    render(<SpecDetailPanel specId="spec-123" onClose={onClose} />);
    await user.click(screen.getByRole('button', { name: 'Close panel' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('renders PipelineBreakdown when isGitHubConnected=true', () => {
    vi.mocked(useSpec).mockReturnValue({
      data: mockSpec,
      isLoading: false,
    } as unknown as ReturnType<typeof useSpec>);
    render(
      <SpecDetailPanel
        specId="spec-123"
        onClose={vi.fn()}
        isGitHubConnected={true}
        repositoryFullName="org/repo"
      />
    );
    expect(screen.getByTestId('pipeline-breakdown')).toBeInTheDocument();
    expect(
      screen.queryByTestId('spec-detail-pipeline')
    ).not.toBeInTheDocument();
    expect(screen.queryByTestId('spec-detail-steps')).not.toBeInTheDocument();
  });

  it('renders original pipeline sections when isGitHubConnected=false', () => {
    vi.mocked(useSpec).mockReturnValue({
      data: mockSpec,
      isLoading: false,
    } as unknown as ReturnType<typeof useSpec>);
    render(
      <SpecDetailPanel
        specId="spec-123"
        onClose={vi.fn()}
        isGitHubConnected={false}
      />
    );
    expect(screen.getByTestId('spec-detail-pipeline')).toBeInTheDocument();
    expect(screen.getByTestId('spec-detail-steps')).toBeInTheDocument();
    expect(screen.queryByTestId('pipeline-breakdown')).not.toBeInTheDocument();
  });

  it('PipelineBreakdown receives correct specId and repositoryFullName', () => {
    vi.mocked(useSpec).mockReturnValue({
      data: mockSpec,
      isLoading: false,
    } as unknown as ReturnType<typeof useSpec>);
    render(
      <SpecDetailPanel
        specId="SP-42"
        onClose={vi.fn()}
        isGitHubConnected={true}
        repositoryFullName="org/repo"
      />
    );
    const breakdown = screen.getByTestId('pipeline-breakdown');
    expect(breakdown).toHaveAttribute('data-spec-id', 'SP-42');
    expect(breakdown).toHaveAttribute('data-repo', 'org/repo');
  });

  it('Spec Content section renders independently of pipeline section', () => {
    vi.mocked(useSpec).mockReturnValue({
      data: mockSpec,
      isLoading: false,
    } as unknown as ReturnType<typeof useSpec>);
    render(
      <SpecDetailPanel
        specId="spec-123"
        onClose={vi.fn()}
        isGitHubConnected={true}
        repositoryFullName="org/repo"
      />
    );
    expect(screen.getByTestId('spec-detail-content')).toBeInTheDocument();
  });
});
