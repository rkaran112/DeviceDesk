import { cloneElement, useId } from 'react';

// Connects a label, a control and its error message for screen readers.
export default function FormField({ label, error, hint, optional = false, children }) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error || hint;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-medium text-slate-700">
        {label}
        {optional && <span className="font-normal text-slate-500"> (optional)</span>}
      </label>
      {cloneElement(children, {
        id,
        className: 'control',
        required: !optional,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': message ? messageId : undefined,
      })}
      {message && (
        <p id={messageId} className={`mt-1 text-[13px] ${error ? 'text-red-600' : 'text-slate-500'}`}>
          {message}
        </p>
      )}
    </div>
  );
}
