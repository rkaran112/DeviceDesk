import { deleteDevice, updateDevice } from '../services/deviceService.js';
import CheckoutForm from './CheckoutForm.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';
import DeviceForm from './DeviceForm.jsx';
import ReturnForm from './ReturnForm.jsx';

// Opens the right window for an action such as { type: 'edit', device }.
// All pages use this, so each action looks and behaves the same everywhere.
export default function ActionModal({ action, onSuccess, onClose }) {
  if (!action) return null;
  const { type, device, checkout } = action;

  if (type === 'add' || type === 'edit') {
    return <DeviceForm device={device} onSuccess={onSuccess} onClose={onClose} />;
  }
  if (type === 'checkout') {
    return <CheckoutForm device={device} onSuccess={onSuccess} onClose={onClose} />;
  }
  if (type === 'return') {
    return <ReturnForm checkout={checkout} onSuccess={onSuccess} onClose={onClose} />;
  }
  if (type === 'ready') {
    return (
      <ConfirmDialog
        title="Mark device as ready?"
        message={`${device.name} (${device.assetId}) will be available for checkout again.`}
        confirmLabel="Mark ready"
        onClose={onClose}
        onConfirm={async () => {
          await updateDevice(device._id, { underMaintenance: false });
          onSuccess(`${device.name} is ready for checkout`);
        }}
      />
    );
  }
  return (
    <ConfirmDialog
      title="Delete device?"
      message={`${device.name} (${device.assetId}) will be permanently removed from the inventory.`}
      confirmLabel="Delete device"
      danger
      onClose={onClose}
      onConfirm={async () => {
        await deleteDevice(device._id);
        onSuccess(`${device.name} deleted`);
      }}
    />
  );
}
