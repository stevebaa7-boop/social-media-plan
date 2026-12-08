import { AppRules, PlatformKey, Post } from '../types';
import { addDays, formatDate, parseDate } from './date';

/** Monday-first week helpers, all in local calendar dates. */
export function weekStartFor(date: string): string {
  const parsed = parseDate(date);
  const mondayOffset = (parsed.getDay() + 6) % 7;
  parsed.setDate(parsed.getDate() - mondayOffset);
  return formatDate(parsed);
}

export function weekDates(weekStart: string): string[] {
  return Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
}

export function shiftWeek(weekStart: string, amount: number): string {
  return addDays(weekStart, amount * 7);
}

export function formatWeekRangeFr(weekStart: string): string {
  const start = parseDate(weekStart);
  const end = parseDate(addDays(weekStart, 6));
  const sameMonth = start.getMonth() === end.getMonth();
  const startLabel = start.toLocaleDateString('fr-FR', sameMonth ? { day: 'numeric' } : { day: 'numeric', month: 'short' });
  const endLabel = end.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  return `${startLabel} – ${endLabel}`;
}

export function postsForWeek(posts: Post[], weekStart: string): Post[] {
  const dates = new Set(weekDates(weekStart));
  return posts.filter((post) => dates.has(post.date));
}

export function isTextMissing(post: Post, platform: PlatformKey): boolean {
  return post.platforms[platform].text.trim().length === 0;
}

export interface WeekTasks {
  posts: number;
  unpublished: number;
  missingLinkedin: number;
  missingFacebook: number;
  missingX: number;
  visualsToValidate: number;
  qaIncomplete: number;
}

export function weekTasks(posts: Post[]): WeekTasks {
  return {
    posts: posts.length,
    unpublished: posts.filter((post) => post.status !== 'published').length,
    missingLinkedin: posts.filter((post) => isTextMissing(post, 'linkedin')).length,
    missingFacebook: posts.filter((post) => isTextMissing(post, 'facebook')).length,
    missingX: posts.filter((post) => isTextMissing(post, 'x')).length,
    visualsToValidate: posts.filter((post) => post.visualStatus !== 'model_validated').length,
    qaIncomplete: posts.filter((post) => !post.qaChecks.every(Boolean)).length,
  };
}

export function isWithinTarget(post: Post, platform: PlatformKey, rules: AppRules): boolean {
  const [min, max] = rules.charTargets[platform];
  const count = post.platforms[platform].charCount;
  return count >= min && count <= max;
}
