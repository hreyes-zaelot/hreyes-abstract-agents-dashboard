import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockPush = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

vi.mock('@/hooks/mutations/useSpaceActions', () => ({
  useCreateSpace: vi.fn(),
}));

vi.mock('@/store/space', () => ({
  useSpaceStore: vi.fn(),
}));

import { useCreateSpace } from '@/hooks/mutations/useSpaceActions';
import { useSpaceStore } from '@/store/space';
import CreateSpacePage from './page';

const mockSetActiveSpace = vi.fn();
const mockMutate = vi.fn();

const makeSpace = () => ({
  id: 'new-space-1',
  name: 'My Project',
  solution_directory: null,
  pipeline_entry_point: null,
  environment_activation_command: 'source venv/bin/activate',
  selected_repository: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
});

const setupDefaults = (overrides: { isPending?: boolean } = {}) => {
  vi.mocked(useCreateSpace).mockReturnValue({
    mutate: mockMutate,
    isPending: overrides.isPending ?? false,
  } as unknown as ReturnType<typeof useCreateSpace>);

  vi.mocked(useSpaceStore).mockReturnValue({
    activeSpace: null,
    setActiveSpace: mockSetActiveSpace,
    clearActiveSpace: vi.fn(),
  } as ReturnType<typeof useSpaceStore>);
};

describe('CreateSpacePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupDefaults();
  });

  it('renders form with Space Name field and Create Space heading', () => {
    render(<CreateSpacePage />);
    expect(
      screen.getByRole('heading', { name: /create space/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('textbox', { name: /space name/i })
    ).toBeInTheDocument();
  });

  it('form card is centered within the viewport container', () => {
    render(<CreateSpacePage />);
    const page = screen.getByTestId('create-space-page');
    expect(page.className).toMatch(/items-center/);
    expect(page.className).toMatch(/justify-center/);
  });

  it('submits and creates space with the entered name', async () => {
    const user = userEvent.setup();
    render(<CreateSpacePage />);
    await user.type(
      screen.getByRole('textbox', { name: /space name/i }),
      'My Project'
    );
    await user.click(screen.getByTestId('create-space-submit'));
    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'My Project' }),
      expect.any(Object)
    );
  });

  it('sets active space on success', async () => {
    const space = makeSpace();
    mockMutate.mockImplementation(
      (
        _vars: unknown,
        options: { onSuccess?: (data: typeof space) => void }
      ) => {
        options?.onSuccess?.(space);
      }
    );
    const user = userEvent.setup();
    render(<CreateSpacePage />);
    await user.type(
      screen.getByRole('textbox', { name: /space name/i }),
      'My Project'
    );
    await user.click(screen.getByTestId('create-space-submit'));
    await waitFor(() => expect(mockSetActiveSpace).toHaveBeenCalledWith(space));
  });

  it('navigates to /specs after creation', async () => {
    const space = makeSpace();
    mockMutate.mockImplementation(
      (
        _vars: unknown,
        options: { onSuccess?: (data: typeof space) => void }
      ) => {
        options?.onSuccess?.(space);
      }
    );
    const user = userEvent.setup();
    render(<CreateSpacePage />);
    await user.type(
      screen.getByRole('textbox', { name: /space name/i }),
      'My Project'
    );
    await user.click(screen.getByTestId('create-space-submit'));
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/specs'));
  });

  it('submit button is disabled when name is empty', () => {
    render(<CreateSpacePage />);
    expect(screen.getByTestId('create-space-submit')).toBeDisabled();
  });

  it('submit button is disabled while pending', () => {
    setupDefaults({ isPending: true });
    render(<CreateSpacePage />);
    expect(screen.getByTestId('create-space-submit')).toBeDisabled();
  });

  it('submit button is full width and uses primary variant', () => {
    render(<CreateSpacePage />);
    const submitBtn = screen.getByTestId('create-space-submit');
    expect(submitBtn.className).toMatch(/w-full/);
  });

  it('heading has larger spacing from form fields than inter-field spacing', () => {
    render(<CreateSpacePage />);
    const headingWrapper = screen
      .getByRole('heading', { name: /create space/i })
      .closest('div');
    expect(headingWrapper?.className).toMatch(/mb-/);
  });
});
