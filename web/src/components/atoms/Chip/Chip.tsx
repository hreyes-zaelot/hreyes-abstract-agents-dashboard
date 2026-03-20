'use client';

import type { ReactNode } from 'react';
import { Label } from '@/components/atoms/Typography';

export interface ChipProps {
  status:
    | 'backlog'
    | 'in-progress'
    | 'ready-for-review'
    | 'need-attention'
    | 'done';
  selected?: boolean;
  disabled?: boolean;
  onRemove?: () => void;
  children: ReactNode;
}

type Status = ChipProps['status'];

interface StatusStyle {
  container: string;
  dot: string;
  text: string;
}

const statusStyles: Record<Status, StatusStyle> = {
  backlog: {
    container: 'bg-neutral-50 border-neutral-200',
    dot: 'bg-neutral-400',
    text: 'text-neutral-500',
  },
  'in-progress': {
    container: 'bg-blue-50 border-blue-200',
    dot: 'bg-blue-500',
    text: 'text-blue-700',
  },
  'ready-for-review': {
    container: 'bg-violet-50 border-violet-200',
    dot: 'bg-violet-500',
    text: 'text-violet-700',
  },
  'need-attention': {
    container: 'bg-red-50 border-red-200',
    dot: 'bg-red-500',
    text: 'text-red-700',
  },
  done: {
    container: 'bg-green-50 border-green-200',
    dot: 'bg-green-500',
    text: 'text-green-700',
  },
};

export const Chip = ({
  status,
  selected = false,
  disabled = false,
  onRemove,
  children,
}: ChipProps) => {
  const styles = statusStyles[status];
  const borderWidth = selected ? 'border-2' : 'border';
  const disabledClasses = disabled ? ' opacity-50' : '';

  return (
    <span
      data-testid="chip"
      className={`inline-flex items-center gap-1.5 rounded-full ${borderWidth} ${styles.container} ${styles.text} py-1.5 px-2${disabledClasses}`}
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
