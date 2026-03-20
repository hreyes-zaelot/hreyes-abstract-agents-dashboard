'use client';

import type { ElementType, ReactNode } from 'react';

export interface H1Props {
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

export const H1 = ({
  children,
  weight = 'bold',
  as: Tag = 'h1',
  className,
}: H1Props) => (
  <Tag
    className={`text-h1 leading-tight ${weightClasses[weight]}${className ? ` ${className}` : ''}`}
  >
    {children}
  </Tag>
);
