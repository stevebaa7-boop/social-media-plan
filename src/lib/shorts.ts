import { Post, ShortVideoContent } from '../types';

export type ShortChannel = 'youtube' | 'tiktok';

export function emptyShortVideo(): ShortVideoContent {
  return { caption: '', script: '', hashtags: '', duration: 60 };
}

export function emptyShorts(): NonNullable<Post['shorts']> {
  return { youtube: emptyShortVideo(), tiktok: emptyShortVideo() };
}

/** Updates one short-video channel without touching the other one. */
export function updateShort(
  post: Post,
  channel: ShortChannel,
  updates: Partial<ShortVideoContent>,
): Post {
  const shorts = post.shorts ?? emptyShorts();
  return {
    ...post,
    shorts: {
      ...shorts,
      [channel]: { ...shorts[channel], ...updates },
    },
  };
}
