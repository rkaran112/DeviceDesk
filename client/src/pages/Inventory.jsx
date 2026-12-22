import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import ActionModal from '../components/ActionModal.jsx';
import Button from '../components/Button.jsx';
import DeviceActions from '../components/DeviceActions.jsx';
import FilterTabs from '../components/FilterTabs.jsx';
import PageHeader, { PageBody } from '../components/PageHeader.jsx';
import SearchInput from '../components/SearchInput.jsx';
import { DataState, EmptyState } from '../components/States.jsx';
import { DeviceStatusBadge } from '../components/StatusBadge.jsx';
import { Cell, Table } from '../components/Table.jsx';
import { getDevices } from '../services/deviceService.js';
import { CATEGORIES, DEVICE_FILTERS } from '../utils/constants.js';
import { formatDate } from '../utils/dates.js';
import useAction from '../utils/useAction.js';
import useApi from '../utils/useApi.js';

const HEADINGS = [
  { label: 'Asset ID', className: 'hidden md:table-cell' },
  { label: 'Device' },
  { label: 'Category', className: 'hidden lg:table-cell' },
  { label: 'Serial number', className: 'hidden lg:table-cell' },
  { label: 'Status', className: 'hidden sm:table-cell' },
  { label: 'Date added', className: 'hidden xl:table-cell' },
  { label: 'Actions', hidden: true },
];

function DeviceRow({ device, onAction }) {
  return (
    <tr className="hover:bg-slate-50/70">
      <Cell className="hidden whitespace-nowrap text-slate-500 tabular-nums md:table-cell">{device.assetId}</Cell>
      <Cell>
        <Link to={`/inventory/${device._id}`} className="font-medium text-slate-900 hover:text-indigo-700">
          {device.name}
        </Link>
        <span className="block text-[13px] text-slate-500">
          {device.brand}
          <span className="whitespace-nowrap md:hidden"> · {device.assetId}</span>
        </span>
        <span className="mt-1.5 block sm:hidden"><DeviceStatusBadge device={device} /></span>
      </Cell>
      <Cell className="hidden lg:table-cell">{device.category}</Cell>
      <Cell className="hidden text-slate-500 lg:table-cell">{device.serialNumber}</Cell>
      <Cell className="hidden sm:table-cell"><DeviceStatusBadge device={device} /></Cell>
      <Cell className="hidden whitespace-nowrap text-slate-500 xl:table-cell">{formatDate(device.createdAt)}</Cell>
      <Cell><DeviceActions device={device} onAction={onAction} /></Cell>
    </tr>
  );
}

export default function Inventory() {
  // Status lives in the URL so that dashboard cards can link to a filtered list.
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') ?? '';
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');

  const devices = useApi(() => getDevices({ status, category, search }), [status, category, search]);
  const { setAction, modalProps } = useAction(devices.reload);
  const isFiltered = Boolean(status || category || search);
  const addButton = <Button icon={Plus} onClick={() => setAction({ type: 'add' })}>Add device</Button>;

  return (
    <>
      <PageHeader title="Inventory">
        <SearchInput label="Search name, asset ID or serial" onSearch={setSearch} />
        {addButton}
      </PageHeader>
      <PageBody>
        <div className="flex flex-wrap items-center gap-3">
          <FilterTabs
            label="Filter by status"
            options={DEVICE_FILTERS}
            value={status}
            onChange={(value) => setSearchParams(value ? { status: value } : {}, { replace: true })}
          />
          <div className="w-44">
            <select
              aria-label="Filter by category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="control"
            >
              <option value="">All categories</option>
              {CATEGORIES.map((name) => <option key={name}>{name}</option>)}
            </select>
          </div>
          {devices.data && (
            <p className="text-slate-500 sm:ml-auto">
              {devices.data.length} {devices.data.length === 1 ? 'device' : 'devices'}
            </p>
          )}
        </div>
        <div className="card overflow-hidden">
          <DataState query={devices}>
            {(list) => {
              if (list.length === 0) {
                return isFiltered ? (
                  <EmptyState title="No devices match" message="Try a different search or filter." />
                ) : (
                  <EmptyState title="No devices yet" message="Add your first shared device to get started.">
                    {addButton}
                  </EmptyState>
                );
              }
              return (
                <Table headings={HEADINGS}>
                  {list.map((device) => <DeviceRow key={device._id} device={device} onAction={setAction} />)}
                </Table>
              );
            }}
          </DataState>
        </div>
      </PageBody>
      <ActionModal {...modalProps} />
    </>
  );
}
