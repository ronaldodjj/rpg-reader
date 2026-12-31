import { openEpub } from './epub.js';
import { Store } from './store.js';
import { Backdrops } from './backdrops.js';
import { Scene } from './scene.js';
import { Music } from './music.js';

const $ = id => document.getElementById(id);
const game = $('game'), library = $('library');

/* ---------- Ajustes ---------- */
const settings = {
  speed: matchMedia('(prefers-reduced-motion: reduce)').matches ? '0' : '25',
  size: '28', character: 'lector', scene: 'auto', sound: true, music: true, fire: true, volume: '50', ...Store.settings(),
};

function applySettings() {
  $('music').setAttribute('aria-pressed', settings.music);
  Music.configure({ music: settings.music, fire: settings.fire, volume: Number(settings.volume) });
  document.documentElement.style.setProperty('--text-scale', settings.size / 28);
  Scene.character(settings.character);
  if (book) { paintScene(true); fitScene(); }
}

function setupSettings() {
  const form = $('settings-form').elements;
  for (const key of ['speed', 'size', 'character']) form[key].value = settings[key];
  form.volume.value = settings.volume;
  for (const key of ['sound', 'music', 'fire']) form[key].checked = settings[key];
  $('settings-form').addEventListener('change', () => {
    const resized = settings.size !== form.size.value;
    // Cada ambiente trae su lugar: al cambiarlo se deja el fondo propio que hubiera
    if (settings.character !== form.character.value) {
      settings.scene = 'auto';
      Store.setMood(bookId, form.character.value);
    }
    for (const key of ['speed', 'size', 'character']) settings[key] = form[key].value || settings[key];
    settings.volume = form.volume.value;
    for (const key of ['sound', 'music', 'fire']) settings[key] = form[key].checked;
    Store.setSettings(settings);
    applySettings();
    markBackdrop();
    if (book && resized) show(at);
  });
}

/* ---------- Ambiente ---------- */
const MOODS = [
  ['lector', 'Tranquilo', 'Copista de la capucha roja'],
  ['caballero', 'Épico', 'Caballero de la catedral'],
  ['esqueleto', 'Inquietante', 'Osario, guerrero esqueleto'],
  ['mago', 'Misterioso', 'Mago del cristal'],
  ['rey', 'Aventurero', 'Rey cartógrafo'],
  ['llama', 'Alegre', 'Llama del lazo rojo'],
];

function setupMoods() {
  $('settings-form').elements.character.replaceChildren(...MOODS.map(([value, mood, who]) => new Option(mood + ' · ' + who, value)));
  $('mood-list').replaceChildren(...MOODS.map(([value, mood, who], i) => {
    const li = document.createElement('li'), b = document.createElement('button'), face = document.createElement('i');
    face.style.setProperty('--at', i);
    b.value = value;
    b.append(face, Object.assign(document.createElement('strong'), { textContent: mood }), Object.assign(document.createElement('small'), { textContent: who }));
    b.addEventListener('click', () => $('mood').close(value));
    li.append(b);
    return li;
  }));
}

// La primera vez que se abre un libro se pregunta; cerrar sin elegir es leerlo tranquilo.
function askMood(title) {
  const dialog = $('mood');
  $('mood-book').textContent = title;
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise(done => dialog.addEventListener('close', () => done(dialog.returnValue || MOODS[0][0]), { once: true }));
}

function setMood(character) {
  settings.character = character;
  $('settings-form').elements.character.value = character;
  Store.setSettings(settings);
  Scene.character(character);
}

function toggleMusic() {
  settings.music = !settings.music;
  $('settings-form').elements.music.checked = settings.music;
  Store.setSettings(settings);
  applySettings();
}

/* ---------- Fondos propios ---------- */
let backdrops = []; // { id, name, url }
const OWN = 'propio:', OWN_ALL = 'propios';

