import test from 'node:test';
import assert from 'node:assert/strict';
import { generateDraw, type DrawParticipant } from './generateDraw.ts';

function assertValidDraw(participants: DrawParticipant[]) {
  const assignments = generateDraw(participants);
  assert.equal(assignments.length, participants.length);

  const givers = new Set(assignments.map((a) => a.giverId));
  const receivers = new Set(assignments.map((a) => a.receiverId));
  assert.equal(givers.size, participants.length);
  assert.equal(receivers.size, participants.length);

  const byId = new Map(participants.map((p) => [p.id, p]));
  for (const a of assignments) {
    assert.notEqual(a.giverId, a.receiverId, 'Must not match self');
    const giver = byId.get(a.giverId)!;
    const receiver = byId.get(a.receiverId)!;
    assert.equal(a.receiverName, receiver.displayName);
    assert.ok(!giver.exclusions.includes(a.receiverId), 'Direct exclusion violated');
    assert.ok(!receiver.exclusions.includes(a.giverId), 'Mutual exclusion violated');
  }

  return assignments;
}

test('generates a valid draw for 3 participants with no exclusions', () => {
  assertValidDraw([
    { id: '1', displayName: 'Alice', exclusions: [] },
    { id: '2', displayName: 'Bob', exclusions: [] },
    { id: '3', displayName: 'Charlie', exclusions: [] },
  ]);
});

test('enforces mutual exclusions even when only one side lists it', () => {
  // 4 people: Alice excludes Bob, Charlie excludes Diana (symmetric pairs).
  // Valid matches must cross pairs (e.g. Alice->Charlie, Bob->Diana, etc.).
  for (let i = 0; i < 20; i += 1) {
    const assignments = assertValidDraw([
      { id: 'a', displayName: 'Alice', exclusions: ['b'] },
      { id: 'b', displayName: 'Bob', exclusions: [] },
      { id: 'c', displayName: 'Charlie', exclusions: ['d'] },
      { id: 'd', displayName: 'Diana', exclusions: [] },
    ]);

    const map = new Map(assignments.map((x) => [x.giverId, x.receiverId]));
    assert.notEqual(map.get('a'), 'b');
    assert.notEqual(map.get('b'), 'a');
    assert.notEqual(map.get('c'), 'd');
    assert.notEqual(map.get('d'), 'c');
  }
});

test('ignores unknown exclusion IDs (e.g., dropped-out members)', () => {
  assertValidDraw([
    { id: '1', displayName: 'Alice', exclusions: ['dropped-out'] },
    { id: '2', displayName: 'Bob', exclusions: [] },
    { id: '3', displayName: 'Charlie', exclusions: [] },
  ]);
});

test('throws when fewer than 3 participants remain', () => {
  assert.throws(
    () =>
      generateDraw([
        { id: '1', displayName: 'Alice', exclusions: [] },
        { id: '2', displayName: 'Bob', exclusions: [] },
      ]),
    /At least 3 active members/,
  );
});

test('throws when exclusions make a valid draw impossible', () => {
  // With 3 people, if Alice excludes Bob (mutual), Alice can only draw Charlie
  // AND Charlie can only draw Alice? Wait: Alice->Charlie, Charlie->Bob, Bob->Charlie?
  // With 3 people: A excludes B => A can't draw B, B can't draw A.
  // So A->C, B->C (collision!) -> impossible!
  assert.throws(
    () =>
      generateDraw([
        { id: 'a', displayName: 'Alice', exclusions: ['b'] },
        { id: 'b', displayName: 'Bob', exclusions: [] },
        { id: 'c', displayName: 'Charlie', exclusions: [] },
      ]),
    /No valid Secret Santa draw is possible/,
  );
});
