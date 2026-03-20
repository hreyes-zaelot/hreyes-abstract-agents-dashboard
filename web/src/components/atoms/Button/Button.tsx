'use client';

import type { ButtonHTMLAttributes, ReactNode } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'tertiary' | 'ghost' | 'icon';
  loading?: boolean;
  children: ReactNode;
}

type Variant = NonNullable<ButtonProps['variant']>;

const variantClasses: Record<Variant, string> = {
  primary: 'bg-primary-400 text-neutral-950 text-sm font-bold py-4 px-6',
  secondary: 'bg-neutral-950 text-white text-sm font-bold py-4 px-6',
  tertiary:
    'bg-white border border-neutral-200 text-neutral-700 text-sm font-medium py-4 px-6',
  ghost: 'bg-neutral-50 text-neutral-500 text-sm font-normal py-4 px-6',
  icon: 'bg-neutral-50 text-neutral-500 p-4',
};

export const Button = ({
  variant = 'primary',
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) => {
  const isDisabled = disabled || loading;
  const disabledClasses = isDisabled
    ? ' opacity-50 cursor-not-allowed pointer-events-none'
    : '';

  return (
    <button
      data-testid="button"
      disabled={isDisabled}
      aria-busy={loading ? true : undefined}
      className={`inline-flex items-center justify-center rounded-full ${variantClasses[variant]}${disabledClasses}`}
      {...props}
    >
      {loading && (
        <svg
          aria-hidden="true"
          className="mr-2 h-4 w-4 animate-spin"
          viewBox="0 0 24 24"
          fill="none"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
          />
        </svg>
      )}
      {children}
    </button>
  );
};
