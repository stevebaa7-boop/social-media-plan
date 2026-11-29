import { Post, Series, SlotTime, WeeklyTheme } from '../types';
import {
  WEEKDAY_NAMES_EN,
  daysInMonth,
  getWeekday,
  isDateInWeek,
  monthDates,
  monthStart,
  previousMonth,
} from './date';

/** First month that the platform is allowed to generate on its own. */
export const LAUNCH_MONTH = '2026-12';

export interface PlannedSlot {
  date: string;
  slot: SlotTime;
  seriesId: string;
  title: string;
  themeId?: string;
}

export interface GapReport {
  month: string;
  days: number;
  expectedMornings: number;
  expectedAfternoons: number;
  mornings: number;
  afternoons: number;
  total: number;
  expectedTotal: number;
  missingMornings: string[];
  missingAfternoons: number;
  wrongDay: { id: string; date: string; series: string; expected: string; actual: string }[];
  duplicateSlots: string[];
  uncovered: string[];
  underCovered: { series: string; expected: number; actual: number }[];
  stale: { series: string; lastDate: string | null }[];
  complete: boolean;
}

const DAY_SUFFIX = /\s+(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)$/i;

/** "Root Cause Monday" -> "Root Cause". Names without a weekday are unchanged. */
export function stripDayName(name: string): string {
  return name.replace(DAY_SUFFIX, '').trim();
}

/** "Root Cause Monday" -> "Root Cause — Special Edition". */
export function specialEditionTitle(name: string): string {
  return `${stripDayName(name)} — Special Edition`;
}

/**
 * Keeps a post title coherent with its date:
 * - on the series' fixed day -> official series name
 * - off the fixed day -> "… — Special Edition"
 * A custom headline written by the user is never overwritten.
 */
export function titleForSlot(currentTitle: string, series: Series, date: string): string {
  const onFixedDay = series.fixedDay === undefined || getWeekday(date) === series.fixedDay;
  const official = series.name;
  const special = specialEditionTitle(series.name);
  if (currentTitle === official || currentTitle === special) {
    return onFixedDay ? official : special;
  }
  return currentTitle;
}

function emptyPlatforms(): Post['platforms'] {
  return {
    linkedin: { text: '', charCount: 0, charTarget: [850, 1100] },
    facebook: { text: '', charCount: 0, charTarget: [100, 300] },
    x: { text: '', charCount: 0, charTarget: [1, 280] },
  };
}

export function themeForDate(
  themes: WeeklyTheme[],
  date: string,
): WeeklyTheme | undefined {
  return themes.find((theme) => isDateInWeek(date, theme.weekStart));
}

export function createPost(slot: PlannedSlot): Post {
  return {
    id: `p-${slot.date}-${slot.slot === 'morning' ? 'am' : 'pm'}`,
    seriesId: slot.seriesId,
    title: slot.title,
    date: slot.date,
    slot: slot.slot,
    status: 'draft',
    visualStatus: 'none',
    platforms: emptyPlatforms(),
    qaChecks: Array(10).fill(false),
    weeklyThemeId: slot.themeId,
    notes: '',
  };
}

/**
 * Deterministic monthly programme.
 *
 * Rule: one morning anchor every day, plus two afternoons per active
 * twice-monthly series (22 afternoons for the current 18-series catalogue).
 * Weekly series: one per day, fixed day when defined, flexible series fill
 * the remaining mornings (Sunday in the current catalogue).
 * Twice-monthly series with a fixed day (Sunday) alternate on that day.
 */
