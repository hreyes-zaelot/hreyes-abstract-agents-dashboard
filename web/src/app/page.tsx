import Link from 'next/link';
import { Body, H1 } from '@/components/atoms/Typography';

const Home = () => (
  <main className="flex min-h-screen flex-col items-center justify-center p-8">
    <H1>Welcome to Dashboard</H1>
    <Link href="/design-system">
      <Body as="span">Design System</Body>
    </Link>
  </main>
);

export default Home;
