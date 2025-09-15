import { Suspense } from 'react';
import { Navigation } from '@/components/navigation';
import { BuyerDetail } from '@/components/buyer-detail';

interface BuyerPageProps {
  params: {
    id: string;
  };
}

export default function BuyerPage({ params }: BuyerPageProps) {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <Suspense fallback={<div>Loading...</div>}>
            <BuyerDetail buyerId={params.id} />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
