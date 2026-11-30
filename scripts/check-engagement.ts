import { createPost } from '../src/lib/generateProgram';
import {
  compareSlots,
  emptyMetrics,
  engagementInsights,
  hasMetrics,
  interactions,
  measuredPosts,
  seriesStats,
  totalMetrics,
} from '../src/lib/engagement';
import { SERIES } from '../src/data/initialData';
import type { Post } from '../src/types';

let failures = 0;

function check(name: string, condition: boolean) {
  if (condition) {
    console.log(`  OK   ${name}`);
  } else {
    failures += 1;
    console.log(`  FAIL ${name}`);
  }
}

function withMetrics(
  post: Post,
  values: { impressions: number; reach: number; clicks: number; comments: number; shares: number; saves: number },
  lesson = '',
): Post {
  return { ...post, metrics: { ...values, lesson } };
}

const p1 = withMetrics(
  createPost({ date: '2026-12-07', slot: 'morning', seriesId: 'root-cause', title: 'Root Cause Monday' }),
  { impressions: 1000, reach: 800, clicks: 20, comments: 10, shares: 5, saves: 5 },
  'La question finale a déclenché les commentaires.',
);
const p2 = withMetrics(
  createPost({ date: '2026-12-08', slot: 'afternoon', seriesId: 'network-deep-dive', title: 'Network Deep Dive' }),
  { impressions: 1000, reach: 1500, clicks: 30, comments: 20, shares: 10, saves: 10 },
);
const p3 = withMetrics(
  createPost({ date: '2026-12-14', slot: 'morning', seriesId: 'root-cause', title: 'Root Cause Monday' }),
  { impressions: 3000, reach: 2500, clicks: 60, comments: 30, shares: 10, saves: 0 },
);
const zeroPost = withMetrics(
  createPost({ date: '2026-12-15', slot: 'afternoon', seriesId: 'did-you-know', title: 'Did You Know?' }),
  { impressions: 0, reach: 0, clicks: 0, comments: 0, shares: 0, saves: 0 },
  'Note sans chiffre : ne compte pas comme mesuré.',
);
const noMetrics = createPost({ date: '2026-12-16', slot: 'afternoon', seriesId: 'did-you-know', title: 'Did You Know?' });

const posts: Post[] = [p1, p2, p3, zeroPost, noMetrics];

console.log('Engagement basics');

check('emptyMetrics is all zeros', Object.values(emptyMetrics()).every((value) => value === 0 || value === ''));
check('interactions = clicks + comments + shares + saves', interactions({ ...emptyMetrics(), clicks: 2, comments: 3, shares: 4, saves: 5 }) === 14);
check('post without metrics is not measured', hasMetrics(noMetrics) === false);
check('all-zero metrics is not measured', hasMetrics(zeroPost) === false);
check('post with figures is measured', hasMetrics(p1) === true);
check('measuredPosts keeps only measured posts', measuredPosts(posts).length === 3);

console.log('');
console.log('Totals');

const totals = totalMetrics(posts);
check('impressions total', totals.impressions === 5000);
check('reach total', totals.reach === 4800);
check('clicks total', totals.clicks === 110);
check('comments total', totals.comments === 60);
check('shares total', totals.shares === 25);
check('saves total', totals.saves === 15);
check('interactions total', interactions(totals) === 210);
check('aggregated lesson stays empty', totals.lesson === '');

console.log('');
console.log('Comparisons');

const [morning, afternoon] = compareSlots(posts);
check('morning posts measured', morning.posts === 2);
check('afternoon posts measured', afternoon.posts === 1);
check('morning avg impressions', morning.avgImpressions === 2000);
check('afternoon avg impressions', afternoon.avgImpressions === 1000);
check('morning avg interactions', morning.avgInteractions === 70);
check('afternoon avg interactions', afternoon.avgInteractions === 70);
check('morning engagement rate', Math.abs(morning.engagementRate - 3.5) < 0.0001);
check('afternoon engagement rate', Math.abs(afternoon.engagementRate - 7) < 0.0001);

const bySeries = seriesStats(posts, SERIES);
check('series comparison only measured series', bySeries.length === 2);
check('best series is root-cause', bySeries[0]?.seriesId === 'root-cause');
check('best series average', bySeries[0]?.avgImpressions === 2000);
check('series keeps its colour', bySeries[0]?.color === SERIES.find((s) => s.id === 'root-cause')?.color);
check('second series average', bySeries[1]?.avgImpressions === 1000);

console.log('');
console.log('Insights');

const insights = engagementInsights(posts);
check('insights are generated from real data', insights.length >= 2);
check('insight names the morning winner', insights[0]?.includes('Le matin devance de 100 %'));
check('insight states sample sizes', insights[0]?.includes('2') && insights[0]?.includes('1'));
check('insight warns about small sample', insights.some((text) => text.includes('Échantillon encore faible')));
check('insight reports engagement rates', insights.some((text) => text.includes('3.5 %') && text.includes('7.0 %')));
check('no insight without data', engagementInsights([noMetrics, zeroPost]).length === 0);
check('single-slot insight', engagementInsights([p1, p3]).some((text) => text.includes('Un seul créneau')));

console.log('');
console.log(failures === 0 ? 'Engagement checks OK' : `${failures} engagement check(s) failed`);
if (failures > 0) process.exit(1);
