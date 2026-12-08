import { createPost } from '../src/lib/generateProgram';
import { CSV_HEADERS, csvCell, postsToCsv } from '../src/lib/exportCsv';
import { SERIES } from '../src/data/initialData';

let failures = 0;

function check(name: string, condition: boolean) {
  if (condition) {
    console.log(`  OK   ${name}`);
  } else {
    failures += 1;
    console.log(`  FAIL ${name}`);
  }
}

console.log('CSV escaping');

check('plain value unchanged', csvCell('hello') === 'hello');
check('comma is quoted', csvCell('a,b') === '"a,b"');
check('quotes are doubled', csvCell('a"b') === '"a""b"');
check('newline is quoted', csvCell('a\nb') === '"a\nb"');
check('numbers are stringified', csvCell(42) === '42');
check('empty string stays empty', csvCell('') === '');

console.log('');
console.log('CSV document');

const morning = {
  ...createPost({ date: '2026-12-07', slot: 'morning', seriesId: 'root-cause', title: 'Simple morning title' }),
  notes: 'Simple note',
};
const afternoon = {
  ...createPost({ date: '2026-12-07', slot: 'afternoon', seriesId: 'network-deep-dive', title: 'Title, with "comma"' }),
  metrics: { impressions: 1200, reach: 900, clicks: 30, comments: 12, shares: 6, saves: 4, lesson: 'Lesson, with comma' },
};

const csv = postsToCsv([afternoon, morning], SERIES);
const lines = csv.split('\r\n');

check('UTF-8 BOM for Excel', csv.charCodeAt(0) === 0xfeff);
check('CRLF line endings', lines.length === 3);
check('headers are stable', lines[0]?.slice(1) === CSV_HEADERS.join(','));
check('posts are sorted morning first', lines[1]?.includes('Simple morning title'));
check('series name is resolved', lines[1]?.includes('Root Cause Monday'));
check('quoted title is escaped', lines[2]?.includes('"Title, with ""comma"""'));

const morningCells = lines[1]?.split(',') ?? [];
check('all columns are present', morningCells.length === CSV_HEADERS.length);
const impressionsIndex = CSV_HEADERS.indexOf('impressions');
const lessonIndex = CSV_HEADERS.indexOf('lesson');
check('unmeasured metrics stay empty', morningCells[impressionsIndex] === '');
check('missing lesson stays empty', morningCells[lessonIndex] === '');
check('qa count is exported', morningCells[CSV_HEADERS.indexOf('qaDone')] === '0');

check('measured impressions are exported', lines[2]?.includes('1200'));
check('lesson is quoted', lines[2]?.includes('"Lesson, with comma"'));

console.log('');
console.log(failures === 0 ? 'CSV checks OK' : `${failures} CSV check(s) failed`);
if (failures > 0) process.exit(1);
