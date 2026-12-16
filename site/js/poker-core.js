// Logique métier pure du poker planning : aucune dépendance au DOM ni à Firebase.
// Importée telle quelle par l'interface (navigateur) et par les tests (Node.js).

const QUESTION_CARD = Object.freeze({ value: '?', label: '?' });
const SCISSORS_CARD = Object.freeze({ value: 'scissors', label: '✂', alt: 'Ciseaux : story à découper' });

/**
 * Jeux de cartes, choisis pour toute la salle (`settings/deck`). `scale` : cartes ordonnées, du plus
 * petit au plus grand, qui comptent pour la médiane, les écarts et le consensus. Les valeurs des
 * deux jeux sont distinctes : un vote suffit à savoir de quel jeu il vient.
 */
export const DECKS = Object.freeze({
  points: Object.freeze({
    id: 'points',
    label: 'Story points',
    shortLabel: 'Points',
    scale: Object.freeze(['0', '1', '2', '3', '5', '8']),
  }),
  tshirt: Object.freeze({
    id: 'tshirt',
    label: 'Tailles de t-shirt',
    shortLabel: 'T-shirt',
    scale: Object.freeze(['XS', 'S', 'M', 'L', 'XL']),
  }),
});
export const DEFAULT_DECK = 'points';
export const DECK_IDS = Object.freeze(Object.keys(DECKS));

function deckCards(deck) {
  return Object.freeze([QUESTION_CARD, ...deck.scale.map((value) => Object.freeze({ value, label: value })), SCISSORS_CARD]);
}
const CARDS_BY_DECK = Object.freeze(Object.fromEntries(DECK_IDS.map((id) => [id, deckCards(DECKS[id])])));

/** Identifiant de jeu valide (jeu par défaut sinon). */
export function deckId(raw) {
  return DECK_IDS.includes(raw) ? raw : DEFAULT_DECK;
}

/** Cartes d'un jeu, dans l'ordre d'affichage. `value` est la valeur stockée en base. */
export function cardsOf(id) {
  return CARDS_BY_DECK[deckId(id)];
}

/** Jeu de cartes par défaut (story points). */
export const CARDS = cardsOf(DEFAULT_DECK);

/** Toutes les valeurs de carte acceptées, tous jeux confondus (même liste dans database.rules.json). */
export const CARD_VALUES = Object.freeze([...new Set(DECK_IDS.flatMap((id) => cardsOf(id).map((card) => card.value)))]);
const ALL_CARDS = Object.freeze(CARD_VALUES.map((value) => DECK_IDS.map((id) => cardsOf(id).find((c) => c.value === value)).find(Boolean)));
export const SCISSORS = 'scissors';
export const PSEUDO_MAX_LENGTH = 20;
/** Délai au-delà duquel un participant sans action est inactif (même valeur dans database.rules.json). */
export const INACTIVITY_MS = 20 * 60 * 1000;
/** Fréquence maximale d'enregistrement de l'activité due aux seules interactions avec la page. */
export const HEARTBEAT_MS = 5 * 60 * 1000;
/** Fréquence de la vérification des inactifs par chaque navigateur. */
export const SWEEP_MS = 60 * 1000;

export const MESSAGES = Object.freeze({
  pseudoLength: `Choisissez un pseudo de 1 à ${PSEUDO_MAX_LENGTH} caractères`,
  pseudoTaken: 'Ce pseudo est déjà utilisé, choisissez-en un autre',
  kicked: 'Vous avez été retiré de la salle pour inactivité',
  removed: 'Un participant vous a retiré de la salle',
});

export function isValidCard(value) {
  return CARD_VALUES.includes(value);
}

/** Carte chiffrée du jeu « story points ». */
export function isNumericCard(value) {
  return DECKS.points.scale.includes(value);
}

/** Échelle ordonnée qui contient cette carte, ou null (« ? », ciseaux, valeur inconnue). */
export function scaleOf(value) {
  return DECK_IDS.map((id) => DECKS[id].scale).find((scale) => scale.includes(value)) ?? null;
}

/** Carte qui a un rang sur une échelle (chiffre ou taille) : compte pour la médiane et les écarts. */
export function isRankedCard(value) {
  return scaleOf(value) !== null;
}

