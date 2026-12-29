import { LoaderCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { SitrepFieldReport } from '../../types/sitrep';

interface Props {
  accepted: SitrepFieldReport[];
  loading: boolean;
  pickedIds: number[];
  onToggle: (id: number) => void;
}

export function AcceptedReportsPicker({ accepted, loading, pickedIds, onToggle }: Props) {
  const [target, setTarget] = useState<boolean | null>(null);
  const allPicked = accepted.length > 0 && accepted.every((r) => pickedIds.includes(r.id));

  // Toggle one report per render until all match the Select all box
  useEffect(() => {
    if (target === null) return;
    const next = accepted.find((r) => pickedIds.includes(r.id) !== target);
    if (next) onToggle(next.id);
    else setTarget(null);
  }, [target, pickedIds]);
  return (
    <>
      <div className="generator-selection-heading">
        <div>
          <h3>1. Pick accepted field reports</h3>
          <p>Only reports you accepted from your barangay appear here.</p>
        </div>
        <div className="picker-tools">
{!!accepted.length && (
        <label className="select-all">
          <input type="checkbox" checked={allPicked} onChange={() => setTarget(!allPicked)} />
          Select all ({accepted.length})
        </label>
      )}
<span>{pickedIds.length} selected</span>
</div>
      </div>

      {loading && <div className="archive-loading"><LoaderCircle size={20} className="fi-spin" aria-label="Loading" /></div>}
      {!loading && !accepted.length && (
        <div className="generator-empty">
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
                    <span className="approved-sitrep-date">{r.observed_at ? new Date(r.observed_at).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Manila' }) : ''}</span>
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
