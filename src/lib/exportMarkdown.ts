import { Post, Series, WeeklyTheme } from '../types';
import { WEEKDAY_NAMES_FR, formatMonthFr, getWeekday } from './date';

const STATUS_FR: Record<string, string> = {
  idea: 'Idée',
  draft: 'Brouillon',
  ready: 'Prêt',
  scheduled: 'Programmé',
  published: 'Publié',
};

const VISUAL_FR: Record<string, string> = {
  none: '—',
  brief_ready: 'Brief prêt',
  model_validated: 'Validé',
  to_redo: 'À refaire',
};

function sortPosts(a: Post, b: Post): number {
  if (a.date !== b.date) return a.date.localeCompare(b.date);
  return a.slot === b.slot ? 0 : a.slot === 'morning' ? -1 : 1;
}

/** Readable, one-way export of a month. The JSON backup is the re-importable one. */
export function monthToMarkdown(
  month: string,
  posts: Post[],
  series: Series[],
  themes: WeeklyTheme[],
): string {
  const monthPosts = posts.filter((post) => post.date.startsWith(month)).sort(sortPosts);
  const mornings = monthPosts.filter((post) => post.slot === 'morning').length;
  const afternoons = monthPosts.filter((post) => post.slot === 'afternoon').length;

  const lines: string[] = [
    `# DailyOps — Planning ${formatMonthFr(month)}`,
    '',
    `${monthPosts.length} posts · ${mornings} matins · ${afternoons} après-midis`,
    '',
  ];

  let currentDate = '';
  for (const post of monthPosts) {
    if (post.date !== currentDate) {
      currentDate = post.date;
      lines.push(`## ${post.date} — ${WEEKDAY_NAMES_FR[getWeekday(post.date)]}`);
    }
    const item = series.find((entry) => entry.id === post.seriesId);
    const theme = post.weeklyThemeId
      ? themes.find((entry) => entry.id === post.weeklyThemeId)
      : undefined;
    const time = post.slot === 'morning' ? '09h' : 'Après-midi';
    const qa = post.qaChecks.filter(Boolean).length;

    lines.push(`- **${time} — ${post.title}** (${item?.name ?? post.seriesId})`);
    lines.push(
      `  - Statut : ${STATUS_FR[post.status] ?? post.status} · QA ${qa}/10 · ` +
      `Visuel : ${VISUAL_FR[post.visualStatus] ?? post.visualStatus}`,
    );
    if (theme) lines.push(`  - Thème : ${theme.name}`);
    if (post.notes.trim()) lines.push(`  - Notes : ${post.notes.replace(/\n+/g, ' ')}`);
    lines.push('');
  }

  return lines.join('\n');
}
