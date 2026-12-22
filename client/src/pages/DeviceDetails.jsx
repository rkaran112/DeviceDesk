import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import ActionModal from '../components/ActionModal.jsx';
import CheckoutTable from '../components/CheckoutTable.jsx';
import DeviceActions from '../components/DeviceActions.jsx';
import PageHeader, { PageBody } from '../components/PageHeader.jsx';
import { DataState, EmptyState } from '../components/States.jsx';
import { DeviceStatusBadge } from '../components/StatusBadge.jsx';
import { getDevice } from '../services/deviceService.js';
import { formatDate } from '../utils/dates.js';
import useAction from '../utils/useAction.js';
import useApi from '../utils/useApi.js';

export default function DeviceDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const query = useApi(() => getDevice(id), [id]);
  const { setAction, modalProps } = useAction(query.reload);

  function handleSuccess(message) {
    const wasDeleted = modalProps.action.type === 'delete';
    modalProps.onSuccess(message);
    if (wasDeleted) navigate('/inventory');
  }

  return (
    <>
      <PageHeader title={query.data?.name ?? 'Device details'}>
        <Link to="/inventory" className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-slate-900">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to inventory
        </Link>
      </PageHeader>
      <PageBody>
        <DataState query={query}>
          {(device) => (
            <div className="space-y-6">
              <section className="card p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <DeviceStatusBadge device={device} />
                  <DeviceActions device={device} onAction={setAction} />
                </div>
                <dl className="mt-5 grid grid-cols-2 gap-5 md:grid-cols-5">
                  {[
                    ['Asset ID', device.assetId],
                    ['Brand', device.brand],
                    ['Category', device.category],
                    ['Serial number', device.serialNumber],
                    ['Date added', formatDate(device.createdAt)],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-[13px] text-slate-500">{label}</dt>
                      <dd className="mt-0.5 font-medium break-words text-slate-900">{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
              <section className="card overflow-hidden">
                <h2 className="border-b border-slate-200 px-4 py-3.5 font-semibold text-slate-900">Borrowing history</h2>
                {device.history.length === 0 ? (
                  <EmptyState title="Never borrowed" message="Checkouts of this device will appear here." />
                ) : (
                  <CheckoutTable checkouts={device.history} />
                )}
              </section>
            </div>
          )}
        </DataState>
      </PageBody>
      <ActionModal {...modalProps} onSuccess={handleSuccess} />
    </>
  );
}
