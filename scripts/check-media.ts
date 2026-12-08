import { createPost } from '../src/lib/generateProgram';
import { formatSelection, formatText } from '../src/lib/textFormat';
import { getFontStack, isPreviewFont, PREVIEW_FONTS } from '../src/lib/fonts';
import { emptyShortVideo, updateShort } from '../src/lib/shorts';

let failures = 0;

function check(name: string, condition: boolean) {
  if (condition) {
    console.log(`  OK   ${name}`);
  } else {
    failures += 1;
    console.log(`  FAIL ${name}`);
  }
}

console.log('Unicode formatting');

check('bold maps A, b and 1', formatText('Ab1', 'bold') === '𝐀𝐛𝟏');
check('italic uses the special italic h', formatText('h', 'italic') === 'ℎ');
check('bold italic transforms letters', formatText('Ab', 'boldItalic') === '𝑨𝒃');
check('monospace transforms digits', formatText('09', 'monospace') === '𝟶𝟿');
check('underline adds combining characters', formatText('ab', 'underline') === 'a̲b̲');
check('strike adds combining characters', formatText('ab', 'strike') === 'a̶b̶');
check('accents are left untouched', formatText('Été', 'bold').startsWith('É'));
check('newlines are preserved', formatText('a\nb', 'bold').includes('\n'));

const selected = formatSelection('Hello world', 0, 5, 'bold');
check('selection is replaced', selected.text === `${formatText('Hello', 'bold')} world`);
check('selection is restored', selected.selectionStart === 0 && selected.selectionEnd === formatText('Hello', 'bold').length);
const emptySelection = formatSelection('Hello', 2, 2, 'bold');
check('empty selection is a no-op', emptySelection.text === 'Hello');

console.log('');
console.log('Free fonts');

check('five free fonts available', PREVIEW_FONTS.length === 5);
check('known font accepted', isPreviewFont('inter'));
check('unknown font rejected', !isPreviewFont('comic-sans'));
check('font stack returned', getFontStack('roboto').includes('Roboto'));
check('unknown font falls back to Inter', getFontStack('unknown') === getFontStack('inter'));

console.log('');
console.log('Short videos');

const post = createPost({ date: '2026-12-08', slot: 'morning', seriesId: 'network-deep-dive', title: 'Network Deep Dive' });
const updated = updateShort(post, 'youtube', { caption: 'Short caption', duration: 45, script: 'Scene 1' });
check('default duration is 60s', emptyShortVideo().duration === 60);
check('caption updated', updated.shorts?.youtube.caption === 'Short caption');
check('duration updated', updated.shorts?.youtube.duration === 45);
check('script updated', updated.shorts?.youtube.script === 'Scene 1');
check('other channel untouched', updated.shorts?.tiktok.caption === '' && updated.shorts?.tiktok.duration === 60);
check('post text untouched', updated.platforms.linkedin.text === post.platforms.linkedin.text);
const tiktok = updateShort(updated, 'tiktok', { hashtags: '#DailyOps' });
check('channels stay independent', tiktok.shorts?.tiktok.hashtags === '#DailyOps' && tiktok.shorts.youtube.caption === 'Short caption');

console.log('');
console.log(failures === 0 ? 'Media checks OK' : `${failures} media check(s) failed`);
if (failures > 0) process.exit(1);
