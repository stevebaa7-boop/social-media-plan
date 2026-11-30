import { Post, Series, SlotTime } from '../types';

/**
 * V3 — engagement measurement.
 * Metrics are entered by hand after publication (post.metrics, all platforms
 * combined) and every figure below is derived from that real input only.
 * Nothing is estimated, extrapolated or invented.
 */

export type Metrics = NonNullable<Post['metrics']>;
export type MetricField = 'impressions' | 'reach' | 'clicks' | 'comments' | 'shares' | 'saves';

export const METRIC_FIELDS: MetricField[] = [
  'impressions',
  'reach',
  'clicks',
  'comments',
  'shares',
  'saves',
];

export const METRIC_LABELS_FR: Record<MetricField, string> = {
  impressions: 'Impressions',
  reach: 'Portée',
  clicks: 'Clics',
  comments: 'Commentaires',
  shares: 'Partages',
  saves: 'Sauvegardes',
};

export function emptyMetrics(): Metrics {
  return { impressions: 0, reach: 0, clicks: 0, comments: 0, shares: 0, saves: 0, lesson: '' };
}

/** Clicks + comments + shares + saves: the "active" part of engagement. */
export function interactions(metrics: Metrics): number {
  return metrics.clicks + metrics.comments + metrics.shares + metrics.saves;
}

/** A post counts as measured as soon as one real figure is entered. */
export function hasMetrics(post: Post): boolean {
  const metrics = post.metrics;
  if (!metrics) return false;
  return METRIC_FIELDS.some((field) => metrics[field] > 0);
}

export function measuredPosts(posts: Post[]): Post[] {
  return posts.filter(hasMetrics);
}

export function totalMetrics(posts: Post[]): Metrics {
  const total = emptyMetrics();
  for (const post of measuredPosts(posts)) {
    const metrics = post.metrics as Metrics;
    for (const field of METRIC_FIELDS) total[field] += metrics[field];
  }
  return total;
}

export interface SlotStats {
  slot: SlotTime;
  posts: number;
  impressions: number;
  interactions: number;
  avgImpressions: number;
  avgInteractions: number;
  /** interactions / impressions * 100 — 0 when there are no impressions. */
  engagementRate: number;
}

export function slotStats(posts: Post[], slot: SlotTime): SlotStats {
  const measured = measuredPosts(posts).filter((post) => post.slot === slot);
  const totals = totalMetrics(measured);
  const count = measured.length;
  return {
    slot,
    posts: count,
    impressions: totals.impressions,
    interactions: interactions(totals),
    avgImpressions: count > 0 ? totals.impressions / count : 0,
    avgInteractions: count > 0 ? interactions(totals) / count : 0,
    engagementRate: totals.impressions > 0 ? (interactions(totals) / totals.impressions) * 100 : 0,
  };
}

export function compareSlots(posts: Post[]): SlotStats[] {
  return [slotStats(posts, 'morning'), slotStats(posts, 'afternoon')];
}

export interface SeriesStats {
  seriesId: string;
  name: string;
  color: string;
  posts: number;
  impressions: number;
  interactions: number;
  avgImpressions: number;
}

/** Per-series comparison, best average impressions first. */
export function seriesStats(posts: Post[], series: Series[]): SeriesStats[] {
  const bySeries = new Map<string, Post[]>();
  for (const post of measuredPosts(posts)) {
    const list = bySeries.get(post.seriesId) ?? [];
    list.push(post);
    bySeries.set(post.seriesId, list);
  }

  return [...bySeries.entries()]
    .map(([seriesId, list]) => {
      const item = series.find((entry) => entry.id === seriesId);
      const totals = totalMetrics(list);
      return {
        seriesId,
        name: item?.name ?? seriesId,
        color: item?.color ?? '#94A3B8',
        posts: list.length,
        impressions: totals.impressions,
        interactions: interactions(totals),
        avgImpressions: totals.impressions / list.length,
      };
    })
    .sort((a, b) => b.avgImpressions - a.avgImpressions);
}

function formatNumber(value: number): string {
  return Math.round(value).toLocaleString('fr-FR');
}

/**
 * Factual lessons computed from the entered figures, with the sample size
 * always stated. Returns an empty list when nothing has been measured.
 */
export function engagementInsights(posts: Post[]): string[] {
  const measured = measuredPosts(posts);
  if (measured.length === 0) return [];

  const insights: string[] = [];
  const [morning, afternoon] = compareSlots(measured);

  if (morning.posts > 0 && afternoon.posts > 0) {
    if (morning.avgImpressions > 0 && afternoon.avgImpressions > 0) {
      const winner = morning.avgImpressions >= afternoon.avgImpressions ? morning : afternoon;
      const loser = winner === morning ? afternoon : morning;
      const diff = ((winner.avgImpressions - loser.avgImpressions) / loser.avgImpressions) * 100;
      insights.push(
        `${winner.slot === 'morning' ? 'Le matin' : "L'après-midi"} devance de ${formatNumber(diff)} % ` +
        `en impressions moyennes : ${formatNumber(winner.avgImpressions)} contre ${formatNumber(loser.avgImpressions)} ` +
        `(${winner.posts} posts mesurés contre ${loser.posts}).`,
      );
    }
    insights.push(
      `Taux d'engagement (clics + commentaires + partages + sauvegardes / impressions) : ` +
      `${morning.engagementRate.toFixed(1)} % le matin (${morning.posts} posts), ` +
      `${afternoon.engagementRate.toFixed(1)} % l'après-midi (${afternoon.posts} posts).`,
    );
    if (morning.posts < 5 || afternoon.posts < 5) {
      insights.push('Échantillon encore faible : attends au moins 5 posts mesurés par créneau avant de conclure.');
    }
  } else if (morning.posts > 0 || afternoon.posts > 0) {
    const only = morning.posts > 0 ? 'matin' : 'après-midi';
    insights.push(`Un seul créneau est mesuré pour l'instant (${only}) : la comparaison matin / après-midi attend l'autre créneau.`);
  }

  return insights;
}
