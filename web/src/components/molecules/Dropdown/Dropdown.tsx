'use client';

import { useEffect, useRef, useState } from 'react';

export interface DropdownProps<T> {
  options: Array<{ value: T; label: string }>;
  value: T | null;
  onChange: (value: T) => void;
  placeholder?: string;
  searchable?: boolean;
  disabled?: boolean;
  label?: string;
}

export const Dropdown = <T extends string | number>({
  options,
  value,
  onChange,
  placeholder = 'Select...',
  searchable = true,
  disabled = false,
  label,
}: DropdownProps<T>) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedLabel = options.find(o => o.value === value)?.label ?? null;

  const filteredOptions = searchable
    ? options.filter(o =>
        o.label.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : options;

  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, []);

  useEffect(() => {
    if (isOpen && searchable && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isOpen, searchable]);

  const handleTriggerClick = () => {
    if (!disabled) {
      setIsOpen(prev => !prev);
      setSearchQuery('');
      setHighlightedIndex(0);
    }
  };

  const handleOptionClick = (optionValue: T) => {
    onChange(optionValue);
    setIsOpen(false);
    setSearchQuery('');
    setHighlightedIndex(0);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex(prev => (prev + 1) % filteredOptions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex(
        prev => (prev - 1 + filteredOptions.length) % filteredOptions.length
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredOptions[highlightedIndex]) {
        handleOptionClick(filteredOptions[highlightedIndex].value);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div data-testid="dropdown" ref={containerRef} className="relative">
      {label && (
        <div
          className="mb-1 text-sm font-medium"
          style={{ color: 'var(--color-neutral-700)' }}
        >
          {label}
        </div>
      )}
      <button
        type="button"
        data-testid="dropdown-trigger"
        role="combobox"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        disabled={disabled}
        onClick={handleTriggerClick}
        onKeyDown={handleKeyDown}
        className="flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-sm transition-colors"
        style={{
          height: '40px',
          borderColor: 'var(--color-neutral-200)',
          backgroundColor: disabled ? 'var(--color-neutral-100)' : '#ffffff',
          color: selectedLabel
            ? disabled
              ? 'var(--color-neutral-300)'
              : 'var(--color-neutral-700)'
            : 'var(--color-neutral-400)',
          cursor: disabled ? 'not-allowed' : 'pointer',
        }}
      >
        <span className="truncate">{selectedLabel ?? placeholder}</span>
        <svg
          className={`ml-2 h-4 w-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          viewBox="0 0 16 16"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M8 10.293 3.354 5.646a.5.5 0 0 0-.708.708l5 5a.5.5 0 0 0 .708 0l5-5a.5.5 0 0 0-.708-.708L8 10.293Z" />
        </svg>
      </button>

      {isOpen && (
        <div
          data-testid="dropdown-menu"
          role="listbox"
          className="absolute z-50 mt-1 w-full rounded-lg border bg-white shadow-card overflow-y-auto"
          style={{
            maxHeight: '240px',
            borderColor: 'var(--color-neutral-200)',
          }}
        >
          {searchable && (
            <div
              className="sticky top-0 border-b bg-white p-3"
              style={{ borderColor: 'var(--color-neutral-100)' }}
            >
              <input
                ref={searchInputRef}
                data-testid="dropdown-search"
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={e => {
                  setSearchQuery(e.target.value);
                  setHighlightedIndex(0);
                }}
                onKeyDown={handleKeyDown}
                className="w-full text-sm outline-none"
                style={{ color: 'var(--color-neutral-700)' }}
              />
            </div>
          )}
          {filteredOptions.map((option, index) => {
            const isSelected = option.value === value;
            const isHighlighted = index === highlightedIndex;
            return (
              <div
                key={String(option.value)}
                data-testid="dropdown-option"
                role="option"
                aria-selected={isSelected}
                tabIndex={0}
                onClick={() => handleOptionClick(option.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ')
                    handleOptionClick(option.value);
                }}
                className="flex cursor-pointer items-center justify-between px-3 py-2 text-sm"
                style={{
                  backgroundColor: isSelected
                    ? 'var(--color-primary-50)'
                    : isHighlighted
                      ? 'var(--color-neutral-100)'
                      : 'transparent',
                  color: 'var(--color-neutral-700)',
                }}
                onMouseEnter={() => setHighlightedIndex(index)}
              >
                <span>{option.label}</span>
                {isSelected && (
                  <svg
                    className="h-4 w-4 shrink-0"
                    viewBox="0 0 16 16"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M13.354 4.146a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 0 1 .708-.708L6 10.793l6.646-6.647a.5.5 0 0 1 .708 0Z" />
                  </svg>
                )}
              </div>
            );
          })}
          {filteredOptions.length === 0 && (
            <div
              className="px-3 py-2 text-sm"
              style={{ color: 'var(--color-neutral-400)' }}
            >
              No options found
            </div>
          )}
        </div>
      )}
    </div>
  );
};
