import { ApiError } from './ApiError';
export const API_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api').replace(
  /\/$/,
  '',
);

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: 'field_reporter' | 'bdrrmo_officer' | 'mdrrmo_officer' | 'administrator';
  barangay: string | null;
}

export interface AuthResponse {
  message: string;
  token: string;
  token_type: string;
  user: AuthUser;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');

  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(data.message || `Request failed (${response.status})`, response.status, data.errors || {});
  }

  return data as T;
}
import type { ReportType, FieldReport, SubmitFieldReportPayload } from '../types/fieldReport';

export const getReportTypes = (token?: string | null) =>
  apiRequest<ReportType[]>('/report-types', {}, token);

export const getReportType = (id: number, token?: string | null) =>
  apiRequest<{ reportType: ReportType; locations: { id: number; barangay: string }[] }>(
    `/report-types/${id}`,
    {},
    token,
  );

export const getFieldReport = (id: number, token?: string | null) =>
  apiRequest<FieldReport>(`/field-reports/${id}`, {}, token);

export const submitFieldReport = async (payload: SubmitFieldReportPayload, token: string) => {
  const fd = new FormData();
  fd.append('client_uuid', payload.client_uuid);
  fd.append('report_type_id', String(payload.report_type_id));
  fd.append('general_area', payload.general_area);
  fd.append('observed_at', payload.observed_at);
  if (payload.barangay) fd.append('barangay', payload.barangay);
  if (payload.location_name) fd.append('location_name', payload.location_name);
  if (payload.location_description) fd.append('location_description', payload.location_description);
  if (payload.latitude != null) fd.append('latitude', String(payload.latitude));
  if (payload.longitude != null) fd.append('longitude', String(payload.longitude));
  if (payload.gps_accuracy_m != null) fd.append('gps_accuracy_m', String(payload.gps_accuracy_m));
  if (payload.remarks) fd.append('remarks', payload.remarks);
  Object.entries(payload.field_values).forEach(([k, v]) => {
    if (v !== null && v !== undefined && v !== '') fd.append(`field_values[${k}]`, String(v));
  });
  (payload.photos ?? []).forEach((f) => fd.append('photos[]', f));
  return apiRequest<{ success: string; reportId: number }>(
    '/field-reports',
    { method: 'POST', body: fd },
    token,
  );
};

export const newClientUuid = () =>
  crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

export const listFieldReports = (token?: string | null) =>
  apiRequest<FieldReport[]>('/field-reports', {}, token);
