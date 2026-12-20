export type ChapterStatus = 'Not Started' | 'In Progress' | 'Completed' | 'Revised';

export type MemberStatus = 'Studying' | 'Break' | 'Muted' | 'Deafened';

export type TaskPriority = 'High' | 'Medium' | 'Low';

export type UserRole = 'student' | 'moderator' | 'admin';

export type AccountStatus = 'active' | 'disqualified';

export type ThemeId =
  | 'campus-paper'
  | 'imperial-prestige'
  | 'gta-vice'
  | 'blue-lock'
  | 'naruto-sage'
  | 'football-ucl'
  | 'cricket-arena'
  | 'cyber-tokyo'
  | 'zen-monochrome';

export type AvatarGender = 'male' | 'female';
export type AvatarAccessory = 'none' | 'glasses' | 'headphones';

export type HairStyleId =
  | 'taper-fade'
  | 'curtain-flow'
  | 'side-part'
  | 'wolf-cut'
  | 'buzz-cut'
  | 'wavy-volume'
  | 'layered-waves'
  | 'high-ponytail'
  | 'silk-ribbon'
  | 'curtain-bob'
  | 'low-bun'
  | 'voluminous-curls';

export type ShirtStyleId =
  | 'boxy-tee'
  | 'knitted-polo'
  | 'oxford-button'
  | 'mock-neck'
  | 'rugby-stripe';

export type BlazerStyleId =
  | 'none'
  | 'double-breasted'
  | 'tweed-jacket'
  | 'varsity-bomber'
  | 're-nylon-overshirt'
  | 'long-overcoat';

export type PantsStyleId =
  | 'pleated-wide'
  | 'selvedge-denim'
  | 'baggy-cargo'
  | 'draped-cashmere';

export type ShoesStyleId =
  | 'chunky-sneakers'
  | 'penny-loafers'
  | 'chelsea-boots'
  | 'court-trainers';

export interface AvatarConfig {
  gender: AvatarGender;
  outfitColor: string;
  hairColor: string;
  skinTone: string;
  accessory: AvatarAccessory;
  outfitId?: string;
  perfumeId?: string;
  hairStyleId?: HairStyleId;
  hairColorHex?: string;
  shirtStyleId?: ShirtStyleId;
  shirtColorHex?: string;
  blazerStyleId?: BlazerStyleId;
  blazerColorHex?: string;
  pantsStyleId?: PantsStyleId;
  pantsColorHex?: string;
  shoesStyleId?: ShoesStyleId;
  shoesColorHex?: string;
  fabricWeave?: 'pique' | 'cashmere' | 'silk-twill' | 'denim' | 'tweed' | 'nylon' | 'leather' | 'knit';
}

export interface WorldPlayerState {
  id: string;
  name: string;
  gmail: string;
  avatar: AvatarConfig;
  x: number;
  y?: number;
  z: number;
  floor?: number;
  rotationY: number;
  state: 'idle' | 'walk' | 'jog' | 'climb' | 'seated';
  emote?: 'none' | 'wave' | 'thumbs' | 'stretch' | 'focus';
  tableId: string | null;
  seatIndex: number | null;
  isSpeaking: boolean;
  subjectFocus?: string;
  updatedAt: number;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  avatar_config?: AvatarConfig;
  role: UserRole;
  account_status: AccountStatus;
  disqualification_reason?: string | null;
  streak_count: number;
  xp_points: number;
  total_study_minutes: number;
  last_study_date: string | null;
  created_at: string;
}

export interface Chapter {
  id: string;
  subject_id: string;
  user_id: string;
  unit_number: number;
  title: string;
  status: ChapterStatus;
  completed_at: string | null;
}

export interface Subject {
  id: string;
  user_id: string;
  name: string;
  code?: string;
  credits?: number;
  assessment_split?: string;
  category?: 'core' | 'language';
  color_accent: string;
  target_exam_date: string | null;
  created_at: string;
  chapters?: Chapter[];
}

export interface PlanTask {
  id: string;
  title: string;
  subject_name: string;
  chapter_title?: string;
  estimated_minutes: number;
  priority: TaskPriority;
  completed: boolean;
  completed_at?: string | null;
}

export interface DailyPlan {
  id: string;
  user_id: string;
  plan_date: string;
  tasks_json: PlanTask[];
  target_minutes: number;
  logged_minutes: number;
  updated_at: string;
}

export interface StudySession {
  id: string;
  user_id: string;
  subject_id: string | null;
  subject_name?: string;
  chapter_id: string | null;
  room_id: string | null;
  duration_minutes: number;
  created_at: string;
}

export interface TimerState {
  mode: 'focus' | 'break';
  durationSec: number;
  remainingSec: number;
  isRunning: boolean;
  startedAt: string | null;
  preset: '25/5' | '50/10' | '90/15' | 'custom';
}

export interface Room {
  id: string;
  room_code: string;
  host_id: string;
  name: string;
  subject_focus?: string;
  is_locked: boolean;
  max_members: number;
  active_timer_state: TimerState;
  shared_youtube_url: string | null;
  scratchpad_text: string;
  created_at: string;
}

export interface RoomMember {
  id: string;
  room_id: string;
  user_id: string;
  seat_number: 1 | 2 | 3 | 4;
  full_name: string;
  avatar_url: string | null;
  current_subject: string;
  current_chapter: string;
  status: MemberStatus;
  is_muted: boolean;
  is_speaking?: boolean;
  joined_at: string;
}

export interface ChatMessage {
  id: string;
  user_id: string;
  sender_name: string;
  content: string;
  channel?: CommonChannel;
  is_pinned?: boolean;
  created_at: string;
}

export type CommonChannel =
  | 'general-campus'
  | 'exam-prep'
  | 'languages-hub'
  | 'squad-finder';

export interface CampusBooking {
  id: string;
  title: string;
  subject_name: string;
  time_slot: string;
  host_name: string;
  host_id: string;
  room_code: string;
  capacity: number;
  booked_user_ids: string[];
  created_at: string;
}

export interface ModerationIncident {
  id: string;
  user_id: string;
  user_name: string;
  flagged_text: string;
  reason: string;
  confidence: number;
  source: 'common-room' | 'squad-chat' | 'scratchpad' | 'room-name';
  created_at: string;
}

export interface VoiceState {
  isMuted: boolean;
  isDeafened: boolean;
  pushToTalkEnabled: boolean;
  isPttKeyHeld: boolean;
  pttHotkey: string;
  permissionStatus: 'prompt' | 'granted' | 'denied' | 'unavailable';
  peerVolumes: Record<string, number>;
  selectedInputId: string;
  selectedOutputId: string;
}
