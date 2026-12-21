import { Link } from 'react-router-dom';
import { Button } from '@/components/ui';

export default function NotFoundPage() {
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
