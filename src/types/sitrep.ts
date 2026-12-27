export interface SitrepFieldReport {
  id: number;
  report_type_id: number;
  report_type?: { name: string; slug?: string };
  reporter?: { name: string };
  barangay: string | null;
  observed_at: string;
  general_area?: string;
  affected_families?: number;
  photos?: { id: number; file_path?: string; original_filename?: string }[];
}

export interface BdrrmoSitrep {
  id: number;
  reference: string;
  barangay: string;
  report_count: number;
  families: number;
  worst_level: string | null;
  evacuation_needed: boolean;
  evacuation_status: string | null;
  vulnerable_residents: number;
  narrative: string;
  status: string;
  submitted_at: string | null;
  creator?: { name: string };
  field_reports_count?: number;
  fieldReports?: SitrepFieldReport[];
  field_reports?: SitrepFieldReport[];
}

export interface Paginated<T> {
  current_page: number;
  data: T[];
  last_page: number;
  total: number;
}

export interface AcceptedReportsResponse {
  data?: SitrepFieldReport[];
}

export const STATUS_LABEL: Record<string, string> = {
  submitted: 'Submitted',
  under_review: 'Under review',
  accepted: 'Accepted',
  needs_revision: 'Needs revision',
};
