import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Spec } from '@/api/specs';
import { SpecDetailPanel } from '../SpecDetailPanel';

vi.mock('@/hooks/queries/useSpec', () => ({
  useSpec: vi.fn(),
}));

vi.mock('@/components/molecules/MarkdownRenderer', () => ({
  MarkdownRenderer: ({ content }: { content: string }) => (
    <div data-testid="markdown-renderer" data-content={content} />
  ),
}));

vi.mock('@/components/organisms/BranchCommitsSection', () => ({
  BranchCommitsSection: ({
    specId,
    parentBranch,
  }: {
    specId: string;
    parentBranch?: string;
  }) => (
    <div
      data-testid="branch-commits-section"
      data-spec-id={specId}
      data-parent-branch={parentBranch}
    />
  ),
}));

import { useSpec } from '@/hooks/queries/useSpec';

const mockSpec: Spec = {
  id: 'spec-123',
  title: 'My Spec',
  pipeline_status: null,
  iteration_count: 0,
  inner_steps_count: 0,
  cost: 0,
  created_at: '2026-03-20T10:00:00Z',
  owner_id: 'owner-001',
  branch_name: 'feature/sp-123',
  content: 'Spec body text',
  figma: null,
  sort: null,
  depends_on: null,
  space_id: null,
  run_id: null,
};

