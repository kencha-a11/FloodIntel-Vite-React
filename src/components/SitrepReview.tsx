import { LoaderCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';

type ReviewFilter = 'pending' | 'reviewed' | 'all';

interface Person {
  id?: number;
  name: string;
  email?: string;
}

interface ReportPhoto {
  id: number;
  url?: string;
  photo_url?: string;
  path?: string;
}

interface ReportValue {
  id: number;
  value: unknown;
  report_field?: {
    label?: string;
    name?: string;
    field_key?: string;
  };
}

interface FieldReport {
  id: number;
  barangay: string;
  location_name?: string | null;
  location_description?: string | null;
  water_depth_m?: string | number | null;
  affected_families?: number | null;
  affected_individuals?: number | null;
  remarks?: string | null;
  observed_at?: string | null;
  submitted_at?: string | null;
  report_type?: { name: string };
  reporter?: Person;
  photos?: ReportPhoto[];
  values?: ReportValue[];
}

interface BarangaySitrep {
  id: number;
  reference: string;
  barangay: string;
  report_count: number;
  field_reports_count: number;
  families: number;
  worst_level: string | null;
  evacuation_needed: boolean;
  evacuation_status: string | null;
  vulnerable_residents: number;
  narrative: string;
  status: string;
  submitted_at: string | null;
  review_remarks: string | null;
  reviewed_at: string | null;
  creator?: Person;
  reviewer?: Person;
  field_reports?: FieldReport[];
}

interface QueueResponse {
  data: BarangaySitrep[];
  current_page: number;
  last_page: number;
  total: number;
  counts: {
    pending: number;
    reviewed: number;
    all: number;
  };
}

interface DetailResponse {
  sitrep: BarangaySitrep;
}

interface Props {
  token: string;
}

function formatDate(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function statusLabel(status: string) {
  return status.replaceAll('_', ' ');
}

export default function SitrepReview({ token }: Props) {
  const [filter, setFilter] = useState<ReviewFilter>('pending');
  const [records, setRecords] = useState<BarangaySitrep[]>([]);
  const [counts, setCounts] = useState({ pending: 0, reviewed: 0, all: 0 });
  const [selected, setSelected] = useState<BarangaySitrep | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);

  const loadQueue = useCallback(
    async (requestedPage = 1) => {
      setLoading(true);
      setError('');

      try {
        const result = await apiRequest<QueueResponse>(
          `/mdrrmo/sitreps?status=${filter}&page=${requestedPage}`,
          {},
          token,
        );

        setRecords(result.data ?? []);
        setCounts(result.counts ?? { pending: 0, reviewed: 0, all: 0 });
        setPage(result.current_page ?? 1);
        setLastPage(result.last_page ?? 1);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load barangay SitReps.');
      } finally {
        setLoading(false);
      }
    },
    [filter, token],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadQueue(1);
  }, [loadQueue]);

  async function openDetail(record: BarangaySitrep) {
    setSelected(null);
    setRemarks('');
    setMessage('');
    setError('');
    setDetailLoading(true);

    try {
      const result = await apiRequest<DetailResponse>(`/mdrrmo/sitreps/${record.id}`, {}, token);
      setSelected(result.sitrep);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load SitRep details.');
    } finally {
      setDetailLoading(false);
    }
  }

  async function submitDecision(decision: 'approved' | 'needs_revision') {
    if (!selected) return;

    if (decision === 'needs_revision' && !remarks.trim()) {
      setError('Remarks are required when returning a SitRep for revision.');
      return;
    }

    setSubmitting(true);
    setError('');
    setMessage('');

    try {
      const result = await apiRequest<{ message: string; sitrep: BarangaySitrep }>(
        `/mdrrmo/sitreps/${selected.id}/review`,
        {
          method: 'POST',
          body: JSON.stringify({
            decision,
            remarks: remarks.trim() || null,
          }),
        },
        token,
      );

      setMessage(result.message);
      setSelected(result.sitrep);
      await loadQueue(page);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit the review decision.');
    } finally {
      setSubmitting(false);
    }
  }

  const isReviewable = selected ? ['submitted', 'resubmitted'].includes(selected.status) : false;

  return (
    <div className="review-workspace">
      <div className="review-intro">
        <div>
          <span className="card-kicker">MUNICIPAL OPERATIONS</span>
          <h2>Barangay SitRep Review</h2>
          <p>
            Review BDRRMO submissions, inspect their supporting field reports, and approve or return
            them for revision.
          </p>
        </div>
        <button
          type="button"
          className="archive-refresh"
          onClick={() => void loadQueue(page)}
          disabled={loading}
        >
          {loading ? 'Refreshing...' : 'Refresh queue'}
        </button>
      </div>

      <div className="review-counts">
        <button
          type="button"
          className={filter === 'pending' ? 'active' : ''}
          onClick={() => {
            setFilter('pending');
            setSelected(null);
            setMessage('');
          }}
        >
          <strong>{counts.pending}</strong>
          <span>Pending review</span>
        </button>
        <button
          type="button"
          className={filter === 'reviewed' ? 'active' : ''}
          onClick={() => {
            setFilter('reviewed');
            setSelected(null);
            setMessage('');
          }}
        >
          <strong>{counts.reviewed}</strong>
          <span>Reviewed</span>
        </button>
        <button
          type="button"
          className={filter === 'all' ? 'active' : ''}
          onClick={() => {
            setFilter('all');
            setSelected(null);
            setMessage('');
          }}
        >
          <strong>{counts.all}</strong>
          <span>All submissions</span>
        </button>
      </div>

      {error && (
        <div className="error-message" role="alert">
          {error}
        </div>
      )}
      {message && (
        <div className="success-message" role="status">
          {message}
        </div>
      )}

      <div className="review-layout">
        <section className="review-queue">
          <div className="review-section-heading">
            <div>
              <h3>
                {filter === 'pending'
                  ? 'Awaiting review'
                  : filter === 'reviewed'
                    ? 'Reviewed submissions'
                    : 'All barangay submissions'}
              </h3>
              <p>
                {records.length} displayed · {filter} records
              </p>
            </div>
            <span className="review-total">{records.length}</span>
          </div>

          {loading ? (
            <div className="generator-empty"><LoaderCircle size={20} className="fi-spin" aria-label="Loading" /></div>
          ) : records.length === 0 ? (
            <div className="generator-empty">
              <strong>No submissions found.</strong>
              <p>Barangay SitReps matching this filter will appear here.</p>
            </div>
          ) : (
            <div className="review-record-list">
              {records.map((record) => (
                <button
                  type="button"
                  className={`review-record ${selected?.id === record.id ? 'selected' : ''}`}
                  key={record.id}
                  onClick={() => void openDetail(record)}
                >
                  <span className="review-record-top">
                    <strong>{record.reference}</strong>
                    <span className={`status-pill ${record.status}`}>
                      {statusLabel(record.status)}
                    </span>
                  </span>
                  <span className="review-record-barangay">{record.barangay}</span>
                  <span className="review-record-meta">
                    {record.field_reports_count ?? record.report_count} field reports ·{' '}
                    {record.families ?? 0} affected families
                  </span>
                  <span className="review-record-date">
                    Submitted {formatDate(record.submitted_at)}
                  </span>
                  <span className="review-record-creator">
                    Prepared by {record.creator?.name ?? 'Unknown'}
                  </span>
                </button>
              ))}
            </div>
          )}

          {!loading && lastPage > 1 && (
            <div className="review-pagination">
              <button
                type="button"
                className="secondary-button"
                disabled={page <= 1}
                onClick={() => void loadQueue(page - 1)}
              >
                Previous
              </button>
              <span>
                Page {page} of {lastPage}
              </span>
              <button
                type="button"
                className="secondary-button"
                disabled={page >= lastPage}
                onClick={() => void loadQueue(page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </section>

        <section className="review-detail">
          {detailLoading ? (
            <div className="generator-empty"><LoaderCircle size={20} className="fi-spin" aria-label="Loading" /></div>
          ) : !selected ? (
            <div className="review-detail-empty">
              <strong>Select a barangay SitRep</strong>
              <p>Submission details and linked field reports will appear here.</p>
            </div>
          ) : (
            <>
              <div className="review-detail-heading">
                <div>
                  <span className="card-kicker">SUBMISSION DETAILS</span>
                  <h3>{selected.reference}</h3>
                  <p>{selected.barangay}</p>
                </div>
                <span className={`status-pill ${selected.status}`}>
                  {statusLabel(selected.status)}
                </span>
              </div>

              <div className="detail-grid review-summary-grid">
                <div>
                  <span>Field reports</span>
                  <strong>{selected.field_reports?.length ?? selected.report_count}</strong>
                </div>
                <div>
                  <span>Affected families</span>
                  <strong>{selected.families ?? 0}</strong>
                </div>
                <div>
                  <span>Worst flood level</span>
                  <strong>{selected.worst_level || 'Not specified'}</strong>
                </div>
                <div>
                  <span>Evacuation needed</span>
                  <strong>{selected.evacuation_needed ? 'Yes' : 'No'}</strong>
                </div>
                <div>
                  <span>Vulnerable residents</span>
                  <strong>{selected.vulnerable_residents ?? 0}</strong>
                </div>
                <div>
                  <span>Evacuation status</span>
                  <strong>{selected.evacuation_status || 'Not specified'}</strong>
                </div>
              </div>

              <div className="review-narrative">
                <h4>Barangay narrative</h4>
                <p>{selected.narrative || 'No narrative provided.'}</p>
              </div>

              <div className="review-submission-meta">
                <span>Submitted: {formatDate(selected.submitted_at)}</span>
                <span>Prepared by: {selected.creator?.name ?? 'Unknown'}</span>
                {selected.reviewed_at && <span>Reviewed: {formatDate(selected.reviewed_at)}</span>}
                {selected.reviewer?.name && <span>Reviewer: {selected.reviewer.name}</span>}
              </div>

              {selected.review_remarks && (
                <div className="review-previous-remarks">
                  <strong>Previous review remarks</strong>
                  <p>{selected.review_remarks}</p>
                </div>
              )}

              <div className="review-linked-reports">
                <div className="review-section-heading">
                  <div>
                    <h4>Supporting field reports</h4>
                    <p>Reports included in this barangay SitRep.</p>
                  </div>
                  <span className="review-total">{selected.field_reports?.length ?? 0}</span>
                </div>

                {!selected.field_reports?.length ? (
                  <div className="generator-empty">No linked field reports were returned.</div>
                ) : (
                  selected.field_reports.map((report) => (
                    <article className="review-field-report" key={report.id}>
                      <div className="review-field-report-heading">
                        <div>
                          <strong>Field Report #{report.id}</strong>
                          <span>{report.report_type?.name ?? 'Unspecified report type'}</span>
                        </div>
                        <span className="review-field-report-barangay">{report.barangay}</span>
                      </div>

                      <div className="review-field-report-meta">
                        <span>Reporter: {report.reporter?.name ?? 'Unknown'}</span>
                        <span>
                          Location:{' '}
                          {report.location_name || report.location_description || 'Not specified'}
                        </span>
                        <span>Observed: {formatDate(report.observed_at)}</span>
                        <span>Submitted: {formatDate(report.submitted_at)}</span>
                        <span>
                          Water depth:{' '}
                          {report.water_depth_m != null
                            ? `${report.water_depth_m} m`
                            : 'Not recorded'}
                        </span>
                        <span>Affected families: {report.affected_families ?? '—'}</span>
                        <span>Affected individuals: {report.affected_individuals ?? '—'}</span>
                      </div>

                      {report.remarks && (
                        <p className="review-field-report-remarks">{report.remarks}</p>
                      )}

                      {!!report.values?.length && (
                        <div className="review-dynamic-values">
                          <strong>Submitted form data</strong>
                          <dl>
                            {report.values.map((item) => (
                              <div key={item.id}>
                                <dt>
                                  {item.report_field?.label ??
                                    item.report_field?.name ??
                                    item.report_field?.field_key ??
                                    'Field'}
                                </dt>
                                <dd>{displayValue(item.value)}</dd>
                              </div>
                            ))}
                          </dl>
                        </div>
                      )}

                      {!!report.photos?.length && (
                        <div className="review-photo-list">
                          <strong>Attached photos</strong>
                          <div>
                            {report.photos.map((photo) => {
                              const url = photo.url ?? photo.photo_url;
                              return url ? (
                                <a key={photo.id} href={url} target="_blank" rel="noreferrer">
                                  View photo {photo.id}
                                </a>
                              ) : (
                                <span key={photo.id}>Photo {photo.id}</span>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </article>
                  ))
                )}
              </div>

              {isReviewable && (
                <div className="review-decision-panel">
                  <h4>Review decision</h4>
                  <label htmlFor="review-remarks">
                    Remarks <span>(required for revision)</span>
                  </label>
                  <textarea
                    id="review-remarks"
                    rows={4}
                    maxLength={5000}
                    value={remarks}
                    onChange={(event) => setRemarks(event.target.value)}
                    placeholder="Enter findings or explain what the BDRRMO must correct..."
                  />
                  <div className="review-decision-actions">
                    <button
                      type="button"
                      className="review-return-button"
                      disabled={submitting}
                      onClick={() => void submitDecision('needs_revision')}
                    >
                      {submitting ? 'Submitting...' : 'Return for revision'}
                    </button>
                    <button
                      type="button"
                      className="review-approve-button"
                      disabled={submitting}
                      onClick={() => void submitDecision('approved')}
                    >
                      {submitting ? 'Submitting...' : 'Approve SitRep'}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
