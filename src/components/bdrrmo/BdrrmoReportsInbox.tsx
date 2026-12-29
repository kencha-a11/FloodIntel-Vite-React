import { useLocation } from 'react-router-dom';
import { useCallback, useEffect, useState } from 'react';
import { useMatch, useNavigate } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';
import { ErrorBanner } from '../../components/ui/ErrorBanner';
import { apiRequest, API_URL } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import '../../styles/reports-inbox.css';

interface BdrrmoReport {
  id: number;
  report_type?: { name: string };
  barangay: string | null;
  reporter?: { name: string };
  observed_at: string;
  submitted_at?: string | null;
  status: string;
  bdrrmo_status?: string;
  general_area?: string;
  location_name?: string | null;
  location_description?: string | null;
  remarks?: string | null;
  values?: {
    report_field_id: number;
    value: string | number | null;
    report_field?: { label: string; unit: string | null };
  }[];
  photos?: { id: number; photo_url?: string | null; original_filename?: string }[];
}
interface Paginated {
  data: BdrrmoReport[];
  last_page: number;
  total: number;
}
interface Counts {
  total_inbox: number;
  awaiting_review: number;
  accepted: number;
}

const STATUS_LABEL: Record<string, string> = {
  pending: 'Pending',
  verified: 'Verified',
  returned: 'Returned',
  awaiting_review: 'Awaiting review',
  in_sitrep: 'In SitRep',
  accepted: 'Accepted',
  needs_correction: 'Needs correction',
};
const STATUS_CLASS: Record<string, string> = {
  pending: 'pending',
  verified: 'approved',
  returned: 'needs_revision',
  awaiting_review: 'submitted',
  in_sitrep: 'completed',
  accepted: 'approved',
  needs_correction: 'needs_revision',
};

const label = (s?: string | null) => STATUS_LABEL[s ?? ''] ?? s ?? '—';
const badge = (s?: string | null) => (
  <span className={'status-pill ' + (STATUS_CLASS[s ?? ''] ?? '')}>{label(s)}</span>
);
const formatDate = (value?: string | null) =>
  value
    ? new Date(value).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })
    : '—';
const photoUrl = (url: string) =>
  /^https?:/i.test(url) ? url : API_URL.replace(/\/api$/, '') + url;
const spinner = <LoaderCircle size={24} className="fi-spin" aria-label="Loading" />;

