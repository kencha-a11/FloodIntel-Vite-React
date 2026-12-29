import { LoaderCircle } from 'lucide-react';
import '../styles/bdrrmo-dashboard.css';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../lib/api';

interface Report {
  id: number;
  report_type: { name: string } | null;
  reporter: { name: string } | null;
  location_name: string | null;
  general_area: string | null;
  location_description: string | null;
  barangay: string | null;
  water_depth_m: number | string | null;
  alert_level: string | null;
  bdrrmo_status: string | null;
  submitted_at: string | null;
}

interface DashboardData {
  barangay: string;
  stats: Record<
    'sitreps_sent' | 'total_inbox' | 'awaiting_review' | 'accepted' | 'needs_correction',
    number
  >;
  recent_reports: Report[];
}

const tones: Record<string, string> = {
  awaiting_review: 'blue',
  pending: 'blue',
  submitted: 'blue',
  accepted: 'green',
  approved: 'green',
  needs_correction: 'yellow',
  needs_revision: 'yellow',
  rejected: 'red', in_sitrep: 'blue',
};

function StatusBadge({ status }: { status: string | null }) {
  const key = (status ?? '').trim().toLowerCase();
  const words = key.replace(/_/g, ' ');
  const label = key === 'in_sitrep' ? 'In SitRep' : key
    ? words.replace(/\b(review|correction|revision)\b|^./g, (m) => m[0].toUpperCase() + m.slice(1))
    : 'Unknown';
  return <span className={'fi-badge fi-badge-' + (tones[key] ?? 'gray')}>{label}</span>;
}

function ReportRow({ report }: { report: Report }) {
  const submitted = report.submitted_at ? new Date(report.submitted_at) : null;
return (
    <tr>
      <td>
        <div className="fi-bdrrmo-report-name">#{report.id}</div>
        <div className="fi-bdrrmo-report-meta">{report.report_type?.name ?? 'Field Report'}</div>
      </td>
      <td>
        <div className="fi-bdrrmo-report-name">{report.location_name || 'Unnamed Location'}</div>
        <div className="fi-bdrrmo-report-meta">
          {report.general_area || report.location_description || report.barangay}
        </div>
      </td>
      <td>{report.reporter?.name ?? 'Unknown Reporter'}</td>
      <td>
        {report.water_depth_m !== null ? (
          <div className="fi-bdrrmo-water-level">
            {Number(report.water_depth_m).toFixed(2)} m
          </div>
        ) : (
          <span className="fi-muted">Not specified</span>
        )}
        {report.alert_level && (
          <div className="fi-bdrrmo-report-meta">{report.alert_level}</div>
        )}
      </td>
      <td>
        <StatusBadge status={report.bdrrmo_status} />
      </td>
      <td>
        {submitted ? (
          <>
            <div>
              {submitted.toLocaleDateString('en-US', {
                month: 'short',
                day: '2-digit',
                year: 'numeric',
              })}
            </div>
            <div className="fi-bdrrmo-report-meta">
              {submitted.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
            </div>
          </>
        ) : (
          <span className="fi-muted">Not submitted</span>
        )}
      </td>
    </tr>
  );
}

export default function BdrrmoDashboard({ token }: { token: string }) {
  const [data, setData] = useState<DashboardData>();
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    apiRequest<DashboardData>('/bdrrmo/dashboard', {}, token)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      });
return () => {
      cancelled = true;
    };
  }, [token]);

  if (error) return <div className="error-message" role="alert">{error}</div>;
  const spin = <LoaderCircle size={22} className="fi-spin" aria-label="Loading" />;

  const s = data?.stats;
  const cards = [
    ['Total Reports', s?.total_inbox, 'All incoming field reports'],
    ['Awaiting Review', s?.awaiting_review, 'Reports requiring review'],
    ['Accepted', s?.accepted, 'Reports accepted by BDRRMO'],
    ['Needs Correction', s?.needs_correction, 'Reports requiring revision'],
  ] as const;
return (
    <div className="fi-bdrrmo-dashboard">
      <section className="fi-bdrrmo-overview">
        <div>
          <h2>Barangay Overview</h2>
          <p>
            Monitor incoming field reports and review flood-related observations in your assigned
            barangay.
          </p>
          <div className="fi-bdrrmo-location">
            <span className="fi-muted">Assigned Barangay:</span>{' '}
            <strong>{data ? data.barangay || 'Not Assigned' : spin}</strong>
          </div>
        </div>
        <div className="fi-bdrrmo-actions">
          <Link to="/bdrrmo/inbox" className="fi-btn">
            Report Inbox
          </Link>
          <Link to="/bdrrmo/team" className="fi-btn fi-btn-secondary">
            Team
          </Link>
        </div>
      </section>

      <section className="fi-card">
        <div className="fi-card-header">
          <div>
            <h2>Situational Reports</h2>
            <p className="fi-muted">
              Access the SitRep workspace and monitor submitted situational reports.
            </p>
          </div>
          <Link to="/bdrrmo/sitreps" className="fi-btn fi-btn-secondary">
            Open SitRep Workspace
          </Link>
        </div>
        <div className="fi-bdrrmo-sitrep-summary">
          <div>
            <div className="fi-stat-number">{s ? s.sitreps_sent : spin}</div>
            <div className="fi-stat-label">Submitted SitReps</div>
          </div>
          <div className="fi-bdrrmo-sitrep-description">
            Total situational reports submitted by your barangay.
          </div>
        </div>
      </section>

      <section>
        <div className="fi-page-heading">
          <div className="fi-page-heading-content">
            <h2>Report Summary</h2>
            <p>Field report activity in your assigned barangay.</p>
          </div>
        </div>
        <div className="fi-bdrrmo-stat-grid">
          {cards.map(([label, value, note], i) => {
            const status = ['', 'awaiting_review', 'accepted', 'needs_correction'][i];
            return (
              <Link key={label} to="/bdrrmo/inbox" state={{ status }}
                className="fi-stat-card fi-bdrrmo-stat-card">
                <h3><span className={'stat-dot dot-' + (status || 'all')} />{label}</h3>
                <div className="fi-stat-number">{data ? value : spin}</div>
                <p className="fi-stat-description">{note}</p>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="fi-card">
        <div className="fi-card-header">
          <div>
            <h2>Recent Field Reports</h2>
            <p className="fi-muted">
              Latest reports from your barangay, with reports awaiting review prioritized.
            </p>
          </div>
          <Link to="/bdrrmo/inbox" className="fi-btn fi-btn-secondary">
            View All Reports
          </Link>
        </div>
        {!data || data.recent_reports.length ? (
          <div className="fi-table-wrapper">
            <table className="fi-table">
              <thead>
                <tr>
                  <th>Report</th>
                  <th>Location</th>
                  <th>Reporter</th>
                  <th>Water Level</th>
                  <th>Status</th>
                  <th>Submitted</th>
                </tr>
              </thead>
              <tbody>
                {!data && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: 40 }}>
                      {spin}
                    </td>
                  </tr>
                )}
                {data?.recent_reports.map((r) => (
                  <ReportRow key={r.id} report={r} />
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="fi-empty-state">
            <h3>No Field Reports Yet</h3>
            <p>No field reports are currently available for {data.barangay || 'your barangay'}.</p>
            <Link to="/bdrrmo/inbox" className="fi-btn fi-btn-secondary">
              Open Report Inbox
            </Link>
          </div>
        )}
      </section>

    </div>
  );
}

