import { useToast } from '../components/ToastProvider.jsx';
import { useState } from 'react';

// Holds the values, errors and "submitting" state shared by all forms.
export default function useForm(initialValues, onSubmit) {
  const showToast = useToast();
  const [values, setValues] = useState(initialValues);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setFormError('');
    setFieldErrors({});
    try {
      await onSubmit(values);
    } catch (error) {
      // Show an error beside its field when the API names one.
      if (error.fields) setFieldErrors(error.fields);
      else {
        setFormError(error.message);
        showToast(error.message, 'error');
      }
    } finally {
      setSubmitting(false);
    }
  }

  // Everything an input needs: <input {...field('name')} />
  const field = (name) => ({ name, value: values[name], onChange: handleChange });

  return { values, field, fieldErrors, formError, submitting, handleSubmit };
}
