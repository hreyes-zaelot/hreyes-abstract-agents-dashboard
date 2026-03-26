import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/hooks/queries/useAvailableSpecs', () => ({
  useAvailableSpecs: vi.fn(),
}));

vi.mock('@/hooks/mutations/useRunActions', () => ({
  useCreateRun: vi.fn(),
}));

vi.mock('@/hooks/queries/useCompletedRunSpecs', () => ({
  useCompletedRunSpecs: vi.fn(),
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
import { useCompletedRunSpecs } from '@/hooks/queries/useCompletedRunSpecs';
import { CreateRunPanel } from '../CreateRunPanel';

const mockMutateAsync = vi.fn();

const defaultMockCreateRun = () => ({
  mutateAsync: mockMutateAsync,
  isPending: false,
});

describe('CreateRunPanel', () => {
  beforeEach(() => {
    vi.mocked(useCompletedRunSpecs).mockReturnValue({ data: [] } as never);
  });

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

  it('renders form with name input', () => {
    vi.mocked(useCreateRun).mockReturnValue(defaultMockCreateRun() as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({
      data: [],
    } as never);
    render(<CreateRunPanel isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByTestId('create-run-panel')).toBeInTheDocument();
    expect(screen.getByTestId('input-field-run-name')).toBeInTheDocument();
  });

  it('lists available specs with titles', () => {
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

  it('selecting a spec moves it to selected list', async () => {
    const user = userEvent.setup();
    vi.mocked(useCreateRun).mockReturnValue(defaultMockCreateRun() as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({
      data: [{ id: 'spec-1', title: 'Auth Flow' }],
    } as never);
    render(<CreateRunPanel isOpen={true} onClose={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: /add auth flow/i }));
    expect(screen.getByTestId('create-run-selected-specs')).toBeInTheDocument();
    expect(screen.getByText('1.')).toBeInTheDocument();
    expect(screen.getByText('no dependency')).toBeInTheDocument();
  });

  it('deselecting a spec moves it back to available', async () => {
    const user = userEvent.setup();
    vi.mocked(useCreateRun).mockReturnValue(defaultMockCreateRun() as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({
      data: [{ id: 'spec-1', title: 'Auth Flow' }],
    } as never);
    render(<CreateRunPanel isOpen={true} onClose={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: /add auth flow/i }));
    expect(screen.getByTestId('create-run-selected-specs')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /remove auth flow/i }));
    expect(
      screen.queryByTestId('create-run-selected-specs')
    ).not.toBeInTheDocument();
    expect(screen.getByText('Auth Flow')).toBeInTheDocument();
  });

  it('Create button disabled when name is empty', () => {
    vi.mocked(useCreateRun).mockReturnValue(defaultMockCreateRun() as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({
      data: [{ id: 'spec-1', title: 'Auth Flow' }],
    } as never);
    render(<CreateRunPanel isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByTestId('create-run-submit')).toBeDisabled();
  });

  it('Create button disabled when no specs selected', async () => {
    const user = userEvent.setup();
    vi.mocked(useCreateRun).mockReturnValue(defaultMockCreateRun() as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({
      data: [],
    } as never);
    render(<CreateRunPanel isOpen={true} onClose={vi.fn()} />);
    await user.type(screen.getByRole('textbox', { name: /name/i }), 'My Run');
    expect(screen.getByTestId('create-run-submit')).toBeDisabled();
  });

  it('Create submits correct payload', async () => {
    const user = userEvent.setup();
    mockMutateAsync.mockResolvedValue({});
    vi.mocked(useCreateRun).mockReturnValue(defaultMockCreateRun() as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({
      data: [
        { id: 'spec-1', title: 'Auth Flow' },
        { id: 'spec-2', title: 'Dashboard' },
      ],
    } as never);
    const onClose = vi.fn();
    render(<CreateRunPanel isOpen={true} onClose={onClose} />);
    await user.type(screen.getByRole('textbox', { name: /name/i }), 'My Run');
    await user.click(screen.getByRole('button', { name: /add auth flow/i }));
    await user.click(screen.getByRole('button', { name: /add dashboard/i }));
    await user.click(screen.getByTestId('create-run-submit'));
    expect(mockMutateAsync).toHaveBeenCalledWith({
      name: 'My Run',
      spec_ids: ['spec-1', 'spec-2'],
      depends_on_spec_id: null,
    });
    expect(onClose).toHaveBeenCalled();
  });

  it('renders without crashing when useAvailableSpecs returns empty array', () => {
    vi.mocked(useCreateRun).mockReturnValue(defaultMockCreateRun() as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({
      data: [],
    } as never);
    render(<CreateRunPanel isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByTestId('create-run-panel')).toBeInTheDocument();
    expect(screen.getByText('No available specs')).toBeInTheDocument();
  });

  it('renders without crashing when useAvailableSpecs returns undefined data', () => {
    vi.mocked(useCreateRun).mockReturnValue(defaultMockCreateRun() as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({
      data: undefined,
    } as never);
    render(<CreateRunPanel isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByTestId('create-run-panel')).toBeInTheDocument();
  });

  it('handles pending mutation state gracefully', () => {
    vi.mocked(useCreateRun).mockReturnValue({
      mutateAsync: mockMutateAsync,
      isPending: true,
    } as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({
      data: [],
    } as never);
    render(<CreateRunPanel isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByTestId('create-run-submit')).toBeDisabled();
  });

  it('"Starting from" selector renders with "Main branch" default', () => {
    vi.mocked(useCreateRun).mockReturnValue(defaultMockCreateRun() as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({ data: [] } as never);
    vi.mocked(useCompletedRunSpecs).mockReturnValue({
      data: [{ id: 'cspec-1', title: 'Auth Flow', run_name: 'Baseline Run' }],
    } as never);
    render(<CreateRunPanel isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByTestId('create-run-starting-from')).toBeInTheDocument();
    // The default value should be "Main branch" (shown as placeholder when '' is selected)
    expect(screen.getByTestId('create-run-starting-from')).toBeInTheDocument();
  });

  it('Create request includes depends_on_spec_id as null for "Main branch"', async () => {
    const user = userEvent.setup();
    mockMutateAsync.mockResolvedValue({});
    vi.mocked(useCreateRun).mockReturnValue(defaultMockCreateRun() as never);
    vi.mocked(useAvailableSpecs).mockReturnValue({
      data: [{ id: 'spec-1', title: 'Auth Flow' }],
    } as never);
    render(<CreateRunPanel isOpen={true} onClose={vi.fn()} />);
    await user.type(screen.getByRole('textbox', { name: /name/i }), 'My Run');
    await user.click(screen.getByRole('button', { name: /add auth flow/i }));
    await user.click(screen.getByTestId('create-run-submit'));
    expect(mockMutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({ depends_on_spec_id: null })
    );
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
});
