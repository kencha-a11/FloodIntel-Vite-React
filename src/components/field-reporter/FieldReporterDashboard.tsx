import { inGroup } from '../../lib/reportStatus';
import '../../styles/reporter-dashboard.css';
import { useNavigate } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest, listFieldReports } from '../../lib/api';
import type { FieldReport } from '../../types/fieldReport';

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
  const [recent, setRecent] = useState<FieldReport[]>([]);
  const [statsLoading, setStatsLoading] = useState(true);
  const [recentLoading, setRecentLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    apiRequest<Stats>('/field-reports/stats', {}, token)
      .then(setStats)
      .catch((e) => setErr(e.message))
      .finally(() => setStatsLoading(false));
    listFieldReports(token)
      .then((r) => setRecent(r))
      .catch((e) => setErr(e.message))
      .finally(() => setRecentLoading(false));
  }, [token]);

  const urgentStatuses = ['needs_correction', 'rejected', 'returned', 'needs_revision'];
  const urgentReports = recent.filter((r) =>
    urgentStatuses.includes((r.bdrrmo_status ?? r.status ?? '').toLowerCase())
  );

  return (
    <div className="field-reporter-dashboard">
      {err && <div className="error-message">{err}</div>}

      <section className="reporter-overview">
        <div>
          <h2>My Report Summary</h2>
          <p>Track the status of the field reports you've submitted.</p>
        </div>

        <section className="stats">
        {([
          ['Total Submitted', ''],
          ['Awaiting Review', 'awaiting'],
          ['Accepted Reports', 'accepted'],
        ] as const).map(([label, key]) => (
          <div role="button" tabIndex={0} className="fr-card" key={label}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } }}
            onClick={() => navigate('/field-reports', { state: { status: key } })}>
            <span className="fr-muted">{label}</span>
            <strong className="stat-value">
              {recentLoading ? <LoaderCircle size={22} className="fi-spin" aria-label="Loading" /> : recent.filter((r) => inGroup(r, key)).length}
            </strong>
          </div>
        ))}
        <div className="fr-card">
          <span className="fr-muted">Submitted This Week</span>
          <strong className="stat-value">{statsLoading ? <LoaderCircle size={22} className="fi-spin" aria-label="Loading" /> : stats?.this_week ?? '—'}</strong>
        </div>
      </section>
      </section>

      {urgentReports.length > 0 && (
        <section className="section urgent-reports-section">
          <div className="archive-heading">
            <div>
              <h2>Urgent Actions Required</h2>
              <p>These reports need your attention. Review the feedback and take the necessary action.</p>
            </div>
            <span className="urgent-count">{urgentReports.length} requiring attention</span>
          </div>

          <div className="urgent-reports-list">
            {urgentReports.map((r) => {
              const status = (r.bdrrmo_status ?? r.status ?? '').toLowerCase();
              const statusLabel: Record<string, string> = {
                needs_correction: 'Needs Correction',
                rejected: 'Rejected',
                returned: 'Returned',
                needs_revision: 'Needs Revision',
              };

              return (
                <div className="urgent-report-item" key={r.id}>
                  <div className="urgent-report-info">
                    <strong>Report #{r.id} — {r.report_type?.name ?? 'Unknown Report Type'}</strong>
                    <span>{r.barangay ?? 'Not specified'} · {r.submitted_at ?? 'Date unavailable'}</span>
                    <span className={`status-pill ${status}`}>{statusLabel[status] ?? status}</span>
                    {r.bdrrmo_reviews?.[0]?.remarks?.trim() && (
                      <span className="urgent-report-feedback"><strong>BDRRMO Feedback:</strong> {r.bdrrmo_reviews[0].remarks}</span>
                    )}
                  </div>
                  <button
                    className="secondary-button"
                    type="button"
                    onClick={() => navigate('/field-reports/' + r.id)}
                  >
                    View Report
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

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
                {recentLoading && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: 40 }}>
                      <LoaderCircle size={28} className="fi-spin" aria-label="Loading" />
                    </td>
                  </tr>
                )}
                {!recentLoading && recent.slice(0, 8).map((r) => (
                  <tr key={r.id}>
                    <td>#{r.id}</td>
                    <td>{r.report_type?.name ?? 'Unknown'}</td>
                    <td>{r.barangay ?? 'Not specified'}</td>
                    <td>{r.submitted_at ?? 'Not available'}</td>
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
                      <button
                        className="secondary-button"
                        onClick={() => navigate('/field-reports/' + r.id)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
      </section>
    </div>
  );
}











