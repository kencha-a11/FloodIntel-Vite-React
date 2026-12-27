import { useState } from 'react';
import type { FormEvent } from 'react';
import { apiRequest } from '../../lib/api';
import { AcceptedReportsPicker } from './AcceptedReportsPicker';
import type { BdrrmoSitrep, SitrepFieldReport } from '../../types/sitrep';

interface Props {
  token: string;
  accepted: SitrepFieldReport[];
  acceptedLoading: boolean;
  onSubmitted: (sitrep: BdrrmoSitrep, message: string) => void;
  onError: (message: string | null) => void;
}

export function BarangaySitrepForm({ token, accepted, acceptedLoading, onSubmitted, onError }: Props) {
  const [pickedIds, setPickedIds] = useState<number[]>([]);
  const [families, setFamilies] = useState('');
  const [worstLevel, setWorstLevel] = useState('');
  const [evacuationNeeded, setEvacuationNeeded] = useState(false);
  const [evacuationStatus, setEvacuationStatus] = useState('');
  const [vulnerable, setVulnerable] = useState('');
  const [narrative, setNarrative] = useState('');
  const [busy, setBusy] = useState(false);

  const togglePick = (id: number) => {
    setPickedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    onError(null);
    if (!pickedIds.length) {
      onError('Select at least one accepted field report.');
      return;
    }
    if (narrative.trim().length < 20) {
      onError('Narrative must be at least 20 characters.');
      return;
    }
    setBusy(true);
    try {
      const body = {
        report_ids: pickedIds,
        families: families === '' ? null : Number(families),
        worst_level: worstLevel || null,
        evacuation_needed: evacuationNeeded,
        evacuation_status: evacuationStatus || null,
        vulnerable_residents: vulnerable === '' ? 0 : Number(vulnerable),
        narrative,
      };
      const res = await apiRequest<{ message: string; sitrep: BdrrmoSitrep }>(
        '/bdrrmo/sitreps',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        },
        token,
      );
      onSubmitted(res.sitrep, res.message + ' Reference: ' + res.sitrep.reference);
      setPickedIds([]);
      setFamilies('');
      setWorstLevel('');
      setEvacuationNeeded(false);
      setEvacuationStatus('');
      setVulnerable('');
      setNarrative('');
    } catch (e: unknown) {
      onError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="generator-form" onSubmit={submit}>
      <AcceptedReportsPicker
        accepted={accepted}
        loading={acceptedLoading}
        pickedIds={pickedIds}
        onToggle={togglePick}
      />

      <div className="generator-selection-heading">
        <div>
          <h3>2. Summary details</h3>
        </div>
      </div>

      <label className="generator-field">
        Families affected
        <input
          type="number"
          min={0}
          value={families}
          onChange={(e) => setFamilies(e.target.value)}
        />
      </label>
      <label className="generator-field">
        Worst flood level
        <input
          value={worstLevel}
          onChange={(e) => setWorstLevel(e.target.value)}
          maxLength={100}
          placeholder="e.g. Level 3 Red Alert"
        />
      </label>
      <label className="generator-field">
        Evacuation needed?
        <select
          value={evacuationNeeded ? 'yes' : 'no'}
          onChange={(e) => setEvacuationNeeded(e.target.value === 'yes')}
        >
          <option value="no">No</option>
          <option value="yes">Yes</option>
        </select>
      </label>
      <label className="generator-field">
        Evacuation status
        <input
          value={evacuationStatus}
          onChange={(e) => setEvacuationStatus(e.target.value)}
          maxLength={100}
          placeholder="e.g. 3 centers open"
        />
      </label>
      <label className="generator-field">
        Vulnerable residents
        <input
          type="number"
          min={0}
          value={vulnerable}
          onChange={(e) => setVulnerable(e.target.value)}
        />
      </label>
      <label className="generator-field">
        Narrative (min 20 characters)
        <textarea
          value={narrative}
          onChange={(e) => setNarrative(e.target.value)}
          minLength={20}
          maxLength={10000}
        />
      </label>

      <div className="generator-actions">
        <span>{pickedIds.length} report(s) will be bundled into one SitRep</span>
        <button className="primary-button generator-submit" type="submit" disabled={busy}>
          {busy ? 'Submitting…' : 'Submit Barangay SitRep'}
        </button>
      </div>
    </form>
  );
}