export function cardByValue(value) {
  return ALL_CARDS.find((card) => card.value === value) ?? null;
}

// ---------------------------------------------------------------- Pseudo

/** Pseudo tel qu'il sera affiché : espaces de début et de fin retirés. */
export function normalizePseudo(raw) {
  return String(raw ?? '').trim();
}

/** Vérifie un pseudo saisi. Renvoie { ok, pseudo } ou { ok: false, error }. */
export function validatePseudo(raw) {
  const pseudo = normalizePseudo(raw);
  // Longueur en caractères visibles (un emoji compte pour un).
  const length = [...pseudo].length;
  if (length < 1 || length > PSEUDO_MAX_LENGTH) {
    return { ok: false, error: MESSAGES.pseudoLength };
  }
  return { ok: true, pseudo };
}

/**
 * Clé de réservation du pseudo : insensible à la casse et aux espaces de bord.
 * Les caractères interdits dans une clé Firebase (. # $ [ ] /), le « % » et
 * les caractères de contrôle sont encodés en %XX pour éviter toute collision.
 */
export function pseudoKey(raw) {
  return normalizePseudo(raw)
    .toLocaleLowerCase('fr-FR')
    .replace(/[.#$[\]/%\u0000-\u001f\u007f]/g, (char) =>
      '%' + char.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0'));
}

// ---------------------------------------------------------------- Salles
// Mêmes règles de nommage que les équipes de la roue de la chance. Les écritures sont
// des mises à jour multi-chemins relatives à la racine de la base.

export const ROOM_NAME_MAX_LENGTH = 50;

/** Valeur que Firebase remplace par l'heure du serveur (équivalent de serverTimestamp()). */
export const SERVER_TIME = Object.freeze({ '.sv': 'timestamp' });

export const ROOM_MESSAGES = Object.freeze({
  nameRequired: 'Le nom de la salle est obligatoire.',
  tooLong: `${ROOM_NAME_MAX_LENGTH} caractères au maximum.`,
  taken: (name) => `Une salle « ${name} » existe déjà.`,
  takenInTrash: (name) => `Une salle « ${name} » existe déjà dans la corbeille.`,
  takenElsewhere: (name) => `Une salle « ${name} » existe déjà. Si c'est la vôtre, retrouvez-la avec « Retrouver une salle » ; sinon, choisissez un autre nom.`,
});

/** Supprime les espaces en début et fin, et réduit les espaces multiples à un seul. */
export function normalizeRoomName(raw) {
  return typeof raw === 'string' ? raw.trim().replace(/\s+/g, ' ') : '';
}

/**
 * Clé d'unicité d'un nom de salle, utilisable comme clé Firebase : insensible à la
 * casse, aux accents et aux espaces en trop (« Été » et « ete » ont la même clé).
 */
export function roomNameKey(raw) {
  return normalizeRoomName(raw)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase('fr-FR')
    .replace(/[.#$[\]/%\u0000-\u001f\u007f]/g, (char) =>
      '%' + char.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0'));
}

/** Vérifie un nom de salle saisi. Renvoie { ok, name } ou { ok: false, error }. */
export function validateRoomName(raw) {
  const name = normalizeRoomName(raw);
  if (!name) return { ok: false, error: ROOM_MESSAGES.nameRequired };
  if (name.length > ROOM_NAME_MAX_LENGTH) return { ok: false, error: ROOM_MESSAGES.tooLong };
  return { ok: true, name };
}

const CODE_ALPHABET = 'abcdefghijklmnopqrstuvwxyz';
export const ROOM_CODE_LENGTH = 4;
/** Identifiant de salle : code de 4 lettres, ou 12 caractères [a-z0-9] pour les salles créées avant. */
export const ROOM_ID_PATTERN = /^(?:[a-z]{4}|[a-z0-9]{12})$/;

/**
 * Code d'une nouvelle salle : 4 lettres minuscules, absent de `taken` (identifiants
 * existants, corbeille comprise). La base refuse de toute façon une salle qui existe déjà.
 */
export function newRoomId(taken = [], random = cryptoRandom) {
  const used = new Set(taken);
  for (let attempt = 0; attempt < 1000; attempt++) {
    let id = '';
    for (let i = 0; i < ROOM_CODE_LENGTH; i++) id += CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)];
    if (!used.has(id)) return id;
  }
  throw new Error('Aucun code de salle disponible.');
}

/** Ancre de l'adresse d'une salle : `#abcd`, ou `#/room/<id>` pour les identifiants de 12 caractères. */
export function roomHash(roomId) {
  return roomId.length === ROOM_CODE_LENGTH ? `#${roomId}` : `#/room/${roomId}`;
}

/**
 * Lit l'ancre de l'adresse : { name: 'rooms' | 'trash' | 'room' | 'missing', roomId?, canonical? }.
 * `#abcd`, `#/abcd` et `#/room/abcd` (majuscules permises) désignent la même salle ;
 * `canonical` est l'ancre à afficher.
 */
export function parseHash(hash) {
  const raw = String(hash ?? '').replace(/^#/, '');
  if (raw === '' || raw === '/') return { name: 'rooms' };
  if (raw === '/trash') return { name: 'trash' };
  const match = raw.match(/^\/?(?:room\/)?([^/]+)$/i);
  if (!match) return { name: 'rooms' };
  const roomId = match[1].toLowerCase();
  // Code mal tapé (« #abcde ») : salle introuvable plutôt que la liste, pour le signaler.
  if (!ROOM_ID_PATTERN.test(roomId)) return { name: /^[a-z0-9]+$/.test(roomId) ? 'missing' : 'rooms' };
  return { name: 'room', roomId, canonical: roomHash(roomId) };
}

function cryptoRandom() {
  const buffer = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buffer);
  return buffer[0] / 2 ** 32;
}

const nameCollator = new Intl.Collator('fr', { sensitivity: 'base', numeric: true });

function toRoom(id, raw) {
  return {
    id,
    name: String(raw?.name ?? ''),
    createdAt: typeof raw?.createdAt === 'number' ? raw.createdAt : 0,
    deletedAt: typeof raw?.deletedAt === 'number' ? raw.deletedAt : null,
    presentCount: Object.values(raw?.participants ?? {})
      .filter((p) => isPresent(p) && typeof p.pseudo === 'string').length,
  };
}

/** Une salle d'après son contenu brut, ou null si elle n'existe pas (ou plus). */
export function roomInfo(id, raw) {
  return raw && typeof raw.name === 'string' ? toRoom(id, raw) : null;
}

/** Salles actives (par nom) et salles de la corbeille (plus récentes d'abord), d'après /rooms. */
export function buildRoomsView(rooms) {
  const all = Object.entries(rooms ?? {})
    .filter(([, raw]) => typeof raw?.name === 'string')
    .map(([id, raw]) => toRoom(id, raw));
  return {
    active: all.filter((r) => r.deletedAt === null)
      .sort((a, b) => nameCollator.compare(a.name, b.name) || a.createdAt - b.createdAt || a.id.localeCompare(b.id)),
    trash: all.filter((r) => r.deletedAt !== null).sort((a, b) => b.deletedAt - a.deletedAt),
  };
}

/** Message d'erreur si le nom est déjà pris par une autre salle (corbeille comprise), sinon null. */
export function roomNameConflict(rooms, name, exceptId = null) {
  const key = roomNameKey(name);
  const { active, trash } = buildRoomsView(rooms);
  const taken = [...active, ...trash].find((r) => r.id !== exceptId && roomNameKey(r.name) === key);
  if (!taken) return null;
  return taken.deletedAt === null ? ROOM_MESSAGES.taken(taken.name) : ROOM_MESSAGES.takenInTrash(taken.name);
}

/** Salle (active ou à la corbeille) dont le nom correspond exactement, casse et espaces ignorés ; sinon null. */
export function findRoomByName(rooms, name) {
  const key = roomNameKey(name);
  if (!key) return null;
  const { active, trash } = buildRoomsView(rooms);
  return [...active, ...trash].find((r) => roomNameKey(r.name) === key) ?? null;
}

/**
 * Message quand un nom est déjà réservé par la salle `taken` (null : nom libre). Une salle
 * connue de cet appareil est signalée active ou à la corbeille ; une autre, invisible ici,
 * renvoie vers « Retrouver une salle ».
 */
export function takenNameMessage(taken, { mine }) {
  if (!taken) return null;
  if (!mine) return ROOM_MESSAGES.takenElsewhere(taken.name);
  return taken.deletedAt === null ? ROOM_MESSAGES.taken(taken.name) : ROOM_MESSAGES.takenInTrash(taken.name);
}

/**
 * Salle qui réserve ce nom dans la base (null si le nom est libre), lue par la réservation
 * `roomNames/<clé>` : la base ne laisse pas lister les salles. `lookupName(clé)` renvoie
 * l'identifiant réservé ou null, `getRoom(id)` le contenu brut de la salle ou null.
 */
export async function findRoomNamed(name, { lookupName, getRoom }, exceptId = null) {
  const key = roomNameKey(name);
  if (!key) return null;
  const id = await lookupName(key);
  if (!id || id === exceptId) return null;
  return roomInfo(id, await getRoom(id));
}

/** Message si le nom est pris par une autre salle de la base (corbeille comprise), sinon null. */
export async function remoteNameConflict(name, deps, { exceptId = null, mine = [] } = {}) {
  const taken = await findRoomNamed(name, deps, exceptId);
  return takenNameMessage(taken, { mine: Boolean(taken) && mine.includes(taken.id) });
}

/** Ne garder, d'une vue des salles, que celles connues de cet appareil. */
export function onlyMine(view, ids) {
  const mine = new Set(ids);
  return { active: view.active.filter((r) => mine.has(r.id)), trash: view.trash.filter((r) => mine.has(r.id)) };
}

/** « Personne », « 1 présent », « 3 présents ». */
export function presentLabel(count) {
  if (!count) return 'Personne';
  return `${count} ${count > 1 ? 'présents' : 'présent'}`;
}

export function createRoomUpdate(roomId, name) {
  return {
    [`rooms/${roomId}`]: { name, createdAt: SERVER_TIME },
    [`roomNames/${roomNameKey(name)}`]: roomId,
  };
}

export function renameRoomUpdate(room, name) {
  const update = {
    [`rooms/${room.id}/name`]: name,
    [`roomNames/${roomNameKey(name)}`]: room.id,
  };
  if (roomNameKey(room.name) !== roomNameKey(name)) update[`roomNames/${roomNameKey(room.name)}`] = null;
  return update;
}

/** Corbeille : la salle se ferme et se vide (présents, pseudos, votes, tour) ; nom, adresse et réglages restent. */
export function trashRoomUpdate(roomId) {
  const base = `rooms/${roomId}`;
  return {
    [`${base}/deletedAt`]: SERVER_TIME,
    [`${base}/state`]: null,
    [`${base}/votes`]: null,
    [`${base}/participants`]: null,
    [`${base}/pseudos`]: null,
    [`${base}/story`]: null,
  };
}

export const restoreRoomUpdate = (roomId) => ({ [`rooms/${roomId}/deletedAt`]: null });

/** Suppression définitive : la salle et la réservation de son nom. */
export function purgeRoomUpdate(room) {
  return {
    [`rooms/${room.id}`]: null,
    [`roomNames/${roomNameKey(room.name)}`]: null,
  };
}

// ---------------------------------------------------------------- Ticket estimé

export const STORY_URL_MAX_LENGTH = 500;
export const STORY_MESSAGES = Object.freeze({
  invalid: 'Collez l\'adresse du ticket, par exemple https://jira.exemple.fr/browse/PROJ-123',
  tooLong: `${STORY_URL_MAX_LENGTH} caractères au maximum.`,
});

/** Adresse http(s) acceptable pour un lien cliquable, ou null. Rien d'autre (javascript:, data:…). */
function safeHttpUrl(raw) {
  if (typeof raw !== 'string' || raw.length > STORY_URL_MAX_LENGTH || /\s/.test(raw)) return null;
  try {
    const url = new URL(raw);
    return (url.protocol === 'https:' || url.protocol === 'http:') && url.hostname ? url.href : null;
  } catch {
    return null;
  }
}

/**
 * Vérifie le lien du ticket saisi. Vide : { ok, url: null } (retire le lien). Sans « https:// »
 * (« jira.exemple.fr/browse/X »), il est ajouté. Renvoie { ok, url } ou { ok: false, error }.
 */
export function validateStoryUrl(raw) {
  const text = String(raw ?? '').trim();
  if (!text) return { ok: true, url: null };
  if (text.length > STORY_URL_MAX_LENGTH) return { ok: false, error: STORY_MESSAGES.tooLong };
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`;
  const url = safeHttpUrl(withScheme);
  if (!url || !/\./.test(new URL(url).hostname)) return { ok: false, error: STORY_MESSAGES.invalid };
  if (url.length > STORY_URL_MAX_LENGTH) return { ok: false, error: STORY_MESSAGES.tooLong };
  return { ok: true, url };
}

/**
 * Texte court du lien : la clé du ticket si l'adresse en contient une (« PROJ-123 »),
 * sinon le domaine et le chemin, tronqués.
 */
export function storyLabel(url) {
  const parsed = new URL(url);
  const key = decodeURIComponent(parsed.pathname + parsed.search).match(/\b[A-Z][A-Z0-9_]+-\d+\b/);
  if (key) return key[0];
  const text = (parsed.hostname.replace(/^www\./, '') + parsed.pathname).replace(/\/$/, '');
  return text.length > 48 ? `${text.slice(0, 47)}…` : text;
}

// ---------------------------------------------------------------- Tours

/** Écritures groupées du « Nouveau vote » : efface tous les votes et passe au tour suivant. */
export function newRoundUpdate(currentRound) {
  return {
    votes: null,
    state: { round: (Number.isInteger(currentRound) ? currentRound : 0) + 1, revealed: false },
  };
}

/**
 * Changement de jeu de cartes pour toute la salle (écriture relative à la salle) : les votes
 * de l'ancien jeu n'ont plus de sens, le tour recommence donc, comme « Nouveau vote ».
 */
export function changeDeckUpdate(currentRound, deck) {
  return { ...newRoundUpdate(currentRound), 'settings/deck': deckId(deck) };
}

// ---------------------------------------------------------------- Vue de la salle

function isPresent(participant) {
  const connections = participant?.connections;
  return Boolean(connections) && typeof connections === 'object' && Object.keys(connections).length > 0;
}

/**
 * Construit ce que l'interface affiche à partir de l'état brut de la base.
 * La valeur du vote d'un autre participant n'est exposée qu'après la révélation.
 *
 * @param {{state?: object, participants?: object, votes?: object}} raw contenu de /rooms/<id>
 * @param {string} myUid identifiant du participant courant
 * @param {number} [now] heure actuelle selon le serveur (ms), pour l'inactivité
 */
export function buildRoomView(raw, myUid, now = Date.now()) {
  const state = raw?.state ?? {};
  const round = Number.isInteger(state.round) ? state.round : 0;
  const revealed = state.revealed === true;
  const votes = raw?.votes ?? {};
  const deck = deckId(raw?.settings?.deck);
  const deckValues = cardsOf(deck).map((card) => card.value);

  const voteOf = (uid) => {
    const vote = votes[uid];
    return vote && vote.round === round && deckValues.includes(vote.value) ? vote.value : null;
  };

  // Un participant reste dans la salle tant qu'il ne l'a pas quittée ni n'en a été retiré,
  // même sans connexion ouverte (téléphone en veille, ordinateur verrouillé) : il est alors « absent ».
  const participants = Object.entries(raw?.participants ?? {})
    .filter(([, participant]) => typeof participant?.pseudo === 'string')
    .map(([uid, participant]) => {
      const isMe = uid === myUid;
      const observer = participant.observer === true;
      const value = observer ? null : voteOf(uid);   // le vote d'un observateur n'est jamais compté
      return {
        uid,
        pseudo: participant.pseudo,
        observer,
        isMe,
        away: !isMe && !isPresent(participant),
        hasVoted: value !== null,
        vote: revealed || isMe ? value : null,
        inactive: !isMe && isInactive(participant, now),
      };
    })
    .sort((a, b) => a.pseudo.localeCompare(b.pseudo, 'fr', { sensitivity: 'base' }) || a.uid.localeCompare(b.uid));

  const voters = participants.filter((p) => p.hasVoted);
  const me = participants.find((p) => p.isMe) ?? null;
  const expected = expectedVoters(participants);

  let results = null;
  if (revealed) {
    results = {
      ...computeResults(voters.map((p) => p.vote)),
      extremes: computeExtremes(voters),
      gap: null,
      questionPseudos: voters.filter((p) => p.vote === '?').map((p) => p.pseudo)
        .sort((a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base' })),
    };
    results.gap = computeGap(results.extremes);
    for (const p of participants) {
      p.extreme = !results.extremes || p.vote === null ? null
        : p.vote === results.extremes.low.value ? 'low'
          : p.vote === results.extremes.high.value ? 'high' : null;
    }
  }

  return {
    round,
    revealed,
    autoReveal: raw?.settings?.autoReveal === true,
    story: safeHttpUrl(raw?.story),
    deck,
    participants,
    voters: participants.filter((p) => !p.observer),
    observers: participants.filter((p) => p.observer),
    me,
    myVote: me ? me.vote : voteOf(myUid),
    voteCount: voters.length,
    voterCount: expected.length,
    observerCount: participants.filter((p) => p.observer).length,
    inactive: participants.filter((p) => p.inactive),
    canVote: !revealed && !(me?.observer),
    canReveal: !revealed && voters.length > 0,
    results,
  };
}

/**
 * Votants attendus : les votants connectés, et les absents (en veille) qui ont déjà voté.
 * Un absent sans vote n'empêche ni la révélation automatique, ni n'apparaît dans « En attente de ».
 */
export function expectedVoters(participants) {
  return participants.filter((p) => !p.observer && (!p.away || p.hasVoted));
}

/**
 * Fiches à nettoyer par n'importe quel navigateur présent : fiches sans pseudo (connexion restée
 * ouverte après un retrait) sans activité depuis plus de INACTIVITY_MS. Jamais la sienne.
 */
export function strayParticipants(raw, myUid, now = Date.now()) {
  return Object.entries(raw?.participants ?? {})
    .filter(([uid, p]) => uid !== myUid && typeof p?.pseudo !== 'string' && isInactive(p, now))
    .map(([uid]) => uid);
}

/**
 * Titulaire du pseudo qui peut être remplacé par un nouvel arrivant : sa fiche existe mais n'a plus
 * de connexion (même personne sur un autre appareil, ou téléphone en veille). Renvoie son uid, sinon null.
 */
export function awayHolder(raw, key, myUid) {
  const owner = raw?.pseudos?.[key];
  if (typeof owner !== 'string' || owner === myUid) return null;
  const participant = raw?.participants?.[owner];
  return participant && !isPresent(participant) ? owner : null;
}

/** Écritures (relatives à la salle) qui retirent un participant et libèrent son pseudo. */
export function removeParticipantUpdate(raw, uid) {
  const update = { [`participants/${uid}`]: null };
  for (const [key, owner] of Object.entries(raw?.pseudos ?? {})) {
    if (owner === uid) update[`pseudos/${key}`] = null;
  }
  return update;
}

const listFormatter = new Intl.ListFormat('fr', { style: 'long', type: 'conjunction' });

/** Message qui nomme les participants ayant joué « ? » : { title, text }, ou null s'il n'y en a pas. */
export function questionMessage(pseudos) {
  if (!pseudos.length) return null;
  return pseudos.length === 1
    ? { title: `${pseudos[0]} a joué « ? »`, text: 'Prenez le temps de clarifier la story avec elle ou lui.' }
    : { title: `${listFormatter.format(pseudos)} ont joué « ? »`, text: 'Prenez le temps de clarifier la story avec eux.' };
}

/** Nombre minimal de votants et part de votes à partir desquels les retardataires sont nommés. */
export const WAITING_MIN_VOTERS = 4;
export const WAITING_MIN_RATIO = 0.75;

/** Pseudos des votants présents encore sans vote, quand il est utile de les nommer ; sinon liste vide. */
export function waitingFor(view) {
  if (view.revealed) return [];
  const voters = expectedVoters(view.participants);
  const missing = voters.filter((p) => !p.hasVoted);
  const ratio = voters.length ? (voters.length - missing.length) / voters.length : 0;
  if (voters.length < WAITING_MIN_VOTERS || ratio < WAITING_MIN_RATIO || missing.length === 0) return [];
  return missing.map((p) => p.pseudo).sort((a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base' }));
}

/** « En attente de Paul », « En attente de Léa et Paul ». */
export function waitingMessage(pseudos) {
  return `En attente de ${listFormatter.format(pseudos)}`;
}

/** Révélation automatique possible : cartes cachées et chaque votant présent (hors observateurs) a voté. */
export function allVotersVoted(view) {
  const voters = expectedVoters(view.participants);
  return !view.revealed && voters.length > 0 && voters.every((p) => p.hasVoted);
}

/** Durée du décompte avant la révélation automatique, en secondes. */
export const AUTO_REVEAL_SECONDS = 3;

/** Libellé du compteur : « 2 / 3 votes », suivi de « · 1 observateur » s'il y en a. */
export function voteCountLabel({ voteCount, voterCount, observerCount }) {
  let label = `${voteCount} / ${voterCount} ${voteCount > 1 ? 'votes' : 'vote'}`;
  if (observerCount > 0) label += ` · ${observerCount} ${observerCount > 1 ? 'observateurs' : 'observateur'}`;
  return label;
}

// ---------------------------------------------------------------- Inactivité

/** Inactif : aucune action depuis plus de INACTIVITY_MS (ou heure inconnue). */
export function isInactive(participant, now) {
  const last = participant?.lastActive;
  return typeof last !== 'number' || now - last > INACTIVITY_MS;
}

// ---------------------------------------------------------------- Résultats

/** Échelle des cartes chiffrées, pour compter les crans d'écart. */
export const NUMERIC_SCALE = DECKS.points.scale;
/** Écart à partir duquel les deux camps sont invités à s'expliquer. */
export const GAP_MIN_STEPS = 2;

/** Nombre de crans entre deux cartes de la même échelle (0, 1, 2, 3, 5, 8 ou XS, S, M, L, XL). */
export function stepsBetween(a, b) {
  const scale = scaleOf(a) ?? NUMERIC_SCALE;
  return Math.abs(scale.indexOf(b) - scale.indexOf(a));
}

/** Rang d'une carte sur son échelle (0 pour la plus petite). */
function rankOf(value) {
  return scaleOf(value)?.indexOf(value) ?? -1;
}

/** Écart important entre le vote le plus bas et le plus haut, ou null. */
export function computeGap(extremes) {
  if (!extremes) return null;
  const steps = stepsBetween(extremes.low.value, extremes.high.value);
  return steps >= GAP_MIN_STEPS ? { steps, low: extremes.low, high: extremes.high } : null;
}

/** Textes de l'encadré d'écart : titre, puis une question par camp. */
export function gapMessage({ low, high }) {
  const names = (side) => listFormatter.format(side.pseudos);
  const pronoun = (side) => (side.pseudos.length > 1 ? 'vous' : 'te');
  return {
    title: `${names(low)} (${low.value}) et ${names(high)} (${high.value}) ne voient pas la story de la même façon`,
    simpler: `${names(low)}, qu'est-ce qui ${pronoun(low)} paraît plus simple ?`,
    harder: `${names(high)}, qu'est-ce qui ${pronoun(high)} paraît plus compliqué ?`,
  };
}

/**
 * Votes chiffrés extrêmes, avec les pseudos de ceux qui les ont joués.
 * `null` s'il y a moins de deux valeurs chiffrées différentes.
 * @param {{pseudo: string, vote: string|null}[]} voters
 */
export function computeExtremes(voters) {
  const numeric = voters.filter((v) => isRankedCard(v.vote));
  const values = [...new Set(numeric.map((v) => v.vote))].sort((a, b) => rankOf(a) - rankOf(b));
  if (values.length < 2) return null;
  const pick = (value) => ({
    value,
    pseudos: numeric.filter((v) => v.vote === value).map((v) => v.pseudo)
      .sort((a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base' })),
  });
  return { low: pick(values[0]), high: pick(values.at(-1)) };
}


/**
 * Médiane des cartes chiffrées : `{ low, high }`, deux valeurs égales sauf quand le nombre
 * de votes est pair et que les deux votes du milieu diffèrent ; null sans carte chiffrée.
 * @param {number[]} numbers
 */
export function computeMedian(numbers) {
  if (!numbers.length) return null;
  const sorted = [...numbers].sort((a, b) => a - b);
  const n = sorted.length;
  return n % 2 ? { low: sorted[(n - 1) / 2], high: sorted[(n - 1) / 2] } : { low: sorted[n / 2 - 1], high: sorted[n / 2] };
}

/** Médiane affichée : la carte (« 3 »), les deux cartes du milieu (« 2 – 3 »), ou « – ». */
export function formatMedian(median) {
  if (!median) return '–';
  return median.low === median.high ? String(median.low) : `${median.low} – ${median.high}`;
}

/**
 * Histogramme des votes : une colonne par cran de l'échelle, du plus petit au plus grand
 * vote chiffré (crans non joués compris, à 0), puis `?` et ciseaux s'ils ont été joués.
 * `top` marque la ou les cartes les plus jouées ; `medianPosition` place la médiane sur les
 * colonnes chiffrées (0 = première colonne ; entre deux colonnes si elle tombe entre deux
 * cartes), ou vaut null s'il y a moins de deux crans.
 * @param {{value: string, label: string, count: number}[]} distribution
 * @param {{low: number, high: number}|null} median
 */
export function computeHistogram(distribution, median) {
  const countOf = (value) => distribution.find((e) => e.value === value)?.count ?? 0;
  const fullScale = scaleOf(distribution.find((e) => isRankedCard(e.value))?.value) ?? NUMERIC_SCALE;
  const played = fullScale.filter((value) => countOf(value) > 0);
  const scale = played.length
    ? fullScale.slice(fullScale.indexOf(played[0]), fullScale.indexOf(played.at(-1)) + 1)
    : [];
  const others = distribution.filter((e) => !isRankedCard(e.value)).map((e) => e.value);
  const maxCount = Math.max(0, ...distribution.map((e) => e.count));
  const column = (value, numeric) => {
    const count = countOf(value);
    return { value, label: cardByValue(value).label, count, numeric, top: count > 0 && count === maxCount };
  };

  let medianPosition = null;
  if (scale.length >= 2 && median) {
    const at = (value) => scale.indexOf(String(value));
    medianPosition = (at(median.low) + at(median.high)) / 2;
  }

  return {
    columns: [...scale.map((v) => column(v, true)), ...others.map((v) => column(v, false))],
    maxCount,
    medianPosition,
  };
}

/** Résultats d'un tour révélé, à partir de la liste des valeurs votées. */
export function computeResults(values) {
  const valid = values.filter(isValidCard);
  // Jeu des votes : celui de la première carte classée (un tour n'en mélange jamais deux).
  const scale = scaleOf(valid.find(isRankedCard)) ?? NUMERIC_SCALE;
  const deck = DECK_IDS.find((id) => DECKS[id].scale === scale) ?? DEFAULT_DECK;

  const distribution = cardsOf(deck)
    .map((card) => ({ value: card.value, label: card.label, count: valid.filter((v) => v === card.value).length }))
    .filter((entry) => entry.count > 0);

  // Médiane sur les rangs, rendue en cartes (nombres pour les story points, tailles sinon).
  const ranks = valid.filter((v) => scale.includes(v)).map((v) => scale.indexOf(v));
  const medianRanks = computeMedian(ranks);
  const asCard = (rank) => (deck === 'points' ? Number(scale[rank]) : scale[rank]);
  const median = medianRanks && { low: asCard(medianRanks.low), high: asCard(medianRanks.high) };

  const allSame = valid.length >= 2 && valid.every((v) => v === valid[0]);
  const consensus = allSame && isRankedCard(valid[0]) ? valid[0] : null;

  return {
    voteCount: valid.length,
    distribution,
    histogram: computeHistogram(distribution, median),
    median,
    medianLabel: formatMedian(median),
    consensus,
    scissorsCount: valid.filter((v) => v === SCISSORS).length,
  };
}