// settings.scene: 'auto' (el lugar del personaje), OWN + id (una imagen) u OWN_ALL (una por capítulo).
// Fondo propio que toca en el capítulo c, o undefined si toca el del personaje.
const ownBackdrop = c => settings.scene === OWN_ALL
  ? backdrops[c % backdrops.length]
  : backdrops.find(b => OWN + b.id === settings.scene);

const showBackdrop = own => {
  const img = $('backdrop');
  if (own && img.src !== own.url) img.src = own.url;
  img.hidden = !own;
  $('scene').hidden = Boolean(own);
};

function chooseScene(value) {
  settings.scene = value;
  Store.setSettings(settings);
  applySettings();
  markBackdrop();
}

const markBackdrop = () => {
  for (const b of $('backdrops').querySelectorAll('[data-scene]')) b.setAttribute('aria-pressed', b.dataset.scene === settings.scene);
};

async function loadBackdrops() {
  const saved = await Backdrops.all();
  backdrops.forEach(b => URL.revokeObjectURL(b.url));
  backdrops = saved.map(b => ({ id: b.id, name: b.name, url: URL.createObjectURL(b.blob) }));

  $('backdrop-modes').hidden = !backdrops.length;
  $('backdrop-each').hidden = backdrops.length < 2;

  $('backdrop-list').replaceChildren(...backdrops.map(b => {
    const li = document.createElement('li'), pick = document.createElement('button'), remove = document.createElement('button');
    pick.className = 'pick';
    pick.dataset.scene = OWN + b.id;
    pick.setAttribute('aria-label', 'Usar el fondo ' + b.name);
    pick.append(Object.assign(new Image(), { src: b.url, alt: '' }));
    pick.addEventListener('click', () => chooseScene(OWN + b.id));
    remove.className = 'remove';
    remove.textContent = 'Quitar';
    remove.setAttribute('aria-label', 'Quitar el fondo ' + b.name);
    remove.addEventListener('click', async () => {
      try {
        await Backdrops.remove(b.id);
        await loadBackdrops();
      } catch (e) { console.error(e); $('backdrop-status').textContent = 'No se pudo quitar el fondo.'; }
    });
    li.append(pick, remove);
    return li;
  }));

  // Si el fondo elegido ya no existe, vuelve al del personaje.
  const known = settings.scene === OWN_ALL ? backdrops.length > 1 : backdrops.some(b => OWN + b.id === settings.scene);
  chooseScene(known ? settings.scene : backdrops.length && settings.scene === OWN_ALL ? OWN + backdrops[0].id : 'auto');
}

async function addBackdrops(files) {
  const status = $('backdrop-status'), failed = [];
  let last = '';
  status.textContent = 'Añadiendo…';
  Store.persist();
  for (const file of files) {
    try { last = await Backdrops.add(file); } catch (e) {
      console.error(e);
      failed.push(file.name + (e.name === 'QuotaExceededError' ? ' (no queda espacio)' : ''));
    }
  }
  if (last) {
    await loadBackdrops();
    chooseScene(OWN + last);
  }
  status.textContent = failed.length ? 'No se pudo añadir: ' + failed.join(', ') + '.' : '';
}

/* ---------- Avisos y sonido ---------- */
let toastTimer;
function toast(message, sticky) {
  $('toast').textContent = message;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  if (!sticky) toastTimer = setTimeout(() => { $('toast').hidden = true; }, 5000);
}

