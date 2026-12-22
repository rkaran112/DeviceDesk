import { Link } from 'react-router-dom';
import {
  ArrowDownLeft, ArrowUpRight, CalendarClock, CircleAlert, CircleCheck, MonitorSmartphone, Plus,
} from 'lucide-react';
import ActionModal from '../components/ActionModal.jsx';
import Button from '../components/Button.jsx';
import PageHeader, { PageBody } from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import { DataState, EmptyState } from '../components/States.jsx';
import { Cell, Table } from '../components/Table.jsx';
import { getDashboard } from '../services/dashboardService.js';
import { describeDueDate, formatDate, formatDateTime } from '../utils/dates.js';
import useAction from '../utils/useAction.js';
import useApi from '../utils/useApi.js';

const ACTIVITY_HEADINGS = [
  { label: 'Activity' },
  { label: 'Device' },
  { label: 'Employee', className: 'hidden sm:table-cell' },
  { label: 'Date', className: 'hidden md:table-cell' },
];

function Stats({ stats }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <StatCard
        label="Total devices" value={stats.total} note={`${stats.maintenance} under maintenance`}
        icon={MonitorSmartphone} tone="indigo" to="/inventory"
      />
      <StatCard
        label="Available" value={stats.available} note="Ready to check out"
        icon={CircleCheck} tone="green" to="/inventory?status=available"
      />
      <StatCard
        label="Checked out" value={stats.checkedOut} note="Includes overdue"
        icon={ArrowUpRight} tone="amber" to="/checkouts"
      />
      <StatCard
        label="Overdue" value={stats.overdue} note="Past their return date"
        icon={CircleAlert} tone="red" to="/history?status=overdue"
      />
    </div>
  );
}

function ActivityType({ event }) {
  const isReturn = event.type === 'return';
  const Icon = isReturn ? ArrowDownLeft : ArrowUpRight;
  return (
    <span className="flex items-center gap-2 whitespace-nowrap">
      <Icon className={`size-4 ${isReturn ? 'text-emerald-600' : 'text-amber-600'}`} aria-hidden="true" />
      {isReturn ? 'Returned' : 'Checked out'}
      {event.returnCondition === 'Damaged' && isReturn && <span className="text-red-600">(damaged)</span>}
    </span>
  );
}

function RecentActivity({ events }) {
  return (
    <section className="card overflow-hidden lg:col-span-2">
      <h2 className="border-b border-slate-200 px-4 py-3.5 font-semibold text-slate-900">Recent activity</h2>
      {events.length === 0 ? (
        <EmptyState title="No activity yet" message="Checkouts and returns will appear here." />
      ) : (
        <Table headings={ACTIVITY_HEADINGS}>
          {events.map((event) => (
            <tr key={event.id}>
              <Cell>
                <ActivityType event={event} />
                <span className="block text-[13px] text-slate-500 md:hidden">{formatDate(event.date)}</span>
              </Cell>
              <Cell>
                {event.device ? (
                  <Link to={`/inventory/${event.device._id}`} className="font-medium text-slate-900 hover:text-indigo-700">
                    {event.device.name}
                  </Link>
                ) : 'Missing device'}
                <span className="block text-[13px] text-slate-500">{event.device?.assetId}</span>
              </Cell>
              <Cell className="hidden sm:table-cell">{event.employeeName}</Cell>
              <Cell className="hidden whitespace-nowrap text-slate-500 md:table-cell">{formatDateTime(event.date)}</Cell>
            </tr>
          ))}
        </Table>
      )}
    </section>
  );
}

function UpcomingReturns({ checkouts, onReturn }) {
  return (
    <section className="card">
      <div className="border-b border-slate-200 px-4 py-3.5">
        <h2 className="font-semibold text-slate-900">Upcoming returns</h2>
      </div>
      {checkouts.length === 0 ? (
        <EmptyState icon={CalendarClock} title="Nothing due soon" message="Devices due in the next 7 days appear here." />
      ) : (
        <ul className="divide-y divide-slate-100">
          {checkouts.map((checkout) => (
            <li key={checkout._id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-900">{checkout.device.name}</p>
                <p className="truncate text-[13px] text-slate-500">{checkout.employeeName}</p>
                <p className="text-[13px] text-amber-700">{describeDueDate(checkout.dueDate)}</p>
              </div>
              <Button size="sm" variant="secondary" onClick={() => onReturn(checkout)}>Return</Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function Dashboard() {
  const dashboard = useApi(getDashboard);
  const { setAction, modalProps } = useAction(dashboard.reload);

  return (
    <>
      <PageHeader title="Dashboard">
        <div className="flex flex-wrap gap-2 sm:gap-3">
          <Button variant="secondary" icon={Plus} onClick={() => setAction({ type: 'add' })}>Add device</Button>
          <Button icon={ArrowUpRight} onClick={() => setAction({ type: 'checkout' })}>Check out device</Button>
        </div>
      </PageHeader>
      <PageBody>
        <DataState query={dashboard}>
          {({ stats, recentActivity, upcomingReturns }) => (
            <div className="space-y-6">
              <Stats stats={stats} />
              <div className="grid items-start gap-6 lg:grid-cols-3">
                <RecentActivity events={recentActivity} />
                <UpcomingReturns
                  checkouts={upcomingReturns}
                  onReturn={(checkout) => setAction({ type: 'return', checkout })}
                />
              </div>
            </div>
          )}
        </DataState>
      </PageBody>
      <ActionModal {...modalProps} />
    </>
  );
}
