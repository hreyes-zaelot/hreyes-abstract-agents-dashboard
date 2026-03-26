'use client';

import type { ElementType, ReactNode } from 'react';

export interface BodyProps {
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

export const Body = ({
  children,
  weight = 'regular',
  as: Tag = 'p',
}: BodyProps) => (
  <Tag className={`text-sm leading-relaxed ${weightClasses[weight]}`}>
    {children}
  </Tag>
);
