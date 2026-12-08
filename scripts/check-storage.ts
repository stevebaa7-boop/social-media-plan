import { FIELD_STORIES, IDEAS, INITIAL_POSTS, SERIES, WEEKLY_THEMES } from '../src/data/initialData';
import {
  clearState,
  loadState,
  parseState,
  saveState,
  serializeState,
  STORAGE_KEY,
  STORAGE_VERSION,
} from '../src/lib/storage';
import type { PersistedState } from '../src/lib/storage';
import { monthToMarkdown } from '../src/lib/exportMarkdown';
import { DEFAULT_RULES } from '../src/lib/rules';

let failures = 0;

function check(name: string, condition: boolean) {
  if (condition) {
    console.log(`  OK   ${name}`);
  } else {
    failures += 1;
    console.log(`  FAIL ${name}`);
  }
}

const fixture: PersistedState = {
  posts: INITIAL_POSTS,
  series: SERIES,
  ideas: IDEAS,
  fieldStories: FIELD_STORIES,
  weeklyThemes: WEEKLY_THEMES,
  selectedMonth: '2026-12',
  autoGenerate: true,
  dismissedSuggestions: ['story:fs-02', 'theme:theme-dhcp:root-cause'],
  rules: DEFAULT_RULES,
  ruleChanges: [],
};

const raw = serializeState(fixture);

console.log('Storage round-trip');

const restored = parseState(raw);
check('serialize -> parse returns a state', restored !== null);
check('posts restored', restored?.posts.length === fixture.posts.length);
check('series restored', restored?.series.length === fixture.series.length);
check('ideas restored', restored?.ideas.length === fixture.ideas.length);
check('field stories restored', restored?.fieldStories.length === fixture.fieldStories.length);
check('weekly themes restored', restored?.weeklyThemes.length === fixture.weeklyThemes.length);
check('selected month restored', restored?.selectedMonth === fixture.selectedMonth);
check('auto-generate flag restored', restored?.autoGenerate === fixture.autoGenerate);
check('dismissed suggestions restored', restored?.dismissedSuggestions.join('|') === fixture.dismissedSuggestions.join('|'));
check('post ids identical', restored?.posts.map((post) => post.id).join('|') === fixture.posts.map((post) => post.id).join('|'));
check('post texts identical', restored?.posts[0]?.platforms.linkedin.text === fixture.posts[0]?.platforms.linkedin.text);
check('serialized payload is versioned', JSON.parse(raw).version === STORAGE_VERSION);
check('serialized payload has savedAt', typeof JSON.parse(raw).savedAt === 'string');

console.log('');
console.log('Rejected inputs');

check('null input', parseState(null) === null);
check('empty string', parseState('') === null);
check('invalid JSON', parseState('{ not json') === null);
check('JSON array instead of object', parseState('[]') === null);
check('wrong version', parseState(JSON.stringify({ ...JSON.parse(raw), version: STORAGE_VERSION + 1 })) === null);
check('missing version', parseState(JSON.stringify({ ...JSON.parse(raw), version: undefined })) === null);
check('bad selected month', parseState(JSON.stringify({ ...JSON.parse(raw), selectedMonth: '2026/12' })) === null);
check('non-boolean auto-generate', parseState(JSON.stringify({ ...JSON.parse(raw), autoGenerate: 'yes' })) === null);
check('posts not an array', parseState(JSON.stringify({ ...JSON.parse(raw), posts: {} })) === null);

const tampered = JSON.parse(raw);
tampered.posts[0].slot = 'evening';
check('invalid slot rejected', parseState(JSON.stringify(tampered)) === null);

const legacyBackup = JSON.parse(raw);
delete legacyBackup.dismissedSuggestions;
const legacyRestored = parseState(JSON.stringify(legacyBackup));
check('legacy backup without dismissed suggestions is accepted', legacyRestored !== null);
check('missing dismissed suggestions defaults to empty', legacyRestored?.dismissedSuggestions.length === 0);

const preV6Backup = JSON.parse(raw);
delete preV6Backup.rules;
delete preV6Backup.ruleChanges;
const preV6Restored = parseState(JSON.stringify(preV6Backup));
check('pre-V6 backup is accepted', preV6Restored !== null);
check('missing rules use defaults', preV6Restored?.rules.charTargets.linkedin[0] === 850);
check('missing rule history defaults to empty', preV6Restored?.ruleChanges.length === 0);

const invalidRules = JSON.parse(raw);
invalidRules.rules = { charTargets: { linkedin: [1100, 850], facebook: [100, 300], x: [1, 280] } };
check('inverted char targets rejected', parseState(JSON.stringify(invalidRules)) === null);

const validDrafts = JSON.parse(raw);
validDrafts.posts[0].drafts = {
  linkedin: [{ id: 'd1', name: 'Version 1', text: 'First version', updatedAt: '2026-12-08T10:00:00.000Z' }],
  facebook: [],
  x: [],
};
const draftsRestored = parseState(JSON.stringify(validDrafts));
check('valid drafts accepted', draftsRestored?.posts[0]?.drafts?.linkedin[0]?.text === 'First version');

