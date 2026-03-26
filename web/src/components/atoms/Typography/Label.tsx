'use client';

import type { ComponentPropsWithoutRef, ElementType } from 'react';

export interface LabelProps<T extends ElementType = 'span'> {
  children: React.ReactNode;
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
  as?: T;
}

const weightClasses = {
  regular: 'font-normal',
  medium: 'font-medium',
  semibold: 'font-semibold',
  bold: 'font-bold',
} as const;

export const Label = <T extends ElementType = 'span'>({
  children,
  weight = 'semibold',
  as: Tag = 'span' as T,
  ...rest
}: LabelProps<T> &
  Omit<ComponentPropsWithoutRef<T>, keyof LabelProps<T> | 'className'>) => {
  const Component = Tag as ElementType;
  return (
    <Component
      className={`text-label leading-none tracking-wide ${weightClasses[weight]}`}
      {...rest}
    >
      {children}
    </Component>
  );
};
