// Accès en lecture : une salle ne se lit que par son identifiant (son lien), un nom réservé que
// par sa clé exacte, et seule l'administration peut lister les salles.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  findRoomNamed, remoteNameConflict, takenNameMessage, roomNameKey, ROOM_MESSAGES,
} from '../site/js/poker-core.js';

const rules = JSON.parse(readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8')).rules;

/** Instantané minimal, comme `root` dans les règles : child(), val(), exists(). */
function snapshot(value) {
  return {
    child(path) {
      let node = value;
      for (const segment of String(path).split('/').filter(Boolean)) node = node && typeof node === 'object' ? node[segment] ?? null : null;
      return snapshot(node ?? null);
    },
    val: () => value ?? null,
    exists: () => value !== null && value !== undefined,
  };
}

/**
 * Lecture permise ? Comme la base : la première règle `.read` vraie sur le chemin ou un de ses
 * parents l'accorde, et rien plus bas ne peut la retirer.
 */
function canRead(path, uid, db = {}) {
  const auth = uid ? { uid } : null;
  const root = snapshot(db);
  const vars = {};
  let node = rules;
  const segments = path.split('/').filter(Boolean);
  for (let i = 0; ; i++) {
    const rule = node['.read'];
    if (rule === true) return true;
    if (typeof rule === 'string') {
      const names = Object.keys(vars);
      // eslint-disable-next-line no-new-func
      if (new Function('auth', 'root', ...names, `return (${rule});`)(auth, root, ...names.map((n) => vars[n]))) return true;
    }
    if (i === segments.length) return false;
    const segment = segments[i];
    if (node[segment]) { node = node[segment]; continue; }
    const wildcard = Object.keys(node).find((k) => k.startsWith('$') && k !== '$other');
    if (!wildcard) return false;
    vars[wildcard] = segment;
    node = node[wildcard];
  }
}

const ADMIN = 'admin-uid';
const db = { admins: { [ADMIN]: true }, roomNames: { produit: 'abcd' }, rooms: { abcd: { name: 'Produit', createdAt: 1 } } };

test('personne ne liste les salles ni les noms réservés, sauf l\'administration', () => {
  for (const path of ['', 'rooms', 'roomNames', 'admins']) {
    assert.equal(canRead(path, 'visiteur', db), false, path || '/');
    assert.equal(canRead(path, null, db), false, `${path || '/'} sans connexion`);
  }
  assert.equal(canRead('rooms', ADMIN, db), true);
  assert.equal(canRead('', ADMIN, db), true);
});

test('une valeur autre que true dans admins ne donne pas l\'administration', () => {
  assert.equal(canRead('rooms', ADMIN, { admins: { [ADMIN]: 'oui' } }), false);
});

test('une salle se lit par son identifiant, un nom réservé par sa clé exacte', () => {
  assert.equal(canRead('rooms/abcd', 'visiteur', db), true);
  assert.equal(canRead('rooms/abcd/votes', 'visiteur', db), true);
  assert.equal(canRead('roomNames/produit', 'visiteur', db), true);
  assert.equal(canRead('rooms/abcd', null, db), false);
});

test('chacun ne lit que sa propre inscription comme administrateur, et personne ne l\'écrit', () => {
  assert.equal(canRead(`admins/${ADMIN}`, ADMIN, db), true);
  assert.equal(canRead(`admins/${ADMIN}`, 'visiteur', db), false);
  assert.equal(rules.admins['.write'], undefined);
  assert.equal(rules.admins.$uid['.write'], undefined);
});

const deps = (data) => ({
  lookupName: async (key) => data.roomNames?.[key] ?? null,
  getRoom: async (id) => data.rooms?.[id] ?? null,
});

test('findRoomNamed : par la réservation du nom, casse et accents ignorés', async () => {
  const data = { roomNames: { [roomNameKey('Été')]: 'abcd' }, rooms: { abcd: { name: 'Été', createdAt: 1, deletedAt: 9 } } };
  assert.equal((await findRoomNamed(' ete ', deps(data)))?.id, 'abcd');
  assert.equal((await findRoomNamed('ETE', deps(data)))?.deletedAt, 9);
  assert.equal(await findRoomNamed('Été', deps(data), 'abcd'), null, 'la salle elle-même ne compte pas');
  assert.equal(await findRoomNamed('Autre', deps(data)), null);
  assert.equal(await findRoomNamed('  ', deps(data)), null);
  assert.equal(await findRoomNamed('Été', deps({ roomNames: { ete: 'zzzz' }, rooms: {} })), null, 'réservation orpheline');
});

test('remoteNameConflict : la corbeille n\'est citée que pour une salle de cet appareil', async () => {
  const data = { roomNames: { archives: 'abcd', produit: 'efgh' }, rooms: { abcd: { name: 'Archives', createdAt: 1, deletedAt: 5 }, efgh: { name: 'Produit', createdAt: 1 } } };
  assert.equal(await remoteNameConflict('archives', deps(data), { mine: ['abcd'] }), ROOM_MESSAGES.takenInTrash('Archives'));
  assert.equal(await remoteNameConflict('archives', deps(data), { mine: [] }), ROOM_MESSAGES.takenElsewhere('Archives'));
  assert.equal(await remoteNameConflict('Produit', deps(data), { mine: ['efgh'] }), ROOM_MESSAGES.taken('Produit'));
  assert.equal(await remoteNameConflict('Produit', deps(data), { exceptId: 'efgh', mine: ['efgh'] }), null);
  assert.equal(await remoteNameConflict('Libre', deps(data)), null);
  assert.equal(takenNameMessage(null, { mine: true }), null);
  assert.match(ROOM_MESSAGES.takenElsewhere('X'), /Retrouver une salle/);
});
