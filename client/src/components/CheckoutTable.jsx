import { Link } from 'react-router-dom';
import { describeDueDate, formatDate } from '../utils/dates.js';
import Button from './Button.jsx';
import StatusBadge from './StatusBadge.jsx';
import { Cell, Table } from './Table.jsx';

const HEADINGS = [
  { label: 'Device' },
  { label: 'Employee', className: 'hidden sm:table-cell' },
  { label: 'Purpose', className: 'hidden xl:table-cell' },
  { label: 'Checked out', className: 'hidden lg:table-cell' },
  { label: 'Due', className: 'hidden md:table-cell' },
  { label: 'Returned', className: 'hidden md:table-cell' },
  { label: 'Status' },
];

function DueDate({ checkout }) {
  const isOverdue = checkout.displayStatus === 'overdue';
  return (
    <>
      <span className="whitespace-nowrap">{formatDate(checkout.dueDate)}</span>
      {checkout.status === 'active' && (
        <span className={`block text-[13px] whitespace-nowrap ${isOverdue ? 'text-red-600' : 'text-slate-500'}`}>
          {describeDueDate(checkout.dueDate)}
        </span>
      )}
    </>
  );
}

function ReturnInfo({ checkout }) {
  if (checkout.status === 'active') return <span className="text-slate-400">Not yet</span>;
  return (
    <>
      <span className="whitespace-nowrap">{formatDate(checkout.returnDate)}</span>
      <span className={`block max-w-56 text-[13px] ${checkout.returnCondition === 'Damaged' ? 'text-red-600' : 'text-slate-500'}`}>
        {[checkout.returnCondition, checkout.remarks].filter(Boolean).join(': ')}
      </span>
    </>
  );
}

// Pass onReturn to show a Return button on active rows. The active list hides
// the Returned column because it would always be empty.
export default function CheckoutTable({ checkouts, onReturn }) {
  const headings = onReturn
    ? [...HEADINGS.filter(({ label }) => label !== 'Returned'), { label: 'Actions', hidden: true }]
    : HEADINGS;

  return (
    <Table headings={headings}>
      {checkouts.map((checkout) => (
        <tr key={checkout._id} className="align-top hover:bg-slate-50/70">
          <Cell>
            {checkout.device ? (
              <Link to={`/inventory/${checkout.device._id}`} className="font-medium text-slate-900 hover:text-indigo-700">
                {checkout.device.name}
              </Link>
            ) : 'Missing device'}
            <span className="block text-[13px] text-slate-500">{checkout.device?.assetId}</span>
            {/* On small screens the hidden columns are summarised here. */}
            <span className="mt-1 block text-[13px] text-slate-600 sm:hidden">{checkout.employeeName}</span>
            <span className="block text-[13px] text-slate-500 md:hidden">
              {checkout.status === 'active'
                ? describeDueDate(checkout.dueDate)
                : `Returned ${formatDate(checkout.returnDate)}`}
            </span>
            <details className="mt-1 text-[13px] text-slate-600 xl:hidden">
              <summary
                className="cursor-pointer font-medium text-indigo-700"
                aria-label={`Details for ${checkout.device?.assetId ?? 'missing device'}, ${checkout.employeeName}`}
              >
                Details
              </summary>
              <div className="mt-1 space-y-1 [overflow-wrap:anywhere]">
                <p className="sm:hidden">{checkout.employeeEmail}</p>
                <p>{checkout.purpose}</p>
                <p className="lg:hidden">Checked out {formatDate(checkout.checkoutDate)}</p>
                <p className="md:hidden">Due {formatDate(checkout.dueDate)}</p>
                {checkout.status === 'returned' && (
                  <p className="md:hidden">{[checkout.returnCondition, checkout.remarks].filter(Boolean).join(' · ')}</p>
                )}
              </div>
            </details>
          </Cell>
          <Cell className="hidden sm:table-cell">
            <span className="text-slate-900">{checkout.employeeName}</span>
            <span className="block text-[13px] text-slate-500">{checkout.employeeEmail}</span>
          </Cell>
          <Cell className="hidden max-w-60 xl:table-cell">{checkout.purpose}</Cell>
          <Cell className="hidden whitespace-nowrap lg:table-cell">{formatDate(checkout.checkoutDate)}</Cell>
          <Cell className="hidden md:table-cell"><DueDate checkout={checkout} /></Cell>
          {!onReturn && <Cell className="hidden md:table-cell"><ReturnInfo checkout={checkout} /></Cell>}
          <Cell><StatusBadge status={checkout.displayStatus} /></Cell>
          {onReturn && (
            <Cell className="text-right">
              <Button size="sm" variant="secondary" disabled={!checkout.device} onClick={() => onReturn(checkout)}>Return</Button>
            </Cell>
          )}
        </tr>
      ))}
    </Table>
  );
}
