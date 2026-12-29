import '../../styles/profile-page.css';
import { useState } from 'react';
import { ErrorBanner } from '../../components/ui/ErrorBanner';
import { apiRequest } from '../../lib/api';

interface AuthUser {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  barangay?: string | null;
}

export default function Profile({
  token,
  user,
  onUpdated,
}: {
  token: string;
  user: AuthUser;
  onUpdated: (u: AuthUser) => void;
}) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    setBusy(true);
    try {
      const res = await apiRequest<{ message: string; user: AuthUser }>(
        '/profile',
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, phone }),
        },
        token,
      );
      setMsg(res.message);
      onUpdated(res.user);
    } catch (e: unknown) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    setBusy(true);
    try {
      const res = await apiRequest<{ message: string }>(
        '/profile/password',
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            current_password: currentPassword,
            password,
            password_confirmation: passwordConfirmation,
          }),
        },
        token,
      );
      setMsg(res.message);
      setCurrentPassword('');
      setPassword('');
      setPasswordConfirmation('');
    } catch (e: unknown) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="profile-page">
      <ErrorBanner message={err} />
      {msg && <div className="success-message">{msg}</div>}

      <div className="fr-card">
        <h3>Edit Profile Information</h3>
        <form onSubmit={saveProfile}>
          <div className="form-group">
            <label>
              Full Name <span className="required">*</span>
            </label>
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>
              Email Address <span className="required">*</span>
            </label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Phone Number</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <button type="submit" className="primary-button" disabled={busy}>
            {busy ? 'Saving…' : 'Save Profile'}
          </button>
        </form>
      </div>

      <div className="fr-card" style={{ marginTop: 20 }}>
        <h3>Change Password</h3>
        <form onSubmit={changePassword}>
          <div className="form-group">
            <label>
              Current Password <span className="required">*</span>
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label>
              New Password <span className="required">*</span>
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
            />
          </div>
          <div className="form-group">
            <label>
              Confirm New Password <span className="required">*</span>
            </label>
            <input
              type="password"
              value={passwordConfirmation}
              onChange={(e) => setPasswordConfirmation(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="primary-button" disabled={busy}>
            {busy ? 'Saving…' : 'Change Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
