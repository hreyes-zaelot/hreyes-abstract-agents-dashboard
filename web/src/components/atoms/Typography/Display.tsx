'use client';

import type { ElementType, ReactNode } from 'react';

export interface DisplayProps {
  children: ReactNode;
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
  as?: ElementType;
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
}: DisplayProps) => (
  <Tag
    className={`text-display leading-tight tracking-tight ${weightClasses[weight]}`}
  >
    {children}
  </Tag>
);
