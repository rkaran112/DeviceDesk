import { Pencil, Trash2 } from 'lucide-react';
import Button from './Button.jsx';
import IconButton from './IconButton.jsx';

// The main button depends on the device's status.
export default function DeviceActions({ device, onAction }) {
  const { status, activeCheckout } = device;
  return (
    <div className="flex items-center justify-end gap-1">
      {status === 'available' && (
        <Button size="sm" variant="secondary" onClick={() => onAction({ type: 'checkout', device })}>
          Check out
        </Button>
      )}
      {status === 'checked_out' && (
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onAction({ type: 'return', checkout: { ...activeCheckout, device } })}
        >
          Return
        </Button>
      )}
      {status === 'maintenance' && (
        <Button size="sm" variant="secondary" onClick={() => onAction({ type: 'ready', device })}>
          Mark ready
        </Button>
      )}
      <IconButton icon={Pencil} label={`Edit ${device.name}`} onClick={() => onAction({ type: 'edit', device })} />
      <IconButton icon={Trash2} danger label={`Delete ${device.name}`} onClick={() => onAction({ type: 'delete', device })} />
    </div>
  );
}
