import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/hooks/queries/useAvailableSpecs', () => ({
  useAvailableSpecs: vi.fn(),
}));

vi.mock('@/hooks/mutations/useRunActions', () => ({
  useCreateRun: vi.fn(),
}));

vi.mock('@/components/molecules/SidePanel', () => ({
  SidePanel: ({
    isOpen,
    children,
    title,
  }: {
    isOpen: boolean;
    children: React.ReactNode;
    title?: string;
    onClose: () => void;
    variant?: string;
  }) =>
    isOpen ? (
      <div data-testid="side-panel">
        {title && <div>{title}</div>}
        {children}
      </div>
    ) : null,
}));

import { useCreateRun } from '@/hooks/mutations/useRunActions';
import { useAvailableSpecs } from '@/hooks/queries/useAvailableSpecs';
import { CreateRunPanel } from '../CreateRunPanel';

const mockMutateAsync = vi.fn();

const defaultMockCreateRun = () => ({
  mutateAsync: mockMutateAsync,
  isPending: false,
});

describe('CreateRunPanel', () => {
  it('renders nothing when isOpen is false', () => {
    vi.mocked(useCreateRun).mockReturnValue(defaultMockCreateRun() as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({
      data: [],
    } as never);
    const { container } = render(
      <CreateRunPanel isOpen={false} onClose={vi.fn()} />
    );
    expect(container.querySelector('[data-testid="side-panel"]')).toBeNull();
  });

  it('renders panel when isOpen is true', () => {
    vi.mocked(useCreateRun).mockReturnValue(defaultMockCreateRun() as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({
      data: [],
    } as never);
    render(<CreateRunPanel isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByTestId('create-run-panel')).toBeInTheDocument();
  });

  it('shows available specs', () => {
    vi.mocked(useCreateRun).mockReturnValue(defaultMockCreateRun() as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({
      data: [
        { id: 'spec-1', title: 'Auth Flow' },
        { id: 'spec-2', title: 'Dashboard' },
      ],
    } as never);
    render(<CreateRunPanel isOpen={true} onClose={vi.fn()} />);
    expect(
      screen.getByTestId('create-run-available-specs')
    ).toBeInTheDocument();
    expect(screen.getByText('Auth Flow')).toBeInTheDocument();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });

  it('shows "No available specs" when list is empty', () => {
    vi.mocked(useCreateRun).mockReturnValue(defaultMockCreateRun() as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({
      data: [],
    } as never);
    render(<CreateRunPanel isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByText('No available specs')).toBeInTheDocument();
  });

  it('Create button is disabled when name is empty', () => {
    vi.mocked(useCreateRun).mockReturnValue(defaultMockCreateRun() as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({
      data: [{ id: 'spec-1', title: 'Auth Flow' }],
    } as never);
    render(<CreateRunPanel isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByTestId('create-run-submit')).toBeDisabled();
  });

  it('Create button is disabled when no specs selected', async () => {
    const user = userEvent.setup();
    vi.mocked(useCreateRun).mockReturnValue(defaultMockCreateRun() as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({
      data: [],
    } as never);
    render(<CreateRunPanel isOpen={true} onClose={vi.fn()} />);
    await user.type(screen.getByRole('textbox', { name: /name/i }), 'My Run');
    expect(screen.getByTestId('create-run-submit')).toBeDisabled();
  });

  it('can add a spec and enables Create button', async () => {
    const user = userEvent.setup();
    mockMutateAsync.mockResolvedValue({});
    vi.mocked(useCreateRun).mockReturnValue(defaultMockCreateRun() as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({
      data: [{ id: 'spec-1', title: 'Auth Flow' }],
    } as never);
    render(<CreateRunPanel isOpen={true} onClose={vi.fn()} />);
    await user.type(screen.getByRole('textbox', { name: /name/i }), 'My Run');
    await user.click(screen.getByRole('button', { name: /add auth flow/i }));
    expect(screen.getByTestId('create-run-selected-specs')).toBeInTheDocument();
    expect(screen.getByTestId('create-run-submit')).not.toBeDisabled();
  });

  it('calls onClose when Cancel is clicked', async () => {
    const user = userEvent.setup();
    vi.mocked(useCreateRun).mockReturnValue(defaultMockCreateRun() as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({
      data: [],
    } as never);
    const onClose = vi.fn();
    render(<CreateRunPanel isOpen={true} onClose={onClose} />);
    await user.click(screen.getByTestId('create-run-cancel'));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('submits with name and spec ids', async () => {
    const user = userEvent.setup();
    mockMutateAsync.mockResolvedValue({});
    vi.mocked(useCreateRun).mockReturnValue(defaultMockCreateRun() as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({
      data: [{ id: 'spec-1', title: 'Auth Flow' }],
    } as never);
    const onClose = vi.fn();
    render(<CreateRunPanel isOpen={true} onClose={onClose} />);
    await user.type(screen.getByRole('textbox', { name: /name/i }), 'My Run');
    await user.click(screen.getByRole('button', { name: /add auth flow/i }));
    await user.click(screen.getByTestId('create-run-submit'));
    expect(mockMutateAsync).toHaveBeenCalledWith({
      name: 'My Run',
      spec_ids: ['spec-1'],
    });
    expect(onClose).toHaveBeenCalled();
  });
});
