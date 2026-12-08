import { FieldStory, Idea, Post, Series, WeeklyTheme } from '../types';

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

function isPost(value: unknown): value is Post {
  if (!isRecord(value)) return false;
  // Optional engagement metrics (V3): validated when present.
  if (value.metrics !== undefined && !isMetrics(value.metrics)) return false;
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
