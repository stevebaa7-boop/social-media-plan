export type PostStatus = 'idea' | 'draft' | 'ready' | 'scheduled' | 'published';
export type VisualStatus = 'none' | 'brief_ready' | 'model_validated' | 'to_redo';
export type SlotTime = 'morning' | 'afternoon';
export type PlatformKey = 'linkedin' | 'facebook' | 'x';

export interface TextDraft {
  id: string;
  name: string;
  text: string;
  updatedAt: string;
}

export interface ShortVideoContent {
  caption: string;
  script: string;
  hashtags: string;
  duration: number;
}

export interface AppRules {
  /** Preview/visual font, free fonts only. Never claimed to affect platforms. */
  previewFont: string;
  /** Conditional in-app reminder for the 9h post (V7), HH:MM local time. */
  reminderTime: string;
  charTargets: {
    linkedin: [number, number];
    facebook: [number, number];
    x: [number, number];
  };
}

export interface RuleChange {
  id: string;
  at: string;
  field: string;
  previous: string;
  next: string;
  reason: string;
}

export interface Series {
  id: string;
  name: string;
  frequency: 'weekly' | 'twice_monthly';
  fixedDay?: number; // 0=Sun, 1=Mon, etc.
  pillar: string;
  promise: string;
  formats: string[];
  paused: boolean;
  color: string;
}

export interface PlatformContent {
  text: string;
  charCount: number;
  charTarget: [number, number];
  frenchSummary?: string;
}

export interface Post {
  id: string;
  seriesId: string;
  title: string;
  date: string; // YYYY-MM-DD
  slot: SlotTime;
  status: PostStatus;
  visualStatus: VisualStatus;
  platforms: {
    linkedin: PlatformContent;
    facebook: PlatformContent;
    x: PlatformContent;
  };
  qaChecks: boolean[];
  ideaId?: string;
  fieldStoryId?: string;
  weeklyThemeId?: string;
  notes: string;
  /** Named text versions per platform (V6). */
  drafts?: Record<PlatformKey, TextDraft[]>;
  /** Short vertical video content: YouTube Shorts and TikTok. */
  shorts?: Record<'youtube' | 'tiktok', ShortVideoContent>;
  metrics?: {
    impressions: number;
    reach: number;
    clicks: number;
    comments: number;
    shares: number;
    saves: number;
    lesson: string;
  };
}

export interface Idea {
  id: string;
  title: string;
  description: string;
  seriesId?: string;
  source: 'reserve' | 'field_story' | 'weekly_theme';
  status: 'active' | 'used' | 'archived';
  createdAt: string;
}

export interface FieldStory {
  id: string;
  code: string;
  title: string;
  summary: string;
  facts: string;
  hypothesis: string;
  confirmedCause: string;
  limits: string[];
  toValidate: boolean;
  linkedinText: string;
  facebookText: string;
  xThread: string[];
  frenchSummary: string;
  visualDirection: string;
  visualPrompt: string;
}

export interface WeeklyTheme {
  id: string;
  name: string;
  weekStart: string;
  angles: { seriesId: string; angle: string }[];
}

export interface QACheck {
  id: number;
  label: string;
  description: string;
}

export type ViewType = 'dashboard' | 'week' | 'planning' | 'series' | 'ideas' | 'editor' | 'qa' | 'visuals' | 'metrics' | 'roadmap' | 'settings';
