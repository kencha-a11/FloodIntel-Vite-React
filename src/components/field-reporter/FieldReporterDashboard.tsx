import { useEffect, useState } from 'react';
import { apiRequest, getReportTypes, listFieldReports } from '../../lib/api';
import type { FieldReport, ReportType } from '../../types/fieldReport';

interface Stats {
  total: number;
  awaiting_review: number;
  accepted: number;
  this_week: number;
}

export default function FieldReporterDashboard({
  token,
  onOpenModule,
}: {
  token: string;
  onOpenModule: (m: string, reportTypeId?: number) => void;
}) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [types, setTypes] = useState<ReportType[]>([]);
  const [recent, setRecent] = useState<FieldReport[]>([]);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<Stats>('/field-reports/stats', {}, token)
      .then(setStats)
      .catch((e) => setErr(e.message));
    getReportTypes(token)
      .then(setTypes)
      .catch((e) => setErr(e.message));
    listFieldReports(token)
      .then((r) => setRecent(r.slice(0, 8)))
      .catch(() => {});
  }, [token]);

  return (
    <div className="field-reporter-dashboard">
      {err && <div className="error-message">{err}</div>}

      <section className="stats">
        <div className="fr-card">
          <span className="fr-muted">Total Submitted</span>
          <strong className="stat-value">{stats?.total ?? '—'}</strong>
        </div>
        <div className="fr-card">
          <span className="fr-muted">Awaiting Review</span>
          <strong className="stat-value">{stats?.awaiting_review ?? '—'}</strong>
        </div>
        <div className="fr-card">
          <span className="fr-muted">Accepted Reports</span>
          <strong className="stat-value">{stats?.accepted ?? '—'}</strong>
        </div>
        <div className="fr-card">
          <span className="fr-muted">Submitted This Week</span>
          <strong className="stat-value">{stats?.this_week ?? '—'}</strong>
        </div>
      </section>

      <section className="section">
        <div className="archive-heading">
          <div>
            <h2>New Field Report</h2>
            <p>Select the type of field report you want to submit.</p>
          </div>
        </div>
        {!types.length ? (
          <div className="fr-card" style={{ textAlign: 'center' }}>
            <h3>No active report types</h3>
            <p className="fr-muted">
              No active report types are currently available. Please contact the administrator.
            </p>
          </div>
        ) : (
          <div className="report-type-grid">
            {types.map((t) => (
              <div key={t.id} className="fr-card report-type-card">
                <h3>{t.name}</h3>
                <p className="fr-muted">
                  {t.description ?? 'Submit a field report for this category.'}
                </p>
                <p className="fr-muted report-type-count">{t.fields?.length ?? 0} report fields</p>
                <button
                  className="primary-button"
                  onClick={() => onOpenModule('Submit Field Report', t.id)}
                >
                  Create Report
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <div className="archive-heading">
          <div>
            <h2>My Recent Submissions</h2>
            <p>Monitor the review status of your submitted reports.</p>
          </div>
          <button className="secondary-button" onClick={() => onOpenModule('My Reports')}>
            View all
          </button>
        </div>
        {!recent.length ? (
          <div className="fr-card" style={{ textAlign: 'center' }}>
            <h3>No reports submitted yet.</h3>
            <p className="fr-muted">
              Choose a report type above to submit your first field report.
            </p>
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
                {recent.map((r) => (
                  <tr key={r.id}>
                    <td>#{r.id}</td>
                    <td>{r.report_type?.name ?? 'Unknown'}</td>
                    <td>{r.barangay ?? 'Not specified'}</td>
                    <td>{r.submitted_at ?? 'Not available'}</td>
                    <td>
                      <span className={`status-pill ${r.status}`}>{r.status}</span>
                    </td>
                    <td>
                      <button
                        className="secondary-button"
                        onClick={() => onOpenModule('My Reports')}
                      >
                        View Report
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
