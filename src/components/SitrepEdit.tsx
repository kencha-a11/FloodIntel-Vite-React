import { useMemo, useState } from 'react';
import { apiRequest } from '../lib/api';
import { ApiError } from '../lib/ApiError';

type Row = Record<string, string | number | null | undefined>;

interface Photo {
  id: number;
  url?: string;
  caption?: string | null;
  path?: string;
  original_filename?: string;
}

interface SitrepRecord {
  id: number;
  report_no: string;
  subject?: string;
  status: string;
  as_of?: string;
  addressee?: string;
  thru?: string;
  from_name?: string;
  from_title?: string;
  weather_condition?: string;
  weather_source?: string;
  flood_source?: string;
  station_source?: string;
  floods?: Row[];
  stations?: Row[];
  lifelines?: Row[];
  evacuations?: Row[];
  populations?: Row[];
  casualties?: Row[];
  houses?: Row[];
  damageCosts?: Row[];
  damage_costs?: Row[];
  incidents?: Row[];
  assistances?: Row[];
  actions?: Row[];
  photos?: Photo[];
}

interface Props {
  token: string;
  record: SitrepRecord;
  onCancel: () => void;
  onSaved: () => void;
}

interface FieldConfig {
  key: string;
  label: string;
  type?: string;
  required?: boolean;
  options?: string[];
  step?: string;
  min?: string;
  max?: string;
}

interface SectionConfig {
  key: string;
  label: string;
  flag: string;
  fields: FieldConfig[];
}

const sections: SectionConfig[] = [
  {
    key: 'floods',
    label: 'Flooding Situation',
    flag: 'floods_present',
    fields: [
      { key: 'barangay', label: 'Barangay', required: true },
      { key: 'depth', label: 'Flood depth', type: 'number', required: true, step: '0.01', min: '0' },
      { key: 'remarks', label: 'Remarks' },
    ],
  },
  {
    key: 'stations',
    label: 'River Basin Monitoring',
    flag: 'stations_present',
    fields: [
      { key: 'station', label: 'Station', required: true },
      { key: 'water_level', label: 'Water level', type: 'number', required: true, step: '0.01', min: '0', max: '999.99' },
      { key: 'alert_level', label: 'Alert level', type: 'number', step: '0.01', min: '0', max: '999.99' },
      { key: 'alarm_level', label: 'Alarm level', type: 'number', step: '0.01', min: '0', max: '999.99' },
      { key: 'critical_level', label: 'Critical level', type: 'number', step: '0.01', min: '0', max: '999.99' },
    ],
  },
  {
    key: 'lifelines',
    label: 'Lifelines Status',
    flag: 'lifelines_present',
    fields: [
      { key: 'category', label: 'Category', type: 'select', options: ['road', 'power', 'comms', 'water'] },
      { key: 'name', label: 'Name' },
      { key: 'status', label: 'Status', required: true },
      { key: 'interrupted_at', label: 'Interrupted at', type: 'datetime-local' },
      { key: 'restored_at', label: 'Restored at', type: 'datetime-local' },
      { key: 'remarks', label: 'Remarks' },
    ],
  },
  {
    key: 'evacuations',
    label: 'Pre-emptive Evacuation',
    flag: 'evacuations_present',
    fields: [
      { key: 'barangay', label: 'Barangay' },
      { key: 'no_barangays', label: 'No. of barangays', type: 'number', min: '0' },
      { key: 'families', label: 'Families', type: 'number', min: '0' },
      { key: 'persons', label: 'Persons', type: 'number', min: '0' },
      { key: 'centers', label: 'Evacuation centers', type: 'number', min: '0' },
      { key: 'evacuation_date', label: 'Evacuation date', type: 'date' },
      { key: 'remarks', label: 'Remarks' },
    ],
  },
  {
    key: 'populations',
    label: 'Affected Population',
    flag: 'populations_present',
    fields: [
      { key: 'barangay', label: 'Barangay', required: true },
      { key: 'centers', label: 'Centers', type: 'number', min: '0' },
      { key: 'inside_families', label: 'Inside families', type: 'number', min: '0' },
      { key: 'inside_persons', label: 'Inside persons', type: 'number', min: '0' },
      { key: 'outside_families', label: 'Outside families', type: 'number', min: '0' },
      { key: 'outside_persons', label: 'Outside persons', type: 'number', min: '0' },
      { key: 'households', label: 'Households', type: 'number', min: '0' },
      { key: 'affected_families', label: 'Affected families', type: 'number', min: '0' },
      { key: 'affected_individuals', label: 'Affected individuals', type: 'number', min: '0' },
      { key: 'children_count', label: 'Children', type: 'number', min: '0' },
      { key: 'senior_citizens_count', label: 'Senior citizens', type: 'number', min: '0' },
      { key: 'pwd_count', label: 'PWD', type: 'number', min: '0' },
      { key: 'bedridden_count', label: 'Bedridden', type: 'number', min: '0' },
      { key: 'remarks', label: 'Remarks' },
    ],
  },
  {
    key: 'casualties',
    label: 'Casualties and Missing Persons',
    flag: 'casualties_present',
    fields: [
      { key: 'barangay', label: 'Barangay' },
      { key: 'name', label: 'Name', required: true },
      { key: 'gender', label: 'Gender', type: 'select', options: ['Male', 'Female', 'Other'] },
      { key: 'age', label: 'Age', type: 'number', min: '0', max: '150' },
      { key: 'address', label: 'Address' },
      { key: 'cause_date_remark', label: 'Cause / Date / Remarks' },
    ],
  },
  {
    key: 'houses',
    label: 'Damaged Houses Assessment',
    flag: 'houses_present',
    fields: [
      { key: 'barangay', label: 'Barangay', required: true },
      { key: 'partially_damaged', label: 'Partially damaged', type: 'number', min: '0' },
      { key: 'totally_damaged', label: 'Totally damaged', type: 'number', min: '0' },
    ],
  },
  {
    key: 'damageCosts',
    label: 'Cost of Damages',
    flag: 'damage_costs_present',
    fields: [
      { key: 'category', label: 'Category', required: true },
      { key: 'amount', label: 'Amount', type: 'number', required: true, step: '0.01', min: '0' },
      { key: 'remarks', label: 'Remarks' },
    ],
  },
  {
    key: 'incidents',
    label: 'Other Incidents',
    flag: 'incidents_present',
    fields: [
      { key: 'incident', label: 'Incident', required: true },
      { key: 'status', label: 'Status' },
      { key: 'remarks', label: 'Remarks' },
    ],
  },
  {
    key: 'assistances',
    label: 'Assistance Provided',
    flag: 'assistances_present',
    fields: [
      { key: 'agency', label: 'Agency', required: true },
      { key: 'kind_of_assistance', label: 'Kind of assistance', required: true },
      { key: 'remarks', label: 'Remarks' },
    ],
  },
  {
    key: 'actions',
    label: 'Actions Taken',
    flag: 'actions_present',
    fields: [
      { key: 'description', label: 'Description', required: true },
      { key: 'sort_order', label: 'Sort order', type: 'number', min: '0' },
    ],
  },
];

