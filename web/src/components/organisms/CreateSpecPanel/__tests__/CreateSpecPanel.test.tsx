import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CreateSpecPanel } from '../CreateSpecPanel';

vi.mock('@/hooks/mutations/useCreateSpec', () => ({
  useCreateSpec: vi.fn(),
}));

vi.mock('@/hooks/queries/useGitHubConnection', () => ({
  useGitHubConnection: vi.fn(),
}));

vi.mock('@/hooks/queries/useBranches', () => ({
  useBranches: vi.fn(),
}));

vi.mock('@/components/molecules/MarkdownEditor', () => ({
  MarkdownEditor: ({
    value,
    onChange,
    label,
  }: {
    value: string;
    onChange: (v: string) => void;
    label?: string;
  }) => (
    <div>
      {label && <label htmlFor="mock-markdown-editor">{label}</label>}
      <textarea
        id="mock-markdown-editor"
        data-testid="markdown-editor"
        value={value}
        onChange={e => onChange(e.target.value)}
      />
    </div>
  ),
}));

import { useCreateSpec } from '@/hooks/mutations/useCreateSpec';
import { useBranches } from '@/hooks/queries/useBranches';
import { useGitHubConnection } from '@/hooks/queries/useGitHubConnection';

const mockMutate = vi.fn();

const defaultMockHook = () => ({
  mutate: mockMutate,
  isPending: false,
  error: null,
  reset: vi.fn(),
});

const mockGitHubDisconnected = () => {
  vi.mocked(useGitHubConnection).mockReturnValue({
    data: { connected: false, username: null, selected_repository: null },
    isLoading: false,
    isError: false,
  } as unknown as ReturnType<typeof useGitHubConnection>);
  vi.mocked(useBranches).mockReturnValue({
    data: undefined,
    isLoading: false,
  } as unknown as ReturnType<typeof useBranches>);
};

const mockGitHubConnected = (branches: string[] = []) => {
  vi.mocked(useGitHubConnection).mockReturnValue({
    data: {
      connected: true,
      username: 'octocat',
      selected_repository: 'org/repo',
    },
    isLoading: false,
    isError: false,
  } as unknown as ReturnType<typeof useGitHubConnection>);
  vi.mocked(useBranches).mockReturnValue({
    data: branches,
    isLoading: false,
  } as unknown as ReturnType<typeof useBranches>);
};

