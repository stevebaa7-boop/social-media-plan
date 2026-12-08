import { Post } from '../types';

/** Strict HH:MM parsing for the conditional 9h reminder. */
export function parseTimeToMinutes(value: unknown): number | null {
  if (typeof value !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

export function isValidReminderTime(value: unknown): value is string {
  return parseTimeToMinutes(value) !== null;
}

export interface DailyReminder {
  post: Post;
  /** True once 9h has passed without the post being marked published. */
  late: boolean;
}

/**
 * In-app reminder only: from reminderTime onwards, if today's 9h post is not
 * marked published, show it. No notification is sent and nothing is published.
 */
export function getDailyReminder(
  posts: Post[],
  today: string,
  nowMinutes: number,
  reminderTime: string,
): DailyReminder | null {
  const reminderMinutes = parseTimeToMinutes(reminderTime);
  if (reminderMinutes === null || nowMinutes < reminderMinutes) return null;

  const post = posts
    .filter((candidate) => candidate.date === today && candidate.slot === 'morning' && candidate.status !== 'published')
    .sort((a, b) => a.id.localeCompare(b.id))[0];

  if (!post) return null;
  return { post, late: nowMinutes >= 9 * 60 };
}
