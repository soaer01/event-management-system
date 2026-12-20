/* Checks for the parts that are easy to get quietly wrong: calendar files,
 * the link format a plan travels in, and how votes are counted.
 * Run with: npm test
 */
import assert from 'node:assert/strict';

const { buildICS, escapeText, fold, toICSDate } = await import('../src/lib/ics.js');
const { encodePlan, decodePlan, encodeVotes, decodeVotes } = await import('../src/lib/planCodec.js');
const { tally, pending } = await import('../src/lib/tally.js');

let passed = 0, failed = 0;
const test = (name, fn) => {
  try { fn(); passed++; console.log('  ok  ', name); }
  catch (e) { failed++; console.log('  FAIL', name, '\n       ', e.message); }
};

const event = (over = {}) => ({
  id: 'ev1', name: 'Midweek Jazz', startsAt: '2027-01-14T19:30:00Z',
  venue: 'Alhamra', city: 'Lahore', country: 'Pakistan',
  url: 'https://example.com/t', priceText: 'PKR 1500', ...over,
});

/* ---------- calendar ---------- */

test('a timestamp is written in the UTC form the standard requires', () => {
  assert.equal(toICSDate('2027-01-14T19:30:00Z'), '20270114T193000Z');
});

test('a bad date is rejected rather than written as Invalid Date', () => {
  assert.throws(() => toICSDate('not a date'), /not a usable date/);
});

test('commas and semicolons in a title are escaped', () => {
  assert.equal(escapeText('Jazz, blues; and more'), 'Jazz\\, blues\; and more');
});

test('a newline becomes the literal escape, not a real line break', () => {
  assert.equal(escapeText('one\ntwo'), 'one\\ntwo');
  assert.ok(!escapeText('one\ntwo').includes('\n'));
});

test('long lines are folded to 75 characters with a leading space', () => {
  const folded = fold('X'.repeat(200));
  const lines = folded.split('\r\n');
  assert.ok(lines.every((l) => l.length <= 75), 'no line may exceed 75 characters');
  assert.ok(lines.slice(1).every((l) => l.startsWith(' ')), 'continuations must start with a space');
  assert.equal(lines.join('').replace(/ /g, '').length, 200, 'folding must not lose characters');
});

test('a calendar file has the required structure', () => {
  const ics = buildICS(event());
  for (const line of ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', 'END:VEVENT', 'END:VCALENDAR']) {
    assert.ok(ics.includes(line), `missing ${line}`);
  }
  assert.ok(ics.endsWith('\r\n'), 'the file must end with a CRLF');
  assert.ok(!/\n(?!\r)|(?<!\r)\n/.test(ics.replace(/\r\n/g, '')), 'every break must be CRLF');
});

test('the venue, city and country all reach the location', () => {
  assert.match(buildICS(event()), /LOCATION:Alhamra\\, Lahore\\, Pakistan/);
});

test('an event with no end time gets a three hour one', () => {
  const ics = buildICS(event());
  assert.ok(ics.includes('DTSTART:20270114T193000Z'));
  assert.ok(ics.includes('DTEND:20270114T223000Z'));
});

test('a reminder is set two hours before', () => {
  assert.ok(buildICS(event()).includes('TRIGGER:-PT2H'));
});

test('an event with no start time cannot be exported', () => {
  assert.throws(() => buildICS(event({ startsAt: null })), /needs a start time/);
});

/* ---------- sharing links ---------- */

const plan = { title: 'Friday night', budgetPerPerson: 2000, events: [event(), event({ id: 'ev2', name: 'Comedy' })] };

test('a plan survives the round trip through a link', () => {
  const back = decodePlan(encodePlan(plan));
  assert.equal(back.title, 'Friday night');
  assert.equal(back.budgetPerPerson, 2000);
  assert.equal(back.events.length, 2);
  assert.equal(back.events[0].name, 'Midweek Jazz');
  assert.equal(back.events[0].venue, 'Alhamra');
});

test('the link is safe to paste into a chat message', () => {
  assert.match(encodePlan(plan), /^[A-Za-z0-9_-]+$/, 'only base64url characters');
});

test('an empty plan is refused rather than shared as nothing', () => {
  assert.throws(() => encodePlan({ events: [] }), /at least one event/);
});

test('a damaged link gives a message a person can act on', () => {
  assert.throws(() => decodePlan('not-a-real-token'), /damaged/);
});

test('a link from another version is rejected, not half read', () => {
  const token = Buffer.from(JSON.stringify({ v: 99, t: 'x', e: [] })).toString('base64url');
  assert.throws(() => decodePlan(token), /different version/);
});

test('a very long shortlist is capped so the link still works', () => {
  const many = { ...plan, events: Array.from({ length: 30 }, (_, i) => event({ id: `e${i}` })) };
  assert.equal(decodePlan(encodePlan(many)).events.length, 12);
});

test('votes round trip separately from the plan', () => {
  const back = decodeVotes(encodeVotes('Sana', { ev1: 'yes', ev2: 'no' }));
  assert.equal(back.name, 'Sana');
  assert.deepEqual(back.votes, { ev1: 'yes', ev2: 'no' });
});

test('a damaged vote link returns nothing instead of throwing', () => {
  assert.equal(decodeVotes('@@@'), null);
});

/* ---------- counting ---------- */

const events = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }];

test('yes counts double a maybe', () => {
  const { rows } = tally(events, { Ali: { a: 'yes', b: 'maybe' } });
  const a = rows.find((r) => r.event.id === 'a');
  const b = rows.find((r) => r.event.id === 'b');
  assert.equal(a.score, 2);
  assert.equal(b.score, 1);
});

test('the option everyone can live with beats the one that splits the group', () => {
  const { winner } = tally(events, {
    Ali:  { a: 'yes',   b: 'yes' },
    Sana: { a: 'maybe', b: 'no' },
    Omar: { a: 'maybe', b: 'no' },
  });
  assert.equal(winner.event.id, 'a', 'two maybes and a yes should beat one yes and two objections');
});

test('a tie is broken towards fewer objections', () => {
  const { winner, rows } = tally(events, {
    Ali:  { a: 'yes', b: 'yes' },
    Sana: { a: 'no',  b: 'maybe' },
    Omar: { a: 'maybe', b: 'no' },
  });
  assert.equal(rows[0].score, rows[1].score, 'this case should be level on score');
  assert.equal(winner.no, Math.min(rows[0].no, rows[1].no));
});

test('a level result is reported as contested', () => {
  const { contested } = tally(events.slice(0, 2), { Ali: { a: 'yes', b: 'yes' } });
  assert.equal(contested, true);
});

test('support is measured against the people who actually voted', () => {
  const { rows } = tally(events, { Ali: { a: 'yes' }, Sana: {} });
  const a = rows.find((r) => r.event.id === 'a');
  assert.equal(a.voted, 1);
  assert.equal(a.support, 1, 'one yes out of one vote is full support');
  assert.equal(a.missing, 1, 'and the other person is still outstanding');
});

test('nobody voting yet gives no winner', () => {
  assert.equal(tally(events, {}).winner, null);
});

test('the people still to vote are named', () => {
  assert.deepEqual(pending(events, { Ali: { a: 'yes', b: 'no', c: 'maybe' }, Sana: { a: 'yes' } }), ['Sana']);
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
