import { createPost } from '../src/lib/generateProgram';
import { MAX_DRAFTS_PER_PLATFORM, deleteDraft, saveDraft } from '../src/lib/drafts';

let failures = 0;

function check(name: string, condition: boolean) {
  if (condition) {
    console.log(`  OK   ${name}`);
  } else {
    failures += 1;
    console.log(`  FAIL ${name}`);
  }
}

const base = createPost({ date: '2026-12-07', slot: 'morning', seriesId: 'root-cause', title: 'Root Cause Monday' });
const withText = {
  ...base,
  platforms: {
    ...base.platforms,
    linkedin: { ...base.platforms.linkedin, text: 'Current LinkedIn text', charCount: 20 },
    facebook: { ...base.platforms.facebook, text: 'Facebook text', charCount: 13 },
  },
};

console.log('Draft snapshots');

const first = saveDraft(withText, 'linkedin', '', 'd1', '2026-12-08T10:00:00.000Z');
check('draft is added', first.drafts?.linkedin.length === 1);
check('default name is assigned', first.drafts?.linkedin[0]?.name === 'Version 1');
check('current text is snapshotted', first.drafts?.linkedin[0]?.text === 'Current LinkedIn text');
check('id and timestamp are preserved', first.drafts?.linkedin[0]?.id === 'd1' && first.drafts?.linkedin[0]?.updatedAt === '2026-12-08T10:00:00.000Z');
check('active text is untouched', first.platforms.linkedin.text === 'Current LinkedIn text');
check('other platforms are untouched', first.drafts?.facebook.length === 0 && first.drafts?.x.length === 0);

const named = saveDraft(first, 'linkedin', '  Angle incident  ', 'd2', '2026-12-08T11:00:00.000Z');
check('custom name is trimmed', named.drafts?.linkedin[1]?.name === 'Angle incident');
check('second default name increments', saveDraft(named, 'linkedin', '', 'd3', 'now').drafts?.linkedin[2]?.name === 'Version 3');

const facebookDraft = saveDraft(named, 'facebook', '', 'fb1', 'now');
check('platforms keep independent versions', facebookDraft.drafts?.facebook.length === 1 && facebookDraft.drafts.linkedin.length === 2);
check('facebook snapshot uses facebook text', facebookDraft.drafts?.facebook[0]?.text === 'Facebook text');

console.log('');
console.log('Draft deletion');

const deleted = deleteDraft(named, 'linkedin', 'd1');
check('delete removes the matching draft', deleted.drafts?.linkedin.length === 1);
check('remaining draft is the right one', deleted.drafts?.linkedin[0]?.id === 'd2');
check('unknown id is a no-op', deleteDraft(named, 'linkedin', 'missing') === named);
check('post without drafts is a no-op', deleteDraft(base, 'linkedin', 'd1') === base);

console.log('');
console.log('Version cap');

let capped = base;
for (let index = 1; index <= 25; index += 1) {
  capped = saveDraft(capped, 'x', `V${index}`, `d${index}`, 'now');
}
check(`cap is ${MAX_DRAFTS_PER_PLATFORM}`, capped.drafts?.x.length === MAX_DRAFTS_PER_PLATFORM);
check('oldest versions are dropped first', capped.drafts?.x[0]?.name === 'V6');
check('newest version is kept', capped.drafts?.x[MAX_DRAFTS_PER_PLATFORM - 1]?.name === 'V25');

console.log('');
console.log(failures === 0 ? 'Draft checks OK' : `${failures} draft check(s) failed`);
if (failures > 0) process.exit(1);
