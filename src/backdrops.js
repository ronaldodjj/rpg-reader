/* Fondos propios: imágenes guardadas en su base de datos, aparte de los libros. */
export const Backdrops = (() => {
  const MAX = 2560; // lado mayor: de sobra para la pantalla y ligero de guardar
  let opening;
  const db = () => opening ||= new Promise((ok, fail) => {
    const r = indexedDB.open('rpg-reader-backdrops', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('images', { keyPath: 'id' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });
  const run = async (mode, action) => {
    const tx = (await db()).transaction('images', mode);
    const request = action(tx.objectStore('images'));
    return new Promise((ok, fail) => {
      tx.oncomplete = () => ok(request.result);
      tx.onerror = tx.onabort = () => fail(tx.error);
    });
  };

  // Comprueba que la imagen se puede abrir y reduce las enormes.
  async function prepare(file) {
    const url = URL.createObjectURL(file), img = new Image();
    try {
      img.src = url;
      await img.decode();
      const ratio = MAX / Math.max(img.naturalWidth, img.naturalHeight);
      if (!(ratio < 1)) return new Blob([file], { type: file.type });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.naturalWidth * ratio);
      canvas.height = Math.round(img.naturalHeight * ratio);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      return await new Promise((ok, fail) => canvas.toBlob(b => b ? ok(b) : fail(new Error('No se pudo reducir la imagen.')), 'image/webp', .9));
    } finally { URL.revokeObjectURL(url); }
  }

  return {
    all: async () => (await run('readonly', s => s.getAll())).sort((a, b) => a.added - b.added),
    async add(file) {
      const blob = await prepare(file);
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      await run('readwrite', s => s.put({ id, name: file.name.replace(/\.[^.]+$/, '') || 'Fondo', blob, added: Date.now() }));
      return id;
    },
    remove: id => run('readwrite', s => s.delete(id)),
  };
})();