export function planMonth(
  month: string,
  series: Series[],
  themes: WeeklyTheme[] = [],
): PlannedSlot[] {
  const active = series.filter((item) => !item.paused);
  const weekly = active.filter((item) => item.frequency === 'weekly');
  const biMonthly = active.filter((item) => item.frequency === 'twice_monthly');

  const dates = monthDates(month);
  const slots: PlannedSlot[] = [];
  const morningSeries = new Map<string, Series>();

  const fixedWeekly = weekly.filter((item) => item.fixedDay !== undefined);
  const flexibleWeekly = weekly.filter((item) => item.fixedDay === undefined);

  const themeId = (date: string, seriesId: string) => {
    const theme = themeForDate(themes, date);
    if (!theme) return undefined;
    // A theme is only attached where it has an angle for that series.
    return theme.angles.some((angle) => angle.seriesId === seriesId) ? theme.id : undefined;
  };

  // 1. Morning anchor — fixed weekly series on their weekday.
  for (const date of dates) {
    const weekday = getWeekday(date);
    const fixed = fixedWeekly.find((item) => item.fixedDay === weekday);
    if (!fixed) continue;
    slots.push({ date, slot: 'morning', seriesId: fixed.id, title: fixed.name, themeId: themeId(date, fixed.id) });
    morningSeries.set(date, fixed);
  }

  // 2. Flexible weekly series fill the mornings without a fixed series.
  const freeMornings = dates.filter((date) => !morningSeries.has(date));
  freeMornings.forEach((date, index) => {
    if (flexibleWeekly.length === 0) return;
    const flexible = flexibleWeekly[index % flexibleWeekly.length];
    slots.push({ date, slot: 'morning', seriesId: flexible.id, title: flexible.name, themeId: themeId(date, flexible.id) });
    morningSeries.set(date, flexible);
  });

  const usedAfternoons = new Set<string>();

  // 3. Twice-monthly series with a fixed day: alternate on that weekday,
  //    at most two occurrences per series per month.
  const fixedBiMonthly = biMonthly.filter((item) => item.fixedDay !== undefined);
  const groups = new Map<number, Series[]>();
  for (const item of fixedBiMonthly) {
    const day = item.fixedDay as number;
    const group = groups.get(day) ?? [];
    group.push(item);
    groups.set(day, group);
  }

  for (const [weekday, group] of groups) {
    const matchingDays = dates.filter((date) => getWeekday(date) === weekday);
    const maxOccurrences = Math.min(matchingDays.length, group.length * 2);
    for (let index = 0; index < maxOccurrences; index += 1) {
      const date = matchingDays[index];
      const item = group[index % group.length];
      if (usedAfternoons.has(date)) continue;
      if (morningSeries.get(date)?.id === item.id) continue;
      slots.push({ date, slot: 'afternoon', seriesId: item.id, title: item.name, themeId: themeId(date, item.id) });
      usedAfternoons.add(date);
    }
  }

  // 4. Flexible twice-monthly series: one occurrence in each half of the month,
  //    spread as evenly as possible, never twice on the same day.
  const flexibleBiMonthly = biMonthly.filter((item) => item.fixedDay === undefined);
  if (flexibleBiMonthly.length > 0) {
    const half = Math.floor(dates.length / 2);
    const pickNearest = (targetDay: number): string | undefined => {
      const candidates = dates.filter((date) => {
        if (usedAfternoons.has(date)) return false;
        const day = Number(date.slice(8, 10));
        return day >= 1;
      });
      if (candidates.length === 0) return undefined;
      return candidates.sort((a, b) => {
        const distanceA = Math.abs(Number(a.slice(8, 10)) - targetDay);
        const distanceB = Math.abs(Number(b.slice(8, 10)) - targetDay);
        if (distanceA !== distanceB) return distanceA - distanceB;
        return a.localeCompare(b);
      })[0];
    };

    flexibleBiMonthly.forEach((item, index) => {
      const ratio = flexibleBiMonthly.length === 1 ? 0 : index / (flexibleBiMonthly.length - 1);
      const firstTarget = 1 + Math.round(ratio * Math.max(0, half - 1));
      const secondTarget = half + 1 + Math.round(ratio * Math.max(0, dates.length - half - 1));

      for (const target of [firstTarget, secondTarget]) {
        const date = pickNearest(target);
        if (!date) break;
        if (morningSeries.get(date)?.id === item.id) continue;
        slots.push({ date, slot: 'afternoon', seriesId: item.id, title: item.name, themeId: themeId(date, item.id) });
        usedAfternoons.add(date);
      }
    });
  }

  return slots.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.slot === b.slot ? 0 : a.slot === 'morning' ? -1 : 1;
  });
}

export function comparePosts(a: Post, b: Post): number {
  if (a.date !== b.date) return a.date.localeCompare(b.date);
  return a.slot === b.slot ? 0 : a.slot === 'morning' ? -1 : 1;
}

/**
 * Generates the slots missing from a month. Existing posts are never
 * overwritten or deleted, so user edits survive a regeneration.
 */
