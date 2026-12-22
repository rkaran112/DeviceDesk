import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import ActionModal from '../components/ActionModal.jsx';
import Button from '../components/Button.jsx';
import CheckoutTable from '../components/CheckoutTable.jsx';
import PageHeader, { PageBody } from '../components/PageHeader.jsx';
import SearchInput from '../components/SearchInput.jsx';
import { DataState, EmptyState } from '../components/States.jsx';
import { getCheckouts } from '../services/checkoutService.js';
import useAction from '../utils/useAction.js';
import useApi from '../utils/useApi.js';

// Devices that are out right now. This is where returns are recorded.
export default function Checkouts() {
  const [search, setSearch] = useState('');
  const checkouts = useApi(() => getCheckouts({ status: 'active', search }), [search]);
  const { setAction, modalProps } = useAction(checkouts.reload);
  const checkoutButton = (
    <Button icon={ArrowUpRight} onClick={() => setAction({ type: 'checkout' })}>Check out device</Button>
  );

  return (
    <>
      <PageHeader title="Checkouts">
        <SearchInput label="Search employee or device" onSearch={setSearch} />
        {checkoutButton}
      </PageHeader>
      <PageBody>
        <div className="card overflow-hidden">
          <DataState query={checkouts}>
            {(list) => {
              if (list.length > 0) {
                return (
                  <CheckoutTable
                    checkouts={list}
                    onReturn={(checkout) => setAction({ type: 'return', checkout })}
                  />
                );
              }
              return search ? (
                <EmptyState title="No checkouts match" message="Try a different search." />
              ) : (
                <EmptyState title="No devices are checked out" message="Active checkouts will appear here.">
                  {checkoutButton}
                </EmptyState>
              );
            }}
          </DataState>
        </div>
      </PageBody>
      <ActionModal {...modalProps} />
    </>
  );
}
