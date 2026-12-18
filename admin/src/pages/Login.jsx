import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Eye, EyeOff, LockKeyhole, LogIn, UserRound } from 'lucide-react';
import { useAuth } from '../contexts/auth.js';
import Brand from '../components/layout/Brand.jsx';
import Alert from '../components/ui/Alert.jsx';
import Button from '../components/ui/Button.jsx';
import Field from '../components/ui/Field.jsx';
import { LoadingState } from '../components/ui/StatePanel.jsx';

export default function Login() {
  const { status, notice, error: sessionError, login, retrySession } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { document.title = 'Masuk Admin — SEMNASTI'; }, []);

  if (status === 'authenticated') return <Navigate to="/dashboard" replace />;

  function changeIdentifier(event) {
    setIdentifier(event.target.value);
    setErrors((previous) => ({ ...previous, identifier: undefined }));
    setMessage('');
  }

  function changePassword(event) {
    setPassword(event.target.value);
    setErrors((previous) => ({ ...previous, password: undefined }));
    setMessage('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;
    const validation = {};
    if (!identifier.trim()) validation.identifier = 'Username atau email wajib diisi.';
    else if (identifier.trim().length > 100) validation.identifier = 'Maksimal 100 karakter.';
    if (!password) validation.password = 'Password wajib diisi.';
    else if (new TextEncoder().encode(password).length > 256) validation.password = 'Password terlalu panjang.';
    setErrors(validation);
    setMessage('');
    if (Object.keys(validation).length) return;

    setSubmitting(true);
    try {
      await login({ identifier: identifier.trim(), password });
    } catch (error) {
      setErrors(error.errors || {});
      setMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  const VisibilityIcon = showPassword ? EyeOff : Eye;

  return (
    <main className="login-page">
      <div className="login-shell">
        <header className="login-header">
          <Brand />
          <div className="login-heading">
            <h1>Masuk Admin</h1>
            <p>Kelola pendaftaran Seminar Nasional Teknik Informatika.</p>
          </div>
        </header>
        <section className="login-card" aria-label="Form login administrator">
          {status === 'checking' ? <LoadingState label="Memeriksa sesi…" /> : (
            <>
              {notice && <Alert tone="info">{notice}</Alert>}
              {sessionError && <Alert action={<button className="text-button" type="button" onClick={retrySession} disabled={submitting}>Coba lagi</button>}>{sessionError}</Alert>}
              {message && <Alert>{message}</Alert>}
              <form noValidate onSubmit={handleSubmit} className="login-form">
                <Field id="identifier" label="Username atau email" error={errors.identifier}>
                  <div className={`input-wrap${errors.identifier ? ' input-wrap--error' : ''}`}>
                    <UserRound size={20} aria-hidden="true" />
                    <input id="identifier" name="identifier" type="text" autoComplete="username" required maxLength={100} placeholder="Masukkan username atau email" value={identifier} onChange={changeIdentifier} aria-invalid={Boolean(errors.identifier)} aria-describedby={errors.identifier ? 'identifier-error' : undefined} />
                  </div>
                </Field>
                <Field id="password" label="Password" error={errors.password}>
                  <div className={`input-wrap${errors.password ? ' input-wrap--error' : ''}`}>
                    <LockKeyhole size={20} aria-hidden="true" />
                    <input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required placeholder="Masukkan password" value={password} onChange={changePassword} aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? 'password-error' : undefined} />
                    <button type="button" className="input-icon-button" aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'} aria-pressed={showPassword} onClick={() => setShowPassword((previous) => !previous)}>
                      <VisibilityIcon size={20} aria-hidden="true" />
                    </button>
                  </div>
                </Field>
                <Button type="submit" variant="primary" className="login-submit" icon={LogIn} loading={submitting}>
                  {submitting ? 'Sedang masuk…' : 'Masuk'}
                </Button>
              </form>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
