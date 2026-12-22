// `label` is read by screen readers and shown as a tooltip.
export default function IconButton({ icon: Icon, label, danger = false, ...props }) {
  const hover = danger ? 'hover:bg-red-50 hover:text-red-600' : 'hover:bg-slate-100 hover:text-slate-900';
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`rounded-md p-1.5 text-slate-500 transition-colors focus-visible:outline-2 focus-visible:outline-indigo-600 ${hover}`}
      {...props}
    >
      <Icon className="size-4" aria-hidden="true" />
    </button>
  );
}
