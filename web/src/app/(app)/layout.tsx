import { Suspense, type ReactNode } from 'react';
import { Sidebar } from '@/components/organisms/Sidebar';
import { Providers } from './providers';
import { SpaceGuard } from './space-guard';

interface LayoutProps {
  children: ReactNode;
}

export default function AppLayout({ children }: LayoutProps) {
  return (
    <Providers>
      <Suspense>
        <SpaceGuard>
          <div className="flex flex-row min-h-screen">
            <Sidebar />
            <main className="flex-1 flex flex-col min-h-screen overflow-auto bg-white p-6">
              {children}
            </main>
          </div>
        </SpaceGuard>
      </Suspense>
    </Providers>
  );
}
