'use client';

import type { ElementType, ReactNode } from 'react';

export interface H2Props {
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

export const H2 = ({
  children,
  weight = 'semibold',
  as: Tag = 'h2',
  className,
}: H2Props) => (
  <Tag
    className={`text-h2 leading-tight ${weightClasses[weight]}${className ? ` ${className}` : ''}`}
  >
    {children}
  </Tag>
);
