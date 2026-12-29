import '../../styles/report-filter.css';
import { REPORT_GROUPS, inGroup } from '../../lib/reportStatus';
import '../../styles/report-detail.css';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ErrorBanner } from '../../components/ui/ErrorBanner';
import FieldReportEdit from './FieldReportEdit';
import { apiRequest, getFieldReport, listFieldReports } from '../../lib/api';
import type { FieldReport } from '../../types/fieldReport';

function formatDate(value?: string | null) {
  if (!value) return 'Not provided';
  return new Date(value).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
}
const API_ORIGIN = (import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000/api').replace(/\/api\/?$/, '');
function resolvePhotoUrl(url?: string | null): string {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
}

export default function FieldReportDetail({ token }: { token: string }) {
  const [reports, setReports] = useState<FieldReport[]>([]);
  const [selected, setSelected] = useState<FieldReport | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const { id } = useParams();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<string>(useLocation().state?.status ?? '');

  useEffect(() => {
    setSelected(null);
    setEditing(false);
    setErr(null);
    if (!id) return;
    let cancelled = false;
    getFieldReport(Number(id), token)
      .then((report) => { if (!cancelled) setSelected(report); })
      .catch((e) => { if (!cancelled) setErr((e as Error).message); });
    return () => { cancelled = true; };
  }, [id, token]);

  useEffect(() => {
    const back = () => navigate('/field-reports');
    window.addEventListener('fi:back', back);
    return () => window.removeEventListener('fi:back', back);
  }, [navigate]);


  useEffect(() => {
    setLoading(true);
    setErr(null);

    listFieldReports(token)
      .then(setReports)
      .catch((e) => setErr((e as Error).message))
      .finally(() => setLoading(false));
  }, [token]);

  const open = (reportId: number) => navigate('/field-reports/' + reportId);

  const canEditOrDelete =
    selected && !['accepted', 'approved', 'in_sitrep'].includes(selected.bdrrmo_status ?? '');

  const onEdit = () => { setEditing(true); window.scrollTo(0, 0); };
  const onSaved = async () => {
    setEditing(false);
    setSelected(await getFieldReport(selected!.id, token));
  };

  const onDelete = async () => {
    if (!selected || !confirm('Are you sure you want to delete this field report?')) return;
    setBusy(true);
    try {
      await apiRequest(`/field-reports/${selected.id}`, { method: 'DELETE' }, token);
      navigate('/field-reports');
      listFieldReports(token).then(setReports);
    } catch (e: unknown) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
      <div className="fr-card">
      {editing && selected && (
        <div style={{ marginBottom: 18 }}>
          <FieldReportEdit
            token={token}
            reportId={selected.id}
            onSaved={onSaved}
            onCancel={() => setEditing(false)}
          />
        </div>
      )}
      <ErrorBanner message={err} />
      {!id && (<>
      <div className="report-filter">
        {REPORT_GROUPS.map((g) => (
          <button key={g.label} type="button" className={filter === g.key ? 'active' : ''}
            onClick={() => setFilter(g.key)}>
            <i style={{ background: g.color }} />{g.label}
            <strong>{loading ? <LoaderCircle size={20} className="fi-spin" aria-label="Loading" /> : reports.filter((r) => inGroup(r, g.key)).length}</strong>
          </button>
        ))}
      </div>
      {!loading && !reports.length && !err ? (
        <div style={{ padding: '32px 20px', textAlign: 'center' }}>
          <h3>No reports submitted yet</h3>
          <p className="muted">Your submitted field reports will appear here.</p>
        </div>
      ) : (
        <div className="archive-table-wrap">

      <table className="archive-table">
        <thead>
          <tr>
            <th>Report ID</th>
            <th>Report Type</th>
            <th>Barangay</th>
            <th>Date Submitted</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {loading && (
            <tr>
              <td colSpan={6} style={{ textAlign: 'center', padding: 40 }}>
                <LoaderCircle size={28} className="fi-spin" aria-label="Loading reports" />
              </td>
            </tr>
          )}
          {!loading && !reports.some((r) => inGroup(r, filter)) && (<tr><td colSpan={6}>No reports with this status.</td></tr>)}
          {!loading && reports.filter((r) => inGroup(r, filter)).map((r) => (
            <tr key={r.id}>
              <td>#{r.id}</td>
              <td>{r.report_type?.name ?? 'Unknown'}</td>
              <td>{r.barangay ?? 'Not specified'}</td>
              <td>{formatDate(r.submitted_at)}</td>
              <td>
                <span className={`status-pill ${r.bdrrmo_status ?? r.status ?? 'pending'}`}>
                  {((status: string) => ({
                    awaiting_review: 'Awaiting Review',
                    accepted: 'Accepted',
                    approved: 'Approved',
                    needs_correction: 'Needs Correction',
                    in_sitrep: 'In SitRep',
                    pending: 'Pending',
                    verified: 'Verified',
                    returned: 'Returned',
                  }[status] ?? status.replaceAll('_', ' ')))(r.bdrrmo_status ?? r.status ?? 'pending')}
                </span>
              </td>
              <td>
                <button className="secondary-button" onClick={() => open(r.id)}>
                  View
                </button>
              </td>
            </tr>
          ))}
        </tbody>
        </table>
        </div>
      )}

</>)}
      {id && !selected && !err && (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <LoaderCircle size={28} className="fi-spin" aria-label="Loading report" />
        </div>
      )}

      {selected && !editing && (
        <div className="report-detail">
          <div className="archive-heading">
            <div>
              <h3>Field Report Details</h3>
              <p>{selected.report_type?.name ?? 'Unknown'}</p>
            </div>
            <button className="secondary-button" onClick={() => navigate('/field-reports')}>
              Close
            </button>
          </div>

          <p>
            Status:{' '}
            <span className={`status-pill ${selected.bdrrmo_status ?? selected.status ?? 'pending'}`}>
              {((status: string) => ({
                awaiting_review: 'Awaiting Review',
                accepted: 'Accepted',
                approved: 'Approved',
                needs_correction: 'Needs Correction',
                in_sitrep: 'In SitRep',
                pending: 'Pending',
                verified: 'Verified',
                returned: 'Returned',
                rejected: 'Rejected',
                needs_revision: 'Needs Revision',
              }[status] ?? status.replaceAll('_', ' ')))(selected.bdrrmo_status ?? selected.status ?? 'pending')}
            </span>
          </p>

          {/* General Information */}
          <div className="section">
            <h3>General Information</h3>
            <div className="detail-grid">
              <div>
                <span>Report ID</span>
                <strong>{selected.id}</strong>
              </div>
              <div>
                <span>General Area</span>
                <strong>{selected.general_area || 'Not provided'}</strong>
              </div>
              <div>
                <span>Barangay</span>
                <strong>{selected.barangay ?? 'Not identified / Not provided'}</strong>
              </div>
              <div>
                <span>Location Name / Landmark</span>
                <strong>{selected.location_name ?? 'Not provided'}</strong>
              </div>
              <div>
                <span>Location Description</span>
                <strong>{selected.location_description ?? 'Not provided'}</strong>
              </div>
              <div>
                <span>Observation Date and Time</span>
                <strong>{formatDate(selected.observed_at)}</strong>
              </div>
              <div>
                <span>Submitted At</span>
                <strong>{formatDate(selected.submitted_at)}</strong>
              </div>
            </div>
          </div>

          {/* GPS */}
          <div className="section">
            <h3>GPS Coordinates</h3>
            {selected.latitude && selected.longitude ? (
              <>
                <div className="detail-grid">
                  <div>
                    <span>Latitude</span>
                    <strong>{selected.latitude}</strong>
                  </div>
                  <div>
                    <span>Longitude</span>
                    <strong>{selected.longitude}</strong>
                  </div>
                  {selected.gps_accuracy_m && (
                    <div>
                      <span>GPS Accuracy</span>
                      <strong>{selected.gps_accuracy_m} meters</strong>
                    </div>
                  )}
                </div>
                <a
                  className="primary-button"
                  target="_blank"
                  rel="noopener"
                  href={`https://www.google.com/maps?q=${selected.latitude},${selected.longitude}`}
                >
                  View Location on Map
                </a>
              </>
            ) : (
              <p className="muted">GPS coordinates were not provided for this report.</p>
            )}
          </div>

          {/* Report Details */}
          <div className="section">
            <h3>Report Details</h3>
            {selected.values?.length ? (
              <div className="detail-grid">
                {selected.values.map((v, i) => (
                  <div key={i}>
                    <span>{v.field?.label ?? v.report_field_id}</span>
                    <strong>{String(v.value ?? 'Not provided')}</strong>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted">No dynamic field values found.</p>
            )}
          </div>

          {/* Photos */}
          <div className="section">
            <h3>Photographic Evidence</h3>
            {selected.photos?.length ? (
              <div className="photo-preview">
                {selected.photos.map((p) => (
                  <img
                    key={p.id}
                    className="photo-preview"
                    src={resolvePhotoUrl(p.photo_url)}
                    alt="Field report evidence"
                    loading="lazy"
                  />
                ))}
              </div>
            ) : (
              <p className="muted">No photos uploaded.</p>
            )}
          </div>

          {/* Actions */}
          {canEditOrDelete && (
            <div className="section">
              <div className="review-decision-actions">
                <button className="secondary-button" onClick={onEdit}>
                  Edit Report
                </button>
                <button className="review-return-button" disabled={busy} onClick={onDelete}>
                  {busy ? <LoaderCircle size={20} className="fi-spin" aria-label="Loading" /> : 'Delete Report'}
                </button>
              </div>
            </div>
          )}

          {/* Remarks */}
          <div className="section">
            <h3>Additional Remarks</h3>
            <p>{selected.remarks ?? 'No additional remarks.'}</p>
          </div>
        </div>
      )}
    </div>
);
}














