import {
  DEFAULT_RULES,
  diffRuleChanges,
  formatTarget,
  parseRules,
  validateCharTargets,
} from '../src/lib/rules';

let failures = 0;

function check(name: string, condition: boolean) {
  if (condition) {
    console.log(`  OK   ${name}`);
  } else {
    failures += 1;
    console.log(`  FAIL ${name}`);
  }
}

console.log('Rule validation');

check('default rules are valid', validateCharTargets(DEFAULT_RULES.charTargets) === null);
check('negative minimum rejected', validateCharTargets({ ...DEFAULT_RULES.charTargets, linkedin: [-1, 1100] }) !== null);
check('zero maximum rejected', validateCharTargets({ ...DEFAULT_RULES.charTargets, x: [1, 0] }) !== null);
check('inverted targets rejected', validateCharTargets({ ...DEFAULT_RULES.charTargets, linkedin: [1100, 850] }) !== null);
check('non-integer rejected', validateCharTargets({ ...DEFAULT_RULES.charTargets, facebook: [100.5, 300] }) !== null);
check('absurd maximum rejected', validateCharTargets({ ...DEFAULT_RULES.charTargets, x: [1, 50000] }) !== null);
check('parseRules accepts defaults', parseRules(DEFAULT_RULES) !== null);
check('parseRules rejects invalid payload', parseRules({ charTargets: { linkedin: [1100, 850] } }) === null);
check('target formatting', formatTarget([850, 1100]) === '850–1100');

console.log('');
console.log('Change history');

const next = {
  previewFont: 'inter',
  reminderTime: '08:50',
  charTargets: {
    linkedin: [700, 1000] as [number, number],
    facebook: [100, 300] as [number, number],
    x: [1, 280] as [number, number],
  },
};
const changes = diffRuleChanges(DEFAULT_RULES, next, 'Posts plus courts', '2026-12-08T10:00:00.000Z', (index) => `rule-${index}`);
check('one entry for one changed platform', changes.length === 1);
check('field names the platform', changes[0]?.field === 'Longueur LinkedIn');
check('previous value is traced', changes[0]?.previous === '850–1100');
check('next value is traced', changes[0]?.next === '700–1000');
check('reason is traced', changes[0]?.reason === 'Posts plus courts');
check('timestamp is traced', changes[0]?.at === '2026-12-08T10:00:00.000Z');
check('id is generated', changes[0]?.id === 'rule-0');
check('no-op save produces no history', diffRuleChanges(DEFAULT_RULES, DEFAULT_RULES, '', 'now', (index) => `rule-${index}`).length === 0);

const reasonFallback = diffRuleChanges(DEFAULT_RULES, next, '   ', 'now', (index) => `rule-${index}`);
check('blank reason gets a factual fallback', reasonFallback[0]?.reason === 'Ajustement des règles de rédaction');

const multi = diffRuleChanges(
  DEFAULT_RULES,
  { previewFont: 'inter', reminderTime: '08:50', charTargets: { linkedin: [700, 1000], facebook: [80, 250], x: [1, 280] } },
  'Test',
  'now',
  (index) => `rule-${index}`,
);
check('two changed platforms produce two entries', multi.length === 2);

const reminderChange = diffRuleChanges(
  DEFAULT_RULES,
  { ...DEFAULT_RULES, reminderTime: '08:45' },
  'Rappel un peu plus tôt',
  'now',
  (index) => `rule-${index}`,
);
check('reminder change is traced', reminderChange.length === 1 && reminderChange[0]?.field === 'Rappel quotidien');
check('reminder values are traced', reminderChange[0]?.previous === '08:50' && reminderChange[0]?.next === '08:45');
check('parseRules defaults missing reminder time', parseRules({ charTargets: DEFAULT_RULES.charTargets })?.reminderTime === '08:50');
check('parseRules rejects invalid reminder time', parseRules({ ...DEFAULT_RULES, reminderTime: '25:00' }) === null);

const fontChange = diffRuleChanges(
  DEFAULT_RULES,
  { ...DEFAULT_RULES, previewFont: 'roboto' },
  'Tester Roboto',
  'now',
  (index) => `rule-${index}`,
);
check('font change is traced', fontChange.length === 1 && fontChange[0]?.field === 'Police des aperçus');
check('font values are traced', fontChange[0]?.previous === 'inter' && fontChange[0]?.next === 'roboto');
check('parseRules defaults missing font', parseRules({ charTargets: DEFAULT_RULES.charTargets })?.previewFont === 'inter');
check('parseRules rejects unknown font', parseRules({ ...DEFAULT_RULES, previewFont: 'comic-sans' }) === null);

console.log('');
console.log(failures === 0 ? 'Rule checks OK' : `${failures} rule check(s) failed`);
if (failures > 0) process.exit(1);
