import { useToast } from './ToastProvider.jsx';
import { useState } from 'react';
import Button from './Button.jsx';
import Modal, { FormError, ModalFooter } from './Modal.jsx';

export default function ConfirmDialog({ title, message, confirmLabel, danger = false, onConfirm, onClose }) {
  const showToast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleConfirm() {
    setSubmitting(true);
    setError('');
    try {
      await onConfirm();
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <div className="space-y-4 px-5 py-4">
        <p>{message}</p>
        <FormError message={error} />
      </div>
      <ModalFooter>
        <Button variant="secondary" onClick={onClose}>{error ? 'Close' : 'Cancel'}</Button>
        {!error && (
          <Button variant={danger ? 'danger' : 'primary'} loading={submitting} onClick={handleConfirm}>
            {confirmLabel}
          </Button>
        )}
      </ModalFooter>
    </Modal>
  );
}
