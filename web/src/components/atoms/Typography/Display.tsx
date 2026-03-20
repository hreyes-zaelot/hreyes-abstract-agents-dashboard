'use client';

import type { ElementType, ReactNode } from 'react';

export interface DisplayProps {
  children: ReactNode;
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
  as?: ElementType;
  className?: string;
}

const weightClasses = {
  regular: 'font-normal',
  medium: 'font-medium',
  semibold: 'font-semibold',
  bold: 'font-bold',
} as const;

export const Display = ({
  children,
  weight = 'bold',
  as: Tag = 'h1',
  className,
}: DisplayProps) => (
  <Tag
    className={`text-display leading-tight ${weightClasses[weight]}${className ? ` ${className}` : ''}`}
  >
    {children}
  </Tag>
);
