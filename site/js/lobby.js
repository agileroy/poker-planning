// Liste des salles, création et corbeille. Ne parle à Firebase qu'à travers le store.
import {
  buildRoomsView, validateRoomName, roomNameConflict, newRoomId, presentLabel, roomHash,
  createRoomUpdate, restoreRoomUpdate, purgeRoomUpdate, findRoomByName, findRoomNamed, remoteNameConflict, onlyMine,
} from './poker-core.js?v=__VERSION__';
import { myRoomIds, rememberRoom, forgetRoom } from './my-rooms.js?v=__VERSION__';
import { $, h, APP_NAME, SAVE_FAILED, showScreen, toast, ask, roomUrl, copyText } from './widgets.js?v=__VERSION__';

const CHECK_FAILED = 'Vérification impossible. Vérifiez la connexion, puis réessayez.';

export function startLobby(store, route) {
  // Salles suivies en temps réel : celles de cet appareil. Chacune se lit par son identifiant ;
  // la base ne laisse pas lister les salles des autres.
  const rooms = {};
  const followed = new Map(); // identifiant → arrêt de l'abonnement
  const loaded = new Set(); // salles dont la première lecture est arrivée (existantes ou non)
  let started = false;

  /** Ajuste les abonnements aux salles de cet appareil. */
  function followRooms() {
    const wanted = new Set(myRoomIds());
    for (const [id, stop] of followed) {
      if (wanted.has(id)) continue;
      stop();
      followed.delete(id);
      loaded.delete(id);
      delete rooms[id];
    }
    for (const id of wanted) {
      if (followed.has(id)) continue;
      const receive = (value) => {
        if (value) rooms[id] = value;
        else delete rooms[id];
        loaded.add(id);
        render();
      };
      followed.set(id, store.watchRoom(id, receive, () => receive(null)));
    }
  }

  const names = { lookupName: (key) => store.lookupName(key), getRoom: (id) => store.getRoom(id) };

  /** Message si le nom est déjà pris : d'abord parmi les salles suivies, puis dans la base. */
  async function nameConflict(name) {
    return roomNameConflict(rooms, name) ?? remoteNameConflict(name, names, { mine: myRoomIds() });
  }

  async function save(update) {
    const ok = await store.apply(update);
    if (!ok) toast(SAVE_FAILED, 'error');
    return ok;
  }

  function setActiveNav(name) {
    document.querySelectorAll('[data-nav]').forEach((a) => {
      if (a.dataset.nav === name) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  const view = () => onlyMine(buildRoomsView(rooms), myRoomIds());

  function renderRooms() {
    const { active } = view();
    $('room-list').replaceChildren(...active.map((r) => h('li', { class: 'room-row' },
      h('a', { href: roomHash(r.id), class: 'room-link' },
        h('span', { class: 'room-name' }, r.name),
        h('span', { class: `room-meta${r.presentCount ? ' is-busy' : ''}` }, presentLabel(r.presentCount))),
      h('button', {
        type: 'button',
        class: 'button button-ghost button-small copy-link',
        'aria-label': `Copier le lien de la salle « ${r.name} »`,
        onclick: async () => {
          const url = roomUrl(roomHash(r.id));
          if (await copyText(url)) toast(`Lien de « ${r.name} » copié.`);
          else toast(`Copie impossible : ${url}`, 'error');
        },
      }, 'Copier le lien'),
      h('button', {
        type: 'button',
        class: 'button button-ghost button-small forget-room',
        'aria-label': `Retirer « ${r.name} » de cette liste`,
        title: 'Retirer de cette liste (la salle n\'est pas supprimée)',
        onclick: () => { forgetRoom(r.id); followRooms(); renderRooms(); toast(`« ${r.name} » retirée de votre liste. Son lien fonctionne toujours.`); },
      }, 'Retirer'))));
    // Pas de « Aucune salle » tant que les salles de l'appareil sont en cours de lecture.
    const pending = myRoomIds().some((id) => !loaded.has(id));
    $('rooms-empty').hidden = active.length > 0 || pending;
    showScreen('rooms');
  }

  function renderTrash() {
    const { trash } = view();
    const dateFmt = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' });
    $('trash-list').replaceChildren(...trash.map((r) => h('li', {},
      h('div', {},
        h('span', { class: 'room-name' }, r.name),
        h('span', { class: 'room-meta' }, `Supprimée le ${dateFmt.format(new Date(r.deletedAt))}`)),
      h('div', { class: 'row-actions' },
        h('button', {
          type: 'button',
          class: 'button button-ghost button-small',
          onclick: async () => {
            if (await save(restoreRoomUpdate(r.id))) toast(`Salle « ${r.name} » restaurée.`);
          },
        }, 'Restaurer'),
        h('button', {
          type: 'button',
          class: 'button button-danger button-small',
          onclick: async () => {
            const confirmed = await ask({
              title: `Supprimer « ${r.name} » définitivement ?`,
              text: 'La salle et son lien seront effacés, et son nom redeviendra disponible. Cette action est irréversible.',
              ok: 'Supprimer définitivement',
            });
            if (confirmed && await save(purgeRoomUpdate(r))) {
              forgetRoom(r.id);
              followRooms();
              toast(`Salle « ${r.name} » supprimée définitivement.`);
            }
          },
        }, 'Supprimer définitivement')))));
    $('trash-empty').hidden = trash.length > 0;
    showScreen('trash');
  }

  function render() {
    if (!started) return;
    const name = route().name;
    document.title = name === 'trash' ? `Corbeille · ${APP_NAME}` : APP_NAME;
    setActiveNav(name);
    if (name === 'trash') renderTrash();
    else renderRooms();
  }

  $('room-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const input = $('room-input');
    const error = $('room-error');
    const checked = validateRoomName(input.value);
    let message = checked.error;
    if (checked.ok) {
      try { message = await nameConflict(checked.name); } catch { message = CHECK_FAILED; }
    }
    if (message) {
      error.textContent = message;
      input.focus();
      return;
    }
    error.textContent = '';
    // Code tiré hors des salles connues ; si la base le refuse (code déjà pris), autre essai.
    const taken = Object.keys(rooms);
    for (let attempt = 0; attempt < 3; attempt++) {
      const id = newRoomId(taken);
      if (await store.apply(createRoomUpdate(id, checked.name))) {
        input.value = '';
        rememberRoom(id);
        location.hash = roomHash(id);
        return;
      }
      taken.push(id);
    }
    toast(SAVE_FAILED, 'error');
  });
  $('room-input').addEventListener('input', () => { $('room-error').textContent = ''; });
  // Retrouver une salle existante par son nom exact : elle rejoint alors la liste de cet appareil.
  $('find-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const input = $('find-input');
    let found = findRoomByName(rooms, input.value);
    if (!found) {
      try { found = await findRoomNamed(input.value, names); } catch { $('find-error').textContent = CHECK_FAILED; return; }
    }
    if (!found) { $('find-error').textContent = 'Aucune salle ne porte ce nom. Vérifiez l\'orthographe, ou demandez le lien à votre équipe.'; input.focus(); return; }
    rememberRoom(found.id);
    input.value = '';
    $('find-error').textContent = '';
    if (found.deletedAt !== null) { toast(`« ${found.name} » est dans la corbeille : vous pouvez la restaurer.`); followRooms(); location.hash = '#/trash'; render(); return; }
    location.hash = roomHash(found.id);
  });
  $('find-input').addEventListener('input', () => { $('find-error').textContent = ''; });
  // Bouton du bandeau d'accueil : amène au formulaire de création et place le curseur dans le nom.
  $('hero-cta').addEventListener('click', () => {
    $('room-form').scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    $('room-input').focus({ preventScroll: true });
  });

  started = true;
  followRooms();
  render();

  return { render };
}
