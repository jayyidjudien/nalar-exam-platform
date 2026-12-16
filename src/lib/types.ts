export type UserRole = "admin" | "peserta";
export type UserStatus = "active" | "inactive";

export interface User {
  user_id: string;
  name: string;
  username: string;
  email?: string;
  password_hash: string;
  role: UserRole;
  status: UserStatus;
  created_at: string;
  updated_at: string;
}

export type ExamStatus = "draft" | "scheduled" | "published" | "finished" | "archived";

export interface Exam {
  exam_id: string;
  title: string;
  description: string;
  instructions: string;
  start_at: string;
  end_at: string;
  duration_minutes: number;
  status: ExamStatus;
  publish_results: boolean;
  show_discussion: boolean;
  shuffle_questions: boolean;
  passing_score: number;
  created_at: string;
  updated_at: string;
}

export type QuestionType = "pg" | "pg_audio" | "pg_image" | "essay";

export interface Question {
  question_id: string;
  exam_id: string;
  type: QuestionType;
  question_text: string;
  media_id: string | null;
  image_url: string | null;
  correct_option_id: string | null;
  weight: number;
  order: number;
  active: boolean;
  explanation?: string;
  created_at: string;
}

export interface Option {
  option_id: string;
  question_id: string;
  option_text: string;
  option_order: number;
}

export type AttemptStatus =
  | "in_progress"
  | "submitted"
  | "expired"
  | "pending_review"
  | "graded";

export interface Attempt {
  attempt_id: string;
  exam_id: string;
  user_id: string;
  started_at: string;
  deadline_at: string;
  status: AttemptStatus;
  submitted_at: string | null;
  question_order: string[];
}

export interface Answer {
  answer_id: string;
  attempt_id: string;
  question_id: string;
  answer_value: string;
  saved_at: string;
  manual_score: number | null;
  manual_note: string | null;
  graded_by: string | null;
  graded_at: string | null;
}

export interface AudioPlayCounter {
  attempt_id: string;
  question_id: string;
  play_count: number;
  last_played_at: string;
}

export interface Result {
  result_id: string;
  attempt_id: string;
  exam_id: string;
  user_id: string;
  correct_count: number;
  wrong_count: number;
  empty_count: number;
  auto_score: number;
  manual_score: number;
  max_score: number;
  final_score: number;
  status: "pending_review" | "graded";
  calculated_at: string;
}

export interface AudioMedia {
  audio_id: string;
  drive_file_id: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  duration_seconds: number;
  data_base64?: string;
  external_url?: string;
  uploaded_at: string;
}

export interface ActivityLog {
  log_id: string;
  actor_id: string;
  actor_name: string;
  actor_role: UserRole | "system";
  action: string;
  object_type: string;
  object_id: string;
  detail: string;
  server_timestamp: string;
}

export interface DatabaseSchema {
  users: User[];
  exams: Exam[];
  questions: Question[];
  options: Option[];
  attempts: Attempt[];
  answers: Answer[];
  audio_counters: AudioPlayCounter[];
  results: Result[];
  audio_media: AudioMedia[];
  activity_logs: ActivityLog[];
  settings: {
    institution_name: string;
    platform_subtitle: string;
    default_max_audio_plays: number;
    autosave_interval_seconds: number;
    apps_script_url: string;
  };
}
