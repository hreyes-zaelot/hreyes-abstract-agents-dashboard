import Link from 'next/link';

const Home = () => (
  <main className="flex min-h-screen flex-col items-center justify-center p-8">
    <h1 className="mb-6 text-4xl font-bold">Welcome to Dashboard</h1>
    <Link href="/design-system" className="text-blue-500 hover:underline">
      Design System
    </Link>
  </main>
);

export default Home;
