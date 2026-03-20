import type { ReactNode } from 'react';

interface LayoutProps {
  children: ReactNode;
}

const AppLayout = ({ children }: LayoutProps) => (
  <div className="flex flex-col min-h-screen">{children}</div>
);

export default AppLayout;
