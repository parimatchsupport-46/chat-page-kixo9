import { useState } from 'react';
import { Eye, EyeClosed, Lock, Mail, WarningTriangle } from 'iconoir-react';

/** ADMIN LOGIN — Firebase email + password. */
export default function AdminLoginPage({ onLogin, notice }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    if (!email.trim()) return setError('Email daalo');
    if (!password) return setError('Password daalo');
    setBusy(true);
    try {
      await onLogin(email, password);
    } catch (err) {
      setError(err?.message || 'Login nahi ho paya');
      setBusy(false);
    }
  };

  return (
    <div className="app-shell">
      <div className="chat-card login-card">
        <div className="login-scroll">
          <div className="login-brand">
            <span className="login-avatar">
              <img src="/support-agent.png" alt="Help Center" />
              <span className="avatar-dot" />
            </span>
            <h1 className="login-title">Help Center</h1>
            <p className="login-sub">Admin panel · sign in to continue</p>
          </div>

          <form className="login-form" onSubmit={submit} noValidate>
            <label className="login-field">
              <span className="login-label">Email</span>
              <span className="login-input">
                <Mail width={17} height={17} strokeWidth={1.9} color="#8E8E93" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@example.com"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  disabled={busy}
                />
              </span>
            </label>

            <label className="login-field">
              <span className="login-label">Password</span>
              <span className="login-input">
                <Lock width={17} height={17} strokeWidth={1.9} color="#8E8E93" />
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  disabled={busy}
                />
                <button
                  type="button"
                  className="login-eye"
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPass((v) => !v)}
                  tabIndex={-1}
                >
                  {showPass ? (
                    <EyeClosed width={17} height={17} strokeWidth={1.9} color="#8E8E93" />
                  ) : (
                    <Eye width={17} height={17} strokeWidth={1.9} color="#8E8E93" />
                  )}
                </button>
              </span>
            </label>

            {(error || notice) && (
              <p className={`login-msg${error ? ' is-error' : ' is-warn'}`}>
                <WarningTriangle width={15} height={15} strokeWidth={2} />
                <span>{error || notice}</span>
              </p>
            )}

            <button type="submit" className="login-cta" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'}
            </button>

            <p className="login-hint">
              Login ek baar karna hai — Firebase session is browser me yaad rehta hai.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
