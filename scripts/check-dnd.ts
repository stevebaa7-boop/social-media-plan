import { parsePostDragId, parseSlotDropId, postDragId, slotDropId } from '../src/lib/dnd';

let failures = 0;

function check(name: string, condition: boolean) {
  if (condition) {
    console.log(`  OK   ${name}`);
  } else {
    failures += 1;
    console.log(`  FAIL ${name}`);
  }
}

console.log('Planning drag & drop identifiers');

check('post id round-trip', parsePostDragId(postDragId('p-2026-12-07-am')) === 'p-2026-12-07-am');
check('morning slot round-trip', JSON.stringify(parseSlotDropId(slotDropId('2026-12-07', 'morning'))) === JSON.stringify({ date: '2026-12-07', slot: 'morning' }));
check('afternoon slot round-trip', JSON.stringify(parseSlotDropId(slotDropId('2027-02-28', 'afternoon'))) === JSON.stringify({ date: '2027-02-28', slot: 'afternoon' }));
check('slot id contains date and slot', slotDropId('2026-12-07', 'afternoon') === 'slot:2026-12-07:afternoon');

console.log('');
console.log('Rejected drag identifiers');

check('null active id', parsePostDragId(null) === null);
check('numeric active id', parsePostDragId(42) === null);
check('droppable used as draggable', parsePostDragId('slot:2026-12-07:morning') === null);
check('empty post id', parsePostDragId('post:') === null);
check('null over id', parseSlotDropId(undefined) === null);
check('draggable used as droppable', parseSlotDropId('post:p-2026-12-07-am') === null);
check('invalid slot name', parseSlotDropId('slot:2026-12-07:evening') === null);
check('invalid date', parseSlotDropId('slot:2026/12/07:morning') === null);
check('missing slot part', parseSlotDropId('slot:2026-12-07') === null);
check('extra slot part', parseSlotDropId('slot:2026-12-07:morning:extra') === null);

console.log('');
console.log(failures === 0 ? 'Drag & drop checks OK' : `${failures} drag & drop check(s) failed`);
if (failures > 0) process.exit(1);
