import { useCallback, useState } from 'react';
import { ErrorBanner } from '../../components/ui/ErrorBanner';
import { apiRequest } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';

interface ReportField {
  id: number;
  field_key: string;
  label: string;
  unit: string | null;
}
interface ReportValue {
  report_field_id: number;
  value: string | number | null;
  report_field?: ReportField;
}
interface ReportPhoto {
  id: number;
  disk?: string;
  file_path?: string;
  original_filename?: string;
  is_primary?: boolean;
}
interface BdrrmoReport {
  id: number;
  report_type?: { name: string; slug?: string };
  barangay: string | null;
  reporter?: { name: string; email?: string };
  observed_at: string;
  submitted_at?: string | null;
  status: string;
  bdrrmo_status?: string;
  general_area?: string;
  location_name?: string | null;
  location_description?: string | null;
  remarks?: string | null;
  values?: ReportValue[];
  photos?: ReportPhoto[];
}
interface Paginated<T> {
  current_page: number;
  data: T[];
  last_page: number;
  total: number;
  next_page_url: string | null;
  prev_page_url: string | null;
}
interface DetailResponse {
  report: BdrrmoReport;
  bdrrmo_status: string;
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
const badge = (s?: string | null) => (
  <span className={`status-pill ${STATUS_CLASS[s ?? ''] ?? ''}`}>
    {STATUS_LABEL[s ?? ''] ?? s ?? '—'}
  </span>
);

export default function BdrrmoReportsInbox({ token }: { token: string }) {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selected, setSelected] = useState<BdrrmoReport | null>(null);
  const [remarks, setRemarks] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const listFetch = useFetch<Paginated<BdrrmoReport>>(
    () => {
      const qs = new URLSearchParams();
      qs.set('page', String(page));
      if (statusFilter) qs.set('status', statusFilter);
      return apiRequest<Paginated<BdrrmoReport>>(`/bdrrmo/reports?${qs}`, {}, token);
    },
    [token, page, statusFilter],
  );
  const reports = listFetch.data?.data ?? [];
  const lastPage = listFetch.data?.last_page ?? 1;
  const total = listFetch.data?.total ?? 0;
  const loading = listFetch.loading;
  const loadList = useCallback(() => listFetch.refetch(), [listFetch]);

  const openReport = (id: number) => {
    setSelectedId(id);
    setSelected(null);
    setErr(null);
    setMsg(null);
    setRemarks('');
    apiRequest<DetailResponse>(`/bdrrmo/reports/${id}`, {}, token)
      .then((res) => setSelected(res.report))
      .catch((e) => setErr((e as Error).message));
  };

