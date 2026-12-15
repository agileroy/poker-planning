import { test } from 'node:test';
import assert from 'node:assert/strict';
import { myRoomIds, rememberRoom, forgetRoom, MY_ROOMS_KEY } from '../site/js/my-rooms.js';
import { findRoomByName, onlyMine, buildRoomsView } from '../site/js/poker-core.js';

const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m }; };

test("l'appareil ne retient que ses salles, sans doublon, et peut en oublier une", () => {
  const s = memory();
  assert.deepEqual(myRoomIds(s), []);
  rememberRoom('a1', s); rememberRoom('b2', s); rememberRoom('a1', s);
  assert.deepEqual(myRoomIds(s), ['a1', 'b2']);
  forgetRoom('a1', s);
  assert.deepEqual(myRoomIds(s), ['b2']);
  s.setItem(MY_ROOMS_KEY, '{cassé');
  assert.deepEqual(myRoomIds(s), []);
  assert.deepEqual(myRoomIds(null), []);
});

const rooms = {
  r1: { name: 'Équipe Paiement', createdAt: 1 },
  r2: { name: 'CDP', createdAt: 2 },
  r3: { name: 'Ancienne', createdAt: 3, deletedAt: 10 },
};

test("l'accueil ne montre que les salles de l'appareil, corbeille comprise", () => {
  const v = onlyMine(buildRoomsView(rooms), ['r1', 'r3', 'inconnue']);
  assert.deepEqual(v.active.map((r) => r.id), ['r1']);
  assert.deepEqual(v.trash.map((r) => r.id), ['r3']);
});

test('retrouver une salle par son nom exact, casse et espaces ignorés', () => {
  assert.equal(findRoomByName(rooms, '  cdp ')?.id, 'r2');
  assert.equal(findRoomByName(rooms, 'équipe paiement')?.id, 'r1');
  assert.equal(findRoomByName(rooms, 'ancienne')?.deletedAt, 10);
  assert.equal(findRoomByName(rooms, 'Paiement'), null);
  assert.equal(findRoomByName(rooms, ''), null);
});
