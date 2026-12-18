import { useEffect } from 'react';
import { CheckCircle2, CircleAlert, X } from 'lucide-react';

export default function Toast({ feedback, onClose }) {
  useEffect(() => {
    if (!feedback || feedback.tone === 'error') return;
    const timer = setTimeout(onClose, 5000);
    return () => clearTimeout(timer);
  }, [feedback, onClose]);

  if (!feedback) return null;
  const Icon = feedback.tone === 'error' ? CircleAlert : CheckCircle2;

  return (
    <div className={`toast toast--${feedback.tone}`} role={feedback.tone === 'error' ? 'alert' : 'status'}>
      <Icon size={23} strokeWidth={2.2} aria-hidden="true" />
      <span>{feedback.message}</span>
      <button type="button" className="icon-button" aria-label="Tutup notifikasi" onClick={onClose}><X size={19} aria-hidden="true" /></button>
    </div>
  );
}
