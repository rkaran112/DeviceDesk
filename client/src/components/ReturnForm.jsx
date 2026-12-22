import { returnCheckout } from '../services/checkoutService.js';
import { describeDueDate, formatDate } from '../utils/dates.js';
import useForm from '../utils/useForm.js';
import Button from './Button.jsx';
import FormField from './FormField.jsx';
import Modal, { FormError, ModalFooter } from './Modal.jsx';

const CONDITIONS = [
  { value: 'Good', note: 'Available again right away' },
  { value: 'Damaged', note: 'Held for maintenance' },
];

function Detail({ label, children }) {
  return (
    <div>
      <dt className="text-[13px] text-slate-500">{label}</dt>
      <dd className="mt-0.5 break-words text-slate-900">{children}</dd>
    </div>
  );
}

export default function ReturnForm({ checkout, onSuccess, onClose }) {
  const { device } = checkout;
  const { values, field, fieldErrors, formError, submitting, handleSubmit } = useForm(
    { returnCondition: '', remarks: '' },
    async (formValues) => {
      await returnCheckout(checkout._id, formValues);
      onSuccess(
        formValues.returnCondition === 'Damaged'
          ? `${device.name} returned and held for maintenance`
          : `${device.name} returned and available`
      );
    }
  );

  return (
    <Modal title="Return device" description={`${device.name} (${device.assetId})`} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="space-y-4 px-5 py-4">
          <FormError message={formError} />
          <dl className="grid grid-cols-2 gap-4 rounded-md border border-slate-200 bg-slate-50 p-3">
            <Detail label="Borrower">{checkout.employeeName}</Detail>
            <Detail label="Email">{checkout.employeeEmail}</Detail>
            <Detail label="Checked out">{formatDate(checkout.checkoutDate)}</Detail>
            <Detail label="Expected return">
              {formatDate(checkout.dueDate)}
              <span className={`block text-[13px] ${checkout.displayStatus === 'overdue' ? 'text-red-600' : 'text-slate-500'}`}>
                {describeDueDate(checkout.dueDate)}
              </span>
            </Detail>
            <div className="col-span-2 [overflow-wrap:anywhere]">
              <Detail label="Purpose">{checkout.purpose}</Detail>
            </div>
          </dl>
          <fieldset>
            <legend className="mb-1.5 font-medium text-slate-700">Condition</legend>
            <div className="grid gap-3 min-[390px]:grid-cols-2">
              {CONDITIONS.map(({ value, note }) => (
                <label
                  key={value}
                  className="flex cursor-pointer gap-2.5 rounded-md border border-slate-300 p-3 has-checked:border-indigo-500 has-checked:bg-indigo-50"
                >
                  <input
                    type="radio"
                    {...field('returnCondition')}
                    value={value}
                    checked={values.returnCondition === value}
                    required
                    className="mt-0.5 size-4 accent-indigo-600"
                  />
                  <span>
                    <span className="block font-medium text-slate-900">{value}</span>
                    <span className="text-[13px] text-slate-500">{note}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <FormField label="Remarks" optional error={fieldErrors.remarks}>
            <textarea rows={2} {...field('remarks')} maxLength={500} placeholder="Accessories, damage or anything to note" />
          </FormField>
        </div>
        <ModalFooter>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={submitting}>Confirm return</Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