function blip() {
  if (!settings.sound) return;
  const audio = Music.context();
  const osc = audio.createOscillator(), gain = audio.createGain(), now = audio.currentTime;
  osc.type = 'square';
  osc.frequency.value = 380 + Math.random() * 60;
  gain.gain.setValueAtTime(0.025, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
  osc.connect(gain).connect(audio.destination);
  osc.start(now);
  osc.stop(now + 0.05);
}

/* ---------- Biblioteca ---------- */
let coverUrls = [];

async function showLibrary() {
  library.hidden = false;
  const books = (await Store.books()).sort((a, b) => b.opened - a.opened);
  coverUrls.forEach(URL.revokeObjectURL);
  coverUrls = [];
  $('empty').hidden = books.length > 0;
  $('books').replaceChildren(...books.map(bookCard));
  const mb = await Store.usage() / 1048576;
  $('storage').hidden = !books.length;
  $('storage').textContent = (books.length === 1 ? '1 libro guardado' : books.length + ' libros guardados') +
    ' en este navegador' + (mb ? ' · ' + mb.toFixed(1).replace('.', ',') + ' MB' : '');
}

function bookCard(b) {
  const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls, textContent: text || '' });
  const li = el('li', ''), open = el('button', 'book'), remove = el('button', 'remove', 'Quitar');
  let cover;
  if (b.cover) {
    cover = el('img', 'cover');
    cover.alt = '';
    cover.src = URL.createObjectURL(b.cover);
    coverUrls.push(cover.src);
  } else cover = el('div', 'cover', b.title);

  const pos = Store.position(b.id);
  open.append(cover, el('strong', '', b.title), el('small', '', b.author),
    el('small', 'state', pos ? percent(pos.at, pos.total) + ' leído' : 'Nuevo'));
  open.addEventListener('click', () => startBook(b));

  // Primer clic avisa, el segundo borra.
  remove.setAttribute('aria-label', 'Quitar ' + b.title);
  remove.addEventListener('click', async () => {
    if (!remove.classList.contains('sure')) {
      remove.classList.add('sure');
      remove.textContent = '¿Seguro?';
      remove.setAttribute('aria-label', 'Confirmar: quitar ' + b.title);
      setTimeout(() => {
        remove.classList.remove('sure');
        remove.textContent = 'Quitar';
        remove.setAttribute('aria-label', 'Quitar ' + b.title);
      }, 3000);
      return;
    }
    await Store.remove(b.id);
    showLibrary();
  });
  li.append(open, remove);
  return li;
}

async function addFiles(files) {
  Store.persist();
  let last = '';
  for (const file of files) {
    toast('Abriendo ' + file.name + '…', true);
    try {
      const parsed = await openEpub(await file.arrayBuffer());
      const id = [parsed.title, parsed.author, file.size].join('|');
      await Store.save({ id, title: parsed.title, author: parsed.author, cover: parsed.cover, file: new Blob([file]), opened: Date.now() });
      last = 'Has obtenido «' + parsed.title + '».';
    } catch (e) {
      console.error(e);
      last = file.name + ': ' + (e.name === 'QuotaExceededError' ? 'no queda espacio en el navegador.' : e.message);
    }
    toast(last);
  }
  showLibrary();
}

/* ---------- Lectura ---------- */
let book = null, bookId = '', at = 0, chapter = -1;
let typing = 0, autoTimer = 0, auto = false, loading = false;
let pages = [], skipTyping = () => {};

const percent = (i, total) => Math.round((total > 1 ? i / (total - 1) : 1) * 100) + '%';

async function startBook(record) {
  if (loading) return;
  loading = true;
  Music.context();
  toast('Cargando «' + record.title + '»…', true);
  try {
    const opened = await openEpub(await record.file.arrayBuffer());
    $('toast').hidden = true;
    let mood = Store.mood(record.id);
    if (!MOODS.some(m => m[0] === mood)) {
      mood = await askMood(opened.title);
      Store.setMood(record.id, mood);
    }
    book = opened;
    bookId = record.id;
    setMood(mood);
    chapter = -1;
    Store.save({ ...record, opened: Date.now() }).catch(console.error);
    library.hidden = true;
    game.hidden = false;
    fitScene();
    document.title = book.title + ' · RPG Reader';
    document.activeElement?.blur();
    const saved = Store.position(bookId);
    show(saved ? Math.round(saved.at * book.items.length / saved.total) : 0);
  } catch (e) {
    console.error(e);
    toast(e.message);
  } finally { loading = false; }
}

function exitBook() {
  stopTimers();
  setAuto(false);
  book = null;
  closeViewer();
  game.hidden = true;
  document.title = 'RPG Reader';
  Music.stop();
  Scene.set('atardecer');
  showBackdrop();
  fitScene();
  showLibrary();
}

