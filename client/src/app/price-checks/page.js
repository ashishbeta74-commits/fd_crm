import { Suspense } from 'react';
import { PageHeader } from '@/components/page-header';
import { WorkspaceView, WorkspaceViewFallback } from '@/components/workspace/workspace-view';
import { PriceCheckCharts } from '@/components/workspace/price-check-charts';

export const metadata = { title: 'BMC Price Checks' };

export default function PriceChecksPage() {
  return (
    <>
      <PageHeader title="BMC Price Checks" description="Every price check on the BookMyCar website: who checked, the trip, the prices shown and whether they booked. Set the Follow-up as you reach out; filter by New, Booked?, phone / email or date." />
      <PriceCheckCharts />
      {/* a click on a chart bar links here (#price-check-rows) with the table filtered to that bar */}
      <div id="price-check-rows" className="scroll-mt-4">
        <Suspense fallback={<WorkspaceViewFallback />}>
          <WorkspaceView workspace="pricechecks" href="/price-checks" />
        </Suspense>
      </div>
    </>
  );
}
