const BADGES = {
  available: { label: 'Available', style: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', dot: 'bg-emerald-500' },
  checked_out: { label: 'Checked out', style: 'bg-amber-50 text-amber-800 ring-amber-600/25', dot: 'bg-amber-500' },
  active: { label: 'Active', style: 'bg-amber-50 text-amber-800 ring-amber-600/25', dot: 'bg-amber-500' },
  overdue: { label: 'Overdue', style: 'bg-red-50 text-red-700 ring-red-600/20', dot: 'bg-red-500' },
  maintenance: { label: 'Maintenance', style: 'bg-slate-100 text-slate-700 ring-slate-500/25', dot: 'bg-slate-500' },
  returned: { label: 'Returned', style: 'bg-slate-50 text-slate-600 ring-slate-500/20', dot: 'bg-slate-400' },
};

export default function StatusBadge({ status }) {
  const badge = BADGES[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset ${badge.style}`}>
      <span className={`size-1.5 rounded-full ${badge.dot}`} aria-hidden="true" />
      {badge.label}
    </span>
  );
}

// An overdue device is still "checked out", but the red badge is more useful.
export function DeviceStatusBadge({ device }) {
  const isOverdue = device.activeCheckout?.displayStatus === 'overdue';
  return <StatusBadge status={isOverdue ? 'overdue' : device.status} />;
}
