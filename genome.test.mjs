// RedactSeal as a cell of the estate genome: its judge (the kernel's own disclosure check), its lane and its health.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as K from './kernel.mjs';
import { judge, inLane, health } from './genome/cell.mjs';

const seed = JSON.parse(readFileSync(new URL('./seed.json', import.meta.url), 'utf8'));
const TEXT = 'Alice met Bob at 555-1234 after the hearing.';
const SPANS = [{ start: 0, end: 5 }, { start: 10, end: 13 }, { start: 17, end: 25 }];
const S = K.seal(TEXT, SPANS);
const reveal = (revealed, over = {}) => ({ redacted: S.redacted, positions: S.positions, revealed, seal: S.seal, ...over });

test('judge: the seed cases are the kernel test document, sealed — the true disclosure verifies, the forgery does not', async () => {
  assert.equal(seed.judge.cases.good.seal, 1841016646);
  assert.deepEqual(seed.judge.cases.good, reveal(['Alice', 'Bob', '555-1234']));
  assert.equal(await judge(seed.judge.cases.good), 'verified');
  assert.deepEqual(seed.judge.cases.bad, reveal(['Aline', 'Bob', '555-1234']));
  assert.equal(await judge(seed.judge.cases.bad), 'unverified');
});

test('judge: every way a disclosure can be unfaithful is unverified', async () => {
  assert.equal(await judge(reveal(['Al', 'Bob', '555-1234'])), 'unverified');                       // wrong length
  assert.equal(await judge(reveal(['Alice', 'Bob', '555-1234'], { seal: S.seal + 1 })), 'unverified'); // wrong seal
  assert.equal(await judge(reveal(['Alice', 'Bob', '555-1234'], { redacted: 'Alice met [[R1]] at [[R2]] after the hearing.' })), 'unverified'); // marker gone
  assert.equal(await judge(reveal(['Alice', 'Rob', '555-1234'])), 'unverified');                    // same lengths, wrong words
  assert.equal(await judge(reveal(['Bob', 'Alice', '555-1234'])), 'unverified');                    // swapped
});

test('judge: anything that is not a disclosure the kernel can read is refused', async () => {
  for (const bad of [null, undefined, 'x', 5, {}, [], { text: TEXT, spans: SPANS }, reveal(['Alice', 'Bob']),
    reveal(['Alice', 'Bob', 7]), reveal(['Alice', 'Bob', '555-1234'], { seal: '1841016646' }),
    reveal(['Alice', 'Bob', '555-1234'], { redacted: 7 }), reveal('Alice'), reveal(['Alice'], { positions: [null] })]) {
    assert.equal(await judge(bad), 'refused', String(JSON.stringify(bad)));
  }
});

test('lane: a document to seal or a disclosure to check is in lane; a request to recover a removal is not', async () => {
  assert.equal(await inLane(seed.boundary.inLane), true);
  assert.equal(await inLane(seed.boundary.outOfLane), false);
  assert.equal(await inLane({ text: TEXT, spans: SPANS }), true);
  assert.equal(await inLane(seed.judge.cases.good), true);
  assert.equal(await inLane(seed.judge.cases.bad), true);
  for (const bad of [null, undefined, 'x', 5, {}, [], () => {}, { text: TEXT }, { text: TEXT, spans: [{ start: 3, end: 2 }] },
    { text: 7, spans: [] }, reveal(['Alice', 'Bob']), { redacted: S.redacted, positions: S.positions, revealed: ['Alice', 'Bob', '555-1234'] }]) {
    assert.equal(await inLane(bad), false, String(JSON.stringify(bad)));
  }
});

test('health says what RedactSeal cannot measure from inside its repository', async () => {
  assert.deepEqual(await health(), { used: null, dependedOn: null, lastEarned: null });
});
