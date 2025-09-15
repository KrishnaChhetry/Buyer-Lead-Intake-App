import { Suspense } from 'react';
import { Navigation } from '@/components/navigation';
import { BuyersList } from '@/components/buyers-list';

export default function BuyersPage() {
  return (
    <div className="min-h-screen">
      <Navigation />
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <Suspense fallback={<div>Loading...</div>}>
            <BuyersList />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
