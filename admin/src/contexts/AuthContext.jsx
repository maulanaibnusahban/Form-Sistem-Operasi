import { useCallback, useEffect, useState } from 'react';
import { adminRequest } from '../api/admin.js';
import { AuthContext } from './auth.js';

const EMPTY_SESSION = { status: 'unauthenticated', admin: null, csrfToken: null, notice: '', error: '' };

function authenticatedSession(data) {
  return { ...EMPTY_SESSION, status: 'authenticated', admin: data.admin, csrfToken: data.csrfToken };
}

export default function AuthProvider({ children }) {
  const [session, setSession] = useState({ ...EMPTY_SESSION, status: 'checking' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    adminRequest('/me', { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setSession(authenticatedSession(data));
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        if (error.status === 401) setSession(EMPTY_SESSION);
        else setSession({ ...EMPTY_SESSION, status: 'error', error: error.message });
      });
    return () => controller.abort();
  }, [attempt]);

  const retrySession = useCallback(() => {
    setSession({ ...EMPTY_SESSION, status: 'checking' });
    setAttempt((previous) => previous + 1);
  }, []);

  const login = useCallback(async (credentials) => {
    const { data } = await adminRequest('/login', { method: 'POST', body: credentials });
    setSession(authenticatedSession(data));
  }, []);

  const request = useCallback(async (path, options = {}) => {
    try {
      return await adminRequest(path, { ...options, csrfToken: session.csrfToken });
    } catch (error) {
      if (error.status === 401) {
        setSession((current) => {
          if (current.status !== 'authenticated' || current.csrfToken !== session.csrfToken) return current;
          return { ...EMPTY_SESSION, notice: 'Sesi Anda telah berakhir. Silakan masuk kembali.' };
        });
      }
      throw error;
    }
  }, [session.csrfToken]);

  const logout = useCallback(async () => {
    try {
      await request('/logout', { method: 'POST' });
    } catch (error) {
      if (error.status !== 401) throw error;
    }
    setSession(EMPTY_SESSION);
  }, [request]);

  return (
    <AuthContext.Provider value={{ ...session, login, logout, request, retrySession }}>
      {children}
    </AuthContext.Provider>
  );
}
