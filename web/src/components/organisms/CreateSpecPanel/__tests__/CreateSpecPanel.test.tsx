import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CreateSpecPanel } from '../CreateSpecPanel';

vi.mock('@/hooks/mutations/useCreateSpec', () => ({
  useCreateSpec: vi.fn(),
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

const mockMutate = vi.fn();

const defaultMockHook = () => ({
  mutate: mockMutate,
  isPending: false,
  error: null,
  reset: vi.fn(),
});

describe('CreateSpecPanel', () => {
  it('renders nothing when isOpen is false', () => {
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultMockHook() as unknown as ReturnType<typeof useCreateSpec>
    );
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
    render(
      <CreateSpecPanel isOpen={true} onClose={vi.fn()} spaceName="My Project" />
    );
    const spaceRow = screen.getByTestId('create-spec-space-name');
    expect(spaceRow).toBeInTheDocument();
    expect(spaceRow).toHaveTextContent('Space');
    expect(spaceRow).toHaveTextContent('My Project');
  });

  it('renders MarkdownEditor instead of a plain textarea', () => {
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultMockHook() as unknown as ReturnType<typeof useCreateSpec>
    );
    render(
      <CreateSpecPanel isOpen={true} onClose={vi.fn()} spaceName="Test Space" />
    );
    expect(screen.getByTestId('markdown-editor')).toBeInTheDocument();
    expect(screen.getByTestId('create-spec-content')).toBeInTheDocument();
  });

  it('calls onClose when Cancel is clicked', async () => {
    const user = userEvent.setup();
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultMockHook() as unknown as ReturnType<typeof useCreateSpec>
    );
    const onClose = vi.fn();
    render(
      <CreateSpecPanel isOpen={true} onClose={onClose} spaceName="Test Space" />
    );
    await user.click(screen.getByTestId('create-spec-cancel'));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('calls onClose when panel close button (X) is clicked', async () => {
    const user = userEvent.setup();
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultMockHook() as unknown as ReturnType<typeof useCreateSpec>
    );
    const onClose = vi.fn();
    render(
      <CreateSpecPanel isOpen={true} onClose={onClose} spaceName="Test Space" />
    );
    await user.click(screen.getByRole('button', { name: 'Close panel' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('submits form with title and content when Create is clicked', async () => {
    const user = userEvent.setup();
    const mutate = vi.fn();
    vi.mocked(useCreateSpec).mockReturnValue({
      ...defaultMockHook(),
      mutate,
    } as unknown as ReturnType<typeof useCreateSpec>);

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
      { title: 'Auth Flow', content: 'As a user...', figma: null },
      expect.any(Object)
    );
  });

  it('disables Create button while mutation is pending', () => {
    vi.mocked(useCreateSpec).mockReturnValue({
      ...defaultMockHook(),
      isPending: true,
    } as unknown as ReturnType<typeof useCreateSpec>);

    render(
      <CreateSpecPanel isOpen={true} onClose={vi.fn()} spaceName="Test Space" />
    );
    expect(screen.getByTestId('create-spec-submit')).toBeDisabled();
  });

  it('disables Create button when title is empty', () => {
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultMockHook() as unknown as ReturnType<typeof useCreateSpec>
    );
    render(
      <CreateSpecPanel isOpen={true} onClose={vi.fn()} spaceName="Test Space" />
    );
    expect(screen.getByTestId('create-spec-submit')).toBeDisabled();
  });

  it('renders Figma section with Add button when open', () => {
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultMockHook() as unknown as ReturnType<typeof useCreateSpec>
    );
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
    render(
      <CreateSpecPanel isOpen={true} onClose={vi.fn()} spaceName="Test Space" />
    );
    await user.click(screen.getByTestId('create-spec-add-figma'));
    expect(screen.getByRole('textbox', { name: /name/i })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /link/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '×' })).toBeInTheDocument();
  });

  it('removing a Figma entry leaves only the remaining entries', async () => {
    const user = userEvent.setup();
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultMockHook() as unknown as ReturnType<typeof useCreateSpec>
    );
    render(
      <CreateSpecPanel isOpen={true} onClose={vi.fn()} spaceName="Test Space" />
    );
    // Add two entries
    await user.click(screen.getByTestId('create-spec-add-figma'));
    await user.click(screen.getByTestId('create-spec-add-figma'));

    const nameInputs = screen.getAllByRole('textbox', { name: /name/i });
    expect(nameInputs).toHaveLength(2);

    // Fill values to distinguish them
    await user.type(nameInputs[0], 'First');
    await user.type(nameInputs[1], 'Second');

    // Remove first entry
    const removeButtons = screen.getAllByRole('button', { name: '×' });
    await user.click(removeButtons[0]);

    // Only second entry remains
    expect(screen.getAllByRole('textbox', { name: /name/i })).toHaveLength(1);
    expect(screen.getByRole('textbox', { name: /name/i })).toHaveValue(
      'Second'
    );
  });

  it('disables Create button when a Figma entry has empty Name', async () => {
    const user = userEvent.setup();
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultMockHook() as unknown as ReturnType<typeof useCreateSpec>
    );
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

  it('enables Create button when all Figma entries have Name and Link filled', async () => {
    const user = userEvent.setup();
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultMockHook() as unknown as ReturnType<typeof useCreateSpec>
    );
    render(
      <CreateSpecPanel isOpen={true} onClose={vi.fn()} spaceName="Test Space" />
    );
    await user.type(screen.getByRole('textbox', { name: /title/i }), 'T');
    await user.type(screen.getByTestId('markdown-editor'), 'Content');
    await user.click(screen.getByTestId('create-spec-add-figma'));
    await user.type(screen.getByRole('textbox', { name: /name/i }), 'Design');
    await user.type(
      screen.getByRole('textbox', { name: /link/i }),
      'https://figma.com/...'
    );
    expect(screen.getByTestId('create-spec-submit')).not.toBeDisabled();
  });

  it('enables Create button with zero Figma entries', async () => {
    const user = userEvent.setup();
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultMockHook() as unknown as ReturnType<typeof useCreateSpec>
    );
    render(
      <CreateSpecPanel isOpen={true} onClose={vi.fn()} spaceName="Test Space" />
    );
    await user.type(screen.getByRole('textbox', { name: /title/i }), 'T');
    await user.type(screen.getByTestId('markdown-editor'), 'Content');
    expect(screen.getByTestId('create-spec-submit')).not.toBeDisabled();
  });

  it('submission includes figma payload when figma entries are present', async () => {
    const user = userEvent.setup();
    const mutate = vi.fn();
    vi.mocked(useCreateSpec).mockReturnValue({
      ...defaultMockHook(),
      mutate,
    } as unknown as ReturnType<typeof useCreateSpec>);

    render(
      <CreateSpecPanel isOpen={true} onClose={vi.fn()} spaceName="Test Space" />
    );
    await user.type(
      screen.getByRole('textbox', { name: /title/i }),
      'Auth Flow'
    );
    await user.type(screen.getByTestId('markdown-editor'), 'As a user...');
    await user.click(screen.getByTestId('create-spec-add-figma'));
    await user.type(screen.getByRole('textbox', { name: /name/i }), 'Design');
    await user.type(
      screen.getByRole('textbox', { name: /link/i }),
      'https://figma.com/...'
    );
    await user.click(screen.getByTestId('create-spec-submit'));

    expect(mutate).toHaveBeenCalledWith(
      {
        title: 'Auth Flow',
        content: 'As a user...',
        figma: [{ name: 'Design', url: 'https://figma.com/...' }],
      },
      expect.any(Object)
    );
  });

  it('form reset clears Figma entries on success', async () => {
    const user = userEvent.setup();
    let successCallback: (() => void) | undefined;
    const mutate = vi.fn().mockImplementation((_data, options) => {
      successCallback = options?.onSuccess;
    });
    vi.mocked(useCreateSpec).mockReturnValue({
      ...defaultMockHook(),
      mutate,
    } as unknown as ReturnType<typeof useCreateSpec>);

    render(
      <CreateSpecPanel isOpen={true} onClose={vi.fn()} spaceName="Test Space" />
    );
    await user.type(screen.getByRole('textbox', { name: /title/i }), 'Test');
    await user.type(screen.getByTestId('markdown-editor'), 'Content');
    await user.click(screen.getByTestId('create-spec-add-figma'));
    await user.type(screen.getByRole('textbox', { name: /name/i }), 'Design');
    await user.type(
      screen.getByRole('textbox', { name: /link/i }),
      'https://figma.com/...'
    );
    await user.click(screen.getByTestId('create-spec-submit'));

    await act(async () => {
      successCallback?.();
    });

    expect(screen.queryByRole('button', { name: '×' })).not.toBeInTheDocument();
  });

  it('resets form and closes on successful creation', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    let successCallback: (() => void) | undefined;
    const mutate = vi.fn().mockImplementation((_data, options) => {
      successCallback = options?.onSuccess;
    });
    vi.mocked(useCreateSpec).mockReturnValue({
      ...defaultMockHook(),
      mutate,
    } as unknown as ReturnType<typeof useCreateSpec>);

    render(
      <CreateSpecPanel isOpen={true} onClose={onClose} spaceName="Test Space" />
    );
    await user.type(screen.getByRole('textbox', { name: /title/i }), 'Test');
    await user.type(screen.getByTestId('markdown-editor'), 'Content');
    await user.click(screen.getByTestId('create-spec-submit'));

    successCallback?.();
    expect(onClose).toHaveBeenCalledOnce();
  });
});
