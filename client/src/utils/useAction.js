import { useState } from 'react';
import { useToast } from '../components/ToastProvider.jsx';

// Tracks which action window is open. When one closes, onDone runs so the page
// can load fresh data. This also covers a change made by someone else.
export default function useAction(onDone) {
  const [action, setAction] = useState(null);
  const showToast = useToast();

  function closeAction() {
    setAction(null);
    onDone();
  }

  function handleSuccess(message) {
    showToast(message);
    closeAction();
  }

  return { setAction, modalProps: { action, onSuccess: handleSuccess, onClose: closeAction } };
}
