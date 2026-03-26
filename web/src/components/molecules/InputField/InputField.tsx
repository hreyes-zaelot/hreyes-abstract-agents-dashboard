'use client';

import type { ChangeEvent, ReactNode } from 'react';
import { Label } from '@/components/atoms/Typography';

export interface InputFieldProps {
  label: string;
  name: string;
  type?: string;
  placeholder?: string;
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onBlur?: () => void;
  error?: string | null;
  disabled?: boolean;
  rightElement?: ReactNode;
  labelLink?: { text: string; href: string };
}

export const InputField = ({
  label,
  name,
  type = 'text',
  placeholder,
  value,
  onChange,
  onBlur,
  error = null,
  disabled = false,
  rightElement,
  labelLink,
}: InputFieldProps) => (
  <div className="flex flex-col gap-1.5" data-testid={`input-field-${name}`}>
    <div className="flex items-baseline justify-between">
      <label htmlFor={`input-${name}`} className="text-neutral-500">
        <Label as="span" weight="medium">
          {label}
        </Label>
      </label>
      {labelLink && (
        <a href={labelLink.href} className="text-neutral-400 hover:underline">
          <Label as="span" weight="medium">
            {labelLink.text}
          </Label>
        </a>
      )}
    </div>
    <div className="relative">
      <input
        id={`input-${name}`}
        name={name}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        disabled={disabled}
        className={`w-full h-11 bg-white border rounded-md text-sm text-neutral-950 px-3 py-2.5 transition-colors duration-fast ease-out-quart placeholder:text-neutral-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed hover:border-neutral-400${
          error
            ? ' border-danger-600 focus-visible:ring-danger-600'
            : ' border-neutral-200 focus:border-primary-400 focus-visible:ring-primary-400'
        }${rightElement ? ' pr-10' : ''}`}
      />
      {rightElement && (
        <div className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer">
          {rightElement}
        </div>
      )}
    </div>
    {error && (
      <span className="text-danger-600 mt-0.5">
        <Label as="span" weight="regular">
          {error}
        </Label>
      </span>
    )}
  </div>
);
