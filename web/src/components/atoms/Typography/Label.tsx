'use client';

import type { ElementType, ReactNode } from 'react';

export interface LabelProps {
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

export const Label = ({
  children,
  weight = 'semibold',
  as: Tag = 'span',
  className,
}: LabelProps) => (
  <Tag
    className={`text-label leading-none ${weightClasses[weight]}${className ? ` ${className}` : ''}`}
  >
    {children}
  </Tag>
);