export default function BdrrmoReportsInbox({ token }: { token: string }) {
  const navigate = useNavigate();
  const match = useMatch('/bdrrmo/inbox/:id');
  const selectedId = match ? Number(match.params.id) || null : null;
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>(useLocation().state?.status ?? '');
  const [selected, setSelected] = useState<BdrrmoReport | null>(null);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [remarks, setRemarks] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const listFetch = useFetch<Paginated>(() => {
    const qs = new URLSearchParams({ page: String(page) });
    if (statusFilter) qs.set('status', statusFilter);
    return apiRequest<Paginated>('/bdrrmo/reports?' + qs.toString(), {}, token);
  }, [token, page, statusFilter]);
  const reports = listFetch.data?.data ?? [];
  const lastPage = listFetch.data?.last_page ?? 1;
  const loading = listFetch.loading;

  const loadCounts = useCallback(() => {
    apiRequest<{ stats: Counts }>('/bdrrmo/dashboard', {}, token)
      .then((r) => setCounts(r.stats))
      .catch(() => {});
  }, [token]);
  useEffect(loadCounts, [loadCounts]);

  const getReport = useCallback(
    (id: number) =>
      apiRequest<{ report: BdrrmoReport }>('/bdrrmo/reports/' + id, {}, token),
    [token],
  );

  useEffect(() => {
    let cancelled = false;
    setSelected(null);
    setRemarks('');
    setErr(null);
    setMsg(null);
    if (!selectedId) return;
    getReport(selectedId)
      .then((res) => {
        if (!cancelled) setSelected(res.report);
      })
      .catch((e: Error) => {
        if (!cancelled) setErr(e.message);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId, getReport]);

  useEffect(() => {
    const back = () => navigate('/bdrrmo/inbox');
    window.addEventListener('fi:back', back);
    return () => window.removeEventListener('fi:back', back);
  }, [navigate]);

  const review = async (decision: 'accepted' | 'needs_correction') => {
    if (!selectedId) return;
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      await apiRequest(
        '/bdrrmo/reports/' + selectedId + '/review',
        { method: 'POST', body: JSON.stringify({ decision, remarks }) },
        token,
      );
      setMsg(decision === 'accepted' ? 'Report approved.' : 'Report returned for correction.');
      listFetch.refetch();
      loadCounts();
      setSelected((await getReport(selectedId)).report);
    } catch (e: unknown) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const filters = [
    ['', 'All reports', counts?.total_inbox],
    ['awaiting_review', 'Awaiting review', counts?.awaiting_review],
    ['accepted', 'Accepted', counts?.accepted],
    ['needs_correction', 'Needs correction', counts ? (counts as { needs_correction?: number }).needs_correction ?? '-' : undefined],
  ] as const;

  return (
    <div className={selectedId ? 'inbox-page has-report' : 'inbox-page'}>

      <ErrorBanner message={err} />
      {msg && <div className="success-message">{msg}</div>}

      <section className="fi-simple-section inbox-status">
        <div className="fi-simple-section-heading">
          <div>
            <h3>Report Review Status</h3>
            <p>Select a status to filter the queue.</p>
          </div>
        </div>
        <div className="fi-review-summary">
          {filters.map(([key, text, count]) => (
            <div key={text} className={statusFilter === key ? 'active' : ''}>
              <button type="button" onClick={() => { setPage(1); setStatusFilter(key); }}>
                <span className={'fi-simple-status fi-status-' +
                  (key === 'awaiting_review' ? 'pending' : key || 'all')} />
                {text}
                <strong>{count ?? spinner}</strong>
              </button>
            </div>
          ))}
        </div>
      </section>

      <div className="inbox-layout">
        <div className="inbox-card inbox-queue">
          <div className="inbox-head">
            <h3>Queue</h3>
            <span className="inbox-muted">
              Page {page} of {lastPage}
            </span>
          </div>

          <div className="inbox-list">
            {loading && <div className="inbox-empty">{spinner}</div>}
            {!loading && !reports.length && (
              <div className="inbox-empty">No reports match this filter.</div>
            )}
            {!loading &&
              reports.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className={selectedId === r.id ? 'inbox-item selected' : 'inbox-item'}
                  onClick={() => navigate('/bdrrmo/inbox/' + r.id)}
                >
                  <span className="inbox-row">
                    <strong>Report #{r.id}</strong>
                    {badge(r.bdrrmo_status ?? r.status)}
                  </span>
                  <span>{r.report_type?.name ?? 'Unspecified report type'}</span>
                  <span className="inbox-muted">
                    {r.reporter?.name ?? 'Unknown'} · {formatDate(r.observed_at)}
                  </span>
                </button>
              ))}
          </div>

          {lastPage > 1 && (
            <div className="inbox-row inbox-pages">
              <button
                type="button"
                className="secondary-button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Prev
              </button>
              <span className="inbox-muted">
                {page} / {lastPage}
              </span>
              <button
                type="button"
                className="secondary-button"
                disabled={page >= lastPage}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          )}
        </div>

        <div className="inbox-card inbox-detail">
          {!selectedId && (
            <div className="inbox-empty">
              <strong>Select a report</strong>
              <p>Pick a report from the queue to see its details and review it.</p>
            </div>
          )}
          {selectedId && !selected && !err && <div className="inbox-empty">{spinner}</div>}
          {selected && (
            <>
              <div className="inbox-head">
                <div>
                  <h3>Field Report #{selected.id}</h3>
                  <span className="inbox-muted">
                    {selected.report_type?.name ?? 'Unspecified report type'}
                  </span>
                </div>
                {badge(selected.bdrrmo_status ?? selected.status)}
              </div>

              <dl className="inbox-grid">
                {[
                  ['Barangay', selected.barangay ?? '—'],
                  ['Reporter', selected.reporter?.name ?? 'Unknown'],
                  ['Observed', formatDate(selected.observed_at)],
                  ['Submitted', formatDate(selected.submitted_at)],
                  ['Status', label(selected.status)],
                  ['BDRRMO', label(selected.bdrrmo_status)],
                ].map(([term, value]) => (
                  <div key={term}>
                    <dt>{term}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>

              <dl className="inbox-block">
                {[
                  ['General area', selected.general_area],
                  ['Location', selected.location_name ?? selected.location_description],
                  ['Reporter remarks', selected.remarks],
                ]
                  .filter(([, value]) => value)
                  .map(([term, value]) => (
                    <div key={term}>
                      <dt>{term}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
              </dl>

              {!!selected.values?.length && (
                <div className="inbox-block">
                  <h4>Reported values</h4>
                  <dl className="inbox-grid">
                    {selected.values.map((v, i) => (
                      <div key={i}>
                        <dt>
                          {v.report_field?.label ?? 'Field #' + v.report_field_id}
                          {v.report_field?.unit ? ' (' + v.report_field.unit + ')' : ''}
                        </dt>
                        <dd>{String(v.value ?? '—')}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              {!!selected.photos?.length && (
                <div className="inbox-block">
                  <h4>Photos</h4>
                  <div className="inbox-photos">
                    {selected.photos.map((p) =>
                      p.photo_url ? (
                        <a key={p.id} href={photoUrl(p.photo_url)} target="_blank" rel="noreferrer">
                          <img
                            src={photoUrl(p.photo_url)}
                            alt={p.original_filename ?? 'Report photo'}
                          />
                        </a>
                      ) : (
                        <span key={p.id} className="inbox-muted">
                          Unavailable: {p.original_filename}
                        </span>
                      ),
                    )}
                  </div>
                </div>
              )}

              <div className="inbox-block">
                {selected.bdrrmo_status === 'awaiting_review' ? (
                  <>
                    <h4>Decision</h4>
                    <label className="inbox-muted" htmlFor="inbox-remarks">
                      Remarks (required when returning for correction)
                    </label>
                    <textarea
                      id="inbox-remarks"
                      value={remarks}
                      maxLength={5000}
                      onChange={(e) => setRemarks(e.target.value)}
                    />
                    <div className="inbox-actions">
                      <button
                        type="button"
                        className="review-return-button"
                        disabled={busy}
                        onClick={() => review('needs_correction')}
                      >
                        {busy ? <LoaderCircle size={20} className="fi-spin" aria-label="Loading" /> : 'Return for correction'}
                      </button>
                      <button
                        type="button"
                        className="review-approve-button"
                        disabled={busy}
                        onClick={() => review('accepted')}
                      >
                        {busy ? <LoaderCircle size={20} className="fi-spin" aria-label="Loading" /> : 'Accept'}
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <h4>Review result</h4>
                    <p>Current status: {label(selected.bdrrmo_status)}</p>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

