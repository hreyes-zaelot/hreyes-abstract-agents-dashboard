'use client';

import type { ElementType, ReactNode } from 'react';

export interface H3Props {
  children: ReactNode;
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
  as?: ElementType;
  'data-testid'?: string;
}

const weightClasses = {
  regular: 'font-normal',
  medium: 'font-medium',
  semibold: 'font-semibold',
  bold: 'font-bold',
} as const;

export const H3 = ({
  children,
  weight = 'semibold',
  as: Tag = 'h3',
  'data-testid': dataTestId,
}: H3Props) => (
  <Tag
    className={`text-h3 leading-snug tracking-tight ${weightClasses[weight]}`}
    data-testid={dataTestId}
  >
    {children}
  </Tag>
);
