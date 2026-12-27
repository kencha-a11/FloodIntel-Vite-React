import { useState, type FormEvent } from 'react';
import { useAuth } from '../lib/auth';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
      setBusy(false);
    }
  }

  return (
    <main className="login-layout">
      <section className="login-brand">
        <div className="brand-mark">FI</div>
        <span className="brand-name">FloodIntel</span>
        <div className="brand-message">
          <p className="eyebrow">APALIT • PAMPANGA</p>
          <h1>
            Flood intelligence.
            <br />
            Community resilience.
          </h1>
          <p>Real-time reporting and coordinated disaster response for a safer community.</p>
        </div>
        <div className="brand-footer">Disaster Risk Reduction & Management</div>
      </section>

      <section className="login-panel">
        <form className="login-form" onSubmit={handleSubmit}>
          <p className="eyebrow">SECURE PORTAL</p>
          <h2>Welcome back</h2>
          <p className="form-description">Sign in with your FloodIntel account to continue.</p>

          <label htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
          />

          {error && (
            <div className="error-message" role="alert">
              {error}
            </div>
          )}

          <button className="primary-button" type="submit" disabled={busy}>
            {busy ? 'Signing in...' : 'Sign in'}
          </button>
          <p className="login-note">
            Access is restricted to authorized personnel and registered field reporters.
          </p>
        </form>
      </section>
    </main>
  );
}