export function generateMonthPosts(
  month: string,
  series: Series[],
  existing: Post[] = [],
  themes: WeeklyTheme[] = [],
): Post[] {
  const planned = planMonth(month, series, themes);
  const occupied = new Set(
    existing
      .filter((post) => post.date.startsWith(month))
      .map((post) => `${post.date}|${post.slot}`),
  );

  const additions: Post[] = [];
  for (const slot of planned) {
    const key = `${slot.date}|${slot.slot}`;
    if (occupied.has(key)) continue;
    additions.push(createPost(slot));
    occupied.add(key);
  }
  return additions;
}

export function ensureMonthPosts(
  posts: Post[],
  month: string,
  series: Series[],
  themes: WeeklyTheme[] = [],
): Post[] {
  const additions = generateMonthPosts(month, series, posts, themes);
  if (additions.length === 0) return posts;
  return [...posts, ...additions].sort(comparePosts);
}

export function expectedAfternoons(series: Series[]): number {
  return series.filter((item) => !item.paused && item.frequency === 'twice_monthly').length * 2;
}

export function detectGaps(month: string, series: Series[], posts: Post[]): GapReport {
  const dates = monthDates(month);
  const monthPosts = posts.filter((post) => post.date.startsWith(month));
  const activeSeries = series.filter((item) => !item.paused);

  const mornings = monthPosts.filter((post) => post.slot === 'morning').length;
  const afternoons = monthPosts.filter((post) => post.slot === 'afternoon').length;
  const expectedMornings = dates.length;
  const expectedAfternoonCount = expectedAfternoons(series);

  const morningByDate = new Map<string, number>();
  const slotKeys = new Map<string, number>();
  for (const post of monthPosts) {
    if (post.slot === 'morning') {
      morningByDate.set(post.date, (morningByDate.get(post.date) ?? 0) + 1);
    }
    const key = `${post.date}|${post.slot}`;
    slotKeys.set(key, (slotKeys.get(key) ?? 0) + 1);
  }

  const missingMornings = dates.filter((date) => (morningByDate.get(date) ?? 0) === 0);
  const duplicateSlots = [...slotKeys.entries()]
    .filter(([, count]) => count > 1)
    .map(([key]) => key);

  const wrongDay: GapReport['wrongDay'] = [];
  for (const post of monthPosts) {
    const item = series.find((entry) => entry.id === post.seriesId);
    if (!item || item.fixedDay === undefined) continue;
    const actual = getWeekday(post.date);
    if (actual !== item.fixedDay) {
      wrongDay.push({
        id: post.id,
        date: post.date,
        series: item.name,
        expected: WEEKDAY_NAMES_EN[item.fixedDay],
        actual: WEEKDAY_NAMES_EN[actual],
      });
    }
  }

  const countBySeries = new Map<string, number>();
  for (const post of monthPosts) {
    countBySeries.set(post.seriesId, (countBySeries.get(post.seriesId) ?? 0) + 1);
  }

  const uncovered = activeSeries
    .filter((item) => (countBySeries.get(item.id) ?? 0) === 0)
    .map((item) => item.name);

  const underCovered = activeSeries
    .filter((item) => item.frequency === 'twice_monthly')
    .map((item) => ({
      series: item.name,
      expected: 2,
      actual: countBySeries.get(item.id) ?? 0,
    }))
    .filter((entry) => entry.actual !== entry.expected);

  const lastBySeries = new Map<string, string>();
  for (const post of posts) {
    const current = lastBySeries.get(post.seriesId);
    if (!current || post.date > current) lastBySeries.set(post.seriesId, post.date);
  }
  const staleBefore = monthStart(previousMonth(month));
  const stale = activeSeries
    .map((item) => ({ series: item.name, lastDate: lastBySeries.get(item.id) ?? null }))
    .filter((entry) => entry.lastDate === null || entry.lastDate < staleBefore);

  const complete =
    missingMornings.length === 0 &&
    afternoons >= expectedAfternoonCount &&
    wrongDay.length === 0 &&
    duplicateSlots.length === 0 &&
    uncovered.length === 0 &&
    underCovered.length === 0;

  return {
    month,
    days: daysInMonth(month),
    expectedMornings,
    expectedAfternoons: expectedAfternoonCount,
    mornings,
    afternoons,
    total: monthPosts.length,
    expectedTotal: expectedMornings + expectedAfternoonCount,
    missingMornings,
    missingAfternoons: Math.max(0, expectedAfternoonCount - afternoons),
    wrongDay,
    duplicateSlots,
    uncovered,
    underCovered,
    stale,
    complete,
  };
}