import { createPost } from '../src/lib/generateProgram';
import { ideaFromSuggestion, suggestIdeas } from '../src/lib/suggestions';
import type { FieldStory, Idea, Series, WeeklyTheme } from '../src/types';

let failures = 0;

function check(name: string, condition: boolean) {
  if (condition) {
    console.log(`  OK   ${name}`);
  } else {
    failures += 1;
    console.log(`  FAIL ${name}`);
  }
}

function makeSeries(id: string, name: string): Series {
  return {
    id,
    name,
    frequency: 'weekly',
    fixedDay: 1,
    pillar: 'Test',
    promise: 'Test',
    formats: [],
    paused: false,
    color: '#2BD9C5',
  };
}

function makeStory(id: string, code: string, title: string, toValidate: boolean): FieldStory {
  return {
    id,
    code,
    title,
    summary: `${title} summary`,
    facts: 'Observed facts',
    hypothesis: 'Hypothesis',
    confirmedCause: 'Cause',
    limits: [],
    toValidate,
    linkedinText: '',
    facebookText: '',
    xThread: [],
    frenchSummary: '',
    visualDirection: '',
    visualPrompt: '',
  };
}

function makeIdea(id: string, title: string, status: Idea['status'] = 'active'): Idea {
  return {
    id,
    title,
    description: `${title} description`,
    seriesId: 's1',
    source: 'reserve',
    status,
    createdAt: '2026-12-01',
  };
}

const series = [makeSeries('s1', 'Series One'), makeSeries('s2', 'Series Two')];
const activeIdea = makeIdea('i1', 'Idea Active');
const plannedIdea = makeIdea('i2', 'Idea Planned');
const usedIdea = makeIdea('i3', 'Idea Used', 'used');
const ideas = [activeIdea, plannedIdea, usedIdea];

const validStory = makeStory('fs1', 'FS-01', 'Story Valid', false);
const toValidateStory = makeStory('fs2', 'FS-02', 'Story To Validate', true);
const plannedStory = makeStory('fs3', 'FS-03', 'Story Planned', false);
const fieldStories = [validStory, toValidateStory, plannedStory];

const weeklyThemes: WeeklyTheme[] = [
  {
    id: 't1',
    name: 'Future Theme',
    weekStart: '2027-01-11',
    angles: [
      { seriesId: 's1', angle: 'Used Angle' },
      { seriesId: 's2', angle: 'Unused Future Angle' },
    ],
  },
  {
    id: 't2',
    name: 'Past Theme',
    weekStart: '2026-11-02',
    angles: [{ seriesId: 's1', angle: 'Unused Past Angle' }],
  },
];

const posts = [
  { ...createPost({ date: '2026-12-07', slot: 'morning', seriesId: 's1', title: 'Planned Idea Post' }), ideaId: 'i2' },
  { ...createPost({ date: '2026-12-08', slot: 'morning', seriesId: 's1', title: 'Planned Story Post' }), fieldStoryId: 'fs3' },
  { ...createPost({ date: '2027-01-11', slot: 'morning', seriesId: 's1', title: 'Planned Theme Post' }), weeklyThemeId: 't1' },
];

const input = {
  ideas,
  fieldStories,
  weeklyThemes,
  posts,
  series,
  today: '2026-12-08',
};

const suggestions = suggestIdeas(input);
const titles = suggestions.map((suggestion) => suggestion.title);

console.log('Sources and exclusions');

check('unplanned idea is suggested', titles.includes('Idea Active'));
check('planned idea is excluded', !titles.includes('Idea Planned'));
check('used idea is excluded', !titles.includes('Idea Used'));
check('unplanned valid story is suggested', titles.includes('Story Valid'));
check('unvalidated story is suggested with a warning', titles.includes('Story To Validate'));
check('planned story is excluded', !titles.includes('Story Planned'));
check('unused future angle is suggested', titles.includes('Unused Future Angle'));
check('unused past angle is suggested', titles.includes('Unused Past Angle'));
check('planned angle is excluded', !titles.includes('Used Angle'));
check('exactly five suggestions', suggestions.length === 5);

