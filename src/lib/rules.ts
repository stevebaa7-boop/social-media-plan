import { AppRules, RuleChange } from '../types';
import { isValidReminderTime } from './reminder';
import { isPreviewFont } from './fonts';

/** V6 — editable writing rules. Defaults match the original house rules. */
export const DEFAULT_RULES: AppRules = {
  previewFont: 'inter',
  reminderTime: '08:50',
  charTargets: {
    linkedin: [850, 1100],
    facebook: [100, 300],
    x: [1, 280],
  },
};

const PLATFORM_LABELS: Record<keyof AppRules['charTargets'], string> = {
  linkedin: 'LinkedIn',
  facebook: 'Facebook',
  x: 'X',
};

export function isTargetTuple(value: unknown): value is [number, number] {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    value.every((entry) => typeof entry === 'number' && Number.isInteger(entry))
  );
}

/** Returns a French validation message, or null when the targets are usable. */
export function validateCharTargets(targets: AppRules['charTargets']): string | null {
  for (const platform of ['linkedin', 'facebook', 'x'] as const) {
    const target = targets[platform];
    if (!isTargetTuple(target)) return `${PLATFORM_LABELS[platform]} : la cible doit être deux nombres entiers.`;
    const [min, max] = target;
    if (min < 0) return `${PLATFORM_LABELS[platform]} : le minimum ne peut pas être négatif.`;
    if (max < 1) return `${PLATFORM_LABELS[platform]} : le maximum doit être supérieur à 0.`;
    if (min > max) return `${PLATFORM_LABELS[platform]} : le minimum dépasse le maximum.`;
    if (max > 20000) return `${PLATFORM_LABELS[platform]} : maximum limité à 20 000 caractères.`;
  }
  return null;
}

export function parseRules(value: unknown): AppRules | null {
  if (typeof value !== 'object' || value === null) return null;
  const candidate = value as { charTargets?: AppRules['charTargets']; reminderTime?: unknown; previewFont?: unknown };
  if (!candidate.charTargets || validateCharTargets(candidate.charTargets) !== null) return null;
  if (candidate.reminderTime !== undefined && !isValidReminderTime(candidate.reminderTime)) return null;
  if (candidate.previewFont !== undefined && !isPreviewFont(candidate.previewFont)) return null;
  return {
    previewFont: isPreviewFont(candidate.previewFont) ? candidate.previewFont : DEFAULT_RULES.previewFont,
    reminderTime: isValidReminderTime(candidate.reminderTime) ? candidate.reminderTime : DEFAULT_RULES.reminderTime,
    charTargets: candidate.charTargets,
  };
}

export function formatTarget(target: [number, number]): string {
  return `${target[0]}–${target[1]}`;
}

/** One trace entry per changed platform, never for a no-op save. */
export function diffRuleChanges(
  previous: AppRules,
  next: AppRules,
  reason: string,
  at: string,
  makeId: (index: number) => string,
): RuleChange[] {
  const changes: RuleChange[] = [];
  const trimmedReason = reason.trim() || 'Ajustement des règles de rédaction';

  for (const platform of ['linkedin', 'facebook', 'x'] as const) {
    const before = previous.charTargets[platform];
    const after = next.charTargets[platform];
    if (before[0] === after[0] && before[1] === after[1]) continue;
    changes.push({
      id: makeId(changes.length),
      at,
      field: `Longueur ${PLATFORM_LABELS[platform]}`,
      previous: formatTarget(before),
      next: formatTarget(after),
      reason: trimmedReason,
    });
  }

  if (previous.previewFont !== next.previewFont) {
    changes.push({
      id: makeId(changes.length),
      at,
      field: 'Police des aperçus',
      previous: previous.previewFont,
      next: next.previewFont,
      reason: trimmedReason,
    });
  }

  if (previous.reminderTime !== next.reminderTime) {
    changes.push({
      id: makeId(changes.length),
      at,
      field: 'Rappel quotidien',
      previous: previous.reminderTime,
      next: next.reminderTime,
      reason: trimmedReason,
    });
  }

  return changes;
}