// El escenario termina detrás del cuadro para que la hoguera quede siempre a la vista.
function fitScene() {
  const height = book ? $('dialog-box').offsetTop + 14 : innerHeight;
  Scene.fit(innerWidth, height);
  $('backdrop').style.height = height + 'px';
}

function stopTimers() {
  cancelAnimationFrame(typing);
  clearTimeout(autoTimer);
  typing = 0;
}

function paintScene(force) {
  let c = 0;
  while (c + 1 < book.chapters.length && book.chapters[c + 1].at <= at) c++;
  if (c === chapter && !force) return;
  const begins = chapter >= 0 && c > chapter;
  chapter = c;
  $('speaker').textContent = book.chapters[c].title;
  const own = ownBackdrop(c);
  // La música y el cielo del ventanal rotan por capítulos, sea cual sea el fondo.
  const scene = Scene.NAMES[c % Scene.NAMES.length];
  showBackdrop(own);
  Scene.set(scene, c + 1);
  Music.play(scene);
  if (begins) Scene.react('celebrar');
}

function show(index) {
  stopTimers();
  const before = at;
  at = Math.max(0, Math.min(index, book.items.length - 1));
  if (at !== before) Scene.react(at > before ? 'pagina' : '');
  const item = book.items[at];
  Store.setPosition(bookId, at, book.items.length);
  paintScene();
  closeViewer();
  $('see').hidden = item.t !== 'i';
  game.classList.toggle('heading', item.t === 'h');
  $('prev').disabled = at === 0;
  $('progress').textContent = percent(at, book.items.length);
  $('xp').firstElementChild.style.transform = `scaleX(${book.items.length > 1 ? at / (book.items.length - 1) : 1})`;
  type(item.x || 'Aquí hay una ilustración.');
  fitScene();
}

/* Una frase que no cabe en el cuadro se reparte en páginas: ▼ continúa la misma frase. */
function paginate(text) {
  const box = $('text'), pages = [];
  $('pending').textContent = '';
  $('shown').textContent = text;
  const node = $('shown').firstChild, range = document.createRange();
  const line = parseFloat(getComputedStyle(box).lineHeight);
  const room = Math.max(1, Math.floor((box.clientHeight - $('see').offsetHeight) / line + 0.05)) * line;
  box.scrollTop = 0;
  const top = $('shown').parentElement.getBoundingClientRect().top;
  const lineOf = i => {
    range.setStart(node, i);
    range.setEnd(node, i + 1);
    const r = range.getBoundingClientRect();
    return Math.floor(((r.top + r.bottom) / 2 - top) / line);
  };
  const perPage = Math.round(room / line);
  let start = 0;
  while (start < text.length) {
    const limit = lineOf(start) + perPage;
    let lo = start + 1, hi = text.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      // Los espacios al final de línea no tienen caja fiable: se mide la letra siguiente.
      if (lineOf(text[mid] === ' ' && mid + 1 < text.length ? mid + 1 : mid) >= limit) hi = mid; else lo = mid + 1;
    }
    pages.push(text.slice(start, lo).trim());
    start = lo;
    while (text[start] === ' ') start++;
  }
  return pages;
}

/* Máquina de escribir. El texto pendiente ya ocupa su sitio (invisible),
   así las palabras no saltan de línea mientras se escriben. */
function type(text) {
  $('live').textContent = text;
  pages = paginate(text);
  typePage();
}

