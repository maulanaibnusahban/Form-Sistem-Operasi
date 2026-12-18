import { CircleAlert, Inbox, LoaderCircle, RefreshCw } from 'lucide-react';
import Button from './Button.jsx';

export function LoadingState({ label = 'Memuat data…' }) {
  return <div className="loading-state" role="status"><LoaderCircle className="animate-spin" size={24} aria-hidden="true" /><span>{label}</span></div>;
}

export function EmptyState({ title = 'Belum ada data', description, action }) {
  return (
    <div className="state-panel">
      <div className="state-icon"><Inbox size={25} aria-hidden="true" /></div>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="state-panel" role="alert">
      <div className="state-icon state-icon--error"><CircleAlert size={25} aria-hidden="true" /></div>
      <h3>Data gagal dimuat</h3>
      <p>{message}</p>
      {onRetry && <Button onClick={onRetry} icon={RefreshCw}>Coba lagi</Button>}
    </div>
  );
}
