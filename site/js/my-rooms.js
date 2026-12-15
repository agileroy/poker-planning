// Salles connues de cet appareil : celles créées, ouvertes ou retrouvées ici.
// L'accueil ne liste qu'elles ; les autres restent accessibles par leur lien, ou par leur nom exact.
export const MY_ROOMS_KEY = 'poker-planning.my-rooms';

const browserStorage = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };

export function myRoomIds(storage = browserStorage()) {
  try {
    const ids = JSON.parse(storage?.getItem(MY_ROOMS_KEY) ?? '[]');
    return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : [];
  } catch { return []; }
}

export function rememberRoom(id, storage = browserStorage()) {
  const ids = myRoomIds(storage);
  if (ids.includes(id)) return;
  try { storage?.setItem(MY_ROOMS_KEY, JSON.stringify([...ids, id])); } catch { /* stockage plein ou interdit : la salle reste accessible par son lien */ }
}

export function forgetRoom(id, storage = browserStorage()) {
  try { storage?.setItem(MY_ROOMS_KEY, JSON.stringify(myRoomIds(storage).filter((x) => x !== id))); } catch { /* idem */ }
}