function typePage() {
  const chars = [...pages.shift()];
  let count = 0, last = performance.now(), wait = 0;
  clearTimeout(autoTimer);
  $('text').scrollTop = 0;
  game.classList.remove('ready');

  const paint = () => {
    $('shown').textContent = chars.slice(0, count).join('');
    $('pending').textContent = chars.slice(count).join('');
  };
  const finish = () => {
    typing = 0;
    game.classList.add('ready');
    if (auto) autoTimer = setTimeout(advance, Math.max($('see').hidden ? 0 : 5000, 900 + chars.length * 28));
  };
  const frame = now => {
    const speed = Number(settings.speed);
    if (!speed) count = chars.length;
    wait += Math.min(now - last, 100);
    last = now;
    const before = count;
    while (count < chars.length && wait >= speed) {
      const c = chars[count++];
      wait -= speed * (/[,;:—]/.test(c) ? 6 : /[?!…]/.test(c) ? 9 : 1);
      if (count % 3 === 1 && /[\p{L}\p{N}]/u.test(c)) blip();
    }
    if (count !== before || !speed) paint();
    if (count < chars.length) typing = requestAnimationFrame(frame);
    else finish();
  };
  skipTyping = () => { cancelAnimationFrame(typing); count = chars.length; paint(); finish(); };
  paint();
  typing = requestAnimationFrame(frame);
}

function advance() {
  if (!book) return;
  if (typing) { Scene.react(); return skipTyping(); }
  if (pages.length) { Scene.react('pagina'); return typePage(); }
  if (at < book.items.length - 1) show(at + 1);
  else { setAuto(false); toast('Fin. Has completado «' + book.title + '».'); }
}

function setAuto(on) {
  auto = on;
  $('auto').setAttribute('aria-pressed', on);
  clearTimeout(autoTimer);
  if (on && book && !typing) advance();
}

function openDialog(dialog) {
  setAuto(false);
  dialog.showModal();
}

/* El cuadro de la ilustración: se carga al pulsar el enlace. */
async function openViewer() {
  const item = book.items[at], viewer = $('viewer'), img = $('viewer-image');
  closeViewer();
  const ticket = viewerTicket;
  $('viewer-title').textContent = item.x || 'Ilustración';
  $('viewer-status').textContent = 'Cargando ilustración…';
  $('viewer-status').hidden = false;
  img.hidden = true;
  openDialog(viewer);

  let ready = false;
  const sources = item.src.startsWith('https:')
    ? [item.src, item.src.replace(/cache\/epub\/(\d+)\//, 'files/$1/$1-h/')]
    : [item.src];
  for (const src of sources) {
    try {
      const url = src.startsWith('https:') ? src : viewerUrl = URL.createObjectURL(await book.image(src));
      if (ticket !== viewerTicket) return;
      img.src = url;
      await img.decode();
      ready = true;
      break;
    } catch (e) {
      if (ticket !== viewerTicket) return;
      console.warn(e);
    }
  }
  if (ticket !== viewerTicket) return;
  if (!ready) {
    $('viewer-status').textContent = item.src.startsWith('https:')
      ? 'Este EPUB no trae la imagen y no se pudo descargar. Comprueba tu conexión.'
      : 'No se pudo mostrar esta ilustración.';
    return;
  }
  img.alt = item.x || 'Ilustración';
  viewer.style.setProperty('--ratio', img.naturalWidth / img.naturalHeight || 1);
  viewer.style.setProperty('--max', img.naturalWidth * 3 + 'px');
  $('viewer-status').hidden = true;
  img.hidden = false;
}

let viewerTicket = 0, viewerUrl = '';
function closeViewer() {
  viewerTicket++;
  $('viewer').close();
  $('viewer').classList.remove('zoomed');
  $('viewer-image').removeAttribute('src');
  if (viewerUrl) URL.revokeObjectURL(viewerUrl);
  viewerUrl = '';
}

// Un toque amplía justo el punto tocado; otro vuelve a la imagen entera.
function toggleZoom(e) {
  const before = $('viewer-image').getBoundingClientRect();
  const x = (e.clientX - before.left) / before.width, y = (e.clientY - before.top) / before.height;
  if (!$('viewer').classList.toggle('zoomed')) return;
  const pan = $('viewer-pan');
  pan.scrollLeft = x * pan.scrollWidth - pan.clientWidth / 2;
  pan.scrollTop = y * pan.scrollHeight - pan.clientHeight / 2;
}

function openChapters() {
  $('chapter-list').replaceChildren(...book.chapters.map((c, i) => {
    const li = document.createElement('li'), b = document.createElement('button');
    b.textContent = c.title;
    if (i === chapter) b.setAttribute('aria-current', 'true');
    b.addEventListener('click', () => { $('chapters').close(); show(c.at); });
    li.append(b);
    return li;
  }));
  openDialog($('chapters'));
  $('chapter-list').querySelector('[aria-current]')?.scrollIntoView({ block: 'center' });
}

/* ---------- Eventos ---------- */
for (const b of $('backdrop-modes').children) b.addEventListener('click', () => chooseScene(b.dataset.scene));
$('add-backdrop').addEventListener('click', () => $('backdrop-file').click());
$('backdrop-file').addEventListener('change', async e => {
  const files = [...e.target.files];
  e.target.value = '';
  try { await addBackdrops(files); } catch (error) {
    console.error(error);
    $('backdrop-status').textContent = 'No se pudieron guardar los fondos.';
  }
});
$('add').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', async e => {
  await addFiles([...e.target.files]);
  e.target.value = '';
});

