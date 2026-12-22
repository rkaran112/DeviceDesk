import { createPortal } from 'react-dom';
import { createContext, useContext, useEffect, useState } from 'react';
import { CircleAlert, CircleCheck, X } from 'lucide-react';
import IconButton from './IconButton.jsx';

const TOAST_DURATION_MS = 5000;
const ToastContext = createContext(null);

// Any component can call: const showToast = useToast();
export const useToast = () => useContext(ToastContext);

export default function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);

  function showToast(message, type = 'success') {
    setToast({ message, type });
  }

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), TOAST_DURATION_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  // Native dialogs sit above the rest of the page. Render their errors inside.
  const dialog = document.querySelector('dialog[open]');
  const isError = toast?.type === 'error';
  const Icon = isError ? CircleAlert : CircleCheck;
  const notification = toast && (
    <div aria-live="polite" className="fixed inset-x-4 bottom-4 z-50 flex items-start gap-3 rounded-lg border border-slate-200 bg-white p-3 shadow-lg sm:left-auto sm:w-88">
      <Icon className={isError ? 'size-5 text-red-500' : 'size-5 text-emerald-600'} aria-hidden="true" />
      <p className="flex-1 py-0.5 text-slate-800 [overflow-wrap:anywhere]">{toast.message}</p>
      <IconButton icon={X} label="Dismiss" onClick={() => setToast(null)} />
    </div>
  );

  return (
    <ToastContext value={showToast}>
      {children}
      {dialog && isError ? createPortal(notification, dialog) : notification}
    </ToastContext>
  );
}
