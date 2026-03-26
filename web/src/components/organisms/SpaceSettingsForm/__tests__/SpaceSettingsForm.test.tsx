import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/hooks/mutations/useSpaceActions', () => ({
  useUpdateSpace: vi.fn(),
}));

import { useUpdateSpace } from '@/hooks/mutations/useSpaceActions';
import { SpaceSettingsForm } from '../SpaceSettingsForm';

const makeSpace = (overrides = {}) => ({
  id: 'space-1',
  name: 'Acme',
  solution_directory: '/home/app',
  pipeline_entry_point: '/home/agents',
  environment_activation_command: 'source venv/bin/activate',
  selected_repository: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  ...overrides,
});

const mockMutate = vi.fn();

const setupMutation = (overrides: { isPending?: boolean } = {}) => {
  vi.mocked(useUpdateSpace).mockReturnValue({
    mutate: mockMutate,
    isPending: overrides.isPending ?? false,
  } as unknown as ReturnType<typeof useUpdateSpace>);
};

describe('SpaceSettingsForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupMutation();
  });

  it('renders all four fields with initial values from space prop', () => {
    const space = makeSpace();
    render(<SpaceSettingsForm space={space} />);
    expect(screen.getByRole('textbox', { name: /space name/i })).toHaveValue(
      'Acme'
    );
    expect(
      screen.getByRole('textbox', { name: /solution directory/i })
    ).toHaveValue('/home/app');
    expect(
      screen.getByRole('textbox', { name: /pipeline entry point/i })
    ).toHaveValue('/home/agents');
    expect(
      screen.getByRole('textbox', { name: /environment activation command/i })
    ).toHaveValue('source venv/bin/activate');
  });

  it('renders help text below each field (except Space Name)', () => {
    render(<SpaceSettingsForm space={makeSpace()} />);
    expect(
      screen.getByText(/filesystem path to the target project/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/absolute path to the architect main\.py/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/shell command to activate the python environment/i)
    ).toBeInTheDocument();
  });

  it('updates field value on change', async () => {
    const user = userEvent.setup();
    render(<SpaceSettingsForm space={makeSpace()} />);
    const input = screen.getByRole('textbox', { name: /solution directory/i });
    await user.clear(input);
    await user.type(input, '/new/path');
    expect(input).toHaveValue('/new/path');
  });

  it('calls updateSpace mutation on Save click', async () => {
    const user = userEvent.setup();
    const space = makeSpace();
    render(<SpaceSettingsForm space={space} />);
    const input = screen.getByRole('textbox', { name: /solution directory/i });
    await user.clear(input);
    await user.type(input, '/new/path');
    await user.click(screen.getByTestId('space-settings-save'));
    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        id: space.id,
        body: expect.objectContaining({
          solution_directory: '/new/path',
        }),
      }),
      expect.any(Object)
    );
  });

  it('Save button is disabled while mutation is pending', () => {
    setupMutation({ isPending: true });
    render(<SpaceSettingsForm space={makeSpace()} />);
    expect(screen.getByTestId('space-settings-save')).toBeDisabled();
  });

  it('shows success indicator after successful save', async () => {
    const user = userEvent.setup();
    // Mock mutate to call onSuccess immediately
    mockMutate.mockImplementation(
      (_vars: unknown, options: { onSuccess?: () => void }) => {
        options?.onSuccess?.();
      }
    );
    render(<SpaceSettingsForm space={makeSpace()} />);
    await user.click(screen.getByTestId('space-settings-save'));
    await waitFor(() =>
      expect(screen.getByText('Settings saved')).toBeInTheDocument()
    );
  });

  it('renders with empty defaults when space prop is null', () => {
    render(<SpaceSettingsForm space={null} />);
    expect(screen.getByTestId('space-settings-form')).toBeInTheDocument();
    // All inputs default to empty string when space is null
    expect(
      screen.getByRole('textbox', { name: /environment activation command/i })
    ).toHaveValue('');
  });

  it('renders with empty defaults when space prop is undefined', () => {
    render(<SpaceSettingsForm space={undefined as unknown as null} />);
    expect(screen.getByTestId('space-settings-form')).toBeInTheDocument();
    // Space name defaults to empty string
    expect(screen.getByRole('textbox', { name: /space name/i })).toHaveValue(
      ''
    );
  });

  it('form fields have consistent vertical spacing', () => {
    render(<SpaceSettingsForm space={makeSpace()} />);
    const form = screen.getByTestId('space-settings-form');
    expect(form).toHaveClass('gap-6');
  });

  it('form fields populate with saved space values on mount', () => {
    const space = makeSpace({
      name: 'Production',
      solution_directory: '/opt/prod',
      pipeline_entry_point: '/opt/agents',
      environment_activation_command: 'conda activate prod',
    });
    render(<SpaceSettingsForm space={space} />);
    expect(screen.getByRole('textbox', { name: /space name/i })).toHaveValue(
      'Production'
    );
    expect(
      screen.getByRole('textbox', { name: /solution directory/i })
    ).toHaveValue('/opt/prod');
    expect(
      screen.getByRole('textbox', { name: /pipeline entry point/i })
    ).toHaveValue('/opt/agents');
    expect(
      screen.getByRole('textbox', { name: /environment activation command/i })
    ).toHaveValue('conda activate prod');
  });

  it('fields do NOT show hardcoded defaults when DB values exist', () => {
    const space = makeSpace({
      solution_directory: '/custom/path',
      pipeline_entry_point: '/custom/entry',
      environment_activation_command: 'nix develop',
    });
    render(<SpaceSettingsForm space={space} />);
    expect(
      screen.getByRole('textbox', { name: /solution directory/i })
    ).toHaveValue('/custom/path');
    expect(
      screen.getByRole('textbox', { name: /pipeline entry point/i })
    ).toHaveValue('/custom/entry');
    expect(
      screen.getByRole('textbox', { name: /environment activation command/i })
    ).toHaveValue('nix develop');
  });

  it('changing active space updates form values', async () => {
    const spaceA = makeSpace({ id: 'space-a', solution_directory: '/space-a' });
    const spaceB = makeSpace({ id: 'space-b', solution_directory: '/space-b' });
    const { rerender } = render(<SpaceSettingsForm space={spaceA} />);
    expect(
      screen.getByRole('textbox', { name: /solution directory/i })
    ).toHaveValue('/space-a');
    rerender(<SpaceSettingsForm space={spaceB} />);
    expect(
      screen.getByRole('textbox', { name: /solution directory/i })
    ).toHaveValue('/space-b');
  });

  it('success indicator appears smoothly after save', async () => {
    const user = userEvent.setup();
    mockMutate.mockImplementation(
      (_vars: unknown, options: { onSuccess?: () => void }) => {
        options?.onSuccess?.();
      }
    );
    render(<SpaceSettingsForm space={makeSpace()} />);
    await user.click(screen.getByTestId('space-settings-save'));
    await waitFor(() => {
      const successText = screen.getByText('Settings saved');
      expect(successText).toBeInTheDocument();
      // transition-opacity is on the wrapper span, not the inner text node
      const wrapper = successText.closest('span[class*="transition-opacity"]');
      expect(wrapper).not.toBeNull();
    });
  });
});
