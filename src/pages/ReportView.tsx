import { LoaderCircle } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../lib/api';

type Item = [string, ReactNode];

interface Report {
  id: number;
  information: Record<string, string>;
  location: Record<string, string>;
  observations: Record<string, string>;
  latitude: number | string | null;
  longitude: number | string | null;
  fields: { label: string; value: unknown }[];
  photos: { url: string | null; name: string }[];
  reviews: { decision: string; remarks: string; reviewed_at: string }[];
}

const styles = [
  '.fi-report-details-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px}',
  '.fi-report-details-grid>div{min-width:0}',
  '.fi-report-details-grid strong{display:block;overflow-wrap:anywhere}',
  '.fi-report-field-item{padding:16px 0;border-bottom:1px solid var(--fi-border)}',
  '.fi-report-field-item:last-child{border-bottom:none}',
  '.fi-report-photo-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:15px}',
  '.fi-report-photo img{display:block;width:100%;height:180px;object-fit:cover;border-radius:8px}',
  '@media (max-width:650px){.fi-report-details-grid{grid-template-columns:1fr}}',
].join('');

function Panel({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <div className="fi-panel">
      <div className="fi-panel-header">
        <div>
          <h2>{title}</h2>
          <p>{note}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

function Grid({ items }: { items: Item[] }) {
  return (
    <div className="fi-report-details-grid">
      {items.map(([label, value]) => (
        <div key={label}>
          <label className="fi-label">{label}</label>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}

const Empty = ({ text }: { text: string }) => (
  <div className="fi-empty-state">
    <p>{text}</p>
  </div>
);

const show = (value: unknown) =>
  value !== null && typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value ?? 'N/A');

export default function ReportView({ token }: { token: string }) {
  const { id } = useParams();
  const [report, setReport] = useState<Report>();
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    apiRequest<{ report: Report }>('/mdrrmo/reports/' + id, {}, token)
      .then((r) => {
        if (!cancelled) setReport(r.report);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [token, id]);

  if (error) return <div className="error-message" role="alert">{error}</div>;
  if (!report) return <p><LoaderCircle size={20} className="fi-spin" aria-label="Loading" /></p>;

  const hasGps = report.latitude !== null && report.longitude !== null;

  return (
    <div className="fi-dashboard">
      <style>{styles}</style>
      <div className="fi-dashboard-actions">
        <Link to="/dashboard" className="fi-button fi-button-secondary">
          Back to MDRRMO Dashboard
        </Link>
      </div>

      <Panel
        title={'Report Information #' + report.id}
        note="Basic information about the submitted field report."
      >
        <Grid items={Object.entries(report.information)} />
      </Panel>

      <Panel title="Location Information" note="Reported incident location and GPS coordinates.">
        <Grid items={Object.entries(report.location)} />
        {hasGps && (
          <p>
            <a
              href={'https://www.google.com/maps?q=' + report.latitude + ',' + report.longitude}
              target="_blank"
              rel="noopener noreferrer"
              className="fi-button fi-button-secondary"
            >
              Open Location in Google Maps
            </a>
          </p>
        )}
      </Panel>

      <Panel
        title="Flood Observation Details"
        note="Recorded flood conditions and affected population information."
      >
        <Grid items={Object.entries(report.observations)} />
      </Panel>

      <Panel
        title="Additional Report Fields"
        note="Additional information submitted through the report form."
      >
        {report.fields.map((f, i) => (
          <div key={i} className="fi-report-field-item">
            <strong>{f.label}</strong>
            <p style={{ whiteSpace: 'pre-wrap' }}>{show(f.value)}</p>
          </div>
        ))}
        {!report.fields.length && <Empty text="No additional fields submitted." />}
      </Panel>

      <Panel title="Uploaded Photos" note="Photographic evidence attached to this field report.">
        <div className="fi-report-photo-grid">
          {report.photos.map((p, i) =>
            p.url ? (
              <a
                key={i}
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                className="fi-report-photo"
              >
                <img src={p.url} alt="Field report" loading="lazy" />
              </a>
            ) : (
              <p key={i} className="fi-muted">
                Image unavailable: {p.name}
              </p>
            ),
          )}
        </div>
        {!report.photos.length && <Empty text="No photos uploaded." />}
      </Panel>

      <Panel title="Review History" note="Previous review records associated with this field report.">
        {report.reviews.map((r, i) => (
          <div key={i} className="fi-report-field-item">
            <strong>{r.decision}</strong>
            <p>{r.remarks}</p>
            <span className="fi-muted">{r.reviewed_at}</span>
          </div>
        ))}
        {!report.reviews.length && <Empty text="This report has not been reviewed." />}
      </Panel>

      <div className="fi-panel">
        <strong>Read-only inspection</strong>
        <p className="fi-muted">
          Individual field reports are reviewed by the BDRRMO. Municipal validation is performed
          through submitted barangay situational reports.
        </p>
      </div>
    </div>
  );
}