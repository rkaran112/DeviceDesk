import { useToast } from '../components/ToastProvider.jsx';
import { useEffect, useState } from 'react';

// Loads data when the page opens, when a value in `deps` changes, and when
// reload() is called. Every page uses it for its loading and error states.
export default function useApi(request, deps = []) {
  const showToast = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    // If the filter changes while a request is running, ignore the old reply.
    let ignore = false;

    async function load() {
      setLoading(true);
      setError('');
      try {
        const result = await request();
        if (!ignore) setData(result);
      } catch (err) {
        if (!ignore) {
          setError(err.message);
          showToast(err.message, 'error');
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    load();
    return () => {
      ignore = true;
    };
  }, [...deps, reloadCount]);

  const reload = () => setReloadCount((count) => count + 1);
  return { data, error, loading, reload };
}
