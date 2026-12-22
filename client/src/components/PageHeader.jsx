// The top bar of a page: title on the left, search and actions on the right.
export default function PageHeader({ title, children }) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <title>{`${title} · DeviceDesk`}</title>
      <div className="flex min-h-16 flex-wrap items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <h1 className="mr-auto text-lg font-semibold text-slate-900">{title}</h1>
        {children}
      </div>
    </header>
  );
}

export function PageBody({ children }) {
  return <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">{children}</div>;
}
