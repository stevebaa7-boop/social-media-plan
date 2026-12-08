import { PlatformKey, Post, TextDraft } from '../types';

/** V6 — multiple named text versions per platform. */
export const MAX_DRAFTS_PER_PLATFORM = 20;

export function emptyDrafts(): NonNullable<Post['drafts']> {
  return { linkedin: [], facebook: [], x: [] };
}

/** Snapshots the current platform text. The active text itself is untouched. */
export function saveDraft(
  post: Post,
  platform: PlatformKey,
  name: string,
  id: string,
  updatedAt: string,
): Post {
  const drafts = post.drafts ?? emptyDrafts();
  const draft: TextDraft = {
    id,
    name: name.trim() || `Version ${drafts[platform].length + 1}`,
    text: post.platforms[platform].text,
    updatedAt,
  };
  return {
    ...post,
    drafts: {
      ...drafts,
      [platform]: [...drafts[platform], draft].slice(-MAX_DRAFTS_PER_PLATFORM),
    },
  };
}

export function deleteDraft(post: Post, platform: PlatformKey, draftId: string): Post {
  if (!post.drafts) return post;
  const remaining = post.drafts[platform].filter((draft) => draft.id !== draftId);
  if (remaining.length === post.drafts[platform].length) return post;
  return { ...post, drafts: { ...post.drafts, [platform]: remaining } };
}
