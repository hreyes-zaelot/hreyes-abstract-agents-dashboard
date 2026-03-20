import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CreateSpecPanel } from '../CreateSpecPanel';

vi.mock('@/hooks/mutations/useCreateSpec', () => ({
  useCreateSpec: vi.fn(),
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
      <CreateSpecPanel isOpen={false} onClose={vi.fn()} />
    );
    expect(
      container.querySelector('[data-testid="create-spec-panel"]')
    ).toBeNull();
  });

  it('renders form fields when open', () => {
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultMockHook() as unknown as ReturnType<typeof useCreateSpec>
    );
    render(<CreateSpecPanel isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByTestId('input-field-title')).toBeInTheDocument();
    expect(screen.getByTestId('create-spec-content')).toBeInTheDocument();
  });

  it('calls onClose when Cancel is clicked', async () => {
    const user = userEvent.setup();
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultMockHook() as unknown as ReturnType<typeof useCreateSpec>
    );
    const onClose = vi.fn();
    render(<CreateSpecPanel isOpen={true} onClose={onClose} />);
    await user.click(screen.getByTestId('create-spec-cancel'));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('calls onClose when panel close button (X) is clicked', async () => {
    const user = userEvent.setup();
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultMockHook() as unknown as ReturnType<typeof useCreateSpec>
    );
    const onClose = vi.fn();
    render(<CreateSpecPanel isOpen={true} onClose={onClose} />);
    await user.click(screen.getByRole('button', { name: 'Close panel' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('submits form with title and content when Create is clicked', async () => {
    const user = userEvent.setup();
    const mutate = vi.fn();
    vi.mocked(useCreateSpec).mockReturnValue({
      ...defaultMockHook(),
      mutate,
    } as unknown as unknown as ReturnType<typeof useCreateSpec>);

    render(<CreateSpecPanel isOpen={true} onClose={vi.fn()} />);
    await user.type(
      screen.getByRole('textbox', { name: /title/i }),
      'Auth Flow'
    );
    await user.type(screen.getByTestId('create-spec-content'), 'As a user...');
    await user.click(screen.getByTestId('create-spec-submit'));

    expect(mutate).toHaveBeenCalledWith(
      { title: 'Auth Flow', content: 'As a user...' },
      expect.any(Object)
    );
  });

  it('disables Create button while mutation is pending', () => {
    vi.mocked(useCreateSpec).mockReturnValue({
      ...defaultMockHook(),
      isPending: true,
    } as unknown as unknown as ReturnType<typeof useCreateSpec>);

    render(<CreateSpecPanel isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByTestId('create-spec-submit')).toBeDisabled();
  });

  it('disables Create button when title is empty', () => {
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultMockHook() as unknown as ReturnType<typeof useCreateSpec>
    );
    render(<CreateSpecPanel isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByTestId('create-spec-submit')).toBeDisabled();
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
    } as unknown as unknown as ReturnType<typeof useCreateSpec>);

    render(<CreateSpecPanel isOpen={true} onClose={onClose} />);
    await user.type(screen.getByRole('textbox', { name: /title/i }), 'Test');
    await user.type(screen.getByTestId('create-spec-content'), 'Content');
    await user.click(screen.getByTestId('create-spec-submit'));

    successCallback?.();
    expect(onClose).toHaveBeenCalledOnce();
  });
});
