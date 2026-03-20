import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Dashboard',
  description: 'Dashboard application',
};

const RootLayout = ({ children }: { children: ReactNode }) => (
  <html lang="en">
    <body className="font-sans antialiased">{children}</body>
  </html>
);

export default RootLayout;
