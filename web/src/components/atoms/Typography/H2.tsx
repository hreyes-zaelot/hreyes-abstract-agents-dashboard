'use client';

import type { ElementType, ReactNode } from 'react';

export interface H2Props {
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

export const H2 = ({
  children,
  weight = 'semibold',
  as: Tag = 'h2',
}: H2Props) => (
  <Tag
    className={`text-h2 leading-snug tracking-tight ${weightClasses[weight]}`}
  >
    {children}
  </Tag>
);
