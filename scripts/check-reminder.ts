import { createPost } from '../src/lib/generateProgram';
import { getDailyReminder, isValidReminderTime, parseTimeToMinutes } from '../src/lib/reminder';

let failures = 0;

function check(name: string, condition: boolean) {
  if (condition) {
    console.log(`  OK   ${name}`);
  } else {
    failures += 1;
    console.log(`  FAIL ${name}`);
  }
}

console.log('Reminder time validation');

check('08:50 is valid', parseTimeToMinutes('08:50') === 530);
check('23:59 is valid', parseTimeToMinutes('23:59') === 1439);
check('24:00 is invalid', !isValidReminderTime('24:00'));
check('8h50 is invalid without zero padding', !isValidReminderTime('8:50'));
check('free text is invalid', !isValidReminderTime('demain'));
check('non-string is invalid', !isValidReminderTime(530));

console.log('');
console.log('Conditional reminder');

const post = createPost({ date: '2026-12-08', slot: 'morning', seriesId: 'network-deep-dive', title: 'Morning post' });
const afternoon = createPost({ date: '2026-12-08', slot: 'afternoon', seriesId: 'cyber-ops', title: 'Afternoon post' });
const posts = [post, afternoon];

check('before reminder time, nothing shown', getDailyReminder(posts, '2026-12-08', 8 * 60 + 49, '08:50') === null);
check('at reminder time, post is shown', getDailyReminder(posts, '2026-12-08', 8 * 60 + 50, '08:50')?.post.id === post.id);
check('before 9h it is not late', getDailyReminder(posts, '2026-12-08', 8 * 60 + 55, '08:50')?.late === false);
check('after 9h it is late', getDailyReminder(posts, '2026-12-08', 9 * 60 + 5, '08:50')?.late === true);
check('published post hides reminder', getDailyReminder([{ ...post, status: 'published' as const }], '2026-12-08', 10 * 60, '08:50') === null);
check('afternoon-only day hides reminder', getDailyReminder([afternoon], '2026-12-08', 10 * 60, '08:50') === null);
check('other day hides reminder', getDailyReminder(posts, '2026-12-09', 10 * 60, '08:50') === null);
check('invalid reminder time hides reminder', getDailyReminder(posts, '2026-12-08', 10 * 60, 'bad') === null);

console.log('');
console.log(failures === 0 ? 'Reminder checks OK' : `${failures} reminder check(s) failed`);
if (failures > 0) process.exit(1);
