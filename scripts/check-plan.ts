import { SERIES, WEEKLY_THEMES } from '../src/data/initialData';
import {
  detectGaps,
  generateMonthPosts,
  titleForSlot,
} from '../src/lib/generateProgram';
import { daysInMonth, getWeekday, shiftMonth } from '../src/lib/date';
import type { Post } from '../src/types';

const START_MONTH = '2026-12';
const MONTH_COUNT = 24;

let failures = 0;
const rows: string[] = [];

function check(condition: boolean, message: string) {
  if (!condition) throw new Error(message);
}

const activeBiMonthly = SERIES.filter(
  (series) => !series.paused && series.frequency === 'twice_monthly',
).length;

for (let index = 0; index < MONTH_COUNT; index += 1) {
  const month = shiftMonth(START_MONTH, index);
  const days = daysInMonth(month);
  const posts = generateMonthPosts(month, SERIES, [], WEEKLY_THEMES);
  const gaps = detectGaps(month, SERIES, posts);
  const expectedTotal = days + activeBiMonthly * 2;
  const failed: string[] = [];

  const run = (name: string, condition: boolean) => {
    if (!condition) failed.push(name);
  };

  run('total', posts.length === expectedTotal);
  run('1 matin/jour', gaps.mornings === days && gaps.missingMornings.length === 0);
  run('2x/mois', gaps.afternoons === activeBiMonthly * 2);
  run('jour fixe', gaps.wrongDay.length === 0);
  run('doublons', gaps.duplicateSlots.length === 0);
  run('couverture', gaps.uncovered.length === 0);
  run('fréquence', gaps.underCovered.length === 0);
  run('ids', new Set(posts.map((post) => post.id)).size === posts.length);
  run('pas de factice', posts.every((post) => !post.platforms.linkedin.text.includes('[Draft content')));

  // A day never carries the same series twice.
  const seriesByDay = new Map<string, Set<string>>();
  for (const post of posts) {
    const set = seriesByDay.get(post.date) ?? new Set<string>();
    run(`série doublée ${post.date}`, !set.has(post.seriesId));
    set.add(post.seriesId);
    seriesByDay.set(post.date, set);
  }

  // Per-series frequency.
  for (const series of SERIES) {
    const count = posts.filter((post) => post.seriesId === series.id).length;
    if (series.frequency === 'twice_monthly') {
      run(`${series.id} 2x`, count === 2);
    } else {
      run(`${series.id} hebdo`, count >= 4 && count <= 5);
    }
  }

  // Fixed-day placement.
  for (const post of posts) {
    const series = SERIES.find((entry) => entry.id === post.seriesId);
    if (!series || series.fixedDay === undefined) continue;
    run(`${post.date} ${series.id}`, getWeekday(post.date) === series.fixedDay);
  }

  // Idempotence: regenerating on top of a complete month adds nothing.
  run('idempotence', generateMonthPosts(month, SERIES, posts, WEEKLY_THEMES).length === 0);

  if (failed.length > 0) failures += 1;
  rows.push(
    `${month}  ${String(posts.length).padStart(3)} posts  ` +
    `${gaps.mornings}/${days} matins  ${gaps.afternoons}/${activeBiMonthly * 2} a-m  ` +
    `${failed.length === 0 ? 'OK' : `ÉCHEC: ${failed.slice(0, 3).join(', ')}`}`,
  );
}

// Special Edition naming.
const rootCause = SERIES.find((series) => series.id === 'root-cause');
check(Boolean(rootCause), 'root-cause missing');
if (rootCause) {
  check(
    titleForSlot('Root Cause Monday', rootCause, '2026-12-08') === 'Root Cause — Special Edition',
    'special edition name not applied off-day',
  );
  check(
    titleForSlot('Root Cause — Special Edition', rootCause, '2026-12-07') === 'Root Cause Monday',
    'special edition name not restored on fixed day',
  );
  check(
    titleForSlot('The DNS cache that lied', rootCause, '2026-12-08') === 'The DNS cache that lied',
    'custom headline overwritten',
  );
}

console.log(rows.join('\n'));
console.log('');
console.log(
  `${MONTH_COUNT} months checked · ${activeBiMonthly * 2} afternoons/month · ` +
  `${failures === 0 ? 'all invariants OK' : `${failures} month(s) failed`}`,
);

if (failures > 0) process.exit(1);
