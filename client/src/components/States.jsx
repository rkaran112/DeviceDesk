import { CircleAlert, Inbox, LoaderCircle, RefreshCw } from 'lucide-react';
import Button from './Button.jsx';

export function LoadingState() {
  return (
    <div role="status" className="flex items-center justify-center gap-2 px-6 py-16 text-slate-500">
      <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
      Loading
    </div>
  );
}

export function EmptyState({ title, message, icon: Icon = Inbox, children }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <Icon className="size-7 text-slate-400" aria-hidden="true" />
      <p className="mt-3 font-medium text-slate-900">{title}</p>
      {message && <p className="mt-1 max-w-sm text-slate-500">{message}</p>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center px-6 py-14 text-center">
      <CircleAlert className="size-7 text-red-500" aria-hidden="true" />
      <p className="mt-3 font-medium text-slate-900">Could not load this data</p>
      <p className="mt-1 max-w-sm text-slate-500">{message}</p>
      <div className="mt-4">
        <Button variant="secondary" icon={RefreshCw} onClick={onRetry}>Try again</Button>
      </div>
    </div>
  );
}

// Shows the right state for a useApi() result, or the content once it is ready.
export function DataState({ query, children }) {
  if (query.error) return <ErrorState message={query.error} onRetry={query.reload} />;
  if (!query.data) return <LoadingState />;
  return (
    <div aria-busy={query.loading} className={query.loading ? 'opacity-60' : ''}>
      {children(query.data)}
    </div>
  );
}
