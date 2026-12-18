// Shared domain types for the KrishiMitra app. These mirror the tables
// exposed by the Java (MySQL) backend REST API.

import type { CropDiagnosis } from './cropDoctor';

export interface UserProfile {
  id: string;
  full_name: string;
  mobile_number: string;
  role: 'farmer' | 'user';
  expert_status?: 'pending' | 'approved' | 'rejected';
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
  // Solution that was shown when the report was uploaded. The backend
  // returns it when it was saved with the report.
  diagnosis?: CropDiagnosis | null;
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

// Reports are no longer approved by anyone: every upload is diagnosed
// instantly on the device and is immediately complete. The legacy status
// values above only exist because the backend database still stores them.
export const REPORT_STATE_LABEL = 'Diagnosed instantly';
