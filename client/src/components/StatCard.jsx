import { Link } from 'react-router-dom';

const TONES = {
  indigo: 'bg-indigo-50 text-indigo-600',
  green: 'bg-emerald-50 text-emerald-600',
  amber: 'bg-amber-50 text-amber-600',
  red: 'bg-red-50 text-red-600',
};

export default function StatCard({ label, value, note, icon: Icon, tone, to }) {
  return (
    <Link
      to={to}
      className="card block p-4 transition-colors hover:border-slate-300 focus-visible:outline-2 focus-visible:outline-indigo-600 sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium text-slate-600">{label}</span>
        <span className={`grid size-8 shrink-0 place-items-center rounded-md ${TONES[tone]}`}>
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">{value}</p>
      <p className="mt-0.5 text-[13px] text-slate-500">{note}</p>
    </Link>
  );
}
