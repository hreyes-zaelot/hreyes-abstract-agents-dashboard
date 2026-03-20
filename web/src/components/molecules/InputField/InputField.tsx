'use client';

import type { ChangeEvent, ReactNode } from 'react';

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
  <div className="flex flex-col gap-1" data-testid={`input-field-${name}`}>
    <div className="flex items-baseline justify-between">
      <label
        htmlFor={`input-${name}`}
        className="text-caption font-medium text-neutral-500"
      >
        {label}
      </label>
      {labelLink && (
        <a
          href={labelLink.href}
          className="text-xs font-medium text-neutral-400 hover:underline"
        >
          {labelLink.text}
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
        className={`w-full h-11 bg-white border-[1.5px] rounded-md text-sm text-neutral-950 px-3 py-2.5 transition-colors duration-150 ease-linear placeholder:text-neutral-400 focus:border-primary-400 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed${error ? ' border-red-500' : ' border-neutral-200'}${rightElement ? ' pr-10' : ''}`}
      />
      {rightElement && (
        <div className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer">
          {rightElement}
        </div>
      )}
    </div>
    {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
  </div>
);
