// Shapes returned by the Django API (/api/v1/). Kept narrow to what the dashboard reads.

export type Role =
  | 'ft'
  | 'fc'
  | 'sc'
  | 'regional_specialist'
  | 'national_specialist'
  | 'rdp'
  | 'admin';

export type DeviceClass = 'issued' | 'personal';

export interface Me {
  id: string;
  username: string;
  full_name: string;
  role: Role;
  commune: string | null;
  region: string | null;
  supervisor: string | null;
  device_class: DeviceClass;
  preferred_language: string;
}

export type TeamStatus = 'on_track' | 'over_threshold' | 'unverified' | 'paused';

export interface TeamRow {
  user_id: string;
  full_name: string;
  role: Role;
  days_since: number;
  last_verified_on: string | null;
  threshold_days: number | null;
  flagged: boolean;
  paused: boolean;
  paused_until: string | null;
  verified_last_4_weeks: number;
  worksites_visited: number;
  worksites_assigned: number;
  median_time_on_site_s: number | null;
  /** Verified visits checked out after less than `short_visit_minutes`, last 4 weeks. A warning only. */
  short_visits_4w: number;
  awaiting_review: number;
  status: TeamStatus;
  /** Absent on older servers. */
  commune?: string | null;
  supervisor?: string | null;
}

export interface TeamPresence {
  today: string;
  thresholds: Partial<Record<Role, number>>;
  review_sla_hours: number;
  stats: {
    over_threshold: number;
    awaiting_review: number;
    oldest_review_at: string | null;
    worksites_visited_7d: number;
    active_worksites: number;
    paused: number;
    next_resume_on: string | null;
    /** Sites whose captured position waits for confirmation (absent on older servers). */
    pending_positions?: number;
  };
  rows: TeamRow[];
}

export type PauseErrorCode =
  | 'too_long'
  | 'missing_end'
  | 'self_pause'
  | 'not_allowed'
  | 'missing_reason'
  | 'end_before_start';

export interface Pause {
  id: string;
  starts_on: string;
  ends_on: string | null;
  reason: string;
  set_by: string;
  set_at: string;
  cancelled_at: string | null;
  cancelled_by: string | null;
}

export type UnverifiedReason =
  | 'location_failed'
  | 'no_checkout'
  | 'mock_location'
  | 'no_coordinate'
  | 'no_photo'
  | 'time_unproven'
  | 'form_missing';

/** A form saved during a visit (sub-project identification or follow-up). */
export type VisitForm = { kind: 'record' | 'response'; id: number; name: string; label: string };

export type FieldReasonCode =
  | 'battery_died'
  | 'no_network'
  | 'forgot'
  | 'app_closed'
  | 'no_location_fix'
  | 'other';

export type VisitState = 'in_progress' | 'verified' | 'unverified' | 'missed' | 'cancelled';
export type FlagKind = 'mock_location' | 'impossible_travel' | 'photo_reuse' | 'rotation_repeat' | 'device_changed' | 'device_shared';

export interface Visit {
  id: string;
  user: {
    id: string;
    full_name: string;
    role: Role;
    device_class: DeviceClass;
    commune?: string | null;
    supervisor?: string | null;
  };
  worksite: {
    id: string;
    name: string;
    code: string;
    village: { id: string; name: string };
    is_high_risk: boolean;
    has_coordinate: boolean;
  };
  state: VisitState;
  unverified_reason: UnverifiedReason | null;
  checked_in_at: string;
  checked_out_at: string | null;
  time_on_site_s: number | null;
  /** Checked out after less than the configured minutes on site. A warning; the state is unchanged. */
  short_visit: boolean;
  /** Absent on older servers. */
  forms?: VisitForm[];
  checkin: { lat: number | null; lng: number | null; accuracy_m: number | null; distance_m: number | null };
  checkout: { lat: number; lng: number } | null;
  is_mock_location: boolean;
  has_photo: boolean;
  /** The agent's selfie on the site (app builds from Dec 2026). */
  has_selfie?: boolean;
  auto_closed: boolean;
  status: {
    works_progress: 'on_schedule' | 'minor_delay' | 'stopped';
    issue_reported: boolean;
    issue_description: string | null;
    note: string | null;
    submitted_at: string;
  } | null;
  flags: { kind: FlagKind; detail: Record<string, unknown>; raised_at: string }[];
  field_reason_code: FieldReasonCode | null;
  field_reason: string | null;
  field_reason_at: string | null;
  awaiting_review: boolean;
  needs_reason: boolean;
  resolved_by: string | null;
  resolved_at: string | null;
  resolution_note: string | null;
  /** Cancelled by the agent at the wrong site, before check-out (Brice, 5 Nov 2026). */
  cancelled_at?: string | null;
  cancel_note?: string | null;
  client_captured_at: string | null;
  queued_submission: boolean;
}

export interface VisitEvent {
  event: string;
  from_state: string | null;
  to_state: string | null;
  reason: string | null;
  actor: string | null;
  at: string;
  note: string | null;
}

export interface VisitDetail extends Visit {
  events: VisitEvent[];
}