describe('SpecDetailPanel', () => {
  it('renders Spec Detail section with title, content, branch, depends_on, and figma', () => {
    vi.mocked(useSpec).mockReturnValue({
      data: {
        ...mockSpec,
        depends_on: 'sp-100',
        figma: [{ name: 'Design', url: 'https://figma.com/abc' }],
      },
      isLoading: false,
    } as unknown as ReturnType<typeof useSpec>);

    render(
      <SpecDetailPanel
        specId="spec-123"
        onClose={vi.fn()}
        repositoryFullName="org/repo"
      />
    );

    const content = screen.getByTestId('spec-detail-content');
    expect(content).toBeInTheDocument();
    expect(screen.getByText('Spec Detail')).toBeInTheDocument();
    expect(screen.getByText('My Spec')).toBeInTheDocument();
    expect(screen.getByTestId('markdown-renderer')).toBeInTheDocument();
    expect(screen.getByText('feature/sp-123')).toBeInTheDocument();
    expect(screen.getByText('sp-100')).toBeInTheDocument();
    expect(screen.getByText('Design')).toBeInTheDocument();
  });

  it('spec content is rendered via MarkdownRenderer not Body', () => {
    vi.mocked(useSpec).mockReturnValue({
      data: { ...mockSpec, content: '# Hello\n\nSome **bold** text' },
      isLoading: false,
    } as unknown as ReturnType<typeof useSpec>);

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    const renderer = screen.getByTestId('markdown-renderer');
    expect(renderer).toBeInTheDocument();
    expect(renderer).toHaveAttribute(
      'data-content',
      '# Hello\n\nSome **bold** text'
    );
  });

  it('branch renders as clickable link when non-null', () => {
    vi.mocked(useSpec).mockReturnValue({
      data: { ...mockSpec, branch_name: 'feature/sp-123' },
      isLoading: false,
    } as unknown as ReturnType<typeof useSpec>);

    render(
      <SpecDetailPanel
        specId="spec-123"
        onClose={vi.fn()}
        repositoryFullName="org/repo"
      />
    );

    const link = screen.getByText('feature/sp-123');
    expect(link.closest('a')).toHaveAttribute(
      'href',
      'https://github.com/org/repo/tree/feature/sp-123'
    );
  });

  it('branch renders em-dash when null', () => {
    vi.mocked(useSpec).mockReturnValue({
      data: { ...mockSpec, branch_name: null },
      isLoading: false,
    } as unknown as ReturnType<typeof useSpec>);

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    // Em-dash character
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('renders BranchCommitsSection when branch_name exists', () => {
    vi.mocked(useSpec).mockReturnValue({
      data: { ...mockSpec, branch_name: 'feature/sp-123' },
      isLoading: false,
    } as unknown as ReturnType<typeof useSpec>);

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    const section = screen.getByTestId('branch-commits-section');
    expect(section).toBeInTheDocument();
    expect(section).toHaveAttribute('data-spec-id', 'spec-123');
  });

  it('renders empty state when branch_name is null', () => {
    vi.mocked(useSpec).mockReturnValue({
      data: { ...mockSpec, branch_name: null },
      isLoading: false,
    } as unknown as ReturnType<typeof useSpec>);

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    expect(
      screen.queryByTestId('branch-commits-section')
    ).not.toBeInTheDocument();
    expect(
      screen.getByText('No branch is associated with this spec.')
    ).toBeInTheDocument();
  });

  it('does not render depends_on row when null', () => {
    vi.mocked(useSpec).mockReturnValue({
      data: { ...mockSpec, depends_on: null },
      isLoading: false,
    } as unknown as ReturnType<typeof useSpec>);

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    expect(screen.queryByText('Depends On')).not.toBeInTheDocument();
  });

  it('passes parentBranch=main to BranchCommitsSection when branch has no _from_ suffix', () => {
    vi.mocked(useSpec).mockReturnValue({
      data: {
        ...mockSpec,
        branch_name: 'spec/sp-15-auth-flow_sp-15-auth-flow',
      },
      isLoading: false,
    } as unknown as ReturnType<typeof useSpec>);

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    const section = screen.getByTestId('branch-commits-section');
    expect(section).toHaveAttribute('data-parent-branch', 'main');
  });

  it('renders Figma references as external links', () => {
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

    const figmaSection = screen.getByTestId('spec-detail-figma');
    expect(figmaSection).toBeInTheDocument();
    expect(screen.getByText('Figma')).toBeInTheDocument();

    const link = screen.getByRole('link', { name: 'Design overview' });
    expect(link).toHaveAttribute('href', 'https://figma.com/design/abc123');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('does not crash when spec data is null or pending', () => {
    vi.mocked(useSpec).mockReturnValue({
      data: undefined,
      isLoading: true,
    } as unknown as ReturnType<typeof useSpec>);

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    expect(screen.getByTestId('spec-detail-loading')).toBeInTheDocument();
  });

  it('handles spec with null branch_name without crashing', () => {
    vi.mocked(useSpec).mockReturnValue({
      data: { ...mockSpec, branch_name: null },
      isLoading: false,
    } as unknown as ReturnType<typeof useSpec>);

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    expect(screen.getByText('\u2014')).toBeInTheDocument();
    expect(
      screen.getByText('No branch is associated with this spec.')
    ).toBeInTheDocument();
  });

  it('handles spec with null pipeline_status using fallback', () => {
    vi.mocked(useSpec).mockReturnValue({
      data: { ...mockSpec, pipeline_status: null },
      isLoading: false,
    } as unknown as ReturnType<typeof useSpec>);

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    expect(screen.getByText('Backlog')).toBeInTheDocument();
  });

  it('derives parent branch from _from_ suffix in branch_name', () => {
    vi.mocked(useSpec).mockReturnValue({
      data: {
        ...mockSpec,
        branch_name:
          'spec/sp-02-dashboard_sp-02-dashboard_from_sp-01-auth-flow',
        depends_on: 'sp-01',
      },
      isLoading: false,
    } as unknown as ReturnType<typeof useSpec>);

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    const section = screen.getByTestId('branch-commits-section');
    expect(section).toHaveAttribute('data-parent-branch', 'main');
  });

  it('does not pass parentBranch when branch_name is null', () => {
    vi.mocked(useSpec).mockReturnValue({
      data: { ...mockSpec, branch_name: null },
      isLoading: false,
    } as unknown as ReturnType<typeof useSpec>);

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    expect(
      screen.queryByTestId('branch-commits-section')
    ).not.toBeInTheDocument();
  });
});
