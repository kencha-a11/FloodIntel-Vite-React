export interface ReportField {
  id: number;
  field_key: string;
  label: string;
  input_type: string;
  options: string[] | null;
  unit: string | null;
  is_required: boolean;
  validation_rules: string[] | null;
  sort_order: number;
  is_active: boolean;
}
export interface ReportType {
  id: number;
  slug: string;
  name: string;
  description?: string | null;
  is_active: boolean;
  fields?: ReportField[];
}
export interface FieldReportValue {
  report_field_id: number;
  value: string | number | null;
  field?: ReportField;
}
export interface FieldReportPhoto {
  id: number;
  disk?: string;
  file_path?: string;
  original_filename?: string;
  mime_type?: string;
  file_size?: number;
  is_primary?: boolean;
  photo_url?: string | null;
}
export interface FieldReport {
  id: number;
  client_uuid: string;
  report_type_id: number;
  report_type?: ReportType;
  barangay: string | null;
  location_name: string | null;
  location_description: string | null;
  general_area: string;
  latitude: number | string | null;
  longitude: number | string | null;
  gps_accuracy_m: number | string | null;
  remarks: string | null;
  observed_at: string;
  submitted_at?: string | null;
  status?: string;
  bdrrmo_status?: string;
  bdrrmo_reviews?: Array<{ id: number; decision: string; remarks: string | null; reviewed_at?: string | null }>;
  reporter_barangay?: string | null;
  values?: FieldReportValue[];
  photos?: FieldReportPhoto[];
  reporter?: { id: number; name: string; email: string; barangay: string | null };
}
export interface SubmitFieldReportPayload {
  client_uuid: string;
  report_type_id: number;
  barangay?: string | null;
  location_name?: string | null;
  location_description?: string | null;
  general_area: string;
  latitude?: number | null;
  longitude?: number | null;
  gps_accuracy_m?: number | null;
  remarks?: string | null;
  observed_at: string;
  field_values: Record<string, string | number | null>;
  photos?: File[];
}
