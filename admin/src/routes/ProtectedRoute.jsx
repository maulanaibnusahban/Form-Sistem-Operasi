import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/auth.js';
import Brand from '../components/layout/Brand.jsx';
import { ErrorState, LoadingState } from '../components/ui/StatePanel.jsx';

export default function ProtectedRoute() {
  const { status, error, retrySession } = useAuth();

  if (status === 'unauthenticated') return <Navigate to="/login" replace />;
  if (status === 'authenticated') return <Outlet />;

  return (
    <main className="session-screen">
      <section className="panel session-panel">
        <Brand />
        {status === 'checking' ? <LoadingState label="Memeriksa sesi…" /> : <ErrorState message={error} onRetry={retrySession} />}
      </section>
    </main>
  );
}
