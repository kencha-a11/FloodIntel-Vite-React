import { LoaderCircle } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../lib/api';

const base = '/mdrrmo/officers';

interface Officer {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  barangay: string | null;
  is_active: boolean;
  created_at: string | null;
  updated_at: string | null;
}

interface OfficerList {
  data: Officer[];
  current_page: number;
  last_page: number;
  counts: { total: number; active: number; inactive: number };
}

function errorText(err: unknown) {
  const e = err as { message?: string; errors?: Record<string, string[]> };
  const all = Object.values(e.errors ?? {}).flat();
  return all.length ? all.join(' ') : (e.message ?? 'Request failed.');
}

const Alert = ({ text, tone = 'danger' }: { text?: string; tone?: string }) =>
  text ? (
    <div className={`fi-alert fi-alert-${tone}`} role="alert">
      {text}
    </div>
  ) : null;

const formatDate = (value: string | null) =>
  value
    ? new Date(value).toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short' })
    : 'Unavailable';

const statusBadge = (active: boolean, suffix = '') => (
  <span className={`fi-badge fi-badge-${active ? 'green' : 'gray'}`}>
    {(active ? 'Active' : 'Inactive') + suffix}
  </span>
);

function useOfficer(token: string, id: string | undefined) {
  const [officer, setOfficer] = useState<Officer>();
  const [error, setError] = useState('');
  useEffect(() => {
    if (!id) return;
    apiRequest<{ officer: Officer }>(`/mdrrmo/officers/${id}`, {}, token)
      .then((r) => setOfficer(r.officer))
      .catch((err) => setError(errorText(err)));
  }, [token, id]);
  return { officer, error };
}

