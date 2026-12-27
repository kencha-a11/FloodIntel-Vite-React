import { useEffect, useMemo, useState } from 'react';
import { ErrorBanner } from '../../components/ui/ErrorBanner';
import {
  apiRequest,
  getReportType,
  getReportTypes,
  newClientUuid,
  submitFieldReport,
} from '../../lib/api';
import type { ReportField, ReportType } from '../../types/fieldReport';

const HELP_TEXT: Record<string, string> = {
  situation_description:
    'Please provide at least 10 characters describing the actual situation. Maximum 2,000 characters.',
  estimated_damage_cost:
    'Enter the estimated monetary value in Philippine pesos. Do not enter zero when the amount is unknown.',
  persons_needing_rescue:
    'Record persons requiring rescue. Do not classify them as injured or deceased unless confirmed.',
};

function FieldInput({
  field,
  value,
  onChange,
  hasError,
}: {
  field: ReportField;
  value: string;
  onChange: (v: string) => void;
  hasError?: boolean;
}) {
  if (field.input_type === 'checkbox') {
    return (
      <>
        <input type="hidden" value="0" />
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={value === '1'}
            onChange={(e) => onChange(e.target.checked ? '1' : '0')}
          />
          {field.label}
        </label>
      </>
    );
  }
  if (field.input_type === 'select') {
    const opts: string[] = Array.isArray(field.options)
      ? field.options
      : typeof field.options === 'string'
        ? JSON.parse(field.options || '[]')
        : [];
    return (
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={field.is_required}
        aria-invalid={hasError || undefined}
      >
        <option value="">-- Select an option --</option>
        {opts.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    );
  }
  if (field.input_type === 'textarea') {
    return (
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={field.is_required}
        aria-invalid={hasError || undefined}
        minLength={field.field_key === 'situation_description' ? 10 : undefined}
        maxLength={field.field_key === 'situation_description' ? 2000 : 2000}
      />
    );
  }
  const type =
    field.input_type === 'number'
      ? 'number'
      : field.input_type === 'datetime-local'
        ? 'datetime-local'
        : field.input_type === 'date'
          ? 'date'
          : field.input_type === 'time'
            ? 'time'
            : field.input_type === 'email'
              ? 'email'
              : field.input_type === 'tel'
                ? 'tel'
                : 'text';
  return (
    <input
      type={type}
      value={value}
      step={field.input_type === 'number' ? 'any' : undefined}
      min={field.input_type === 'number' ? 0 : undefined}
      onChange={(e) => onChange(e.target.value)}
      required={field.is_required}
      aria-invalid={hasError || undefined}
    />
  );
}

export default function FieldReportSubmit({
  token,
  initialReportTypeId,
}: {
  token: string;
  initialReportTypeId?: number;
}) {
  const [types, setTypes] = useState<ReportType[]>([]);
  const [typeId, setTypeId] = useState<number | ''>('');
  useEffect(() => {
    if (initialReportTypeId) setTypeId(initialReportTypeId);
  }, [initialReportTypeId]);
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
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoPreview, setPhotoPreview] = useState<string[]>([]);
  const [detectedAddress, setDetectedAddress] = useState<string | null>(null);
  const [locationStatus, setLocationStatus] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const [clientUuid] = useState(newClientUuid());

  useEffect(() => {
    getReportTypes(token)
      .then(setTypes)
      .catch((e) => setErr((e as Error).message));
  }, [token]);

  useEffect(() => {
    if (!typeId) {
      setFields([]);
      setLocations([]);
      return;
    }
    getReportType(Number(typeId), token)
      .then((r) => {
        setFields(r.reportType.fields ?? []);
        setLocations(r.locations);
        setValues({});
      })
      .catch((e) => setErr((e as Error).message));
  }, [typeId, token]);

  const selectedType = useMemo(() => types.find((t) => t.id === Number(typeId)), [types, typeId]);

  const locate = () => {
    if (!navigator.geolocation) return setErr('Geolocation not supported.');
    setLocationStatus('Capturing GPS location…');
    navigator.geolocation.getCurrentPosition(
      async (p) => {
        const lat = p.coords.latitude.toFixed(6);
        const lng = p.coords.longitude.toFixed(6);
        setBase((b) => ({
          ...b,
          latitude: lat,
          longitude: lng,
          gps_accuracy_m: String(Math.round(p.coords.accuracy)),
        }));
        setLocationStatus(`GPS captured (±${Math.round(p.coords.accuracy)} m)`);
        try {
          const geo = await apiRequest<{ address?: string; barangay?: string }>(
            `/locations/reverse?lat=${lat}&lng=${lng}`,
            {},
            token,
          );
          if (geo.address) setDetectedAddress(geo.address);
          if (geo.barangay) setBase((b) => ({ ...b, barangay: geo.barangay! }));
        } catch {
          /* reverse geocode is best-effort */
        }
      },
      (e) => {
        setLocationStatus('');
        setErr(e.message);
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };

  const onPhotos = (files: FileList | null) => {
    const arr = Array.from(files ?? []).slice(0, 10);
    setPhotos(arr);
    setPhotoPreview(arr.map((f) => URL.createObjectURL(f)));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    setFieldErrors({});
    setBusy(true);
    try {
      const res = await submitFieldReport(
        {
          client_uuid: clientUuid,
          report_type_id: Number(typeId),
          barangay: base.barangay || null,
          location_name: base.location_name || null,
          location_description: base.location_description || null,
          general_area: base.general_area,
          remarks: base.remarks || null,
          observed_at: base.observed_at,
          latitude: base.latitude ? Number(base.latitude) : null,
          longitude: base.longitude ? Number(base.longitude) : null,
          gps_accuracy_m: base.gps_accuracy_m ? Number(base.gps_accuracy_m) : null,
          field_values: values,
          photos,
        },
        token,
      );
      setMsg(`Submitted — report #${res.reportId}`);
    } catch (e: unknown) {
      setErr((e as Error).message ?? 'Submission failed');
      setFieldErrors(
        (() => {
          const raw = (e as Error & { errors?: Record<string, string | string[]> }).errors ?? {};
          const out: Record<string, string[]> = {};
          for (const [k, v] of Object.entries(raw)) out[k] = Array.isArray(v) ? v : [v];
          return out;
        })(),
      );
    } finally {
      setBusy(false);
    }
  };

  const errFor = (key: string) => fieldErrors[`field_values.${key}`] ?? [];

  return (
    <form onSubmit={onSubmit} className="field-report-form">
      <h2>Submit Field Report</h2>
      <ErrorBanner message={err} />
      {msg && <div className="success-message">{msg}</div>}

      <div className="form-group">
        <label>
          Report Type <span className="required">*</span>
        </label>
        <select
          value={typeId}
          onChange={(e) => setTypeId(e.target.value ? Number(e.target.value) : '')}
          required
        >
          <option value="">-- Select Report Type --</option>
          {types.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      {selectedType && (
        <>
          {/* Report Information */}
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
                maxLength={255}
                placeholder="Example: Flood-affected area near Apalit Public Market"
              />
              <small className="help-text">
                Identify the general area where the incident or monitoring activity occurred.
              </small>
              {(fieldErrors.general_area ?? []).map((m, i) => (
                <small key={i} className="error">
                  {m}
                </small>
              ))}
            </div>

            <div className="form-group">
              <label>
                Barangay <span className="required">*</span>
              </label>
              <select
                value={base.barangay}
                onChange={(e) => setBase({ ...base, barangay: e.target.value })}
                required
              >
                <option value="">-- Select Barangay --</option>
                {locations.map((l) => (
                  <option key={l.id} value={l.barangay}>
                    {l.barangay}
                  </option>
                ))}
              </select>
              <small className="help-text">
                Select the barangay where the incident or monitoring activity occurred.
              </small>
              {detectedAddress && (
                <div className="detected-location">
                  <strong>Detected Address</strong>
                  <p>{detectedAddress}</p>
                </div>
              )}
            </div>

            <div className="form-group">
              <label>Location Name / Landmark</label>
              <input
                value={base.location_name}
                onChange={(e) => setBase({ ...base, location_name: e.target.value })}
                maxLength={255}
                placeholder="Example: Near the Barangay Hall"
              />
            </div>

            <div className="form-group">
              <label>Sitio / Purok / Location Description</label>
              <textarea
                value={base.location_description}
                onChange={(e) => setBase({ ...base, location_description: e.target.value })}
                maxLength={1000}
                placeholder="Enter sitio, purok, street, or additional location details..."
              />
              <small className="help-text">
                Provide additional location details to help responders identify the exact area.
              </small>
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
              <small className="help-text">
                Record the actual date and time when the incident was observed.
              </small>
            </div>
          </div>

          {/* Report Fields (dynamic) */}
          <div className="section">
            <h3>Report Details</h3>
            {fields.map((f) => {
              const fErr = errFor(f.field_key);
              return (
                <div className="form-group" key={f.field_key}>
                  {f.input_type !== 'checkbox' && (
                    <label>
                      {f.label}
                      {f.is_required && <span className="required"> *</span>}
                      {f.unit && ` (${f.unit})`}
                    </label>
                  )}
                  <FieldInput
                    field={f}
                    value={values[f.field_key] ?? ''}
                    hasError={fErr.length > 0}
                    onChange={(v) => setValues((prev) => ({ ...prev, [f.field_key]: v }))}
                  />
                  {fErr.map((m, i) => (
                    <small key={i} className="error">
                      {m}
                    </small>
                  ))}
                  {HELP_TEXT[f.field_key] && (
                    <small className="help-text">{HELP_TEXT[f.field_key]}</small>
                  )}
                </div>
              );
            })}
          </div>

          {/* GPS Location */}
          <div className="section">
            <h3>GPS Location (Optional)</h3>
            <p>
              Capture the current location of the field reporter. You can still submit your report
              without GPS access.
            </p>
            <div className="form-group">
              <label>Latitude</label>
              <input
                type="number"
                step="any"
                min={-90}
                max={90}
                value={base.latitude}
                onChange={(e) => setBase({ ...base, latitude: e.target.value })}
                placeholder="Automatically captured using GPS"
              />
            </div>
            <div className="form-group">
              <label>Longitude</label>
              <input
                type="number"
                step="any"
                min={-180}
                max={180}
                value={base.longitude}
                onChange={(e) => setBase({ ...base, longitude: e.target.value })}
                placeholder="Automatically captured using GPS"
              />
            </div>
            <input type="hidden" value={base.gps_accuracy_m} />
            <p className="help-text">
              {base.gps_accuracy_m
                ? `GPS accuracy: ±${base.gps_accuracy_m} m`
                : 'GPS accuracy will appear here after capturing your location.'}
            </p>
            <button type="button" className="secondary-button" onClick={locate}>
              Capture My GPS Location
            </button>
            <p className="location-status">{locationStatus}</p>
          </div>

          {/* Photographic Evidence */}
          <div className="section">
            <h3>Photographic Evidence</h3>
            <p>Attach photographs that support the reported incident.</p>
            <div className="form-group">
              <label>Upload Photos</label>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => onPhotos(e.target.files)}
              />
              <small className="help-text">
                You may upload up to 10 images. Maximum file size is 10 MB per image. Accepted
                formats: JPG, PNG, WEBP.
              </small>
            </div>
            {photoPreview.length > 0 && (
              <div className="photo-preview">
                {photoPreview.map((src, i) => (
                  <img key={i} src={src} alt={`Preview ${i + 1}`} className="photo-preview" />
                ))}
              </div>
            )}
          </div>

          {/* Additional Remarks */}
          <div className="section">
            <h3>Additional Remarks</h3>
            <div className="form-group">
              <label>Additional Remarks</label>
              <textarea
                value={base.remarks}
                onChange={(e) => setBase({ ...base, remarks: e.target.value })}
                maxLength={2000}
                placeholder="Enter additional observations, clarifications, or information relevant to this report..."
              />
              <small className="help-text">
                Provide additional information that may help BDRRMO verify and understand the
                submitted report. Maximum 2,000 characters.
              </small>
            </div>
          </div>

          <button type="submit" className="primary-button" disabled={busy}>
            {busy ? 'Submitting…' : 'Submit Field Report'}
          </button>
        </>
      )}
    </form>
  );
}
