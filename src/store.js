/* Los libros viven en IndexedDB y el progreso en localStorage: nada sale del navegador. */
export const Store = (() => {
  let opening;
  const db = () => opening ||= new Promise((ok, fail) => {
    const r = indexedDB.open('rpg-reader', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('books', { keyPath: 'id' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });
  const run = async (mode, action) => {
    const tx = (await db()).transaction('books', mode);
    const request = action(tx.objectStore('books'));
    return new Promise((ok, fail) => {
      tx.oncomplete = () => ok(request.result);
      tx.onerror = tx.onabort = () => fail(tx.error);
    });
  };
  const read = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem('rpg-reader:' + key)) ?? fallback; } catch { return fallback; }
  };
  const write = (key, value) => {
    try { localStorage.setItem('rpg-reader:' + key, JSON.stringify(value)); } catch { /* sin espacio */ }
  };
  return {
    // Pide al navegador que no borre los libros cuando le falte espacio.
    async persist() {
      try { return await navigator.storage.persisted() || await navigator.storage.persist(); } catch { return false; }
    },
    async usage() {
      try { return (await navigator.storage.estimate()).usage || 0; } catch { return 0; }
    },
    books: () => run('readonly', s => s.getAll()),
    save: book => run('readwrite', s => s.put(book)),
    async remove(id) {
      await run('readwrite', s => s.delete(id));
      localStorage.removeItem('rpg-reader:pos:' + id);
      localStorage.removeItem('rpg-reader:mood:' + id);
    },
    position: id => read('pos:' + id, null),
    setPosition: (id, at, total) => write('pos:' + id, { at, total }),
    // Personaje con el que se lee cada libro
    mood: id => read('mood:' + id, ''),
    setMood: (id, character) => write('mood:' + id, character),
    settings: () => read('settings', {}),
    setSettings: s => write('settings', s),
  };
})();