const invalidDrafts = JSON.parse(raw);
invalidDrafts.posts[0].drafts = { linkedin: [{ id: 'd1', name: 'V1', text: 42, updatedAt: 'today' }], facebook: [], x: [] };
check('non-string draft text rejected', parseState(JSON.stringify(invalidDrafts)) === null);

const validShorts = JSON.parse(raw);
validShorts.posts[0].shorts = {
  youtube: { caption: 'Short caption', script: 'Scene 1', hashtags: '#DailyOps', duration: 45 },
  tiktok: { caption: '', script: '', hashtags: '', duration: 60 },
};
const shortsRestored = parseState(JSON.stringify(validShorts));
check('valid shorts accepted', shortsRestored?.posts[0]?.shorts?.youtube.duration === 45);

const invalidShorts = JSON.parse(raw);
invalidShorts.posts[0].shorts = {
  youtube: { caption: 'Caption', script: '', hashtags: '', duration: 0 },
  tiktok: { caption: '', script: '', hashtags: '', duration: 60 },
};
check('invalid short duration rejected', parseState(JSON.stringify(invalidShorts)) === null);

const badDismissed = JSON.parse(raw);
badDismissed.dismissedSuggestions = ['story:fs-01', 42];
check('non-string dismissed suggestion rejected', parseState(JSON.stringify(badDismissed)) === null);

const missingPlatform = JSON.parse(raw);
delete missingPlatform.posts[0].platforms.x;
check('missing platform rejected', parseState(JSON.stringify(missingPlatform)) === null);

const missingSeriesField = JSON.parse(raw);
delete missingSeriesField.series[0].paused;
check('invalid series rejected', parseState(JSON.stringify(missingSeriesField)) === null);

const withMetrics = JSON.parse(raw);
withMetrics.posts[0].metrics = {
  impressions: 1200,
  reach: 900,
  clicks: 30,
  comments: 12,
  shares: 6,
  saves: 4,
  lesson: 'La question finale fonctionne.',
};
const metricsBackup = parseState(JSON.stringify(withMetrics));
check('valid engagement metrics accepted', metricsBackup?.posts[0]?.metrics?.impressions === 1200);
check('engagement lesson survives import', metricsBackup?.posts[0]?.metrics?.lesson === 'La question finale fonctionne.');

const badMetrics = JSON.parse(raw);
badMetrics.posts[0].metrics = { ...withMetrics.posts[0].metrics, impressions: 'beaucoup' };
check('non-numeric metrics rejected', parseState(JSON.stringify(badMetrics)) === null);

const badLesson = JSON.parse(raw);
badLesson.posts[0].metrics = { ...withMetrics.posts[0].metrics, lesson: 42 };
check('non-string lesson rejected', parseState(JSON.stringify(badLesson)) === null);

console.log('');
console.log('localStorage cycle');

// Minimal window/localStorage mock: loadState/saveState/clearState only touch
// window.localStorage at call time, so a stub is enough outside the browser.
const globalWithWindow = globalThis as unknown as { window?: unknown };
const originalWindow = globalWithWindow.window;
const memory = new Map<string, string>();
globalWithWindow.window = {
  localStorage: {
    getItem: (key: string) => (memory.has(key) ? (memory.get(key) as string) : null),
    setItem: (key: string, value: string) => {
      memory.set(key, value);
    },
    removeItem: (key: string) => {
      memory.delete(key);
    },
  },
};

try {
  check('saveState writes the storage key', saveState(fixture) === true && memory.has(STORAGE_KEY));
  const loaded = loadState();
  check('loadState restores the saved state', loaded !== null && loaded.posts.length === fixture.posts.length);
  check('loadState keeps the month', loaded?.selectedMonth === fixture.selectedMonth);

  memory.set(STORAGE_KEY, '{broken');
  check('corrupted storage is ignored', loadState() === null);

  clearState();
  check('clearState empties the storage', memory.size === 0 && loadState() === null);
} finally {
  if (originalWindow === undefined) {
    delete globalWithWindow.window;
  } else {
    globalWithWindow.window = originalWindow;
  }
}

console.log('');
console.log('Markdown export');

const markdown = monthToMarkdown('2026-12', fixture.posts, fixture.series, fixture.weeklyThemes);
check('markdown has a planning header', markdown.includes('# DailyOps — Planning'));
check('markdown has month totals', markdown.includes('53 posts · 31 matins · 22 après-midis'));
check('markdown starts at the first day', markdown.includes('## 2026-12-01'));
check('markdown stays on the requested month', !markdown.includes('2027-01'));
check('markdown lists statuses', markdown.includes('Statut :'));
check('markdown lists series names', markdown.includes('Root Cause Monday'));

console.log('');
console.log(failures === 0 ? 'Storage checks OK' : `${failures} storage check(s) failed`);
if (failures > 0) process.exit(1);
