import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Design System',
};

const DesignSystemPage = () => (
  <main className="mx-auto max-w-5xl px-4 py-8">
    <h1 className="mb-4 text-4xl font-bold">Design System</h1>
    <p className="text-gray-600">
      Browse and preview all design system components.
    </p>
  </main>
);

export default DesignSystemPage;
