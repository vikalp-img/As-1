import { Suspense } from 'react';
import { createBrowserRouter, Link } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { Button, Spinner } from '@/components/ui';

function PageFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Spinner size="lg" />
    </div>
  );
}

function withSuspense(element) {
  return <Suspense fallback={<PageFallback />}>{element}</Suspense>;
}

function HomePlaceholder() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-stone-200 sm:p-12">
        <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">
          Graphketing Store
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
          E-Commerce Storefront Shell Ready
        </h1>
        <p className="mt-3 max-w-xl text-base text-stone-600">
          Phase 0 setup is complete. Auth, catalog, cart, checkout, payments, reviews, and admin
          features are being rolled out phase by phase.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/products">
            <Button>Browse products</Button>
          </Link>
        </div>
      </div>
    </section>
  );
}

function NotFoundPage() {
  return (
    <section className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
      <p className="text-5xl font-bold text-stone-300">404</p>
      <h1 className="mt-3 text-xl font-semibold text-stone-900">Page not found</h1>
      <p className="mt-1 text-sm text-stone-500">
        The page you requested does not exist or has been moved.
      </p>
      <Link to="/" className="mt-6">
        <Button>Back to home</Button>
      </Link>
    </section>
  );
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    children: [
      { index: true, element: withSuspense(<HomePlaceholder />) },
      { path: '*', element: <NotFoundPage /> }
    ]
  }
]);

export default router;
