// Seul module qui parle à Firebase : connexion, salles, présence, pseudo et votes.
// Les règles de sécurité (database.rules.json) appliquent les mêmes contraintes côté base :
// une salle ne se lit que par son identifiant (son lien), un nom réservé que par sa clé exacte,
// et seule l'administration peut lister toutes les salles.
// Une page ouvre au plus une salle (`useRoom`) : changer de salle recharge la page.

import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js';
import {
  getAuth, signInAnonymously, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signOut,
} from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js';
import {
  getDatabase, ref, onValue, get, push, set, update, remove, onDisconnect, runTransaction, serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-database.js';
import { pseudoKey, newRoundUpdate, changeDeckUpdate, removeParticipantUpdate, awayHolder } from './poker-core.js?v=__VERSION__';


/**
 * Identifiants des participants qui tiennent leur pseudo : connectés (au moins une connexion
 * ouverte) et avec un pseudo. Une connexion sans pseudo (fiche fantôme) ne bloque pas le pseudo.
 */
function presentUids(raw) {
  return new Set(Object.entries(raw?.participants ?? {})
    .filter(([, p]) => typeof p?.pseudo === 'string' && p?.connections && Object.keys(p.connections).length > 0)
    .map(([uid]) => uid));
}

export function createRoomStore(firebaseConfig) {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getDatabase(app);

  let uid = null;
  let ROOM = null;            // chemin de la salle ouverte : rooms/<id>
  let lastRoom = null;
  let entered = false;
  let connected = false;
  const myConnections = [];
  let serverOffset = 0;

  /**
   * Connexion : reprend la session du navigateur (anonyme, ou Google pour l'administration),
   * sinon connexion anonyme. L'identifiant est conservé par le navigateur (rechargements, onglets).
   */
  function start() {
    return new Promise((resolve, reject) => {
      const stop = onAuthStateChanged(auth, (user) => {
        if (user) {
          stop();
          uid = user.uid;
          onValue(ref(db, '.info/serverTimeOffset'), (snap) => { serverOffset = snap.val() ?? 0; });
          resolve(uid);
        } else {
          signInAnonymously(auth).catch(reject);
        }
      }, reject);
    });
  }

  /** Choisit la salle de la page. */
  function useRoom(roomId) {
    ROOM = `rooms/${roomId}`;
  }

  /** Abonnement à une salle par son identifiant (liste de l'accueil) ; `callback(raw | null)`. */
  function watchRoom(roomId, callback, onError) {
    return onValue(ref(db, `rooms/${roomId}`), (snapshot) => callback(snapshot.val()), onError);
  }

  /** Lecture ponctuelle d'une salle (null si elle n'existe pas). */
  function getRoom(roomId) {
    return get(ref(db, `rooms/${roomId}`)).then((snapshot) => snapshot.val());
  }

  /** Identifiant de la salle réservée sous cette clé de nom, ou null. */
  function lookupName(key) {
    return get(ref(db, `roomNames/${key}`)).then((snapshot) => (typeof snapshot.val() === 'string' ? snapshot.val() : null));
  }

  // ------------------------------------------------------------ Administration

  /** `callback(user | null)` à chaque changement de compte. */
  function onUser(callback) {
    return onAuthStateChanged(auth, callback);
  }

  /**
   * Connexion Google dans une fenêtre pop-up. Pas de repli par redirection : le site (github.io)
   * et le domaine de connexion de Firebase (firebaseapp.com) diffèrent, et les navigateurs actuels
   * perdent alors le résultat de la redirection sans erreur. Lève `popup-blocked` si la fenêtre
   * est bloquée, `cancelled` si la personne la ferme.
   */
  async function signInWithGoogle() {
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (error) {
      if (error?.code === 'auth/popup-blocked' || error?.code === 'auth/operation-not-supported-in-this-environment') throw new Error('popup-blocked');
      if (error?.code === 'auth/popup-closed-by-user' || error?.code === 'auth/cancelled-popup-request') throw new Error('cancelled');
      throw error;
    }
  }

  /** Déconnexion du compte Google, puis retour à une connexion anonyme. */
  async function signOutAdmin() {
    await signOut(auth);
    await signInAnonymously(auth);
  }

  /** Le compte connecté est-il inscrit (valeur true) dans `admins` ? */
  function isAdmin(accountUid) {
    return get(ref(db, `admins/${accountUid}`)).then((snapshot) => snapshot.val() === true, () => false);
  }

  /** Abonnement à toutes les salles (réservé à l'administration par les règles). */
  function onAllRooms(callback, onError) {
    return onValue(ref(db, 'rooms'), (snapshot) => callback(snapshot.val() ?? {}), onError);
  }

  /**
   * Applique une mise à jour multi-chemins relative à la racine (décrite par poker-core.js)
   * en une seule écriture atomique. Renvoie true si la base l'a acceptée.
   */
  function apply(changes) {
    return update(ref(db), changes).then(() => true, () => false);
  }

  /** Abonnement à tout l'état de la salle ouverte ; `callback(raw)` à chaque changement (null si absente). */
  function onRoom(callback, onError) {
    return onValue(ref(db, ROOM), (snapshot) => {
      lastRoom = snapshot.val() ?? {};
      callback(snapshot.val());
    }, onError);
  }

  /** Abonnement à l'état de la connexion temps réel ; ouvre la présence à chaque (re)connexion. */
  function onConnection(callback) {
    return onValue(ref(db, '.info/connected'), (snapshot) => {
      connected = snapshot.val() === true;
      if (connected && entered) openPresence().catch(() => {});
      callback(connected);
    });
  }

  async function openPresence() {
    // Une entrée par onglet ; Firebase la retire si l'onglet se ferme ou perd le réseau.
    const connectionRef = push(ref(db, `${ROOM}/participants/${uid}/connections`));
    myConnections.push(connectionRef);
    await onDisconnect(connectionRef).remove();
    await set(connectionRef, true);
  }

  /** Heure actuelle selon le serveur, pour juger l'inactivité comme les règles de sécurité. */
  function serverNow() {
    return Date.now() + serverOffset;
  }

  /** Note une action du participant (heure du serveur). */
  function touch() {
    return set(ref(db, `${ROOM}/participants/${uid}/lastActive`), serverTimestamp()).catch(() => {});
  }

  /**
   * Réserve un pseudo (transaction). Renvoie true si réservé, false s'il est pris.
   * Si son titulaire est absent (même personne sur un autre appareil, téléphone en veille),
   * sa fiche est retirée pour ne pas afficher deux fois le même pseudo.
   */
  async function claimPseudo(pseudo) {
    const present = presentUids(lastRoom);
    const key = pseudoKey(pseudo);
    const replaced = awayHolder(lastRoom, key, uid);
    try {
      const result = await runTransaction(ref(db, `${ROOM}/pseudos/${key}`), (owner) =>
        owner === null || owner === uid || !present.has(owner) ? uid : undefined);
      if (result.committed && replaced) {
        await remove(ref(db, `${ROOM}/participants/${replaced}`)).catch(() => {});
      }
      return result.committed;
    } catch {
      return false; // refusé par les règles : réservé par un participant présent
    }
  }

  /** Entre dans la salle avec un pseudo déjà réservé, et ouvre la présence. */
  async function enter(pseudo) {
    await set(ref(db, `${ROOM}/participants/${uid}/pseudo`), pseudo);
    await touch();
    if (!entered) {
      entered = true;
      if (connected) await openPresence();
    }
  }

  /** Change le jeu de cartes de la salle ; le tour recommence (votes effacés). */
  function setDeck(round, deck) {
    touch();
    return update(ref(db, ROOM), changeDeckUpdate(round, deck)).then(() => true, () => false);
  }

  /** Lien du ticket estimé, pour toute la salle (null : le retirer). */
  function setStory(url) {
    touch();
    return set(ref(db, `${ROOM}/story`), url).then(() => true, () => false);
  }

  /** Retire un autre participant de la salle et libère son pseudo. */
  function removeParticipant(other) {
    touch();
    return update(ref(db, ROOM), removeParticipantUpdate(lastRoom, other)).then(() => true, () => false);
  }

  /** Active ou désactive la révélation automatique pour toute la salle. */
  function setAutoReveal(enabled) {
    touch();
    return set(ref(db, `${ROOM}/settings/autoReveal`), enabled).then(() => true, () => false);
  }

  /** Choisit de voter ou d'observer ; un observateur retire son vote du tour en cours. */
  async function setObserver(observer) {
    touch();
    await set(ref(db, `${ROOM}/participants/${uid}/observer`), observer).catch(() => {});
    if (observer) await clearVote();
  }

  /** Change de pseudo : réserve le nouveau, l'affiche, libère l'ancien. */
  async function changePseudo(oldPseudo, newPseudo) {
    if (!(await claimPseudo(newPseudo))) return false;
    await set(ref(db, `${ROOM}/participants/${uid}/pseudo`), newPseudo);
    touch();
    if (oldPseudo && pseudoKey(oldPseudo) !== pseudoKey(newPseudo)) {
      await remove(ref(db, `${ROOM}/pseudos/${pseudoKey(oldPseudo)}`)).catch(() => {});
    }
    return true;
  }

  /** Vote pour le tour courant. Refusé par la base après révélation ou si le tour a changé. */
  function vote(value, round) {
    touch();
    return set(ref(db, `${ROOM}/votes/${uid}`), { value, round }).then(() => true, () => false);
  }

  function clearVote() {
    if (entered) touch();
    return remove(ref(db, `${ROOM}/votes/${uid}`)).then(() => true, () => false);
  }

  function reveal(round) {
    touch();
    return set(ref(db, `${ROOM}/state`), { round, revealed: true }).then(() => true, () => false);
  }

  /** Nouveau vote : efface tous les votes et passe au tour suivant, en une seule écriture atomique. */
  function newRound(round) {
    // Refusé si un autre participant vient de le faire (tour périmé) : la salle est déjà remise à zéro.
    touch();
    return update(ref(db, ROOM), newRoundUpdate(round)).then(() => true, () => false);
  }

  /** Quitte la salle : retire la présence (tous les onglets), le vote non révélé et la réservation du pseudo. */
  async function leave(pseudo) {
    entered = false;
    await Promise.all(myConnections.splice(0).map((connectionRef) => onDisconnect(connectionRef).cancel().catch(() => {})));
    await Promise.allSettled([
      remove(ref(db, `${ROOM}/participants/${uid}`)),
      clearVote(), // refusé après révélation : le vote d'un absent n'est de toute façon plus compté
      pseudo ? remove(ref(db, `${ROOM}/pseudos/${pseudoKey(pseudo)}`)) : null,
    ]);
  }

  /** Retire les participants inactifs (refusé par les règles pour un participant actif ; idempotent). */
  async function removeParticipants(uids) {
    const results = await Promise.all(uids.map((other) =>
      remove(ref(db, `${ROOM}/participants/${other}`)).then(() => true, () => false)));
    return results.filter(Boolean).length;
  }

  /**
   * Le participant a été retiré par un autre : ne plus rouvrir sa présence, et effacer ses
   * connexions (une reconnexion a pu en recréer une, qui sinon resterait sans pseudo).
   */
  async function stopPresence() {
    entered = false;
    await Promise.all(myConnections.splice(0).map(async (connectionRef) => {
      await onDisconnect(connectionRef).cancel().catch(() => {});
      await remove(connectionRef).catch(() => {});
    }));
  }

  return {
    start, useRoom, watchRoom, getRoom, lookupName, apply,
    onUser, signInWithGoogle, signOutAdmin, isAdmin, onAllRooms, serverNow, removeParticipants, removeParticipant, setDeck, setStory, stopPresence, touch, setObserver, setAutoReveal, onRoom, onConnection, claimPseudo, enter, changePseudo, vote, clearVote, reveal, newRound, leave,
    get uid() { return uid; },
    get entered() { return entered; },
  };
}