export type EntryKind = 'regularity' | 'quota' | 'rotation';

export interface WarningEntry {
  rank: number;
  kind: EntryKind;
  user_id: string;
  full_name: string;
  role: Role;
  threshold_days: number | null;
  area: string;
  days_since_last_verified: number | null;
  delta_days: number | null;
  supervisor: string | null;
  detail: Record<string, unknown>;
}

export interface WarningSummary {
  week_of: string;
  period_start: string;
  period_end: string;
  generated_at: string;
  paused_count: number;
  total_field_staff: number;
  overdue_high_risk_reviews: number;
  thresholds: Partial<Record<Role, number>>;
}

export interface WarningPayload extends WarningSummary {
  filtered_to_team: boolean;
  /** A regional specialist reads the list of their département. */
  filtered_to_region?: boolean;
  summary: {
    over_threshold: number;
    quota_at_risk: number;
    rotation: number;
    previous_over_threshold: number | null;
  };
  /** The week's field activity, for information only (absent on older servers). */
  activity?: {
    checkins: number;
    checkins_verified: number;
    checkins_cancelled?: number;
    new_sites: number;
    pending_positions: number;
  };
  entries: WarningEntry[];
}

export interface WorksiteFull {
  id: string;
  name: string;
  code: string;
  village: { id: string; name: string };
  commune: string;
  latitude: number | null;
  longitude: number | null;
  tolerance_m: number | null;
  is_high_risk: boolean;
  status: string;
  is_provisional: boolean;
  has_coordinate: boolean;
}

export interface HighRiskChange {
  id: string;
  worksite: WorksiteFull;
  to_value: boolean;
  reason: string;
  proposed_by: string;
  proposed_at: string;
  status: 'pending' | 'confirmed' | 'rejected';
  approved_by: string | null;
  decided_at: string | null;
  review_due_on: string | null;
}

export interface CoordinateCapture {
  id: string;
  latitude: number;
  longitude: number;
  accuracy_m: number | null;
  captured_by: string;
  captured_at: string;
  visit_id: string | null;
  has_photo: boolean;
  status: string;
}

export interface PendingCoordinates {
  count: number;
  worksites_without_coordinate: number;
  /** Active sites with no position and nothing captured yet: a check-in there creates a capture. */
  without_capture?: { id: string; name: string; village: string }[];
  results: { worksite: WorksiteFull; captures: CoordinateCapture[]; spread_m: number }[];
}

export interface Threshold {
  role: Role;
  days: number;
  launch_value: number;
  updated_by: string | null;
  updated_at: string | null;
}

export interface ProgrammeConfig {
  timezone: string;
  working_days: number[];
  default_tolerance_m: number;
  max_accuracy_m: number;
  auto_close_time: string;
  auto_close_grace_minutes: number;
  review_sla_hours: number;
  rotation_window_days: number;
  max_pause_days: number;
  impossible_travel_kmh: number;
  nearby_radius_m: number;
  warning_weekday: number;
  warning_time: string;
  photo_reuse_window_days: number;
  photo_hash_max_distance: number;
  national_at_risk_working_days: number;
  capture_token_ttl_minutes: number;
  short_visit_minutes: number;
  updated_by: string | null;
  updated_at: string | null;
}

export interface ConfigChange {
  key: string;
  old_value: string;
  new_value: string;
  changed_by: string | null;
  changed_at: string;
}

export interface Baseline {
  weeks: string[];
  rows: {
    week_ending: string;
    user_id: string;
    full_name: string;
    role: Role;
    days_since_last_verified: number;
    paused: boolean;
  }[];
}

export interface VisitPage {
  count: number;
  limit: number;
  offset: number;
  results: Visit[];
}

export interface UserProfile {
  user: {
    id: string;
    username: string;
    full_name: string;
    email: string;
    phone_number: string;
    role: Role;
    commune: string | null;
    region: string | null;
    supervisor: string | null;
    supervisor_id: string | null;
    device_class: DeviceClass;
    onboarded_on: string;
    is_active: boolean;
  };
  visits: {
    total: number;
    verified: number;
    unverified: number;
    missed: number;
    awaiting_review: number;
    last_visit_at: string | null;
  };
  presence: {
    days_since: number;
    last_verified_on: string | null;
    threshold_days: number | null;
    flagged: boolean;
    paused: boolean;
    paused_until: string | null;
    verified_last_4_weeks: number;
  } | null;
  quota: ({ kind: 'regional' | 'national'; status: string } & Record<string, unknown>) | null;
}

export interface UserWorksite extends WorksiteFull {
  assigned: boolean;
  assigned_on: string | null;
  visits: number;
  verified: number;
  last_visit_at: string | null;
  days_since_last_verified: number | null;
}

export interface WorksiteDetail {
  worksite: WorksiteFull & { high_risk_review_due_on: string | null };
  assigned: { user_id: string; full_name: string; role: Role; assigned_on: string }[];
  visits: {
    total: number;
    verified_last_4_weeks: number;
    awaiting_review: number;
    last_verified_at: string | null;
    days_since_last_verified: number | null;
  };
}
