import { createDevice, updateDevice } from '../services/deviceService.js';
import { CATEGORIES } from '../utils/constants.js';
import useForm from '../utils/useForm.js';
import Button from './Button.jsx';
import FormField from './FormField.jsx';
import Modal, { FormError, ModalFooter } from './Modal.jsx';

// Adds a new device, or edits an existing one when `device` is given.
export default function DeviceForm({ device, onSuccess, onClose }) {
  const isEditing = Boolean(device);
  const { field, fieldErrors, formError, submitting, handleSubmit } = useForm(
    {
      name: device?.name ?? '',
      brand: device?.brand ?? '',
      category: device?.category ?? '',
      serialNumber: device?.serialNumber ?? '',
    },
    async (values) => {
      const saved = isEditing ? await updateDevice(device._id, values) : await createDevice(values);
      onSuccess(isEditing ? `${saved.name} updated` : `${saved.name} added as ${saved.assetId}`);
    }
  );

  return (
    <Modal
      title={isEditing ? 'Edit device' : 'Add device'}
      description={isEditing ? device.assetId : 'An asset ID is assigned when you save.'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit}>
        <div className="space-y-4 px-5 py-4">
          <FormError message={formError} />
          <FormField label="Device name" error={fieldErrors.name}>
            <input {...field('name')} maxLength={80} placeholder="Google Pixel 8" autoFocus />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Brand" error={fieldErrors.brand}>
              <input {...field('brand')} maxLength={40} placeholder="Google" />
            </FormField>
            <FormField label="Category" error={fieldErrors.category}>
              <select {...field('category')}>
                <option value="">Select a category</option>
                {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
              </select>
            </FormField>
          </div>
          <FormField label="Serial number" error={fieldErrors.serialNumber} hint="Printed on the device or shown in its settings.">
            <input {...field('serialNumber')} maxLength={60} />
          </FormField>
        </div>
        <ModalFooter>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={submitting}>{isEditing ? 'Save changes' : 'Add device'}</Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