  const review = async (decision: 'accepted' | 'needs_correction') => {
    if (!selectedId) return;
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      await apiRequest(
        `/bdrrmo/reports/${selectedId}/review`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ decision, remarks }),
        },
        token,
      );
      setMsg(decision === 'accepted' ? 'Report approved.' : 'Report returned for correction.');
      loadList();
      openReport(selectedId);
    } catch (e: unknown) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const canReview = selected?.bdrrmo_status === 'awaiting_review';

  return (
    <section className="page-content">
      <div className="review-workspace">
        <div className="review-intro">
          <div>
            <span className="card-kicker">BDRRMO WORKSPACE</span>
            <h2>Reports Inbox</h2>
            <p>Review field reports submitted from your assigned barangay.</p>
          </div>
        </div>

        <ErrorBanner message={err} />
        {msg && <div className="success-message generator-message">{msg}</div>}

        <div className="review-counts">
          <button
            className={statusFilter === '' ? 'active' : ''}
            onClick={() => {
              setPage(1);
              setStatusFilter('');
            }}
          >
            <strong>{total}</strong>
            <span>All reports</span>
          </button>
          <button
            className={statusFilter === 'awaiting_review' ? 'active' : ''}
            onClick={() => {
              setPage(1);
              setStatusFilter('awaiting_review');
            }}
          >
            <strong>—</strong>
            <span>Awaiting review</span>
          </button>
          <button
            className={statusFilter === 'accepted' ? 'active' : ''}
            onClick={() => {
              setPage(1);
              setStatusFilter('accepted');
            }}
          >
            <strong>—</strong>
            <span>Accepted</span>
          </button>
        </div>

        <div className="review-layout">
          <div className="review-queue">
            <div className="review-section-heading">
              <div>
                <h3>Queue</h3>
                <p>
                  Page {page} of {lastPage}
                </p>
              </div>
              <span className="review-total">{total}</span>
            </div>

            {loading && <div className="archive-loading">Loading…</div>}
            {!loading && !reports.length && (
              <div className="generator-empty">No reports match this filter.</div>
            )}

            <div className="review-record-list">
              {reports.map((r) => (
                <button
                  key={r.id}
                  className={`review-record${selectedId === r.id ? ' selected' : ''}`}
                  onClick={() => openReport(r.id)}
                >
                  <div className="review-record-top">
                    <strong>Field Report #{r.id}</strong>
                    <span className="review-record-barangay">{r.barangay ?? '—'}</span>
                  </div>
                  <div className="review-record-meta">
                    {r.report_type?.name ?? 'Unspecified report type'}
                  </div>
                  <div className="review-record-meta">
                    <span className="review-record-creator">{r.reporter?.name ?? 'Unknown'}</span>
                    {' · '}
                    <span className="review-record-date">{r.observed_at}</span>
                  </div>
                  <div>{badge(r.bdrrmo_status ?? r.status)}</div>
                </button>
              ))}
            </div>

            {lastPage > 1 && (
              <div className="review-pagination">
                <button
                  className="secondary-button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Prev
                </button>
                <span>
                  {page} / {lastPage}
                </span>
                <button
                  className="secondary-button"
                  disabled={page >= lastPage}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </div>

          <div className="review-detail">
            {!selectedId && (
              <div className="review-detail-empty">
                <div>
                  <strong>Select a report</strong>
                  <p>Pick a field report from the queue to inspect its details and review it.</p>
                </div>
              </div>
            )}
            {selectedId && !selected && <div className="archive-loading">Loading report…</div>}
            {selected && (
              <>
                <div className="review-detail-heading">
                  <div>
                    <h3>Field Report #{selected.id}</h3>
                    <p>{selected.report_type?.name ?? 'Unspecified report type'}</p>
                  </div>
                  {badge(selected.bdrrmo_status ?? selected.status)}
                </div>

                <div className="detail-grid review-summary-grid">
                  <div>
                    <span>Barangay</span>
                    <strong>{selected.barangay ?? '—'}</strong>
                  </div>
                  <div>
                    <span>Reporter</span>
                    <strong>{selected.reporter?.name ?? 'Unknown'}</strong>
                  </div>
                  <div>
                    <span>Observed</span>
                    <strong>{selected.observed_at}</strong>
                  </div>
                  <div>
                    <span>Submitted</span>
                    <strong>{selected.submitted_at ?? '—'}</strong>
                  </div>
                  <div>
                    <span>Status</span>
                    <strong>{STATUS_LABEL[selected.status] ?? selected.status}</strong>
                  </div>
                  <div>
                    <span>BDRRMO</span>
                    <strong>
                      {STATUS_LABEL[selected.bdrrmo_status ?? ''] ?? selected.bdrrmo_status ?? '—'}
                    </strong>
                  </div>
                </div>

                {selected.general_area && (
                  <div className="review-narrative">
                    <h4>General area</h4>
                    <p>{selected.general_area}</p>
                  </div>
                )}
                {(selected.location_name || selected.location_description) && (
                  <div className="review-narrative">
                    <h4>Location</h4>
                    <p>{selected.location_name ?? selected.location_description}</p>
                  </div>
                )}
                {selected.remarks && (
                  <div className="review-narrative">
                    <h4>Reporter remarks</h4>
                    <p>{selected.remarks}</p>
                  </div>
                )}

                {!!selected.values?.length && (
                  <div className="review-dynamic-values">
                    <strong>Reported values</strong>
                    <dl>
                      {selected.values.map((v, i) => (
                        <div key={i}>
                          <dt>
                            {v.report_field?.label ?? `Field #${v.report_field_id}`}
                            {v.report_field?.unit ? ` (${v.report_field.unit})` : ''}
                          </dt>
                          <dd>{String(v.value)}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}

                {!!selected.photos?.length && (
                  <div className="review-photo-list">
                    <strong>Photos</strong>
                    <div>
                      {selected.photos.map((p) => (
                        <span key={p.id}>{p.original_filename ?? p.file_path}</span>
                      ))}
                    </div>
                  </div>
                )}

                {canReview ? (
                  <div className="review-decision-panel">
                    <h4>Decision</h4>
                    <label>
                      Remarks <span>(required when returning for correction)</span>
                      <textarea
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        maxLength={5000}
                      />
                    </label>
                    <div className="review-decision-actions">
                      <button
                        className="review-return-button"
                        disabled={busy}
                        onClick={() => review('needs_correction')}
                      >
                        {busy ? '…' : 'Return for correction'}
                      </button>
                      <button
                        className="review-approve-button"
                        disabled={busy}
                        onClick={() => review('accepted')}
                      >
                        {busy ? '…' : 'Accept'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="review-decision-panel">
                    <h4>Review result</h4>
                    <p>
                      {selected.bdrrmo_status === 'accepted'
                        ? 'Accepted by BDRRMO.'
                        : selected.bdrrmo_status === 'needs_correction'
                          ? 'Returned to the reporter for correction.'
                          : `Current status: ${selected.bdrrmo_status ?? '—'}`}
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
