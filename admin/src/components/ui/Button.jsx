import { LoaderCircle } from 'lucide-react';

export default function Button({ children, icon: Icon, loading = false, variant = 'secondary', className = '', type = 'button', disabled = false, ...props }) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`button button--${variant} ${className}`}
    >
      {loading ? <LoaderCircle size={19} className="animate-spin" aria-hidden="true" /> : Icon && <Icon size={19} strokeWidth={2.2} aria-hidden="true" />}
      {children}
    </button>
  );
}
