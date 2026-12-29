import { LoaderCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';

const pages = {
  evacuations: ['Evacuation List', 'Field reports indicating that evacuation is needed.'],
  'vulnerable-residents': [
    'Vulnerable Residents',
    'Field reports identifying vulnerable residents and populations.',
  ],
  'deepest-locations': [
    'Deepest Report Locations',
    'All field reports ranked by recorded water depth, highest first.',
  ],
} as const;

interface Report {
  id: number;
  location: string;
  barangay: string | null;
  reporter: { name: string };
  waterLevel: string;
  affectedFamilies: number | string | null;
  evacuationNeeded: boolean;
  vulnerableResidents: string;
  dateLabel: string;
}

const headings = [
  'Report ID',
  'Location',
  'Incident Barangay',
  'Reporter',
  'Water Level',
  'Affected Families',
  'Evacuation',
  'Vulnerable Residents',
  'Submitted',
];

export default function PriorityList({ token, kind }: { token: string; kind: keyof typeof pages }) {
  const [reports, setReports] = useState<Report[]>();
  const [error, setError] = useState('');
  const [title, description] = pages[kind];

  useEffect(() => {
    let cancelled = false;
    apiRequest<{ reports: Report[] }>(`/mdrrmo/priority/${kind}`, {}, token)
      .then((result) => {
        if (!cancelled) setReports(result.reports);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [token, kind]);

  if (error) return <div className="error-message" role="alert">{error}</div>;
  if (!reports) return <p><LoaderCircle size={20} className="fi-spin" aria-label="Loading" /></p>;

  return (
    <div className="fi-dashboard">
      <div className="fi-panel">
        <div className="fi-panel-header">
          <div>
            <h2>{title}</h2>
            <p>{description}</p>
          </div>
          <span className="fi-muted">{reports.length} report(s)</span>
        </div>
        <div className="fi-table-wrap">
          <table className="fi-table">
            <thead>
              <tr>
                {headings.map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {reports.map((r) => (
                <tr key={r.id}>
                  <td>
                    <strong>#{r.id}</strong>
                  </td>
                  <td>{r.location}</td>
                  <td>{r.barangay || 'Not specified'}</td>
                  <td>{r.reporter.name}</td>
                  <td>{r.waterLevel}</td>
                  <td>{r.affectedFamilies}</td>
                  <td>
                    <span className={`fi-badge fi-badge-${r.evacuationNeeded ? 'red' : 'gray'}`}>
                      {r.evacuationNeeded ? 'Required' : 'No'}
                    </span>
                  </td>
                  <td>
                    {r.vulnerableResidents === 'Present' ? (
                      <span className="fi-badge fi-badge-yellow">Present</span>
                    ) : (
                      r.vulnerableResidents
                    )}
                  </td>
                  <td>{r.dateLabel}</td>
                </tr>
              ))}
              {reports.length === 0 && (
                <tr>
                  <td colSpan={9}>
                    <div className="fi-empty-state">
                      <h3>No Reports Found</h3>
                      <p>No reports were found in this category.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}