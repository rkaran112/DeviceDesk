import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import CheckoutTable from '../components/CheckoutTable.jsx';
import FilterTabs from '../components/FilterTabs.jsx';
import PageHeader, { PageBody } from '../components/PageHeader.jsx';
import SearchInput from '../components/SearchInput.jsx';
import { DataState, EmptyState } from '../components/States.jsx';
import { getCheckouts } from '../services/checkoutService.js';
import { HISTORY_FILTERS } from '../utils/constants.js';
import useApi from '../utils/useApi.js';

export default function History() {
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') ?? '';
  const [search, setSearch] = useState('');
  const checkouts = useApi(() => getCheckouts({ status, search }), [status, search]);

  return (
    <>
      <PageHeader title="Borrowing history">
        <SearchInput label="Search employee or device" onSearch={setSearch} />
      </PageHeader>
      <PageBody>
        <div className="flex flex-wrap items-center gap-3">
          <FilterTabs
            label="Filter by status"
            options={HISTORY_FILTERS}
            value={status}
            onChange={(value) => setSearchParams(value ? { status: value } : {}, { replace: true })}
          />
          {checkouts.data && (
            <p className="text-slate-500 sm:ml-auto">
              {checkouts.data.length} {checkouts.data.length === 1 ? 'record' : 'records'}
            </p>
          )}
        </div>
        <div className="card overflow-hidden">
          <DataState query={checkouts}>
            {(list) =>
              list.length === 0 ? (
                <EmptyState title="No records found" message="Checkouts that match your search and filter appear here." />
              ) : (
                <CheckoutTable checkouts={list} />
              )
            }
          </DataState>
        </div>
      </PageBody>
    </>
  );
}
