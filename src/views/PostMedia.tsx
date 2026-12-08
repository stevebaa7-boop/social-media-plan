import { useRef, useState } from 'react';
import { useApp } from '../store';
import type { PlatformKey, Post, ShortVideoContent } from '../types';
import { formatSelection, type TextFormatStyle } from '../lib/textFormat';
import { getFontStack } from '../lib/fonts';
import { emptyShortVideo, type ShortChannel } from '../lib/shorts';

const FORMAT_BUTTONS: { style: TextFormatStyle; label: string; title: string }[] = [
  { style: 'bold', label: 'B', title: 'Gras' },
  { style: 'italic', label: 'I', title: 'Italique' },
  { style: 'boldItalic', label: 'BI', title: 'Gras italique' },
  { style: 'underline', label: 'U', title: 'Souligné' },
  { style: 'strike', label: 'S', title: 'Barré' },
  { style: 'monospace', label: '</>', title: 'Monospace' },
];

export function FormattedTextarea({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (text: string) => void;
  placeholder: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  const applyFormat = (style: TextFormatStyle) => {
    const textarea = ref.current;
    if (!textarea) return;
    const result = formatSelection(value, textarea.selectionStart, textarea.selectionEnd, style);
    if (result.text === value) return;
    onChange(result.text);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(result.selectionStart, result.selectionEnd);
    });
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-1 mb-2">
        {FORMAT_BUTTONS.map(button => (
          <button
            key={button.style}
            type="button"
            title={button.title}
            onMouseDown={event => event.preventDefault()}
            onClick={() => applyFormat(button.style)}
            className="min-w-[28px] px-1.5 py-1 rounded-lg bg-[#27313B] text-[10px] font-semibold text-[#8B98A5] hover:text-white hover:bg-[#33404C]"
          >
            {button.label}
          </button>
        ))}
        <span className="text-[9px] text-[#8B98A5]/70 ml-1">Unicode, rendu variable selon les appareils</span>
      </div>
      <textarea
        ref={ref}
        value={value}
        onChange={event => onChange(event.target.value)}
        className="w-full h-48 bg-[#12181F] rounded-xl p-3 text-sm text-white resize-none focus:bg-[#27313B] focus:outline-none"
        placeholder={placeholder}
      />
    </div>
  );
}

function ShortEditor({
  post,
  channel,
  title,
}: {
  post: Post;
  channel: ShortChannel;
  title: string;
}) {
  const { dispatch } = useApp();
  const short = post.shorts?.[channel] ?? emptyShortVideo();
  const update = (updates: Partial<ShortVideoContent>) => {
    dispatch({ type: 'UPDATE_POST_SHORT', payload: { id: post.id, channel, updates } });
  };

  return (
    <div className="rounded-2xl bg-[#12181F] p-4">
      <h3 className="text-sm font-semibold text-white">{title}</h3>
      <p className="text-[10px] text-[#8B98A5] mt-1">Vertical 9:16 · {short.duration}s</p>
      <label className="block mt-3">
        <span className="text-[10px] text-[#8B98A5]">Légende</span>
        <input
          value={short.caption}
          onChange={event => update({ caption: event.target.value })}
          placeholder="Pourquoi ce court mérite le détour"
          className="mt-1 w-full bg-[#171F27] rounded-lg px-3 py-2 text-xs text-white outline-none focus:bg-[#27313B]"
        />
      </label>
      <label className="block mt-3">
        <span className="text-[10px] text-[#8B98A5]">Script / storyboard</span>
        <textarea
          value={short.script}
          onChange={event => update({ script: event.target.value })}
          rows={5}
          placeholder={'Scène 1 : le problème\nScène 2 : la commande\nScène 3 : la leçon'}
          className="mt-1 w-full bg-[#171F27] rounded-lg px-3 py-2 text-xs text-white outline-none resize-y focus:bg-[#27313B]"
        />
      </label>
      <div className="grid grid-cols-[1fr_100px] gap-2 mt-3">
        <label>
          <span className="text-[10px] text-[#8B98A5]">Hashtags</span>
          <input
            value={short.hashtags}
            onChange={event => update({ hashtags: event.target.value })}
            placeholder="#DailyOps #Network"
            className="mt-1 w-full bg-[#171F27] rounded-lg px-3 py-2 text-xs text-white outline-none focus:bg-[#27313B]"
          />
        </label>
        <label>
          <span className="text-[10px] text-[#8B98A5]">Durée</span>
          <select
            value={short.duration}
            onChange={event => update({ duration: Number(event.target.value) })}
            className="mt-1 w-full bg-[#171F27] rounded-lg px-2 py-2 text-xs text-white outline-none"
          >
            {[30, 45, 60, 90].map(duration => <option key={duration} value={duration}>{duration}s</option>)}
          </select>
        </label>
      </div>
    </div>
  );
}

