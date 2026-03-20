import type { ReactNode } from 'react';
import { Providers } from './providers';

interface LayoutProps {
  children: ReactNode;
}

export default function AppLayout({ children }: LayoutProps) {
  return (
    <Providers>
      <div className="flex flex-col min-h-screen">{children}</div>
    </Providers>
  );
}