const emptyRow = (section: SectionConfig): Row =>
  Object.fromEntries(section.fields.map((field) => [field.key, '']));

function dateTimeValue(value?: string) {
  if (!value) return '';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value.slice(0, 16);
  const local = new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function initialRows(record: SitrepRecord, key: string): Row[] {
  if (key === 'damageCosts') return record.damageCosts ?? record.damage_costs ?? [];
  return (record[key as keyof SitrepRecord] as Row[] | undefined) ?? [];
}

export default function SitrepEdit({ token, record, onCancel, onSaved }: Props) {
  const [metadata, setMetadata] = useState({
    subject: record.subject ?? '',
    as_of: dateTimeValue(record.as_of),
    addressee: record.addressee ?? '',
    thru: record.thru ?? '',
    from_name: record.from_name ?? '',
    from_title: record.from_title ?? '',
    weather_condition: record.weather_condition ?? '',
    weather_source: record.weather_source ?? '',
    flood_source: record.flood_source ?? '',
    station_source: record.station_source ?? '',
  });

  const [rows, setRows] = useState<Record<string, Row[]>>(() =>
    Object.fromEntries(sections.map((section) => [section.key, initialRows(record, section.key).map((row) => ({ ...row }))])),
  );

  const [photos] = useState<Photo[]>(record.photos ?? []);
  const [removedPhotos, setRemovedPhotos] = useState<number[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [newCaption, setNewCaption] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const sectionLabels = useMemo(
    () => Object.fromEntries(sections.map((section) => [section.key, section.label])),
    [],
  );

  function updateMetadata(key: string, value: string) {
    setMetadata((current) => ({ ...current, [key]: value }));
  }

  function updateRow(sectionKey: string, index: number, field: string, value: string) {
    setRows((current) => ({
      ...current,
      [sectionKey]: current[sectionKey].map((row, rowIndex) =>
        rowIndex === index ? { ...row, [field]: value } : row,
      ),
    }));
  }

  function addRow(section: SectionConfig) {
    setRows((current) => ({
      ...current,
      [section.key]: [...current[section.key], emptyRow(section)],
    }));
  }

  function removeRow(sectionKey: string, index: number) {
    setRows((current) => ({
      ...current,
      [sectionKey]: current[sectionKey].filter((_, rowIndex) => rowIndex !== index),
    }));
  }

  function togglePhotoRemoval(id: number) {
    setRemovedPhotos((current) =>
      current.includes(id) ? current.filter((photoId) => photoId !== id) : [...current, id],
    );
  }

  function collectErrors(err: unknown) {
    if (err instanceof ApiError) {
      setError(err.userMessage);
      setFieldErrors(err.errors);
    } else {
      setError(err instanceof Error ? err.message : 'Unable to update municipal SitRep.');
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setFieldErrors({});

    const data = new FormData();
    data.append('_method', 'PUT');

    Object.entries(metadata).forEach(([key, value]) => data.append(key, value));

    sections.forEach((section) => {
      data.append(section.flag, '1');
      (rows[section.key] ?? []).forEach((row, index) => {
        if (row.id != null && row.id !== '') {
          data.append(`${section.key}[${index}][id]`, String(row.id));
        }

        section.fields.forEach((field) => {
          const value = row[field.key];
          if (value !== null && value !== undefined && value !== '') {
            data.append(`${section.key}[${index}][${field.key}]`, String(value));
          }
        });
      });
    });

    photos.forEach((photo) => {
      const caption = (document.getElementById(`sitrep-photo-caption-${photo.id}`) as HTMLInputElement | null)?.value ?? '';
      data.append(`photo_captions[existing][${photo.id}]`, caption);
    });

    removedPhotos.forEach((id) => data.append('remove_photos[]', String(id)));
    newFiles.forEach((file) => data.append('photos[]', file));
    data.append('new_photo_caption', newCaption);

    try {
      await apiRequest<{ success: boolean; message: string; sitrep: SitrepRecord }>(
        `/sitreps/${record.id}`,        { method: 'POST', body: data },
        token,
      );
      onSaved();
    } catch (err) {
      collectErrors(err);
    } finally {
      setSubmitting(false);
    }
  }

  function fieldError(key: string) {
    const exact = fieldErrors[key];
    if (exact?.length) return exact;
    const prefix = Object.entries(fieldErrors).find(([name]) => name.startsWith(`${key}.`));
    return prefix?.[1] ?? [];
  }

  return (
    <section className="archive-detail sitrep-editor">
      <div className="archive-heading">
        <div>
          <span className="card-kicker">MUNICIPAL REPORTING</span>
          <h3>Edit Municipal SitRep</h3>
          <p>{record.report_no} · {record.status}</p>
        </div>
        <button type="button" className="archive-refresh" onClick={onCancel} disabled={submitting}>
          Cancel
        </button>
      </div>

      {error && <div className="error-message archive-error" role="alert">{error}</div>}

      <form onSubmit={submit}>
        <section className="sitrep-editor-section">
          <h4>Report Information</h4>
          <div className="sitrep-editor-grid">
            <label>Report number<input value={record.report_no} disabled /></label>
            <label>Status<input value={record.status} disabled /></label>
            <label className="sitrep-editor-wide">Subject<input required maxLength={500} value={metadata.subject} onChange={(event) => updateMetadata('subject', event.target.value)} /></label>
            <label>As of<input type="datetime-local" required value={metadata.as_of} onChange={(event) => updateMetadata('as_of', event.target.value)} /></label>
            {(['addressee', 'thru', 'from_name', 'from_title'] as const).map((key) => (
              <label key={key}>{key.replaceAll('_', ' ')}<input maxLength={255} value={metadata[key]} onChange={(event) => updateMetadata(key, event.target.value)} /></label>
            ))}
          </div>
        </section>

        <section className="sitrep-editor-section">
          <h4>Situation Overview</h4>
          <div className="sitrep-editor-grid">
            <label className="sitrep-editor-wide">Weather condition<textarea value={metadata.weather_condition} onChange={(event) => updateMetadata('weather_condition', event.target.value)} /></label>
            <label>Weather source<input maxLength={255} value={metadata.weather_source} onChange={(event) => updateMetadata('weather_source', event.target.value)} /></label>
            <label>Flood source<input maxLength={255} value={metadata.flood_source} onChange={(event) => updateMetadata('flood_source', event.target.value)} /></label>
            <label>River station source<input maxLength={255} value={metadata.station_source} onChange={(event) => updateMetadata('station_source', event.target.value)} /></label>
          </div>
        </section>

        {sections.map((section) => (
          <section className="sitrep-editor-section" key={section.key}>
            <div className="sitrep-editor-section-heading">
              <div>
                <h4>{sectionLabels[section.key]}</h4>
                <span>{rows[section.key]?.length ?? 0} record(s)</span>
              </div>
              <button type="button" onClick={() => addRow(section)}>Add row</button>
            </div>

            {(rows[section.key] ?? []).length === 0 && (
              <p className="sitrep-editor-empty">No records. Add a row if this section needs data.</p>
            )}

            {(rows[section.key] ?? []).map((row, index) => (
              <div className="sitrep-editor-row" key={`${section.key}-${row.id ?? index}`}>
                <div className="sitrep-editor-row-heading">
                  <strong>Record {index + 1}</strong>
                  <button type="button" className="danger" onClick={() => removeRow(section.key, index)}>Remove</button>
                </div>
                {row.id != null && <input type="hidden" value={String(row.id)} readOnly />}
                <div className="sitrep-editor-grid">
                  {section.fields.map((field) => (
                    <label key={field.key}>
                      {field.label}{field.required ? ' *' : ''}
                      {field.type === 'select' ? (
                        <select
                          required={field.required}
                          value={String(row[field.key] ?? '')}
                          onChange={(event) => updateRow(section.key, index, field.key, event.target.value)}
                        >
                          <option value="">Select...</option>
                          {field.options?.map((option) => <option key={option} value={option}>{option}</option>)}
                        </select>
                      ) : (
                        <input
                          type={field.type ?? 'text'}
                          required={field.required}
                          step={field.step}
                          min={field.min}
                          max={field.max}
                          value={String(row[field.key] ?? '')}
                          onChange={(event) => updateRow(section.key, index, field.key, event.target.value)}
                        />
                      )}
                      {fieldErrors[`${section.key}.${index}.${field.key}`]?.map((message) => (
                        <span className="field-error" key={message}>{message}</span>
                      ))}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </section>
        ))}

        <section className="sitrep-editor-section">
          <h4>Photographic Attachments</h4>
          {photos.length > 0 ? (
            <div className="sitrep-photo-grid">
              {photos.map((photo) => {
                const removed = removedPhotos.includes(photo.id);
                return (
                  <div className={`sitrep-photo-card ${removed ? 'is-removed' : ''}`} key={photo.id}>
                    {photo.url && <img src={photo.url} alt={photo.caption || 'SitRep attachment'} />}
                    <label>
                      Caption
                      <input
                        id={`sitrep-photo-caption-${photo.id}`}
                        defaultValue={photo.caption ?? ''}
                        maxLength={255}
                        disabled={removed}
                      />
                    </label>
                    <label className="sitrep-photo-remove">
                      <input type="checkbox" checked={removed} onChange={() => togglePhotoRemoval(photo.id)} />
                      Remove photo
                    </label>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="sitrep-editor-empty">No existing photos.</p>
          )}

          <label className="sitrep-editor-file">
            Add photos
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={(event) => setNewFiles(Array.from(event.target.files ?? []))}
            />
          </label>
          {newFiles.length > 0 && <p>{newFiles.length} new photo(s) selected.</p>}
          <label>Caption for new photos<input maxLength={255} value={newCaption} onChange={(event) => setNewCaption(event.target.value)} /></label>
          {fieldError('photos').map((message) => <span className="field-error" key={message}>{message}</span>)}
        </section>

        <div className="sitrep-editor-actions">
          <button type="button" className="archive-refresh" onClick={onCancel} disabled={submitting}>Cancel</button>
          <button type="submit" className="primary-button" disabled={submitting}>
            {submitting ? 'Saving changes...' : 'Save Municipal SitRep'}
          </button>
        </div>
      </form>
    </section>
  );
}
