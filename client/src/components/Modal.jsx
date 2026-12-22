import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import IconButton from './IconButton.jsx';

// Uses the browser's own <dialog>, which keeps keyboard focus inside the
// window and closes on Escape without extra code.
export default function Modal({ title, description, onClose, children }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  // Escape closes the browser dialog, so tell React to remove it as well.
  // The ref is empty when React already removed it, and then there is nothing to do.
  function handleClose() {
    if (dialogRef.current && !dialogRef.current.open) onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={handleClose}
      aria-labelledby={titleId}
      className="m-auto w-[calc(100%-2rem)] [overflow-wrap:anywhere] max-w-lg rounded-xl bg-white text-slate-700 shadow-xl backdrop:bg-slate-900/50"
    >
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
        <div>
          <h2 id={titleId} className="text-base font-semibold text-slate-900">{title}</h2>
          {description && <p className="mt-0.5 text-slate-500">{description}</p>}
        </div>
        <IconButton icon={X} label="Close" onClick={onClose} />
      </div>
      {children}
    </dialog>
  );
}

export function ModalFooter({ children }) {
  return (
    <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
      {children}
    </div>
  );
}

export function FormError({ message }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-red-700">
      {message}
    </p>
  );
}
