'use client';

import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Body } from '@/components/atoms/Typography';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'tertiary' | 'ghost' | 'icon';
  loading?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
}

type Variant = NonNullable<ButtonProps['variant']>;

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-primary-400 text-neutral-950 py-4 px-6 hover:bg-primary-500 active:bg-primary-500',
  secondary:
    'bg-neutral-950 text-white py-4 px-6 hover:bg-neutral-700 active:bg-neutral-800',
  tertiary:
    'bg-white border border-neutral-200 text-neutral-700 py-4 px-6 hover:bg-neutral-50 active:bg-neutral-100',
  ghost:
    'bg-neutral-50 text-neutral-500 py-4 px-6 hover:bg-neutral-100 active:bg-neutral-200',
  icon: 'bg-neutral-50 text-neutral-500 p-4 hover:bg-neutral-100 active:bg-neutral-200',
};

type BodyWeight = 'regular' | 'medium' | 'semibold' | 'bold';

const variantBodyWeight: Record<Variant, BodyWeight> = {
  primary: 'bold',
  secondary: 'bold',
  tertiary: 'medium',
  ghost: 'regular',
  icon: 'regular',
};

export const Button = ({
  variant = 'primary',
  loading = false,
  fullWidth = false,
  disabled,
  children,
  ...props
}: ButtonProps) => {
  const isDisabled = disabled || loading;
  const disabledClasses = isDisabled
    ? ' opacity-50 cursor-not-allowed pointer-events-none'
    : '';
  const widthClass = fullWidth ? ' w-full' : '';

  const textContent =
    variant === 'icon' ? (
      children
    ) : (
      <Body as="span" weight={variantBodyWeight[variant]}>
        {children}
      </Body>
    );

  return (
    <button
      data-testid="button"
      disabled={isDisabled}
      aria-busy={loading ? true : undefined}
      className={`inline-flex items-center justify-center rounded-full transition-colors duration-fast ease-out-quart focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 ${variantClasses[variant]}${widthClass}${disabledClasses}`}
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
      {textContent}
    </button>
  );
};
