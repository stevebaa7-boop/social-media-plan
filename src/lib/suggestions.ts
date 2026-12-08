import { FieldStory, Idea, Post, Series, WeeklyTheme } from '../types';
import { todayISO } from './date';

/**
 * V4 — suggestions.
 *
 * Every suggestion is derived from data Steve already wrote:
 * - an active idea that is not planned,
 * - a field story that is not planned,
 * - a weekly-theme angle that was never planned.
 *
 * Nothing is generated, rewritten or invented here: titles and descriptions
 * are copied from the source. Each suggestion states where it comes from and
 * why it is proposed, and Steve can dismiss it or turn it into a library idea.
 */

export type SuggestionKind = 'field_story' | 'weekly_theme' | 'idea';

export interface Suggestion {
  /** Stable identifier, also used for dismissals and backup. */
  id: string;
  kind: SuggestionKind;
  title: string;
  description: string;
  sourceLabel: string;
  reason: string;
  seriesId?: string;
  /** Shown in amber: the source must be validated before any publication. */
  warning?: string;
  priority: number;
}

export interface SuggestionInput {
  ideas: Idea[];
  fieldStories: FieldStory[];
  weeklyThemes: WeeklyTheme[];
  posts: Post[];
  series: Series[];
  dismissed?: string[];
  today?: string;
}

const KIND_PRIORITY: Record<SuggestionKind, number> = {
  field_story: 100,
  idea: 80,
  weekly_theme: 60,
};

function formatDayFr(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
  });
}

function normalizeTitle(title: string): string {
  return title.trim().toLocaleLowerCase('fr-FR');
}

export function suggestIdeas(input: SuggestionInput): Suggestion[] {
  const { ideas, fieldStories, weeklyThemes, posts, series } = input;
  const today = input.today ?? todayISO();
  const dismissed = new Set(input.dismissed ?? []);
  const seriesName = (id: string) => series.find((item) => item.id === id)?.name ?? id;

  const isIdeaPlanned = (idea: Idea) => posts.some((post) => post.ideaId === idea.id);
  const isStoryPlanned = (story: FieldStory) => posts.some((post) => post.fieldStoryId === story.id);
  const isAnglePlanned = (theme: WeeklyTheme, seriesId: string) =>
    posts.some((post) => post.weeklyThemeId === theme.id && post.seriesId === seriesId);

  const suggestions: Suggestion[] = [];

  // 1. Ideas waiting in the library.
  for (const idea of ideas) {
    if (idea.status !== 'active' || isIdeaPlanned(idea)) continue;
    suggestions.push({
      id: `idea:${idea.id}`,
      kind: 'idea',
      title: idea.title,
      description: idea.description,
      sourceLabel: 'Idée en réserve',
      reason: `En réserve depuis le ${formatDayFr(idea.createdAt)} — jamais planifiée.`,
      seriesId: idea.seriesId,
      priority: KIND_PRIORITY.idea,
    });
  }

  // 2. Field stories never planned.
  for (const story of fieldStories) {
    if (isStoryPlanned(story)) continue;
    suggestions.push({
      id: `story:${story.id}`,
      kind: 'field_story',
      title: story.title,
      description: story.summary,
      sourceLabel: `${story.code} · Récit terrain`,
      reason: story.toValidate
        ? 'Récit jamais planifié, mais les faits restent à valider avant publication.'
        : 'Récit jamais planifié, prêt à être rattaché à une série.',
      warning: story.toValidate ? 'Faits non confirmés — à valider avant toute publication.' : undefined,
      priority: story.toValidate ? KIND_PRIORITY.field_story - 45 : KIND_PRIORITY.field_story,
    });
  }

  // 3. Theme angles that never made it into a post.
  for (const theme of weeklyThemes) {
    const upcoming = theme.weekStart >= today;
    for (const angle of theme.angles) {
      if (isAnglePlanned(theme, angle.seriesId)) continue;
      suggestions.push({
        id: `theme:${theme.id}:${angle.seriesId}`,
        kind: 'weekly_theme',
        title: angle.angle,
        description: `Angle pour ${seriesName(angle.seriesId)} — semaine du ${formatDayFr(theme.weekStart)}.`,
        sourceLabel: `${theme.name} · Thème`,
        reason: upcoming
          ? `Angle prévu pour la semaine du ${formatDayFr(theme.weekStart)} et jamais planifié.`
          : `Angle de la semaine du ${formatDayFr(theme.weekStart)} (passée) resté inutilisé.`,
        seriesId: angle.seriesId,
        priority: upcoming ? KIND_PRIORITY.weekly_theme : KIND_PRIORITY.weekly_theme - 20,
      });
    }
  }

  // One suggestion per title, highest priority first.
  const unique = new Map<string, Suggestion>();
  for (const suggestion of suggestions.sort(compareSuggestions)) {
    if (dismissed.has(suggestion.id)) continue;
    const key = normalizeTitle(suggestion.title);
    if (!unique.has(key)) unique.set(key, suggestion);
  }

  return [...unique.values()].sort(compareSuggestions);
}

export function compareSuggestions(a: Suggestion, b: Suggestion): number {
  if (a.priority !== b.priority) return b.priority - a.priority;
  return a.title.localeCompare(b.title, 'fr');
}

/** Turns a suggestion into a library idea, copying the source text as-is. */
export function ideaFromSuggestion(
  suggestion: Suggestion,
  id: string,
  createdAt: string,
): Idea {
  return {
    id,
    title: suggestion.title,
    description: suggestion.description,
    seriesId: suggestion.seriesId,
    source: suggestion.kind === 'idea' ? 'reserve' : suggestion.kind,
    status: 'active',
    createdAt,
  };
}
