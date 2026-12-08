import { Post, Series } from '../types';
import { comparePosts } from './generateProgram';

export const CSV_HEADERS = [
  'id',
  'date',
  'slot',
  'seriesId',
  'seriesName',
  'title',
  'status',
  'visualStatus',
  'qaDone',
  'linkedinChars',
  'facebookChars',
  'xChars',
  'impressions',
  'reach',
  'clicks',
  'comments',
  'shares',
  'saves',
  'lesson',
  'notes',
] as const;

/** RFC-4180-style cell: quotes doubled, wrapped when needed. */
export function csvCell(value: string | number): string {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * One-way CSV export (Excel-friendly BOM + CRLF). Re-import stays on JSON.
 * Metrics cells stay empty when nothing was measured.
 */
export function postsToCsv(posts: Post[], series: Series[]): string {
  const rows = [...posts].sort(comparePosts).map((post) => {
    const metrics = post.metrics;
    const cells: (string | number)[] = [
      post.id,
      post.date,
      post.slot,
      post.seriesId,
      series.find((item) => item.id === post.seriesId)?.name ?? post.seriesId,
      post.title,
      post.status,
      post.visualStatus,
      post.qaChecks.filter(Boolean).length,
      post.platforms.linkedin.charCount,
      post.platforms.facebook.charCount,
      post.platforms.x.charCount,
      metrics?.impressions ?? '',
      metrics?.reach ?? '',
      metrics?.clicks ?? '',
      metrics?.comments ?? '',
      metrics?.shares ?? '',
      metrics?.saves ?? '',
      metrics?.lesson ?? '',
      post.notes,
    ];
    return cells.map(csvCell).join(',');
  });

  return '﻿' + [CSV_HEADERS.join(','), ...rows].join('\r\n');
}
