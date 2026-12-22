import { createCheckout } from '../services/checkoutService.js';
import { getDevices } from '../services/deviceService.js';
import { todayInIST } from '../utils/dates.js';
import useApi from '../utils/useApi.js';
import useForm from '../utils/useForm.js';
import Button from './Button.jsx';
import FormField from './FormField.jsx';
import Modal, { FormError, ModalFooter } from './Modal.jsx';

// `device` is set when the form is opened from a device. Otherwise the user
// picks one from the list of available devices.
export default function CheckoutForm({ device, onSuccess, onClose }) {
  const available = useApi(() => (device ? Promise.resolve([device]) : getDevices({ status: 'available' })));
  const devices = available.data ?? [];

  const { field, fieldErrors, formError, submitting, handleSubmit } = useForm(
    { deviceId: device?._id ?? '', employeeName: '', employeeEmail: '', dueDate: '', purpose: '' },
    async (values) => {
      const checkout = await createCheckout(values);
      onSuccess(`${checkout.device.name} checked out to ${checkout.employeeName}`);
    }
  );

  let placeholder = 'Select an available device';
  if (available.loading) placeholder = 'Loading devices';
  else if (devices.length === 0) placeholder = 'No devices are available';

  return (
    <Modal title="Check out device" description="The checkout date is recorded when you submit." onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="space-y-4 px-5 py-4">
          <FormError message={formError || available.error} />
          {available.error && (
            <Button variant="secondary" size="sm" onClick={available.reload}>Retry device list</Button>
          )}
          <FormField label="Device" error={fieldErrors.deviceId}>
            <select {...field('deviceId')} disabled={Boolean(device)}>
              <option value="">{placeholder}</option>
              {devices.map(({ _id, assetId, name }) => (
                <option key={_id} value={_id}>{`${name} (${assetId})`}</option>
              ))}
            </select>
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Employee name" error={fieldErrors.employeeName}>
              <input {...field('employeeName')} maxLength={80} autoComplete="off" autoFocus />
            </FormField>
            <FormField label="Employee email" error={fieldErrors.employeeEmail}>
              <input type="email" {...field('employeeEmail')} maxLength={120} autoComplete="off" placeholder="name@company.com" />
            </FormField>
          </div>
          <FormField label="Expected return date" error={fieldErrors.dueDate} hint="Due by the end of this day (IST).">
            <input type="date" {...field('dueDate')} min={todayInIST()} />
          </FormField>
          <FormField label="Purpose" error={fieldErrors.purpose}>
            <textarea rows={2} {...field('purpose')} maxLength={300} placeholder="What will the device be used for?" />
          </FormField>
        </div>
        <ModalFooter>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={available.loading || !devices.length || Boolean(available.error)} loading={submitting}>Check out</Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
