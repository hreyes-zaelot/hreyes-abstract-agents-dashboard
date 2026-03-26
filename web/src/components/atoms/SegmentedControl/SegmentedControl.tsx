'use client';

import { Label } from '@/components/atoms/Typography';

export interface SegmentedControlProps {
  options: Array<{ value: string; label: string }>;
  value: string;
  onChange: (value: string) => void;
}

export const SegmentedControl = ({
  options,
  value,
  onChange,
}: SegmentedControlProps) => (
  <div
    data-testid="segmented-control"
    className="inline-flex rounded-lg p-0.5"
    style={{ backgroundColor: 'var(--color-neutral-100)' }}
  >
    {options.map(option => {
      const isSelected = option.value === value;
      return (
        <button
          key={option.value}
          type="button"
          onClick={() => {
            if (!isSelected) {
              onChange(option.value);
            }
          }}
          className="rounded-md px-4 py-2 transition-colors duration-fast ease-out-quart focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
          style={{
            backgroundColor: isSelected ? '#ffffff' : 'transparent',
            color: isSelected
              ? 'var(--color-neutral-700)'
              : 'var(--color-neutral-500)',
            fontWeight: isSelected ? '500' : '400',
            boxShadow: isSelected ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
            cursor: isSelected ? 'default' : 'pointer',
            border: 'none',
            outline: 'none',
          }}
        >
          <Label as="span" weight={isSelected ? 'medium' : 'regular'}>
            {option.label}
          </Label>
        </button>
      );
    })}
  </div>
);
