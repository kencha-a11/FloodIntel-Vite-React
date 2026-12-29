import { LoaderCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest, getReportTypes, getReportType } from '../../lib/api';
import type { FieldReport, ReportField, ReportType } from '../../types/fieldReport';

const HELP_TEXT: Record<string, string> = {
  situation_description:
    'Please provide at least 10 characters describing the actual situation. Maximum 2,000 characters.',
  estimated_damage_cost:
    'Enter the estimated monetary value in Philippine pesos. Do not enter zero when the amount is unknown.',
  persons_needing_rescue:
    'Record persons requiring rescue. Do not classify them as injured or deceased unless confirmed.',
};

function toLocalInput(value?: string | null) {
  if (!value) return '';
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}
export default function FieldReportEdit({
  token,
  reportId,
  onSaved,
  onCancel,
}: {
  token: string;
  reportId: number;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [report, setReport] = useState<FieldReport | null>(null);
  const [types, setTypes] = useState<ReportType[]>([]);
  const [fields, setFields] = useState<ReportField[]>([]);
  const [locations, setLocations] = useState<{ id: number; barangay: string }[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [base, setBase] = useState({
    barangay: '',
    location_name: '',
    location_description: '',
    general_area: '',
    remarks: '',
    observed_at: '',
    latitude: '',
    longitude: '',
    gps_accuracy_m: '',
  });
  const [err, setErr] = useState<string | null>(null);
  const [photos, setPhotos] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    apiRequest<FieldReport>(`/field-reports/${reportId}`, {}, token)
      .then((r) => {
        setReport(r);
        setBase({
          barangay: r.barangay ?? '',
          location_name: r.location_name ?? '',
          location_description: r.location_description ?? '',
          general_area: r.general_area ?? '',
          remarks: r.remarks ?? '',
          observed_at: toLocalInput(r.observed_at),
          latitude: r.latitude != null ? String(r.latitude) : '',
          longitude: r.longitude != null ? String(r.longitude) : '',
          gps_accuracy_m: r.gps_accuracy_m != null ? String(r.gps_accuracy_m) : '',
        });
        const v: Record<string, string> = {};
        (r.values ?? []).forEach((val) => {
          const key = val.field?.field_key ?? String(val.report_field_id);
          v[key] = String(val.value ?? '');
        });
        setValues(v);
      })
      .catch((e) => setErr(e.message));
    getReportTypes(token)
      .then(setTypes)
      .catch(() => {});
  }, [token, reportId]);

  useEffect(() => {
    if (!report) return;
    getReportType(report.report_type_id, token)
      .then((r) => {
        setFields(r.reportType.fields ?? []);
        setLocations(r.locations);
      })
      .catch((e) => setErr(e.message));
  }, [report, token]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!report) return;
    setErr(null);
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('client_uuid', report.client_uuid);
      fd.append('report_type_id', String(report.report_type_id));
      fd.append('general_area', base.general_area);
      fd.append('observed_at', new Date(base.observed_at).toISOString());
      if (base.barangay) fd.append('barangay', base.barangay);
      if (base.location_name) fd.append('location_name', base.location_name);
      if (base.location_description) fd.append('location_description', base.location_description);
      if (base.latitude) fd.append('latitude', base.latitude);
      if (base.longitude) fd.append('longitude', base.longitude);
      if (base.gps_accuracy_m) fd.append('gps_accuracy_m', base.gps_accuracy_m);
      if (base.remarks) fd.append('remarks', base.remarks);
      Object.entries(values).forEach(([k, v]) => {
        if (v !== '') fd.append(`field_values[${k}]`, v);
      });
      photos.forEach((f) => fd.append('photos[]', f));
      fd.append('_method', 'PUT');
      await apiRequest(`/field-reports/${report.id}`, { method: 'POST', body: fd }, token);
      onSaved();
    } catch (e: unknown) {
      setErr((e as Error).message);
      window.scrollTo(0, 0);
    } finally {
      setBusy(false);
    }
  };

  if (!report) return <div className="archive-loading"><LoaderCircle size={20} className="fi-spin" aria-label="Loading" /></div>;

  return (
    <form className="field-report-form" onSubmit={save}>
      <h3>Edit Field Report #{report.id}</h3>
      {err && <div className="error-message">{err}</div>}

      <div className="form-group">
        <label>Report Type</label>
        <select value={report.report_type_id} disabled>
          {types.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      <div className="section">
        <h3>Report Information</h3>
        <div className="form-group">
          <label>
            General Area <span className="required">*</span>
          </label>
          <input
            value={base.general_area}
            onChange={(e) => setBase({ ...base, general_area: e.target.value })}
            required
          />
        </div>
        <div className="form-group">
          <label>Barangay</label>
          <select
            value={base.barangay}
            onChange={(e) => setBase({ ...base, barangay: e.target.value })}
          >
            <option value="">-- Select Barangay --</option>
            {locations.map((l) => (
              <option key={l.id} value={l.barangay}>
                {l.barangay}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Location Name / Landmark</label>
          <input
            value={base.location_name}
            onChange={(e) => setBase({ ...base, location_name: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label>Location Description</label>
          <textarea
            value={base.location_description}
            onChange={(e) => setBase({ ...base, location_description: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label>
            Observation Date and Time <span className="required">*</span>
          </label>
          <input
            type="datetime-local"
            value={base.observed_at}
            onChange={(e) => setBase({ ...base, observed_at: e.target.value })}
            required
          />
        </div>
      </div>

      <div className="section">
        <h3>Report Details</h3>
        {fields.map((f) => (
          <div className="form-group" key={f.field_key}>
            <label>
              {f.label}
              {f.is_required && <span className="required"> *</span>}
              {f.unit && ` (${f.unit})`}
            </label>
            {f.input_type === 'textarea' ? (
              <textarea
                value={values[f.field_key] ?? ''}
                onChange={(e) => setValues({ ...values, [f.field_key]: e.target.value })}
                required={f.is_required}
              />
            ) : f.input_type === 'select' ? (
              <select
                value={values[f.field_key] ?? ''}
                onChange={(e) => setValues({ ...values, [f.field_key]: e.target.value })}
                required={f.is_required}
              >
                <option value="">-- Select an option --</option>
                {(Array.isArray(f.options) ? f.options : []).map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type={
                  f.input_type === 'number'
                    ? 'number'
                    : f.input_type === 'datetime-local'
                      ? 'datetime-local'
                      : f.input_type === 'date'
                        ? 'date'
                        : f.input_type === 'time'
                          ? 'time'
                          : 'text'
                }
                value={values[f.field_key] ?? ''}
                onChange={(e) => setValues({ ...values, [f.field_key]: e.target.value })}
                required={f.is_required}
              />
            )}
            {HELP_TEXT[f.field_key] && (
              <small className="help-text">{HELP_TEXT[f.field_key]}</small>
            )}
          </div>
        ))}
      </div>

      <div className="section">
        <h3>GPS Location (Optional)</h3>
        <div className="form-group">
          <label>Latitude</label>
          <input
            type="number"
            step="any"
            value={base.latitude}
            onChange={(e) => setBase({ ...base, latitude: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label>Longitude</label>
          <input
            type="number"
            step="any"
            value={base.longitude}
            onChange={(e) => setBase({ ...base, longitude: e.target.value })}
          />
        </div>
      </div>

      <div className="section">
        <h3>Photographic Evidence (replace photos)</h3>
        <div className="form-group">
          <label>Upload New Photos</label>
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={(ev) => setPhotos(Array.from(ev.target.files ?? []).slice(0, 10))}
          />
          <small className="help-text">
            Uploading new photos replaces all existing photos for this report.
          </small>
        </div>
      </div>
      <div className="section">
        <h3>Additional Remarks</h3>
        <div className="form-group">
          <label>Additional Remarks</label>
          <textarea
            value={base.remarks}
            onChange={(e) => setBase({ ...base, remarks: e.target.value })}
            maxLength={2000}
          />
        </div>
      </div>

      <div className="review-decision-actions">
        <button type="button" className="secondary-button" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="primary-button" disabled={busy}>
          {busy ? 'Saving…' : 'Update Report'}
        </button>
      </div>
    </form>
  );
}

