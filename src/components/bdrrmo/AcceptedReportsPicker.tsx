import type { SitrepFieldReport } from '../../types/sitrep';

interface Props {
  accepted: SitrepFieldReport[];
  loading: boolean;
  pickedIds: number[];
  onToggle: (id: number) => void;
}

export function AcceptedReportsPicker({ accepted, loading, pickedIds, onToggle }: Props) {
  return (
    <>
      <div className="generator-selection-heading">
        <div>
          <h3>1. Pick accepted field reports</h3>
          <p>Only reports you accepted from your barangay appear here.</p>
        </div>
        <span>{pickedIds.length} selected</span>
      </div>

      {loading && <div className="archive-loading">Loading accepted reports…</div>}
      {!loading && !accepted.length && (
        <div className="generator-empty">
          No accepted reports yet. Review field reports in the Reports Inbox first.
        </div>
      )}
      {!!accepted.length && (
        <div className="approved-sitrep-list">
          {accepted.map((r) => {
            const on = pickedIds.includes(r.id);
            return (
              <label key={r.id} className={`approved-sitrep-card${on ? ' selected' : ''}`}>
                <input type="checkbox" checked={on} onChange={() => onToggle(r.id)} />
                <div className="approved-sitrep-main">
                  <div className="approved-sitrep-title">
                    <strong>Field Report #{r.id}</strong>
                    <span className="approved-status">{r.report_type?.name ?? 'Unspecified'}</span>
                  </div>
                  <div className="approved-sitrep-meta">
                    <span>Reporter: {r.reporter?.name ?? '—'}</span>
                    <span>Barangay: {r.barangay ?? '—'}</span>
                    <span className="approved-sitrep-date">{r.observed_at}</span>
                  </div>
                </div>
              </label>
            );
          })}
        </div>
      )}
    </>
  );
}
