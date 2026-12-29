import { LoaderCircle } from 'lucide-react';
import PdfViewer from './PdfViewer';
import { useEffect, useState } from 'react';
import { API_URL, apiRequest } from '../lib/api';

interface Sitrep {
  id: number;
  report_no: string;
  subject?: string;
  status: string;
  created_at: string;
  as_of?: string;
  creator?: { name: string };
}

interface SitrepDetail extends Sitrep {
  floods?: unknown[];
  stations?: unknown[];
  lifelines?: unknown[];
  evacuations?: unknown[];
  populations?: unknown[];
  casualties?: unknown[];
  houses?: unknown[];
  damage_costs?: unknown[];
  damageCosts?: unknown[];
  incidents?: unknown[];
  assistances?: unknown[];
  actions?: unknown[];
  photos?: unknown[];
  bdrrmo_sitreps?: unknown[];
  bdrrmoSitreps?: unknown[];
  field_reports?: unknown[];
  fieldReports?: unknown[];
}

interface Props {
  token: string;
}

function date(value?: string) {
  if (!value) return '—';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
}

export default function SitrepArchive({ token }: Props) {
  const [records, setRecords] = useState<Sitrep[]>([]);
  const [selected, setSelected] = useState<SitrepDetail | null>(null);
  const [pdf, setPdf] = useState<{ url: string; reportNo: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function loadArchive() {
    setLoading(true);
    setError('');
    try {
      const result = await apiRequest<Sitrep[]>('/sitreps', {}, token);
      setRecords(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load SitRep archive.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const result = await apiRequest<Sitrep[]>('/sitreps', {}, token);
        if (!cancelled) setRecords(result);
      } catch (err) {
        if (!cancelled)
          setError(err instanceof Error ? err.message : 'Unable to load SitRep archive.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [token]);

  // Free the blob URL when the PDF is closed, replaced, or the page is left
  useEffect(() => {
    if (!pdf) return;
    return () => URL.revokeObjectURL(pdf.url);
  }, [pdf]);

  async function openDetail(record: Sitrep) {
    setBusy(true);
    setError('');
    setPdf(null);
    try {
      const result = await apiRequest<SitrepDetail>(`/sitreps/${record.id}`, {}, token);
      setSelected(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load SitRep details.');
    } finally {
      setBusy(false);
    }
  }

  async function openPdf(record: Sitrep) {
    setBusy(true);
    setError('');
    setSelected(null);
    setPdf(null);
    try {
      const response = await fetch(`${API_URL}/sitreps/${record.id}/pdf`, {
        headers: { Accept: 'application/pdf', Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.message || `Unable to load PDF (${response.status})`);
      }

      const url = URL.createObjectURL(await response.blob());
      setPdf({ url, reportNo: record.report_no });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load SitRep PDF.');
      window.alert(err instanceof Error ? err.message : 'Unable to load SitRep PDF.');
    } finally {
      setBusy(false);
    }
  }

  async function exportFile(record: Sitrep, format: 'pdf' | 'pdf/download' | 'doc') {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`${API_URL}/sitreps/${record.id}/${format}`, {
        headers: {
          Accept: format === 'doc' ? 'application/msword' : 'application/pdf',
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.message || `Export failed (${response.status})`);
      }

      const blob = await response.blob();
      const disposition = response.headers.get('content-disposition') || '';
      const filenameMatch = disposition.match(/filename="?([^";]+)"?/i);
      const fallback = `${record.report_no.replaceAll('/', '-')}.${format === 'doc' ? 'doc' : 'pdf'}`;
      const filename = filenameMatch?.[1] || fallback;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to export SitRep.');
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="archive-panel"><LoaderCircle size={20} className="fi-spin" aria-label="Loading" /></div>;

  return (
    <div className="archive-panel">
      <div className="archive-heading">
        <div>
          <h2>Municipal SitRep Archive</h2>
          <p>Latest generated Situation Reports from the FloodIntel backend.</p>
        </div>
        <button className="archive-refresh" onClick={() => void loadArchive()}>
          Refresh
        </button>
      </div>

      {error && (
        <div className="error-message archive-error" role="alert">
          {error}
        </div>
      )}
      {busy && <p className="archive-loading"><LoaderCircle size={20} className="fi-spin" aria-label="Loading" /></p>}

      <div className="archive-table-wrap">
        <table className="archive-table">
          <thead>
            <tr>
              <th>Report No.</th>
              <th>Status</th>
              <th>Created</th>
              <th>Prepared by</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr key={record.id}>
                <td>
                  <strong>{record.report_no}</strong>
                  <span className="archive-subject">
                    {record.subject || 'Municipal Situation Report'}
                  </span>
                </td>
                <td>
                  <span className={`status-pill ${record.status.toLowerCase()}`}>
                    {record.status.replaceAll('_', ' ')}
                  </span>
                </td>
                <td>{date(record.created_at)}</td>
                <td>{record.creator?.name || '—'}</td>
                <td>
                  <div className="archive-actions">
                    <button onClick={() => void openDetail(record)}>Details</button>
                    <button disabled={busy} onClick={() => void openPdf(record)}>{busy ? <LoaderCircle size={20} className="fi-spin" aria-label="Loading" /> : 'View PDF'}</button>
                    <button onClick={() => void exportFile(record, 'pdf/download')}>PDF</button>
                    <button onClick={() => void exportFile(record, 'doc')}>DOC</button>
                  </div>
                </td>
              </tr>
            ))}
            {!records.length && (
              <tr>
                <td colSpan={5} className="archive-empty">
                  No municipal SitReps found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <section className="archive-detail">
          <div className="archive-heading">
            <div>
              <h3>{selected.report_no} — Details</h3>
              <p>{selected.subject || 'Municipal Situation Report'}</p>
            </div>
            <button className="archive-refresh" onClick={() => setSelected(null)}>
              Close
            </button>
          </div>
          <div className="detail-grid">
            <div>
              <span>Report ID</span>
              <strong>{selected.id}</strong>
            </div>
            <div>
              <span>Status</span>
              <strong>{selected.status}</strong>
            </div>
            <div>
              <span>Created</span>
              <strong>{date(selected.created_at)}</strong>
            </div>
            <div>
              <span>As of</span>
              <strong>{date(selected.as_of)}</strong>
            </div>
            <div>
              <span>Prepared by</span>
              <strong>{selected.creator?.name || '—'}</strong>
            </div>
            <div>
              <span>Linked BDRRMO SitReps</span>
              <strong>
                {selected.bdrrmoSitreps?.length ?? selected.bdrrmo_sitreps?.length ?? 0}
              </strong>
            </div>
            <div>
              <span>Linked Field Reports</span>
              <strong>
                {selected.fieldReports?.length ?? selected.field_reports?.length ?? 0}
              </strong>
            </div>
          </div>
          <div className="detail-relations">
            {[
              ['Flood reports', selected.floods],
              ['River stations', selected.stations],
              ['Lifelines', selected.lifelines],
              ['Evacuations', selected.evacuations],
              ['Affected populations', selected.populations],
              ['Casualties', selected.casualties],
              ['Damaged houses', selected.houses],
              ['Damage costs', selected.damageCosts || selected.damage_costs],
              ['Incidents', selected.incidents],
              ['Assistances', selected.assistances],
              ['Actions', selected.actions],
              ['Photos', selected.photos],
            ].map(([label, items]) => (
              <div key={label as string}>
                <span>{label as string}</span>
                <strong>{Array.isArray(items) ? items.length : 0}</strong>
              </div>
            ))}
          </div>
        </section>
      )}

      {pdf && (
        <section className="archive-detail" style={{ position: 'fixed', inset: 0, zIndex: 9999, background: '#fff', overflow: 'auto', padding: 16 }}>
          <div className="archive-heading">
            <div>
              <h3>{pdf.reportNo}</h3>
              <p>
                <a href={pdf.url} target="_blank" rel="noreferrer">
                  Open in new tab
                </a>
              </p>
            </div>
            <button className="archive-refresh" onClick={() => setPdf(null)}>
              Close
            </button>
          </div>
          <PdfViewer url={pdf.url} />
        </section>
      )}
    </div>
  );
}
