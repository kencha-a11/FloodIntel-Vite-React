import { LoaderCircle } from 'lucide-react';
import { useEffect } from 'react';
import { useMatch, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { STATUS_LABEL } from '../../types/sitrep';
import type { BdrrmoSitrep } from '../../types/sitrep';

interface Props {
  sitreps: BdrrmoSitrep[];
  sitrepsTotal: number;
  sitrepsPage: number;
  onPageChange: (page: number) => void;
  onRefresh: () => void;
  selected: BdrrmoSitrep | null;
  onSelect: (id: number) => void;
  onClose: () => void;
}

export function BarangaySitrepArchive({
  sitreps,
  sitrepsTotal,
  sitrepsPage,
  onPageChange,
  onRefresh,
  selected,
  onSelect,
  onClose,
}: Props) {
  const navigate = useNavigate();
  const id = Number(useMatch('/bdrrmo/sitreps/:id')?.params.id) || null;
  useEffect(() => {
    if (id) onSelect(id);
    else onClose();
  }, [id]);
  useEffect(() => {
    const back = () => navigate('/bdrrmo/sitreps');
    window.addEventListener('fi:back', back);
    return () => window.removeEventListener('fi:back', back);
  }, [navigate]);
  const [spinning, setSpinning] = useState(false);
  const refresh = async () => {
    setSpinning(true);
    try {
      await Promise.all([onRefresh(), new Promise((done) => setTimeout(done, 800))]);
    } finally {
      setSpinning(false);
    }
  };
  return (
    <>
      {!id && <div className="archive-panel">
        <div className="archive-heading">
          <div>
            <h2>Submitted Barangay SitReps</h2>
            
          </div>
          <div className="refresh-group">
<button className="archive-refresh" onClick={refresh} disabled={spinning} aria-label="Refresh" title="Refresh"><RefreshCw className={spinning ? 'fi-spin' : ''} size={16} aria-hidden="true" /></button>
<p>{sitrepsTotal} total</p>
</div>
        </div>
        <div className="archive-table-wrap">
          <table className="archive-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Reports</th>
                <th>Families</th>
                <th>Status</th>
                <th>Submitted</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {sitreps.map((s) => (
                <tr key={s.id}>
                  <td>
                    <strong>{s.reference}</strong>
                  </td>
                  <td>{s.report_count}</td>
                  <td>{s.families}</td>
                  <td>
                    <span className={`status-pill ${s.status}`}>
                      {STATUS_LABEL[s.status] ?? s.status}
                    </span>
                  </td>
                  <td>{s.submitted_at ?? '—'}</td>
                  <td>
                    <button className="archive-refresh" onClick={() => navigate('/bdrrmo/sitreps/' + s.id)}>
                      View
                    </button>
                  </td>
                </tr>
              ))}
              {!sitreps.length && (
                <tr>
                  <td colSpan={6} className="archive-empty">
                    No SitReps submitted yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {sitrepsTotal > 15 && (
          <div className="review-pagination">
            <button
              className="secondary-button"
              disabled={sitrepsPage <= 1}
              onClick={() => onPageChange(sitrepsPage - 1)}
            >
              Prev
            </button>
            <span>Page {sitrepsPage}</span>
            <button
              className="secondary-button"
              disabled={sitrepsPage * 15 >= sitrepsTotal}
              onClick={() => onPageChange(sitrepsPage + 1)}
            >
              Next
            </button>
          </div>
        )}
      </div>}

      {id && selected?.id !== id && <div className="archive-panel"><LoaderCircle size={20} className="fi-spin" aria-label="Loading" /></div>}

      {id && selected?.id === id && (
        <div className="archive-detail">
          <div className="archive-heading">
            <div>
              <h3>
                {selected.reference} — {selected.barangay}
              </h3>
              <p>Status: {STATUS_LABEL[selected.status] ?? selected.status}</p>
            </div>
            <button className="archive-refresh" onClick={() => navigate('/bdrrmo/sitreps')}>
              Close
            </button>
          </div>
          <div className="detail-grid">
            <div>
              <span>Reports</span>
              <strong>{selected.report_count}</strong>
            </div>
            <div>
              <span>Families</span>
              <strong>{selected.families}</strong>
            </div>
            <div>
              <span>Worst level</span>
              <strong>{selected.worst_level ?? '—'}</strong>
            </div>
            <div>
              <span>Evacuation needed</span>
              <strong>{selected.evacuation_needed ? 'Yes' : 'No'}</strong>
            </div>
            <div>
              <span>Evacuation status</span>
              <strong>{selected.evacuation_status ?? '—'}</strong>
            </div>
            <div>
              <span>Vulnerable</span>
              <strong>{selected.vulnerable_residents}</strong>
            </div>
            <div>
              <span>Creator</span>
              <strong>{selected.creator?.name ?? '—'}</strong>
            </div>
            <div>
              <span>Submitted</span>
              <strong>{selected.submitted_at ?? '—'}</strong>
            </div>
          </div>
          <div className="review-narrative" style={{ marginTop: 16 }}>
            <h4>Narrative</h4>
            <p>{selected.narrative}</p>
          </div>
          {!!(selected.fieldReports ?? selected.field_reports)?.length && (
            <div className="review-linked-reports" style={{ marginTop: 16 }}>
              <div className="review-section-heading">
                <h4>Included field reports</h4>
                <span className="review-total">
                  {(selected.fieldReports ?? selected.field_reports)?.length ?? 0}
                </span>
              </div>
              {(selected.fieldReports ?? selected.field_reports ?? []).map((r) => (
                <article key={r.id} className="review-field-report">
                  <div className="review-field-report-heading">
                    <strong>Field Report #{r.id}</strong>
                    <span>{r.report_type?.name ?? '—'}</span>
                    <span className="review-field-report-barangay">{r.barangay ?? '—'}</span>
                  </div>
                  <div className="review-field-report-meta">
                    <span>Reporter: {r.reporter?.name ?? 'Unknown'}</span>
                    <span>Observed: {r.observed_at}</span>
                    <span>Photos: {r.photos?.length ?? 0}</span>
                  </div>
                  {r.general_area && (
                    <p className="review-field-report-remarks">{r.general_area}</p>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
