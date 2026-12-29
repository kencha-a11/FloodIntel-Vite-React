import { LoaderCircle } from 'lucide-react';
import '../styles/team.css';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../lib/api';

const api = '/bdrrmo/team';

interface Member {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  barangay: string | null;
  is_active: boolean;
}

interface TeamData {
  barangay: string;
  stats: { total: number; active: number; inactive: number };
  members: { data: Member[]; current_page: number; last_page: number };
}

function errorText(err: unknown) {
  const e = err as { message?: string; errors?: Record<string, string[]> };
  const all = Object.values(e.errors ?? {}).flat();
  return all.length ? all.join(' ') : (e.message ?? 'Request failed.');
}

function TeamIndex({ token }: { token: string }) {
  const flash = (useLocation().state as { message?: string } | null)?.message;
  const [data, setData] = useState<TeamData>();
  const [input, setInput] = useState('');
  const [query, setQuery] = useState({ search: '', page: 1 });
  const [message, setMessage] = useState(flash ?? '');
  const [error, setError] = useState('');

  const load = useCallback(() => {
    const params = new URLSearchParams({ search: query.search, page: String(query.page) });
    return apiRequest<TeamData>(api + '?' + params.toString(), {}, token)
      .then(setData)
      .catch((err) => setError(errorText(err)));
  }, [token, query]);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggle(member: Member) {
    const action = member.is_active ? 'deactivate' : 'activate';
    if (!window.confirm('Are you sure you want to ' + action + ' this account?')) return;
    setError('');
    try {
      const result = await apiRequest<{ message: string }>(
        api + '/' + member.id + '/status',
        { method: 'PATCH', body: JSON.stringify({ is_active: !member.is_active }) },
        token,
      );
      setMessage(result.message);
      await load();
    } catch (err) {
      setError(errorText(err));
    }
  }

  function search(event: FormEvent) {
    event.preventDefault();
    setQuery({ search: input.trim(), page: 1 });
  }

  const goTo = (page: number) => setQuery((q) => ({ ...q, page }));
  const members = data?.members;
  const stats = [
    ['Total Field Reporters', data?.stats.total],
    ['Active', data?.stats.active],
    ['Inactive', data?.stats.inactive],
  ] as const;

  return (
    <div>
      {message && <div className="fi-alert fi-alert-success">{message}</div>}
      {error && <div className="fi-alert fi-alert-danger" role="alert">{error}</div>}

      <div className="fi-stats-grid">
        {stats.map(([label, value]) => (
          <div key={label} className="fi-stat-card">
            <span className="fi-stat-label">{label}</span>
            <strong className="fi-stat-value">{data || error ? value ?? '-' : <LoaderCircle size={22} className="fi-spin" aria-label="Loading" />}</strong>
          </div>
        ))}
      </div>

      <div className="fi-card">
        <div className="fi-card-header">
          <form className="fi-filter-form" onSubmit={search}>
            <input
              type="text"
              className="fi-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Search name, email, or phone"
            />
            <button type="submit" className="fi-btn fi-btn-primary">
              Search
            </button>
            <button
              type="button"
              className="fi-btn fi-btn-secondary"
              onClick={() => {
                setInput('');
                setQuery({ search: '', page: 1 });
              }}
            >
              Reset
            </button>
          </form>
          <Link to="new" className="fi-btn fi-btn-primary">
            + Add Field Reporter
          </Link>
        </div>

        <div className="fi-table-wrapper">
          <table className="fi-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Barangay</th>
                <th>Account Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {!data && !error && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 40 }}>
                    <LoaderCircle size={28} className="fi-spin" aria-label="Loading field reporters" />
                  </td>
                </tr>
              )}
              {members?.data.map((m) => (
                <tr key={m.id}>
                  <td>{m.name}</td>
                  <td>{m.email}</td>
                  <td>{m.phone || 'Not provided'}</td>
                  <td>{m.barangay}</td>
                  <td>
                    <span className={'fi-badge fi-badge-' + (m.is_active ? 'green' : 'gray')}>
                      {m.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div className="fi-action-group">
                      <Link to={String(m.id) + '/edit'} className="fi-btn fi-btn-secondary fi-btn-sm">
                        Edit
                      </Link>
                      <button
                        type="button"
                        className={'fi-btn fi-btn-sm fi-btn-' + (m.is_active ? 'danger' : 'primary')}
                        onClick={() => toggle(m)}
                      >
                        {m.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {members?.data.length === 0 && (
                <tr>
                  <td colSpan={6} className="fi-empty-state">
                    No field reporters found in {data?.barangay}.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {members && members.last_page > 1 && (
          <div className="fi-pagination">
            <button
              type="button"
              className="fi-btn fi-btn-secondary fi-btn-sm"
              disabled={members.current_page <= 1}
              onClick={() => goTo(members.current_page - 1)}
            >
              Previous
            </button>
            <span>
              Page {members.current_page} of {members.last_page}
            </span>
            <button
              type="button"
              className="fi-btn fi-btn-secondary fi-btn-sm"
              disabled={members.current_page >= members.last_page}
              onClick={() => goTo(members.current_page + 1)}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const emptyForm = { name: '', email: '', phone: '', password: '', password_confirmation: '' };

function TeamForm({ token }: { token: string }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyForm);
  const [barangay, setBarangay] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const back = '/bdrrmo/team';

  useEffect(() => {
    if (!id) {
      apiRequest<TeamData>(api, {}, token)
        .then((r) => setBarangay(r.barangay))
        .catch((err) => setError(errorText(err)));
      return;
    }
    apiRequest<{ member: Member }>(api + '/' + id, {}, token)
      .then(({ member }) => {
        setBarangay(member.barangay ?? '');
        setForm({
          ...emptyForm,
          name: member.name,
          email: member.email,
          phone: member.phone ?? '',
        });
      })
      .catch((err) => setError(errorText(err)));
  }, [token, id]);

  async function save(event: FormEvent) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = await apiRequest<{ message: string }>(
        id ? api + '/' + id : api,
        { method: id ? 'PUT' : 'POST', body: JSON.stringify(form) },
        token,
      );
      navigate(back, { state: { message: result.message } });
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  const field = (name: keyof typeof emptyForm, label: string, type = 'text', required = true) => (
    <div className="fi-form-group">
      <label htmlFor={name}>{label}</label>
      <input
        id={name}
        type={type}
        className="fi-input"
        required={required}
        autoComplete={type === 'password' ? 'new-password' : undefined}
        value={form[name]}
        onChange={(e) => setForm((f) => ({ ...f, [name]: e.target.value }))}
      />
    </div>
  );

  return (
    <div className="fi-card">
      <div className="fi-card-header">
        <div>
          <h2>{id ? 'Edit Field Reporter' : 'Add Field Reporter'}</h2>
          <p>Assigned barangay: {barangay}</p>
        </div>
      </div>
      {error && <div className="fi-alert fi-alert-danger" role="alert">{error}</div>}
      <form onSubmit={save}>
        <div className="fi-form-grid">
          {field('name', 'Full Name')}
          {field('email', 'Email Address', 'email')}
          {field('phone', 'Phone Number', 'text', false)}
        </div>
        {id && <p className="fi-muted">Leave the password fields empty to keep the current one.</p>}
        <div className="fi-form-grid">
          {field('password', id ? 'New Password' : 'Password', 'password', !id)}
          {field('password_confirmation', 'Confirm Password', 'password', !id)}
        </div>
        <div className="fi-form-actions">
          <Link to={back} className="fi-btn fi-btn-secondary">
            Cancel
          </Link>
          <button type="submit" className="fi-btn fi-btn-primary" disabled={busy}>
            {id ? 'Save Changes' : 'Create Account'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function Team({ token }: { token: string }) {
  return (
    <Routes>
      <Route index element={<TeamIndex token={token} />} />
      <Route path="new" element={<TeamForm key="new" token={token} />} />
      <Route path=":id/edit" element={<TeamForm key="edit" token={token} />} />
    </Routes>
  );
}