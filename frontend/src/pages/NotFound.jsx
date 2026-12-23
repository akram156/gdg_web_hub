import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-bg px-4 text-center">
      <div>
        <p className="num text-5xl font-semibold text-brand">404</p>
        <h1 className="mt-3 text-xl font-semibold">Page not found</h1>
        <p className="mt-1 text-sm text-muted">The page you are looking for does not exist or has moved.</p>
        <Link to="/" className="mt-6 inline-block text-sm font-medium text-brand hover:underline">Go to the dashboard</Link>
      </div>
    </div>
  );
}
