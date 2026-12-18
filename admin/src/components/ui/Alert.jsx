import { CircleAlert, CheckCircle2 } from 'lucide-react';

export default function Alert({ children, tone = 'error', action }) {
  const Icon = tone === 'success' ? CheckCircle2 : CircleAlert;
  return (
    <div className={`alert alert--${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon size={20} strokeWidth={2.2} aria-hidden="true" />
      <div className="alert-message">{children}</div>
      {action}
    </div>
  );
}
