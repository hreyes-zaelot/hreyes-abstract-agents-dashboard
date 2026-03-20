import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { SpecListItem } from '@/api/specs';
import SpecsPage from './page';

vi.mock('@/hooks/queries/useSpecs', () => ({
  useSpecs: vi.fn(),
}));

vi.mock('@/hooks/queries/useSpec', () => ({
  useSpec: vi.fn(),
}));

vi.mock('@/hooks/mutations/useCreateSpec', () => ({
  useCreateSpec: vi.fn(),
}));

import { useCreateSpec } from '@/hooks/mutations/useCreateSpec';
import { useSpec } from '@/hooks/queries/useSpec';
import { useSpecs } from '@/hooks/queries/useSpecs';

const mockSpec: SpecListItem = {
  id: 'spec-001',
  title: 'Auth Flow',
  pipeline_status: null,
  iteration_count: 0,
  inner_steps_count: 0,
  cost: 0,
  created_at: '2026-03-20T10:00:00Z',
  owner_id: 'owner-001',
};

const defaultUseSpecs = {
  data: { pages: [[mockSpec]] },
  fetchNextPage: vi.fn(),
  hasNextPage: false,
  isFetchingNextPage: false,
};

const defaultUseSpec = {
  data: undefined,
  isLoading: false,
};

const defaultUseCreateSpec = {
  mutate: vi.fn(),
  isPending: false,
  error: null,
  reset: vi.fn(),
};

beforeAll(() => {
  const mockObserver = {
    observe: vi.fn(),
    disconnect: vi.fn(),
    unobserve: vi.fn(),
  };
  vi.stubGlobal(
    'IntersectionObserver',
    vi.fn(() => mockObserver)
  );
});

afterAll(() => {
  vi.unstubAllGlobals();
});

describe('SpecsPage', () => {
  it('renders page title, Create button, and specs list', () => {
    vi.mocked(useSpecs).mockReturnValue(
      defaultUseSpecs as unknown as ReturnType<typeof useSpecs>
    );
    vi.mocked(useSpec).mockReturnValue(
      defaultUseSpec as unknown as ReturnType<typeof useSpec>
    );
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultUseCreateSpec as unknown as ReturnType<typeof useCreateSpec>
    );

    render(<SpecsPage />);
    expect(screen.getByText('Specs')).toBeInTheDocument();
    expect(screen.getByTestId('specs-create-button')).toBeInTheDocument();
    expect(screen.getByTestId('specs-list')).toBeInTheDocument();
  });

  it('opens CreateSpecPanel when Create button is clicked', async () => {
    const user = userEvent.setup();
    vi.mocked(useSpecs).mockReturnValue(
      defaultUseSpecs as unknown as ReturnType<typeof useSpecs>
    );
    vi.mocked(useSpec).mockReturnValue(
      defaultUseSpec as unknown as ReturnType<typeof useSpec>
    );
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultUseCreateSpec as unknown as ReturnType<typeof useCreateSpec>
    );

    render(<SpecsPage />);
    await user.click(screen.getByTestId('specs-create-button'));
    expect(screen.getByTestId('create-spec-panel')).toBeInTheDocument();
  });

  it('opens SpecDetailPanel when a spec ID is clicked', async () => {
    const user = userEvent.setup();
    vi.mocked(useSpecs).mockReturnValue(
      defaultUseSpecs as unknown as ReturnType<typeof useSpecs>
    );
    vi.mocked(useSpec).mockReturnValue(
      defaultUseSpec as unknown as ReturnType<typeof useSpec>
    );
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultUseCreateSpec as unknown as ReturnType<typeof useCreateSpec>
    );

    render(<SpecsPage />);
    await user.click(screen.getByTestId('spec-card-id'));
    // SpecDetailPanel should be rendered (spec-detail-panel is always present but SidePanel inside opens)
    expect(screen.getByTestId('spec-detail-panel')).toBeInTheDocument();
  });

  it('highlights card when card body is clicked (selection)', async () => {
    const user = userEvent.setup();
    vi.mocked(useSpecs).mockReturnValue(
      defaultUseSpecs as unknown as ReturnType<typeof useSpecs>
    );
    vi.mocked(useSpec).mockReturnValue(
      defaultUseSpec as unknown as ReturnType<typeof useSpec>
    );
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultUseCreateSpec as unknown as ReturnType<typeof useCreateSpec>
    );

    render(<SpecsPage />);
    const card = screen.getByTestId('spec-card');
    await user.click(card);
    expect(card.className).toContain('bg-primary-50');
  });

  it('closes detail panel when close is triggered', async () => {
    const user = userEvent.setup();
    vi.mocked(useSpecs).mockReturnValue(
      defaultUseSpecs as unknown as ReturnType<typeof useSpecs>
    );
    vi.mocked(useSpec).mockReturnValue(
      defaultUseSpec as unknown as ReturnType<typeof useSpec>
    );
    vi.mocked(useCreateSpec).mockReturnValue(
      defaultUseCreateSpec as unknown as ReturnType<typeof useCreateSpec>
    );

    render(<SpecsPage />);
    // Open the detail panel
    await user.click(screen.getByTestId('spec-card-id'));
    // The SidePanel should be visible
    expect(screen.getByTestId('side-panel')).toBeInTheDocument();
    // Close it
    await user.click(screen.getByRole('button', { name: 'Close panel' }));
    expect(screen.queryByTestId('side-panel')).toBeNull();
  });
});
