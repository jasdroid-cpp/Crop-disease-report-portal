// Shared domain types for the KrishiMitra app. These mirror the tables
// exposed by the Java (MySQL) backend REST API.

export interface UserProfile {
  id: string;
  full_name: string;
  mobile_number: string;
  role: 'farmer' | 'expert' | 'admin';
  expert_status: 'pending' | 'approved' | 'rejected';
}

export type ReportStatus = 'submitted' | 'under_review' | 'answered' | 'resolved';

export interface CropReport {
  id: string;
  report_code: string;
  user_id: string;
  farmer_name: string;
  title: string;
  crop_name: string;
  crop_variety: string;
  growth_stage: string;
  sowing_date: string;
  affected_area: string;
  photo_url: string | null;
  description: string;
  problem_started: string;
  previous_treatments: string;
  observations: string;
  village: string;
  district: string;
  state: string;
  gps_location: string;
  status: ReportStatus;
  created_at: string;
}

export interface ExpertResponse {
  id: string;
  report_id: string;
  expert_id: string;
  expert_name: string;
  diagnosis: string;
  solution: string;
  treatment_guidance: string;
  prevention: string;
  fertilizer_guidance: string;
  created_at: string;
}

export const STATUS_LABELS: Record<ReportStatus, string> = {
  submitted: 'Submitted',
  under_review: 'Under Review',
  answered: 'Answered',
  resolved: 'Resolved',
};

export const STATUS_FLOW: ReportStatus[] = ['submitted', 'under_review', 'answered', 'resolved'];

export function statusColor(status: ReportStatus): string {
  switch (status) {
    case 'submitted': return 'bg-blue-100 text-blue-800';
    case 'under_review': return 'bg-amber-100 text-amber-800';
    case 'answered': return 'bg-primary-100 text-primary-900';
    case 'resolved': return 'bg-emerald-100 text-emerald-800';
  }
}