const sourceTitles = new Set([
  ...ideas.map((idea) => idea.title),
  ...fieldStories.map((story) => story.title),
  ...weeklyThemes.flatMap((theme) => theme.angles.map((angle) => angle.angle)),
]);
check('every title comes from existing data', suggestions.every((suggestion) => sourceTitles.has(suggestion.title)));
check('ids are unique', new Set(suggestions.map((suggestion) => suggestion.id)).size === suggestions.length);

console.log('');
console.log('Priority and traceability');

check('valid story comes first', titles[0] === 'Story Valid');
check('reserve idea ranks above themes', titles.indexOf('Idea Active') < titles.indexOf('Unused Future Angle'));
check('unvalidated story is deprioritised', suggestions.find((s) => s.id === 'story:fs2')?.priority === 55);
check('past theme is deprioritised', suggestions.find((s) => s.id === 'theme:t2:s1')?.priority === 40);
check('story source is explicit', suggestions.find((s) => s.id === 'story:fs1')?.sourceLabel.includes('FS-01'));
check('theme source is explicit', suggestions.find((s) => s.id === 'theme:t1:s2')?.sourceLabel.includes('Future Theme'));
check('theme series is named', suggestions.find((s) => s.id === 'theme:t1:s2')?.description.includes('Series Two'));
check('unvalidated story carries a warning', Boolean(suggestions.find((s) => s.id === 'story:fs2')?.warning));
check('validated story has no warning', suggestions.find((s) => s.id === 'story:fs1')?.warning === undefined);

console.log('');
console.log('Dismissals and deduplication');

const dismissed = suggestIdeas({ ...input, dismissed: ['story:fs1'] });
check('dismissed suggestion disappears', !dismissed.some((s) => s.id === 'story:fs1'));
check('other suggestions remain', dismissed.length === suggestions.length - 1);

const duplicated = suggestIdeas({ ...input, ideas: [...ideas, makeIdea('i4', 'Story Valid')] });
check('duplicate titles are collapsed', duplicated.filter((s) => s.title === 'Story Valid').length === 1);
check('highest priority duplicate wins', duplicated.find((s) => s.title === 'Story Valid')?.kind === 'field_story');

console.log('');
console.log('Conversion into a library idea');

const storySuggestion = suggestions.find((s) => s.id === 'story:fs1');
const themeSuggestion = suggestions.find((s) => s.id === 'theme:t1:s2');
const ideaSuggestion = suggestions.find((s) => s.id === 'idea:i1');

if (!storySuggestion || !themeSuggestion || !ideaSuggestion) {
  failures += 1;
  console.log('  FAIL expected suggestions missing for conversion test');
} else {
  const fromStory = ideaFromSuggestion(storySuggestion, 'idea-new-1', '2026-12-08');
  check('story becomes a field-story idea', fromStory.source === 'field_story');
  check('title is copied as-is', fromStory.title === validStory.title);
  check('description is copied as-is', fromStory.description === validStory.summary);
  check('id and date are preserved', fromStory.id === 'idea-new-1' && fromStory.createdAt === '2026-12-08');
  check('new idea is active', fromStory.status === 'active');

  const fromTheme = ideaFromSuggestion(themeSuggestion, 'idea-new-2', '2026-12-08');
  check('theme becomes a weekly-theme idea', fromTheme.source === 'weekly_theme');
  check('theme series is preserved', fromTheme.seriesId === 's2');

  const fromIdea = ideaFromSuggestion(ideaSuggestion, 'idea-new-3', '2026-12-08');
  check('reserve idea keeps its source', fromIdea.source === 'reserve');
}

console.log('');
console.log(failures === 0 ? 'Suggestion checks OK' : `${failures} suggestion check(s) failed`);
if (failures > 0) process.exit(1);