export function ShortsEditor({ post }: { post: Post }) {
  return (
    <section className="rounded-3xl bg-[#171F27] p-5">
      <h2 className="text-sm font-semibold text-white">Formats vidéo courts</h2>
      <p className="text-xs text-[#8B98A5] mt-1">YouTube Shorts et TikTok : script, légende et hashtags. Tournage et publication restent manuels.</p>
      <div className="grid lg:grid-cols-2 gap-4 mt-4">
        <ShortEditor post={post} channel="youtube" title="YouTube Shorts" />
        <ShortEditor post={post} channel="tiktok" title="TikTok" />
      </div>
    </section>
  );
}

type PreviewPlatform = PlatformKey | ShortChannel;

function TextPreview({ post, platform }: { post: Post; platform: PlatformKey }) {
  const content = post.platforms[platform];
  const isX = platform === 'x';
  const name = platform === 'linkedin' ? 'LinkedIn' : platform === 'facebook' ? 'Facebook' : 'X';

  return (
    <div className={`rounded-2xl p-4 ${isX ? 'bg-black text-white' : 'bg-white text-[#1F2328]'}`}>
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-[#2BD9C5] flex items-center justify-center shrink-0">
          <span className="text-[#0C1116] font-extrabold text-xs">DO</span>
        </div>
        <div>
          <p className="text-sm font-semibold">DailyOps.Tech</p>
          <p className={`text-[11px] ${isX ? 'text-white/50' : 'text-[#657786]'}`}>@DailyOpsTech · {name}</p>
        </div>
      </div>
      <div className={`mt-3 text-[13px] leading-relaxed whitespace-pre-wrap ${content.text ? '' : isX ? 'text-white/40' : 'text-[#8B98A5]'}`}>
        {content.text || 'Le texte apparaîtra ici pendant la rédaction.'}
      </div>
      {platform === 'linkedin' && content.frenchSummary && (
        <div className="mt-3 pt-3 text-xs text-[#657786]">
          <p className="font-medium">Premier commentaire</p>
          <p className="mt-1 whitespace-pre-wrap">{content.frenchSummary}</p>
        </div>
      )}
      <p className={`mt-4 text-[11px] ${isX ? 'text-white/50' : 'text-[#657786]'}`}>
        {content.charCount} caractères · aperçu indicatif
      </p>
    </div>
  );
}

function ShortPreview({ post, channel }: { post: Post; channel: ShortChannel }) {
  const { state } = useApp();
  const short = post.shorts?.[channel] ?? emptyShortVideo();
  const series = state.series.find(item => item.id === post.seriesId);

  return (
    <div className="mx-auto w-[240px] aspect-[9/16] rounded-[28px] bg-black relative overflow-hidden">
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
        <span className="px-2 py-1 rounded-lg bg-white text-black text-[10px] font-bold">DO</span>
        <span className="text-[10px] text-white/70">{channel === 'youtube' ? 'Shorts' : 'TikTok'} · {short.duration}s</span>
      </div>
      <div className="absolute inset-x-4 top-1/3">
        <div className="w-2 h-2 rounded-full mb-3" style={{ backgroundColor: series?.color ?? '#2BD9C5' }} />
        <p className="text-white font-bold text-sm leading-snug">{post.title}</p>
        {short.script && <p className="text-white/70 text-[11px] mt-3 whitespace-pre-wrap line-clamp-2">{short.script}</p>}
      </div>
      <div className="absolute inset-x-4 bottom-5">
        <p className="text-white text-xs font-medium whitespace-pre-wrap">{short.caption || 'Légende à rédiger'}</p>
        <p className="text-[#2BD9C5] text-[10px] mt-2">{short.hashtags || '#DailyOps'}</p>
      </div>
    </div>
  );
}

export function LivePreview({ post }: { post: Post }) {
  const { state } = useApp();
  const [platform, setPlatform] = useState<PreviewPlatform>('linkedin');
  const platforms: { id: PreviewPlatform; label: string }[] = [
    { id: 'linkedin', label: 'LinkedIn' },
    { id: 'facebook', label: 'Facebook' },
    { id: 'x', label: 'X' },
    { id: 'youtube', label: 'Shorts' },
    { id: 'tiktok', label: 'TikTok' },
  ];

  return (
    <section className="rounded-3xl bg-[#12181F] p-5" style={{ fontFamily: getFontStack(state.rules.previewFont) }}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-white">Aperçu live</h2>
          <p className="text-[10px] text-[#8B98A5] mt-1">Rendu indicatif. L'application de chaque plateforme conserve sa mise en page exacte.</p>
        </div>
        <div className="flex flex-wrap gap-1">
          {platforms.map(item => (
            <button
              key={item.id}
              onClick={() => setPlatform(item.id)}
              className={`px-3 py-1.5 rounded-full text-[11px] ${platform === item.id ? 'bg-[#2BD9C5] text-[#0C1116] font-semibold' : 'bg-[#27313B] text-[#8B98A5] hover:text-white'}`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-4 max-w-[560px] mx-auto">
        {platform === 'youtube' || platform === 'tiktok'
          ? <ShortPreview post={post} channel={platform} />
          : <TextPreview post={post} platform={platform} />}
      </div>
    </section>
  );
}
