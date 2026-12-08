import { AppRules, FieldStory, Idea, Post, RuleChange, Series, TextDraft, WeeklyTheme } from '../types';
import { DEFAULT_RULES, parseRules } from './rules';

export const STORAGE_KEY = 'dailyops.content-plan.v1';
export const STORAGE_VERSION = 1;

/** The part of the app state that survives a reload. */
export interface PersistedState {
  posts: Post[];
  series: Series[];
  ideas: Idea[];
  fieldStories: FieldStory[];
  weeklyThemes: WeeklyTheme[];
  selectedMonth: string;
  autoGenerate: boolean;
  /** Suggestions ignored by Steve (V4). */
  dismissedSuggestions: string[];
  /** Writing rules and their change history (V6). */
  rules: AppRules;
  ruleChanges: RuleChange[];
}

interface StoredPayload extends PersistedState {
  version: number;
  savedAt: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isMetrics(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const fields = ['impressions', 'reach', 'clicks', 'comments', 'shares', 'saves'];
  return (
    fields.every((field) => typeof value[field] === 'number' && Number.isFinite(value[field])) &&
    typeof value.lesson === 'string'
  );
}

function isTextDraft(value: unknown): value is TextDraft {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.text === 'string' &&
    typeof value.updatedAt === 'string'
  );
}

function isRuleChange(value: unknown): value is RuleChange {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.at === 'string' &&
    typeof value.field === 'string' &&
    typeof value.previous === 'string' &&
    typeof value.next === 'string' &&
    typeof value.reason === 'string'
  );
}

function isShortVideo(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return (
    typeof value.caption === 'string' &&
    typeof value.script === 'string' &&
    typeof value.hashtags === 'string' &&
    typeof value.duration === 'number' &&
    Number.isFinite(value.duration) &&
    value.duration >= 1 &&
    value.duration <= 600
  );
}

function isPost(value: unknown): value is Post {
  if (!isRecord(value)) return false;
  // Optional engagement metrics (V3): validated when present.
  if (value.metrics !== undefined && !isMetrics(value.metrics)) return false;
  // Optional named drafts (V6): three arrays of text versions when present.
  if (value.drafts !== undefined) {
    const drafts = value.drafts;
    if (!isRecord(drafts)) return false;
    const platforms = ['linkedin', 'facebook', 'x'];
    const valid = platforms.every(
      (platform) => Array.isArray(drafts[platform]) && (drafts[platform] as unknown[]).every(isTextDraft),
    );
    if (!valid) return false;
  }
  // Optional short-video content (YouTube Shorts and TikTok).
  if (value.shorts !== undefined) {
    const shorts = value.shorts;
    if (!isRecord(shorts) || !isShortVideo(shorts.youtube) || !isShortVideo(shorts.tiktok)) return false;
  }
  return (
    typeof value.id === 'string' &&
    typeof value.seriesId === 'string' &&
    typeof value.title === 'string' &&
    typeof value.date === 'string' &&
    (value.slot === 'morning' || value.slot === 'afternoon') &&
    typeof value.notes === 'string' &&
    Array.isArray(value.qaChecks) &&
    isRecord(value.platforms) &&
    isRecord(value.platforms.linkedin) &&
    isRecord(value.platforms.facebook) &&
    isRecord(value.platforms.x)
  );
}

function isSeries(value: unknown): value is Series {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    (value.frequency === 'weekly' || value.frequency === 'twice_monthly') &&
    typeof value.paused === 'boolean'
  );
}

function isIdea(value: unknown): value is Idea {
  if (!isRecord(value)) return false;
  return typeof value.id === 'string' && typeof value.title === 'string';
}

function isFieldStory(value: unknown): value is FieldStory {
  if (!isRecord(value)) return false;
  return typeof value.id === 'string' && typeof value.code === 'string';
}

function isWeeklyTheme(value: unknown): value is WeeklyTheme {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.weekStart === 'string' &&
    Array.isArray(value.angles)
  );
}

export function serializeState(state: PersistedState): string {
  const payload: StoredPayload = {
    version: STORAGE_VERSION,
    savedAt: new Date().toISOString(),
    ...state,
  };
  return JSON.stringify(payload);
}

/** Validates a backup string. Returns null instead of throwing. */
export function parseState(raw: string | null): PersistedState | null {
  if (!raw) return null;
  try {
    const data: unknown = JSON.parse(raw);
    if (!isRecord(data)) return null;
    if (data.version !== STORAGE_VERSION) return null;
    if (typeof data.selectedMonth !== 'string' || !/^\d{4}-\d{2}$/.test(data.selectedMonth)) return null;
    if (typeof data.autoGenerate !== 'boolean') return null;

    // Dismissed suggestions were added after the first backups: absent means [].
    const dismissed = data.dismissedSuggestions ?? [];
    if (!Array.isArray(dismissed) || !dismissed.every((id) => typeof id === 'string')) return null;

    // Writing rules (V6) are optional for backward compatibility.
    const rules = data.rules === undefined ? DEFAULT_RULES : parseRules(data.rules);
    if (!rules) return null;
    const ruleChanges = data.ruleChanges ?? [];
    if (!Array.isArray(ruleChanges) || !ruleChanges.every(isRuleChange)) return null;

    const { posts, series, ideas, fieldStories, weeklyThemes } = data;
    if (!Array.isArray(posts) || !posts.every(isPost)) return null;
    if (!Array.isArray(series) || !series.every(isSeries)) return null;
    if (!Array.isArray(ideas) || !ideas.every(isIdea)) return null;
    if (!Array.isArray(fieldStories) || !fieldStories.every(isFieldStory)) return null;
    if (!Array.isArray(weeklyThemes) || !weeklyThemes.every(isWeeklyTheme)) return null;

    return {
      posts,
      series,
      ideas,
      fieldStories,
      weeklyThemes,
      selectedMonth: data.selectedMonth,
      autoGenerate: data.autoGenerate,
      dismissedSuggestions: dismissed,
      rules,
      ruleChanges,
    };
  } catch {
    return null;
  }
}

export function loadState(): PersistedState | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    return parseState(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

export function saveState(state: PersistedState): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, serializeState(state));
    return true;
  } catch {
    return false;
  }
}

export function clearState(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage unavailable (private mode, quota): nothing to clear.
  }
}