describe('CreateSpecPanel', () => {
  it('renders nothing when isOpen is false', () => {
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultMockHook() as unknown as ReturnType<typeof useCreateSpec>
    );
    mockGitHubDisconnected();
    const { container } = render(
      <CreateSpecPanel
        isOpen={false}
        onClose={vi.fn()}
        spaceName="Test Space"
      />
    );
    expect(
      container.querySelector('[data-testid="create-spec-panel"]')
    ).toBeNull();
  });

  it('renders form fields (Title, MarkdownEditor) when open', () => {
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultMockHook() as unknown as ReturnType<typeof useCreateSpec>
    );
    mockGitHubDisconnected();
    render(
      <CreateSpecPanel isOpen={true} onClose={vi.fn()} spaceName="Test Space" />
    );
    expect(screen.getByTestId('input-field-title')).toBeInTheDocument();
    expect(screen.getByTestId('markdown-editor')).toBeInTheDocument();
  });

  it('renders the Space Context row with the provided space name', () => {
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultMockHook() as unknown as ReturnType<typeof useCreateSpec>
    );
    mockGitHubDisconnected();
    render(
      <CreateSpecPanel isOpen={true} onClose={vi.fn()} spaceName="My Project" />
    );
    const spaceRow = screen.getByTestId('create-spec-space-name');
    expect(spaceRow).toBeInTheDocument();
    expect(spaceRow).toHaveTextContent('Space');
    expect(spaceRow).toHaveTextContent('My Project');
  });

  it('renders branch section when GitHub is connected', () => {
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultMockHook() as unknown as ReturnType<typeof useCreateSpec>
    );
    mockGitHubConnected(['main', 'develop']);
    render(
      <CreateSpecPanel isOpen={true} onClose={vi.fn()} spaceName="Test Space" />
    );
    expect(
      screen.getByTestId('create-spec-branch-section')
    ).toBeInTheDocument();
    expect(screen.getByTestId('segmented-control')).toBeInTheDocument();
  });

  it('branch section not visible when GitHub is not connected', () => {
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultMockHook() as unknown as ReturnType<typeof useCreateSpec>
    );
    mockGitHubDisconnected();
    render(
      <CreateSpecPanel isOpen={true} onClose={vi.fn()} spaceName="Test Space" />
    );
    expect(
      screen.queryByTestId('create-spec-branch-section')
    ).not.toBeInTheDocument();
  });

  it('segmented control toggles to new branch mode shows input', async () => {
    const user = userEvent.setup();
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultMockHook() as unknown as ReturnType<typeof useCreateSpec>
    );
    mockGitHubConnected([]);
    render(
      <CreateSpecPanel isOpen={true} onClose={vi.fn()} spaceName="Test Space" />
    );
    // Click "New branch name" segment
    const segments = screen.getAllByRole('button');
    const newBranchButton = segments.find(
      b => b.textContent === 'New branch name'
    );
    expect(newBranchButton).toBeDefined();
    if (newBranchButton) await user.click(newBranchButton);
    expect(screen.getByTestId('create-spec-branch-input')).toBeInTheDocument();
  });

  it('renders depends-on dropdown with all specs', async () => {
    const user = userEvent.setup();
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultMockHook() as unknown as ReturnType<typeof useCreateSpec>
    );
    mockGitHubDisconnected();
    const allSpecs = [
      { id: 'sp-01', title: 'Auth Flow' },
      { id: 'sp-02', title: 'Dashboard' },
    ];
    render(
      <CreateSpecPanel
        isOpen={true}
        onClose={vi.fn()}
        spaceName="Test Space"
        allSpecs={allSpecs}
      />
    );
    // Open the depends-on dropdown
    const trigger = screen.getByTestId('dropdown-trigger');
    await user.click(trigger);
    expect(screen.getByText('Auth Flow')).toBeInTheDocument();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });

  it('calls onClose when Cancel is clicked', async () => {
    const user = userEvent.setup();
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultMockHook() as unknown as ReturnType<typeof useCreateSpec>
    );
    mockGitHubDisconnected();
    const onClose = vi.fn();
    render(
      <CreateSpecPanel isOpen={true} onClose={onClose} spaceName="Test Space" />
    );
    await user.click(screen.getByTestId('create-spec-cancel'));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('submits form with title, content, null branch_name and null depends_on', async () => {
    const user = userEvent.setup();
    const mutate = vi.fn();
    vi.mocked(useCreateSpec).mockReturnValue({
      ...defaultMockHook(),
      mutate,
    } as unknown as ReturnType<typeof useCreateSpec>);
    mockGitHubDisconnected();

    render(
      <CreateSpecPanel isOpen={true} onClose={vi.fn()} spaceName="Test Space" />
    );
    await user.type(
      screen.getByRole('textbox', { name: /title/i }),
      'Auth Flow'
    );
    await user.type(screen.getByTestId('markdown-editor'), 'As a user...');
    await user.click(screen.getByTestId('create-spec-submit'));

    expect(mutate).toHaveBeenCalledWith(
      {
        title: 'Auth Flow',
        content: 'As a user...',
        branch_name: null,
        depends_on: null,
        figma: null,
      },
      expect.any(Object)
    );
  });

  it('disables Create button while mutation is pending', () => {
    vi.mocked(useCreateSpec).mockReturnValue({
      ...defaultMockHook(),
      isPending: true,
    } as unknown as ReturnType<typeof useCreateSpec>);
    mockGitHubDisconnected();

    render(
      <CreateSpecPanel isOpen={true} onClose={vi.fn()} spaceName="Test Space" />
    );
    expect(screen.getByTestId('create-spec-submit')).toBeDisabled();
  });

  it('disables Create button when title is empty', () => {
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultMockHook() as unknown as ReturnType<typeof useCreateSpec>
    );
    mockGitHubDisconnected();
    render(
      <CreateSpecPanel isOpen={true} onClose={vi.fn()} spaceName="Test Space" />
    );
    expect(screen.getByTestId('create-spec-submit')).toBeDisabled();
  });

  it('renders Figma section with Add button when open', () => {
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultMockHook() as unknown as ReturnType<typeof useCreateSpec>
    );
    mockGitHubDisconnected();
    render(
      <CreateSpecPanel isOpen={true} onClose={vi.fn()} spaceName="Test Space" />
    );
    expect(screen.getByTestId('create-spec-figma-section')).toBeInTheDocument();
    expect(screen.getByTestId('create-spec-add-figma')).toBeInTheDocument();
  });

  it('clicking Add Figma file adds an entry row with Name and Link inputs', async () => {
    const user = userEvent.setup();
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultMockHook() as unknown as ReturnType<typeof useCreateSpec>
    );
    mockGitHubDisconnected();
    render(
      <CreateSpecPanel isOpen={true} onClose={vi.fn()} spaceName="Test Space" />
    );
    await user.click(screen.getByTestId('create-spec-add-figma'));
    expect(screen.getByRole('textbox', { name: /name/i })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /link/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '×' })).toBeInTheDocument();
  });

  it('Create button disabled when a Figma entry has empty Name', async () => {
    const user = userEvent.setup();
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultMockHook() as unknown as ReturnType<typeof useCreateSpec>
    );
    mockGitHubDisconnected();
    render(
      <CreateSpecPanel isOpen={true} onClose={vi.fn()} spaceName="Test Space" />
    );
    await user.type(screen.getByRole('textbox', { name: /title/i }), 'T');
    await user.type(screen.getByTestId('markdown-editor'), 'Content');
    await user.click(screen.getByTestId('create-spec-add-figma'));
    // Fill only Link, leave Name empty
    await user.type(
      screen.getByRole('textbox', { name: /link/i }),
      'https://figma.com/...'
    );
    expect(screen.getByTestId('create-spec-submit')).toBeDisabled();
  });

  it('resets form and closes on successful creation', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    let successCallback: (() => void) | undefined;
    const mutate = vi
      .fn()
      .mockImplementation(
        (_data: unknown, options: { onSuccess?: () => void }) => {
          successCallback = options?.onSuccess;
        }
      );
    vi.mocked(useCreateSpec).mockReturnValue({
      ...defaultMockHook(),
      mutate,
    } as unknown as ReturnType<typeof useCreateSpec>);
    mockGitHubDisconnected();

    render(
      <CreateSpecPanel isOpen={true} onClose={onClose} spaceName="Test Space" />
    );
    await user.type(screen.getByRole('textbox', { name: /title/i }), 'Test');
    await user.type(screen.getByTestId('markdown-editor'), 'Content');
    await user.click(screen.getByTestId('create-spec-submit'));

    await act(async () => {
      successCallback?.();
    });

    expect(onClose).toHaveBeenCalledOnce();
  });
});
