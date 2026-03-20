import type { Metadata } from 'next';
import { Body, H1, H2 } from '@/components/atoms/Typography';

export const metadata: Metadata = {
  title: 'Summary | SpecRun',
};

const SummaryPage = () => (
  <div className="flex flex-col gap-8 p-6 lg:p-8">
    <header>
      <H1>Summary</H1>
      <Body>Space overview and context will appear here.</Body>
    </header>
    <section>
      <H2>Activity</H2>
      <Body>Recent activity across this space will be displayed here.</Body>
    </section>
    <section>
      <H2>Key Metrics</H2>
      <Body>Key metrics and statistics will be shown here.</Body>
    </section>
  </div>
);

export default SummaryPage;
