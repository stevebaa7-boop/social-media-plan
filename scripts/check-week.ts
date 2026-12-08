import { createPost } from '../src/lib/generateProgram';
import { DEFAULT_RULES } from '../src/lib/rules';
import {
  formatWeekRangeFr,
  isWithinTarget,
  postsForWeek,
  shiftWeek,
  weekDates,
  weekStartFor,
  weekTasks,
} from '../src/lib/week';

let failures = 0;

function check(name: string, condition: boolean) {
  if (condition) {
    console.log(`  OK   ${name}`);
  } else {
    failures += 1;
    console.log(`  FAIL ${name}`);
  }
}

console.log('Week boundaries');

check('Monday starts its own week', weekStartFor('2026-12-07') === '2026-12-07');
check('Sunday belongs to the previous Monday', weekStartFor('2026-12-06') === '2026-11-30');
check('week has seven dates', weekDates('2026-12-07').length === 7);
check('week ends on Sunday', weekDates('2026-12-07')[6] === '2026-12-13');
check('next week', shiftWeek('2026-12-07', 1) === '2026-12-14');
check('previous week across months', shiftWeek('2026-12-07', -1) === '2026-11-30');
check('range label is readable', formatWeekRangeFr('2026-12-07').includes('2026'));

console.log('');
console.log('Week tasks');

const readyPost = {
  ...createPost({ date: '2026-12-07', slot: 'morning', seriesId: 'root-cause', title: 'Ready' }),
  status: 'published' as const,
  visualStatus: 'model_validated' as const,
  qaChecks: Array(10).fill(true),
  platforms: {
    linkedin: { text: 'x'.repeat(900), charCount: 900, charTarget: [850, 1100] as [number, number] },
    facebook: { text: 'x'.repeat(150), charCount: 150, charTarget: [100, 300] as [number, number] },
    x: { text: 'x'.repeat(100), charCount: 100, charTarget: [1, 280] as [number, number] },
  },
};
const emptyPost = createPost({ date: '2026-12-08', slot: 'morning', seriesId: 'network-deep-dive', title: 'Empty' });
const outside = createPost({ date: '2026-12-14', slot: 'morning', seriesId: 'root-cause', title: 'Outside' });
const posts = [readyPost, emptyPost, outside];

check('postsForWeek keeps only the week', postsForWeek(posts, '2026-12-07').length === 2);
const tasks = weekTasks(postsForWeek(posts, '2026-12-07'));
check('two posts counted', tasks.posts === 2);
check('one unpublished post', tasks.unpublished === 1);
check('missing texts counted per platform', tasks.missingLinkedin === 1 && tasks.missingFacebook === 1 && tasks.missingX === 1);
check('one visual to validate', tasks.visualsToValidate === 1);
check('one incomplete QA', tasks.qaIncomplete === 1);
check('target rule accepts a ready LinkedIn text', isWithinTarget(readyPost, 'linkedin', DEFAULT_RULES));
check('target rule rejects an empty text', !isWithinTarget(emptyPost, 'linkedin', DEFAULT_RULES));

console.log('');
console.log(failures === 0 ? 'Week checks OK' : `${failures} week check(s) failed`);
if (failures > 0) process.exit(1);
