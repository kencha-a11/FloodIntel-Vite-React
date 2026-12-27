import { useEffect, useState } from 'react';
import { ErrorBanner } from '../../components/ui/ErrorBanner';
import FieldReportEdit from './FieldReportEdit';
import { apiRequest, getFieldReport, listFieldReports } from '../../lib/api';
import type { FieldReport } from '../../types/fieldReport';

export default function FieldReportDetail({ token }: { token: string }) {
  const [reports, setReports] = useState<FieldReport[]>([]);
  const [selected, setSelected] = useState<FieldReport | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    listFieldReports(token)
      .then(setReports)
      .catch((e) => setErr((e as Error).message));
  }, [token]);

  const open = async (id: number) => {
    setErr(null);
    try {
      setSelected(await getFieldReport(id, token));
    } catch (e: unknown) {
      setErr((e as Error).message);
    }
  };

  const canEditOrDelete =
    selected && !['accepted', 'approved', 'in_sitrep'].includes(selected.bdrrmo_status ?? '');

  const onEdit = () => setEditing(true);
  const onSaved = async () => {
    setEditing(false);
    setSelected(await getFieldReport(selected!.id, token));
  };

  const onDelete = async () => {
    if (!selected || !confirm('Are you sure you want to delete this field report?')) return;
    setBusy(true);
    try {
      await apiRequest(`/field-reports/${selected.id}`, { method: 'DELETE' }, token);
      setSelected(null);
      listFieldReports(token).then(setReports);
    } catch (e: unknown) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field-report-list">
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
      <h2>My Reports</h2>
      <ErrorBanner message={err} />
      {!reports.length && !err && <p className="muted">No reports yet.</p>}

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
          {reports.map((r) => (
            <tr key={r.id}>
              <td>#{r.id}</td>
              <td>{r.report_type?.name ?? 'Unknown'}</td>
              <td>{r.barangay ?? 'Not specified'}</td>
              <td>{r.submitted_at ?? '—'}</td>
              <td>
                <span className={`status-pill ${r.status}`}>{r.status}</span>
              </td>
              <td>
                <button className="secondary-button" onClick={() => open(r.id)}>
                  View Report
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {selected && (
        <div className="report-detail">
          <div className="archive-heading">
            <div>
              <h3>Field Report Details</h3>
              <p>{selected.report_type?.name ?? 'Unknown'}</p>
            </div>
            <button className="secondary-button" onClick={() => setSelected(null)}>
              Close
            </button>
          </div>

          <p>
            Status: <span className={`status-pill ${selected.status}`}>{selected.status}</span>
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
                <strong>{selected.observed_at ?? 'Not provided'}</strong>
              </div>
              <div>
                <span>Submitted At</span>
                <strong>{selected.submitted_at ?? 'Not provided'}</strong>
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
                    src={p.photo_url ?? ''}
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
                  {busy ? '…' : 'Delete Report'}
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