game.addEventListener('click', e => { if (!e.target.closest('button')) advance(); });
$('next').addEventListener('click', advance);
$('prev').addEventListener('click', () => show(at - 1));
$('exit').addEventListener('click', exitBook);
$('auto').addEventListener('click', () => setAuto(!auto));
$('see').addEventListener('click', openViewer);
// Al cerrar, el foco sale del enlace para que Espacio siga avanzando el texto.
$('viewer').addEventListener('close', () => setTimeout(() => document.activeElement?.blur()));
$('viewer-image').addEventListener('click', toggleZoom);
$('music').addEventListener('click', toggleMusic);
$('open-chapters').addEventListener('click', openChapters);
$('open-settings').addEventListener('click', () => openDialog($('settings')));

for (const d of document.querySelectorAll('dialog')) {
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
}

document.addEventListener('keydown', e => {
  if (!book || document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return;
  const onButton = e.target.closest('button');
  if (e.key === 'ArrowRight' || (!onButton && (e.key === ' ' || e.key === 'Enter'))) {
    e.preventDefault();
    if (!e.repeat) advance();
  } else if (e.key === 'ArrowLeft') show(at - 1);
  else if (e.key.toLowerCase() === 'c') openChapters();
  else if (e.key.toLowerCase() === 'm') toggleMusic();
  else if (e.key.toLowerCase() === 'v' && !$('see').hidden) openViewer();
});

// Al girar el teléfono o cambiar la ventana, la frase se reparte de nuevo.
let resizeTimer, lastWidth = innerWidth;
addEventListener('resize', () => {
  fitScene();
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (book && innerWidth !== lastWidth) show(at);
    lastWidth = innerWidth;
  }, 150);
});

let drag = 0;
addEventListener('dragenter', () => { drag++; document.body.classList.toggle('dragging', !library.hidden); });
addEventListener('dragleave', () => { if (--drag <= 0) { drag = 0; document.body.classList.remove('dragging'); } });
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => {
  e.preventDefault();
  drag = 0;
  document.body.classList.remove('dragging');
  if (!library.hidden && e.dataTransfer.files.length) addFiles([...e.dataTransfer.files]);
});

/* ---------- Instalación (PWA) ---------- */
let installPrompt = null;
addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installPrompt = e;
  $('install').hidden = false;
});
addEventListener('appinstalled', () => { $('install').hidden = true; });
$('install').addEventListener('click', async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null; // el navegador solo deja usarlo una vez
  $('install').hidden = true;
});
// En iOS no existe ese aviso: se instala desde el menú Compartir.
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
$('ios-help').hidden = !isIOS || navigator.standalone || matchMedia('(display-mode: standalone)').matches;

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(console.error);
}

/* ---------- Inicio ---------- */
Scene.init($('scene'));
Scene.start().catch(console.error); // sin Phaser se ve el lugar, sin personaje
fitScene();
setupMoods();
setupSettings();
applySettings();
loadBackdrops().catch(console.error);
showLibrary().catch(e => { console.error(e); toast('El navegador no permite guardar libros en esta página.'); });
