import { SlotTime } from '../types';

/** Stable drag/drop identifiers for the planning grid. */
export function postDragId(postId: string): string {
  return `post:${postId}`;
}

export function slotDropId(date: string, slot: SlotTime): string {
  return `slot:${date}:${slot}`;
}

export function parsePostDragId(id: unknown): string | null {
  if (typeof id !== 'string' || !id.startsWith('post:')) return null;
  const postId = id.slice('post:'.length);
  return postId.length > 0 ? postId : null;
}

export function parseSlotDropId(id: unknown): { date: string; slot: SlotTime } | null {
  if (typeof id !== 'string' || !id.startsWith('slot:')) return null;
  const parts = id.split(':');
  if (parts.length !== 3) return null;
  const [, date, slot] = parts;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  if (slot !== 'morning' && slot !== 'afternoon') return null;
  return { date, slot };
}
