import { LoaderCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';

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
  status: string;
  submitted_at: string | null;
  creator?: { name: string };
}

interface FeedResponse {
  status: string;
  message: string;
  approved_sitreps: BarangaySitrep[];
}

interface GeneratedSitrep {
  id: number;
  report_no: string;
  subject: string;
  as_of: string;
  status: string;
  created_at: string;
}

interface Props {
  token: string;
  onOpenArchive: () => void;
}

function formatDate(value: string | null) {
  if (!value) return '—';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
}

export default function SitrepGenerator({ token, onOpenArchive }: Props) {
  const [available, setAvailable] = useState<BarangaySitrep[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [subject, setSubject] = useState('');
  const [asOf, setAsOf] = useState(() => new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [generated, setGenerated] = useState<GeneratedSitrep | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const result = await apiRequest<FeedResponse>('/sitreps/generate', {}, token);
        if (!cancelled) setAvailable(result.approved_sitreps ?? []);
      } catch (err) {
        if (!cancelled)
          setError(err instanceof Error ? err.message : 'Unable to load approved SitReps.');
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

  function toggleSelection(id: number) {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
    setGenerated(null);
    setMessage('');
  }

  async function handleGenerate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setMessage('');
    setGenerated(null);

    if (!selectedIds.length) {
      setError('Select at least one approved barangay SitRep.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await apiRequest<{
        status: string;
        message: string;
        sitrep: GeneratedSitrep;
      }>(
        '/sitreps/generate',
        {
          method: 'POST',
          body: JSON.stringify({
            subject: subject.trim(),
            as_of: asOf,
            bdrrmo_sitrep_ids: selectedIds,
          }),
        },
        token,
      );

      setGenerated(result.sitrep);
      setMessage(result.message);
      setSelectedIds([]);
      setSubject('');
      setAvailable((current) => current.filter((item) => !selectedIds.includes(item.id)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Municipal SitRep generation failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="generator">
      <div className="generator-intro">
        <div>
          <span className="card-kicker">MUNICIPAL REPORTING</span>
          <h2>Generate Municipal SitRep</h2>
          <p>
            Select approved barangay SitReps to consolidate their field reports into one municipal
            report.
          </p>
        </div>
        <div className="generator-count">
          <strong>{available.length}</strong>
          <span>Approved sources</span>
        </div>
      </div>

      {error && (
        <div className="error-message generator-message" role="alert">
          {error}
        </div>
      )}
      {message && (
        <div className="success-message generator-message" role="status">
          {message}
        </div>
      )}

      {generated && (
        <div className="generated-result">
          <span className="card-kicker">GENERATION COMPLETE</span>
          <h3>{generated.report_no}</h3>
          <p>{generated.subject}</p>
          <p>
            Status: <strong>{generated.status}</strong> · As of {generated.as_of}
          </p>
          <button type="button" className="secondary-button" onClick={onOpenArchive}>
            Open SitRep Archive
          </button>
        </div>
      )}

      <form className="generator-form" onSubmit={handleGenerate}>
        <div className="generator-field">
          <label htmlFor="sitrep-subject">Municipal SitRep subject</label>
          <input
            id="sitrep-subject"
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            maxLength={500}
            required
            placeholder="e.g. Flood Situation Report for Apalit"
          />
        </div>

        <div className="generator-field">
          <label htmlFor="sitrep-as-of">Reporting date / As of</label>
          <input
            id="sitrep-as-of"
            type="date"
            value={asOf}
            onChange={(event) => setAsOf(event.target.value)}
            required
          />
        </div>

        <div className="generator-selection-heading">
          <div>
            <h3>Approved Barangay SitReps</h3>
            <p>Only MDRRMO-approved submissions are eligible.</p>
          </div>
          <span>{selectedIds.length} selected</span>
        </div>

        {loading ? (
          <p className="generator-empty"><LoaderCircle size={20} className="fi-spin" aria-label="Loading" /></p>
        ) : available.length === 0 ? (
          <div className="generator-empty">
            <strong>No approved barangay SitReps available.</strong>
            <p>Submissions will appear here after MDRRMO approval.</p>
          </div>
        ) : (
          <div className="approved-sitrep-list">
            {available.map((record) => (
              <label
                className={`approved-sitrep-card ${selectedIds.includes(record.id) ? 'selected' : ''}`}
                key={record.id}
              >
                <input
                  type="checkbox"
                  checked={selectedIds.includes(record.id)}
                  onChange={() => toggleSelection(record.id)}
                />
                <div className="approved-sitrep-main">
                  <div className="approved-sitrep-title">
                    <strong>{record.reference}</strong>
                    <span className="approved-status">Approved</span>
                  </div>
                  <span className="approved-barangay">{record.barangay}</span>
                  <div className="approved-sitrep-meta">
                    <span>{record.field_reports_count ?? record.report_count} field reports</span>
                    <span>{record.families} affected families</span>
                    <span>Flood level: {record.worst_level || 'Not specified'}</span>
                  </div>
                  <span className="approved-sitrep-date">
                    Submitted {formatDate(record.submitted_at)}
                    {record.creator?.name ? ` · ${record.creator.name}` : ''}
                  </span>
                </div>
              </label>
            ))}
          </div>
        )}

        <div className="generator-actions">
          <span>{selectedIds.length} barangay SitRep(s) selected</span>
          <button
            className="primary-button generator-submit"
            type="submit"
            disabled={submitting || loading || selectedIds.length === 0 || !subject.trim() || !asOf}
          >
            {submitting ? 'Generating...' : 'Generate Municipal SitRep'}
          </button>
        </div>
      </form>
    </div>
  );
}
