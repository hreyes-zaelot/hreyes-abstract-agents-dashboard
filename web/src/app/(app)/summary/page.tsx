import type { Metadata } from 'next';
import { Body, H1, H2 } from '@/components/atoms/Typography';

export const metadata: Metadata = {
  title: 'Summary | SpecRun',
};

const SummaryPage = () => (
  <div className="flex flex-col px-6 pt-10 pb-8 md:px-12">
    <header
      data-testid="summary-header"
      className="border-b border-neutral-200 pb-8 mb-10"
    >
      <H1>Summary</H1>
      <div className="mt-2">
        <Body>Space overview and context will appear here.</Body>
      </div>
    </header>

    <div className="flex flex-col gap-6">
      <section
        data-testid="activity-section"
        className="rounded-xl bg-neutral-50 shadow-card p-6"
      >
        <H2>Activity</H2>
        <div className="mt-3">
          <Body>Recent activity across this space will be displayed here.</Body>
        </div>
      </section>

      <section
        data-testid="metrics-section"
        className="rounded-xl bg-neutral-50 shadow-card p-6"
      >
        <H2>Key Metrics</H2>
        <div className="mt-3">
          <Body>Key metrics and statistics will be shown here.</Body>
        </div>
      </section>
    </div>
  </div>
);

export default SummaryPage;
