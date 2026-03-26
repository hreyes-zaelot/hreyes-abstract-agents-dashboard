'use client';

import type { ReactNode } from 'react';
import { Label } from '@/components/atoms/Typography';

export interface ChipProps {
  status:
    | 'backlog'
    | 'in-progress'
    | 'ready-for-review'
    | 'need-attention'
    | 'done'
    | 'success'
    | 'needs_work'
    | 'failure'
    | 'partial'
    | 'skip'
    | 'in_progress'
    | 'pending'
    | 'completed';
  selected?: boolean;
  disabled?: boolean;
  onRemove?: () => void;
  children: ReactNode;
}

type BaseStatus =
  | 'backlog'
  | 'in-progress'
  | 'ready-for-review'
  | 'need-attention'
  | 'done';
type StepStatus =
  | 'success'
  | 'needs_work'
  | 'failure'
  | 'partial'
  | 'skip'
  | 'in_progress'
  | 'pending'
  | 'completed';

const STEP_STATUSES = new Set<ChipProps['status']>([
  'success',
  'needs_work',
  'failure',
  'partial',
  'skip',
  'in_progress',
  'pending',
  'completed',
]);

interface BaseStatusStyle {
  container: string;
  dot: string;
  text: string;
}

const baseStatusStyles: Record<BaseStatus, BaseStatusStyle> = {
  backlog: {
    container: 'bg-neutral-50 border border-neutral-200',
    dot: 'bg-neutral-400',
    text: 'text-neutral-500',
  },
  'in-progress': {
    container: 'bg-blue-50 border border-blue-200',
    dot: 'bg-blue-500',
    text: 'text-blue-700',
  },
  'ready-for-review': {
    container: 'bg-violet-50 border border-violet-200',
    dot: 'bg-violet-500',
    text: 'text-violet-700',
  },
  'need-attention': {
    container: 'bg-red-50 border border-red-200',
    dot: 'bg-red-500',
    text: 'text-red-700',
  },
  done: {
    container: 'bg-green-50 border border-green-200',
    dot: 'bg-green-500',
    text: 'text-green-700',
  },
};

const stepStatusStyles: Record<
  StepStatus,
  { container: string; text: string }
> = {
  success: {
    container: 'bg-green-500/15',
    text: 'text-green-500',
  },
  needs_work: {
    container: 'bg-yellow-500/15',
    text: 'text-yellow-500',
  },
  failure: {
    container: 'bg-red-500/15',
    text: 'text-red-500',
  },
  partial: {
    container: 'bg-yellow-500/15',
    text: 'text-yellow-500',
  },
  skip: {
    container: 'bg-neutral-700',
    text: 'text-neutral-400',
  },
  in_progress: {
    container: 'bg-primary-400/15',
    text: 'text-primary-400',
  },
  pending: {
    container: 'bg-neutral-700',
    text: 'text-neutral-500',
  },
  completed: {
    container: 'bg-green-500/15',
    text: 'text-green-500',
  },
};

export const Chip = ({
  status,
  selected = false,
  disabled = false,
  onRemove,
  children,
}: ChipProps) => {
  const disabledClasses = disabled ? ' opacity-50 pointer-events-none' : '';
  const transitionClasses = 'transition-colors duration-fast ease-out-quart';

  if (STEP_STATUSES.has(status)) {
    const styles = stepStatusStyles[status as StepStatus];
    return (
      <span
        data-testid="chip"
        className={`inline-flex items-center rounded-full py-1 px-3 text-caption font-semibold ${transitionClasses} ${styles.container} ${styles.text}${disabledClasses}`}
      >
        {children}
      </span>
    );
  }

  const styles = baseStatusStyles[status as BaseStatus];
  const borderWidth = selected ? 'border-2' : '';

  return (
    <span
      data-testid="chip"
      className={`inline-flex items-center gap-1.5 rounded-full ${transitionClasses} ${styles.container} ${styles.text} py-1.5 px-2${selected ? ` ${borderWidth}` : ''}${disabledClasses}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${styles.dot}`}
        aria-hidden="true"
      />
      <Label>{children}</Label>
      {onRemove && (
        <button
          type="button"
          aria-label="Remove"
          disabled={disabled}
          onClick={onRemove}
          className="ml-0.5 inline-flex items-center justify-center"
        >
          <svg
            aria-hidden="true"
            className="h-3 w-3"
            viewBox="0 0 12 12"
            fill="currentColor"
          >
            <path d="M9.192 2.808a.6.6 0 0 0-.849 0L6 5.151 3.657 2.808a.6.6 0 0 0-.849.849L5.151 6 2.808 8.343a.6.6 0 0 0 .849.849L6 6.849l2.343 2.343a.6.6 0 0 0 .849-.849L6.849 6l2.343-2.343a.6.6 0 0 0 0-.849Z" />
          </svg>
        </button>
      )}
    </span>
  );
};
