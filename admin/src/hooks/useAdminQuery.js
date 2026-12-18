import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/auth.js';

export default function useAdminQuery(path, revision = 0) {
  const { request } = useAuth();
  const key = path === null ? null : `${revision}:${path}`;
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (path === null) return;
    const controller = new AbortController();
    request(path, { signal: controller.signal })
      .then((response) => {
        if (!controller.signal.aborted) setResult({ key, response, error: null });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ key, response: null, error });
      });
    return () => controller.abort();
  }, [path, key, request]);

  const current = key !== null && result?.key === key ? result : null;
  return { loading: key !== null && !current, response: current?.response, error: current?.error };
}
