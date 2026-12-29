import { LoaderCircle } from 'lucide-react';
import '../styles/mdrrmo-dashboard.css';
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../lib/api';

interface Report {
  id: number;
  reportType: string;
  location: string;
  barangay: string | null;
  reporter: { name: string };
  waterLevel: string;
  evacuationNeeded: boolean;
  vulnerableResidents: string;
  bdrrmoStatus: string | null;
  dateLabel: string;
}

interface DashboardData {
  statistics: Record<
    'total' | 'today' | 'awaitingReview' | 'evacuation' | 'accepted' | 'needsCorrection',
    number
  >;
  priority_reports: Report[];
  deepest_reports: Report[];
  map_reports: unknown[];
  all_reports: Report[];
}

const badge = (tone: string, text: string) => (
  <span className={`fi-simple-badge fi-simple-badge-${tone}`}>{text}</span>
);

function statusBadge(status: string) {
  if (status === 'accepted') return badge('success', 'Accepted');
  if (status === 'needs_correction') return badge('warning', 'Needs Correction');
  if (status === 'in_sitrep') return badge('info', 'In SitRep');
  const text = status.replace(/_/g, ' ');
  return badge('neutral', text.charAt(0).toUpperCase() + text.slice(1));
}

function Section(props: { title: string; note: string; count?: number; children: ReactNode }) {
  return (
    <section className="fi-simple-section">
      <div className="fi-simple-section-heading">
        <div>
          <h3>{props.title}</h3>
          <p>{props.note}</p>
        </div>
        {props.count !== undefined && (
          <span className="fi-simple-count">{props.count} reports</span>
        )}
      </div>
      {props.children}
    </section>
  );
}

function ReportTable({ reports, full }: { reports: Report[]; full?: boolean }) {
  return (
    <div className="fi-table-wrap">
      <table className="fi-table fi-simple-table">
        <thead>
          <tr>
            <th>{full ? 'ID' : 'Report'}</th>
            {full && <th>Report Type</th>}
            <th>Location</th>
            <th>Barangay</th>
            {full && <th>Reporter</th>}
            <th>Water Level</th>
            <th>Evacuation</th>
            <th>{full ? 'Status' : 'Vulnerable Residents'}</th>
            <th>Submitted</th>{full && <th>Action</th>}
          </tr>
        </thead>
        <tbody>
          {reports.map((r) => (
            <tr key={r.id}>
              <td>#{r.id}</td>
              {full && <td>{r.reportType}</td>}
              <td>{r.location}</td>
              <td>{r.barangay || 'Not specified'}</td>
              {full && <td>{r.reporter.name}</td>}
              <td>{r.waterLevel}</td>
              <td>
                {r.evacuationNeeded
                  ? badge('danger', 'Required')
                  : badge('neutral', full ? 'No' : 'Not indicated')}
              </td>
              <td>
                {full
                  ? statusBadge(r.bdrrmoStatus ?? 'awaiting_review')
                  : badge(
                      r.vulnerableResidents === 'Present' ? 'warning' : 'neutral',
                      r.vulnerableResidents,
                    )}
              </td>
              <td>{r.dateLabel}</td>{full && <td><Link to={'/mdrrmo/reports/' + r.id} className='fi-simple-view'>View</Link></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function MdrrmoDashboard({ token }: { token: string }) {
  const [data, setData] = useState<DashboardData>();
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    apiRequest<DashboardData>('/mdrrmo/dashboard', {}, token)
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
  if (!data) return <p><LoaderCircle size={20} className="fi-spin" aria-label="Loading" /></p>;

  const s = data.statistics;
  const stats = [
    ['Total Reports', s.total, ''],
    ['Submitted Today', s.today, ''],
    ['Awaiting Review', s.awaitingReview, ' fi-simple-stat-warning'],
    ['Evacuation Required', s.evacuation, ' fi-simple-stat-danger'],
  ] as const;
  const review = [
    ['pending', 'Awaiting Review', s.awaitingReview],
    ['accepted', 'Accepted', s.accepted],
    ['correction', 'Needs Correction', s.needsCorrection],
  ] as const;

  return (
    <div className="fi-dashboard fi-simple-dashboard">
      <section className="mdrrmo-overview">
        <div className="fi-simple-heading">
        <div>
          <h2>Municipal Overview</h2>
          <p>Monitor field reports, flood conditions, and response needs.</p>
        </div>
        <div className="fi-simple-actions">
          <Link to="/sitreps/generate" className="fi-button fi-button-primary">
            Generate SitRep
          </Link>
        </div>
      </div>

      <section className="fi-simple-stats">
        {stats.map(([label, value, tone]) => (
          <div key={label} className={`fi-simple-stat${tone}`}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </section>
      </section>

      <Section title="Report Review Status" note="Overview of BDRRMO validation.">
        <div className="fi-review-summary">
          {review.map(([key, label, value]) => (
            <div key={key}>
              <span className={`fi-simple-status fi-status-${key}`} />
              {label}
              <strong>{value}</strong>
            </div>
          ))}
        </div>
      </Section>

      <Section
        title="Priority Reports"
        note="Reports requiring attention due to evacuation or vulnerable residents."
        count={data.priority_reports.length}
      >
        {data.priority_reports.length ? (
          <ReportTable reports={data.priority_reports} />
        ) : (
          <div className="fi-simple-empty">
            <strong>No priority reports</strong>
            <p>There are currently no reports indicating evacuation needs or vulnerable residents.</p>
          </div>
        )}
      </Section>

      <div className="fi-simple-grid">
        <Section title="Highest Water Levels" note="Top five recorded flood depths.">
          {data.deepest_reports.length ? (
            <div className="fi-simple-list">
              {data.deepest_reports.map((r) => (
                <div key={r.id} className="fi-simple-list-item">
                  <div>
                    <strong>{r.location}</strong>
                    <span>{r.barangay || 'Barangay not specified'}</span>
                  </div>
                  <strong className="fi-simple-water-level">{r.waterLevel}</strong>
                </div>
              ))}
            </div>
          ) : (
            <div className="fi-simple-empty">
              <p>No water-level measurements available.</p>
            </div>
          )}
        </Section>

        <Section title="Mapped Reports" note="Reports available for geographic monitoring.">
          <div className="fi-simple-map-summary">
            <strong>{data.map_reports.length}</strong>
            <span>Reports with coordinates and water-depth measurements.</span>
          </div>
        </Section>
      </div>

      <Section
        title="All Field Reports"
        note="Municipal field reporting activity across all barangays."
        count={data.all_reports.length}
      >
        {data.all_reports.length ? (
          <ReportTable reports={data.all_reports} full />
        ) : (
          <div className="fi-simple-empty">
            <strong>No field reports available</strong>
            <p>Submitted field reports will appear here.</p>
          </div>
        )}
      </Section>
    </div>
  );
}