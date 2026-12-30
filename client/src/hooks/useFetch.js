import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../services/api.js';

// Loads data from the API: const { data, loading, error, reload } = useFetch('/courses')
// Pass null as the address to wait.
export default function useFetch(url, params) {
  const [state, setState] = useState({ data: null, loading: Boolean(url), error: '' });
  const key = JSON.stringify(params || {});
  const lastUrl = useRef(url);
  const latest = useRef(0); // an old, slow answer must not replace a newer one

  const load = useCallback(async () => {
    if (!url) return;
    const number = ++latest.current;
    try {
      const clean = Object.fromEntries(Object.entries(JSON.parse(key)).filter(([, value]) => value !== '' && value != null));
      const { data } = await api.get(url, { params: clean });
      if (number === latest.current) setState({ data, loading: false, error: '' });
    } catch (error) {
      if (number === latest.current) setState((old) => ({ data: old.data, loading: false, error: error.message }));
    }
  }, [url, key]);

  useEffect(() => {
    // A new address must never show the data of the old one. A new filter may.
    const sameUrl = lastUrl.current === url;
    lastUrl.current = url;
    setState((old) => ({ data: sameUrl ? old.data : null, loading: Boolean(url), error: '' }));
    load();
    return () => {
      latest.current += 1;
    };
  }, [load, url]);

  return { ...state, reload: load, setData: (data) => setState((old) => ({ ...old, data: typeof data === 'function' ? data(old.data) : data })) };
}
