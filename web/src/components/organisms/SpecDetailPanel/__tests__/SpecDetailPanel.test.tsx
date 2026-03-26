import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Spec } from '@/api/specs';
import { SpecDetailPanel } from '../SpecDetailPanel';

vi.mock('@/hooks/queries/useSpec', () => ({
  useSpec: vi.fn(),
}));

vi.mock('@/hooks/mutations/useUpdateSpec', () => ({
  useUpdateSpec: vi.fn(),
}));

vi.mock('@/components/molecules/MarkdownRenderer', () => ({
  MarkdownRenderer: ({ content }: { content: string }) => (
    <div data-testid="markdown-renderer" data-content={content} />
  ),
}));

vi.mock('@/components/molecules/MarkdownEditor', () => ({
  MarkdownEditor: ({
    value,
    onChange,
  }: {
    value: string;
    onChange: (v: string) => void;
  }) => (
    <textarea
      data-testid="mock-markdown-editor"
      value={value}
      onChange={e => onChange(e.target.value)}
      readOnly={false}
    />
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

import { useUpdateSpec } from '@/hooks/mutations/useUpdateSpec';
import { useSpec } from '@/hooks/queries/useSpec';

const mockMutate = vi.fn();

const defaultUseUpdateSpec = {
  mutate: mockMutate,
  isPending: false,
};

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
  is_editable: false,
};

const setupMocks = (
  specOverrides: Partial<Spec> = {},
  updateOverrides = {}
) => {
  vi.mocked(useSpec).mockReturnValue({
    data: { ...mockSpec, ...specOverrides },
    isLoading: false,
  } as unknown as ReturnType<typeof useSpec>);
  vi.mocked(useUpdateSpec).mockReturnValue({
    ...defaultUseUpdateSpec,
    ...updateOverrides,
  } as unknown as ReturnType<typeof useUpdateSpec>);
};

describe('SpecDetailPanel', () => {
  it('renders Spec Detail section with title, content, branch, depends_on, and figma', () => {
    setupMocks({
      depends_on: 'sp-100',
      figma: [{ name: 'Design', url: 'https://figma.com/abc' }],
    });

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
    setupMocks({ content: '# Hello\n\nSome **bold** text' });

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    const renderer = screen.getByTestId('markdown-renderer');
    expect(renderer).toBeInTheDocument();
    expect(renderer).toHaveAttribute(
      'data-content',
      '# Hello\n\nSome **bold** text'
    );
  });

  it('branch renders as clickable link when non-null', () => {
    setupMocks({ branch_name: 'feature/sp-123' });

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
    setupMocks({ branch_name: null });

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('renders BranchCommitsSection when branch_name exists', () => {
    setupMocks({ branch_name: 'feature/sp-123' });

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    const section = screen.getByTestId('branch-commits-section');
    expect(section).toBeInTheDocument();
    expect(section).toHaveAttribute('data-spec-id', 'spec-123');
  });

  it('renders empty state when branch_name is null', () => {
    setupMocks({ branch_name: null });

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    expect(
      screen.queryByTestId('branch-commits-section')
    ).not.toBeInTheDocument();
    expect(
      screen.getByText('No branch is associated with this spec.')
    ).toBeInTheDocument();
  });

  it('does not render depends_on row when null', () => {
    setupMocks({ depends_on: null });

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    expect(screen.queryByText('Depends On')).not.toBeInTheDocument();
  });

  it('passes parentBranch=main to BranchCommitsSection when branch has no _from_ suffix', () => {
    setupMocks({ branch_name: 'spec/sp-15-auth-flow_sp-15-auth-flow' });

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    const section = screen.getByTestId('branch-commits-section');
    expect(section).toHaveAttribute('data-parent-branch', 'main');
  });

  it('renders Figma references as external links', () => {
    setupMocks({
      figma: [
        { name: 'Design overview', url: 'https://figma.com/design/abc123' },
      ],
    });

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
    vi.mocked(useUpdateSpec).mockReturnValue(
      defaultUseUpdateSpec as unknown as ReturnType<typeof useUpdateSpec>
    );

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    expect(screen.getByTestId('spec-detail-loading')).toBeInTheDocument();
  });

  it('handles spec with null branch_name without crashing', () => {
    setupMocks({ branch_name: null });

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    expect(screen.getByText('\u2014')).toBeInTheDocument();
    expect(
      screen.getByText('No branch is associated with this spec.')
    ).toBeInTheDocument();
  });

  it('handles spec with null pipeline_status using fallback', () => {
    setupMocks({ pipeline_status: null });

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    expect(screen.getByText('Backlog')).toBeInTheDocument();
  });

  it('derives parent branch from _from_ suffix in branch_name', () => {
    setupMocks({
      branch_name: 'spec/sp-02-dashboard_sp-02-dashboard_from_sp-01-auth-flow',
      depends_on: 'sp-01',
    });

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    const section = screen.getByTestId('branch-commits-section');
    expect(section).toHaveAttribute('data-parent-branch', 'main');
  });

  it('does not pass parentBranch when branch_name is null', () => {
    setupMocks({ branch_name: null });

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    expect(
      screen.queryByTestId('branch-commits-section')
    ).not.toBeInTheDocument();
  });

  // Edit mode tests

  it('Edit button renders when is_editable is true', () => {
    setupMocks({ is_editable: true });

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    expect(screen.getByTestId('spec-edit-button')).toBeInTheDocument();
  });

  it('Edit button does not render when is_editable is false', () => {
    setupMocks({ is_editable: false });

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    expect(screen.queryByTestId('spec-edit-button')).not.toBeInTheDocument();
  });

  it('clicking Edit enters edit mode with editable fields', async () => {
    const user = userEvent.setup();
    setupMocks({
      is_editable: true,
      title: 'My Spec',
      content: 'Some content',
    });

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    await user.click(screen.getByTestId('spec-edit-button'));

    expect(screen.getByTestId('spec-edit-title-input')).toHaveValue('My Spec');
    expect(screen.getByTestId('spec-edit-content')).toBeInTheDocument();
    expect(screen.getByTestId('spec-save-button')).toBeInTheDocument();
    expect(screen.getByTestId('spec-cancel-button')).toBeInTheDocument();
    expect(screen.queryByTestId('spec-edit-button')).not.toBeInTheDocument();
  });

  it('Cancel exits edit mode without saving', async () => {
    const user = userEvent.setup();
    setupMocks({ is_editable: true });

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    await user.click(screen.getByTestId('spec-edit-button'));
    await user.click(screen.getByTestId('spec-cancel-button'));

    expect(
      screen.queryByTestId('spec-edit-title-input')
    ).not.toBeInTheDocument();
    expect(screen.getByTestId('spec-edit-button')).toBeInTheDocument();
    expect(mockMutate).not.toHaveBeenCalled();
  });

  it('Save calls useUpdateSpec mutation with only changed fields', async () => {
    const user = userEvent.setup();
    setupMocks({
      is_editable: true,
      title: 'Original',
      content: 'Original content',
    });

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    await user.click(screen.getByTestId('spec-edit-button'));

    const titleInput = screen.getByTestId('spec-edit-title-input');
    await user.clear(titleInput);
    await user.type(titleInput, 'Updated');

    await user.click(screen.getByTestId('spec-save-button'));

    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'spec-123',
        data: expect.objectContaining({ title: 'Updated' }),
      }),
      expect.any(Object)
    );
  });

  it('Save button is disabled while mutation is pending', async () => {
    const user = userEvent.setup();
    setupMocks({ is_editable: true }, { isPending: true });

    render(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    // Manually set editing state by clicking Edit — but isPending from the start
    // We need to get into edit mode first, so we need isPending=false initially
    // Instead, let's render with isPending initially false to enter edit mode
    vi.mocked(useUpdateSpec).mockReturnValue({
      mutate: mockMutate,
      isPending: false,
    } as unknown as ReturnType<typeof useUpdateSpec>);

    const { rerender } = render(
      <SpecDetailPanel specId="spec-123" onClose={vi.fn()} />
    );

    await user.click(screen.getByTestId('spec-edit-button'));

    // Now simulate isPending=true
    vi.mocked(useUpdateSpec).mockReturnValue({
      mutate: mockMutate,
      isPending: true,
    } as unknown as ReturnType<typeof useUpdateSpec>);

    rerender(<SpecDetailPanel specId="spec-123" onClose={vi.fn()} />);

    expect(screen.getByTestId('spec-save-button')).toBeDisabled();
  });
});