function OfficerIndex({ token }: { token: string }) {
  const flash = (useLocation().state as { message?: string } | null)?.message;
  const [list, setList] = useState<OfficerList>();
  const [input, setInput] = useState('');
  const [query, setQuery] = useState({ search: '', page: 1 });
  const [message, setMessage] = useState(flash ?? '');
  const [error, setError] = useState('');

  const load = useCallback(() => {
    const params = new URLSearchParams({ search: query.search, page: String(query.page) });
    return apiRequest<OfficerList>(`/mdrrmo/officers?${params}`, {}, token)
      .then(setList)
      .catch((err) => setError(errorText(err)));
  }, [token, query]);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggle(officer: Officer) {
    const action = officer.is_active ? 'deactivate' : 'activate';
    if (!window.confirm(`Are you sure you want to ${action} this account?`)) return;
    setError('');
    try {
      const result = await apiRequest<{ message: string }>(
        `/mdrrmo/officers/${officer.id}/status`,
        { method: 'PATCH', body: JSON.stringify({ is_active: !officer.is_active }) },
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

  return (
    <div className="fi-content">
      <Alert text={message} tone="success" />
      <Alert text={error} />

      <div className="fi-stats-grid">
        {(['total', 'active', 'inactive'] as const).map((key) => (
          <div key={key} className="fi-stat-card">
            <span className="fi-stat-label">
              {key.charAt(0).toUpperCase() + key.slice(1)} Officers
            </span>
            <strong className="fi-stat-value">{list?.counts[key] ?? '–'}</strong>
          </div>
        ))}
      </div>

      <div className="fi-card">
        <div className="fi-card-header">
          <div>
            <h2>Officer Accounts</h2>
            <p>View and manage registered barangay officers.</p>
          </div>
          <Link to={`${base}/new`} className="fi-btn fi-btn-primary">
            + Add Officer
          </Link>
        </div>

        <form className="fi-filter-form" onSubmit={search}>
          <input
            type="text"
            className="fi-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Search name, email, phone, or barangay..."
          />
          <button type="submit" className="fi-btn fi-btn-primary">
            Search
          </button>
          {query.search && (
            <button
              type="button"
              className="fi-btn fi-btn-secondary"
              onClick={() => {
                setInput('');
                setQuery({ search: '', page: 1 });
              }}
            >
              Clear
            </button>
          )}
        </form>

        <div className="fi-table-wrapper">
          <table className="fi-table">
            <thead>
              <tr>
                <th>Officer</th>
                <th>Contact</th>
                <th>Assigned Barangay</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {list?.data.map((o) => (
                <tr key={o.id}>
                  <td>
                    <strong>{o.name}</strong>
                    <div className="fi-muted">{o.email}</div>
                  </td>
                  <td>{o.phone || 'Not provided'}</td>
                  <td>{o.barangay || 'Not assigned'}</td>
                  <td>{statusBadge(o.is_active)}</td>
                  <td>
                    <div className="fi-action-group">
                      <Link to={`${base}/${o.id}`} className="fi-btn fi-btn-secondary fi-btn-sm">
                        View
                      </Link>
                      <Link to={`${base}/${o.id}/edit`} className="fi-btn fi-btn-secondary fi-btn-sm">
                        Edit
                      </Link>
                      <button
                        type="button"
                        className={`fi-btn fi-btn-sm fi-btn-${o.is_active ? 'danger' : 'primary'}`}
                        onClick={() => toggle(o)}
                      >
                        {o.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {list?.data.length === 0 && (
                <tr>
                  <td colSpan={5} className="fi-empty-state">
                    No BDRRMO officer accounts found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {list && list.last_page > 1 && (
          <div className="fi-pagination">
            <button
              type="button"
              className="fi-btn fi-btn-secondary fi-btn-sm"
              disabled={list.current_page <= 1}
              onClick={() => setQuery((q) => ({ ...q, page: q.page - 1 }))}
            >
              Previous
            </button>
            <span>
              Page {list.current_page} of {list.last_page}
            </span>
            <button
              type="button"
              className="fi-btn fi-btn-secondary fi-btn-sm"
              disabled={list.current_page >= list.last_page}
              onClick={() => setQuery((q) => ({ ...q, page: q.page + 1 }))}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  barangay: '',
  password: '',
  password_confirmation: '',
};

function OfficerForm({ token }: { token: string }) {
  const { id } = useParams();
  const { officer, error: loadError } = useOfficer(token, id);

  if (loadError) return <Alert text={loadError} />;
  if (id && !officer) return <p><LoaderCircle size={20} className="fi-spin" aria-label="Loading" /></p>;

  return (
    <OfficerFormContent
      key={`${id ?? 'new'}:${officer?.id ?? ''}`}
      token={token}
      id={id}
      officer={officer}
    />
  );
}

function OfficerFormContent({
  token,
  id,
  officer,
}: {
  token: string;
  id: string | undefined;
  officer: Officer | undefined;
}) {
  const navigate = useNavigate();
  const [barangays, setBarangays] = useState<string[]>([]);
  const [form, setForm] = useState(() => ({
    ...emptyForm,
    ...(officer ? {
      name: officer.name,
      email: officer.email,
      phone: officer.phone ?? '',
      barangay: officer.barangay ?? '',
    } : {}),
  }));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    apiRequest<{ barangays: string[] }>('/mdrrmo/officers/options', {}, token)
      .then((r) => setBarangays(r.barangays))
      .catch((err) => setError(errorText(err)));
  }, [token]);

async function save(event: FormEvent) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = await apiRequest<{ message: string }>(
        id ? `/mdrrmo/officers/${id}` : '/mdrrmo/officers',
        { method: id ? 'PUT' : 'POST', body: JSON.stringify(form) },
        token,
      );
      navigate(base, { state: { message: result.message } });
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
    <div className="fi-content">
      <div className="fi-card">
        <div className="fi-card-header">
          <div>
            <h2>{id ? 'Edit Account' : 'Officer Account Information'}</h2>
            <p>
              {officer
                ? `Update the details for ${officer.name}.`
                : "Enter the officer's details and assigned barangay."}
            </p>
          </div>
          {id && (
            <Link to={`${base}/${id}`} className="fi-btn fi-btn-secondary">
              View Details
            </Link>
          )}
        </div>

        <Alert text={error} />

        <form onSubmit={save}>
          <div className="fi-form-grid">
            {field('name', 'Full Name')}
            {field('email', 'Email Address', 'email')}
            {field('phone', 'Contact Number', 'text', false)}
            <div className="fi-form-group">
              <label htmlFor="barangay">Assigned Barangay</label>
              <select
                id="barangay"
                className="fi-input"
                required
                value={form.barangay}
                onChange={(e) => setForm((f) => ({ ...f, barangay: e.target.value }))}
              >
                <option value="">Select Barangay</option>
                {barangays.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {id && (
            <>
              <div className="fi-section-divider" />
              <h3>Change Password</h3>
              <p className="fi-muted">
                Leave these fields blank if you do not want to change the password.
              </p>
            </>
          )}

          <div className="fi-form-grid">
            {field('password', id ? 'New Password' : 'Password', 'password', !id)}
            {field(
              'password_confirmation',
              id ? 'Confirm New Password' : 'Confirm Password',
              'password',
              !id,
            )}
          </div>

          <div className="fi-form-actions">
            <Link to={base} className="fi-btn fi-btn-secondary">
              Cancel
            </Link>
            <button type="submit" className="fi-btn fi-btn-primary" disabled={busy}>
              {id ? 'Save Changes' : 'Create Officer Account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function OfficerDetails({ token }: { token: string }) {
  const { id } = useParams();
  const { officer, error } = useOfficer(token, id);

  if (error) return <Alert text={error} />;
  if (!officer) return <p><LoaderCircle size={20} className="fi-spin" aria-label="Loading" /></p>;

  const details = [
    ['Full Name', officer.name],
    ['Email Address', officer.email],
    ['Contact Number', officer.phone || 'Not provided'],
    ['Assigned Barangay', officer.barangay || 'Not assigned'],
    ['Account Role', 'BDRRMO Officer'],
    ['Account Status', officer.is_active ? 'Active' : 'Inactive'],
    ['Account Created', formatDate(officer.created_at)],
    ['Last Updated', formatDate(officer.updated_at)],
  ];

  return (
    <div className="fi-content">
      <div className="fi-card">
        <div className="fi-card-header">
          <div>
            <h2>{officer.name}</h2>
            <p>BDRRMO Officer Account</p>
          </div>
          <div className="fi-action-group">
            <Link to={base} className="fi-btn fi-btn-secondary">
              Back to Officers
            </Link>
            <Link to={`${base}/${officer.id}/edit`} className="fi-btn fi-btn-primary">
              Edit Officer
            </Link>
          </div>
        </div>
        {statusBadge(officer.is_active, ' Account')}
        <div className="fi-detail-grid">
          {details.map(([label, value]) => (
            <div key={label} className="fi-detail-item">
              <span className="fi-detail-label">{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Officers({ token }: { token: string }) {
  return (
    <Routes>
      <Route index element={<OfficerIndex token={token} />} />
      <Route path="new" element={<OfficerForm key="new" token={token} />} />
      <Route path=":id" element={<OfficerDetails token={token} />} />
      <Route path=":id/edit" element={<OfficerForm key="edit" token={token} />} />
    </Routes>
  );
}
