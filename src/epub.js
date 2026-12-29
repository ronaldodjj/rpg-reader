/* Lector de EPUB sin librerías.
   Un EPUB es un ZIP con XHTML dentro: aquí se abre el ZIP, se sigue el orden
   del libro (spine) y se convierte todo en una lista plana de "escenas":
     { t: 's', x: 'Una frase.' }      texto
     { t: 'h', x: 'Capítulo 1' }      título
     { t: 'i', src: 'ruta', x: alt }  ilustración                          */

/* ---------- ZIP ---------- */
class Zip {
  constructor(buffer) {
    this.buffer = buffer;
    this.view = new DataView(buffer);
    this.entries = new Map();
    this.readDirectory();
  }

  readDirectory() {
    const v = this.view;
    let end = -1;
    const min = Math.max(0, v.byteLength - 65557);
    for (let i = v.byteLength - 22; i >= min; i--) {
      if (v.getUint32(i, true) === 0x06054b50) { end = i; break; }
    }
    if (end < 0) throw new Error('El archivo no es un EPUB válido o está dañado.');

    const utf8 = new TextDecoder();
    const count = v.getUint16(end + 10, true);
    let p = v.getUint32(end + 16, true);
    for (let n = 0; n < count; n++) {
      if (v.getUint32(p, true) !== 0x02014b50) throw new Error('El EPUB está dañado.');
      const nameLen = v.getUint16(p + 28, true);
      const name = utf8.decode(new Uint8Array(this.buffer, p + 46, nameLen));
      this.entries.set(name, {
        method: v.getUint16(p + 10, true),
        size: v.getUint32(p + 20, true),
        offset: v.getUint32(p + 42, true),
      });
      p += 46 + nameLen + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
  }

  has(name) { return this.entries.has(name); }

  // Hay EPUB que no respetan las mayúsculas de sus propios archivos.
  find(name) {
    if (this.entries.has(name)) return name;
    const lower = name.toLowerCase();
    return [...this.entries.keys()].find(k => k.toLowerCase() === lower) || '';
  }

  async bytes(name) {
    const e = this.entries.get(name);
    if (!e) throw new Error('Falta un archivo dentro del EPUB: ' + name);
    const v = this.view;
    const start = e.offset + 30 + v.getUint16(e.offset + 26, true) + v.getUint16(e.offset + 28, true);
    const data = new Uint8Array(this.buffer, start, e.size);
    if (e.method === 0) return data;
    if (e.method !== 8) throw new Error('El EPUB usa una compresión no compatible.');
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  async text(name) {
    const b = await this.bytes(name);
    const enc = b[0] === 0xff && b[1] === 0xfe ? 'utf-16le'
      : b[0] === 0xfe && b[1] === 0xff ? 'utf-16be'
      : (/encoding=["']([\w-]+)["']/.exec(new TextDecoder('latin1').decode(b.subarray(0, 200))) || [])[1] || 'utf-8';
    try { return new TextDecoder(enc).decode(b); } catch { return new TextDecoder().decode(b); }
  }
}

/* ---------- Separar por puntos ---------- */
const ABBREVIATIONS = new Set(('sr sra srta sres dr dra dres d dña prof profa lic ing arq gral cnel cap tte sgto ' +
  'ud uds vd vds st sta sto mr mrs ms jr vs núm nro no pág págs vol fig ed cía av avda p pp cf ej aprox tel ' +
  'ee uu ss mm aa rr').split(' '));

function splitSentences(text) {
  const out = [];
  const re = /[.…]+(?:[»”"'’)\]]|\[\d+\])*/g;
  let start = 0, m;
  while ((m = re.exec(text))) {
    const end = m.index + m[0].length;
    const rest = text.slice(end);
    // Tras el punto debe venir un espacio, una raya de diálogo o el final (así "3.14" no se corta).
    if (rest && !/^[\s—–]/.test(rest)) continue;
    // Si sigue en minúscula, la frase continúa ("Pues... no sé").
    if (/^[\s—–]*[¿¡«“"'(]*\p{Ll}/u.test(rest)) continue;
    if (m[0][0] === '.' && !m[0].startsWith('..') && rest) {
      const word = (/([\p{L}]+)$/u.exec(text.slice(start, m.index)) || [])[1] || '';
      if (ABBREVIATIONS.has(word.toLowerCase()) || /^\p{Lu}$/u.test(word)) continue;
    }
    out.push(text.slice(start, end).trim());
    start = end;
  }
  const tail = text.slice(start).trim();
  if (tail) out.push(tail);
  return out.filter(s => /[\p{L}\p{N}]/u.test(s));
}

/* ---------- Utilidades ---------- */
function resolvePath(base, href) {
  let clean = href.split('#')[0].split('?')[0];
  try { clean = decodeURIComponent(clean); } catch { /* se usa tal cual */ }
  if (!clean) return base;
  const parts = clean.startsWith('/') ? [] : base.split('/').slice(0, -1);
  for (const s of clean.split('/')) {
    if (s === '..') parts.pop();
    else if (s && s !== '.') parts.push(s);
  }
  return parts.join('/');
}

function fragment(href) {
  const f = href.split('#')[1] || '';
  try { return decodeURIComponent(f); } catch { return f; }
}

const byTag = (node, name) => [...node.getElementsByTagNameNS('*', name)];
const tidy = s => s.replace(/[\s\u00a0]+/g, ' ').replace(/\u00ad/g, '').trim();

function parseMarkup(source, type) {
  const doc = new DOMParser().parseFromString(source, type);
  if (type !== 'text/html' && doc.getElementsByTagName('parsererror').length) {
    return new DOMParser().parseFromString(source, 'text/html');
  }
  return doc;
}

/* ---------- XHTML -> escenas ---------- */
const BLOCKS = new Set(('address article aside blockquote body center dd div dl dt figcaption figure footer header ' +
  'hr li main nav ol p pre section table td th tr ul').split(' '));
const SKIP = new Set(['script', 'style', 'head', 'title', 'rt', 'rp', 'template', 'audio', 'video', 'math']);

const XLINK = 'http://www.w3.org/1999/xlink';
const IMAGE_TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', svg: 'image/svg+xml', webp: 'image/webp', avif: 'image/avif' };

/* Las ediciones "sin imágenes" de Project Gutenberg cambian cada dibujo por
   <span id="img_images_01-017.jpg">01-017.jpg (182K)</span>. El id conserva la ruta
   original, así que la imagen se puede pedir a gutenberg.org cuando el lector la abra. */
const isPlaceholder = node => node.localName === 'span' && !node.children.length &&
  /^img_.+\.(jpe?g|png|gif|svg|webp)$/i.test(node.getAttribute('id') || '');
const isImage = node => node.localName === 'img' || node.localName === 'image' || isPlaceholder(node);
const imagesIn = node => [...node.getElementsByTagName('*')].filter(isImage);

function gutenbergBase(opf) {
  for (const el of [...byTag(opf, 'identifier'), ...byTag(opf, 'source')]) {
    const id = /gutenberg\.org\/(?:ebooks\/|files\/)?(\d+)/i.exec(el.textContent);
    if (id) return `https://www.gutenberg.org/cache/epub/${id[1]}/`;
  }
  return '';
}

// Ruta dentro del ZIP, data: o dirección web de una imagen; '' si no hay de dónde sacarla.
function imageSource(zip, path, node) {
  if (isPlaceholder(node)) {
    const file = node.getAttribute('id').slice(4).replace(/^images_/, 'images/');
    return zip.remote && zip.remote + file.split('/').map(encodeURIComponent).join('/');
  }
  const src = node.getAttribute('src') || node.getAttribute('href') || node.getAttributeNS(XLINK, 'href') || node.getAttribute('xlink:href') || '';
  if (/^data:image\//i.test(src)) return src;
  if (!src || /^[a-z]+:/i.test(src)) return '';
  return zip.find(resolvePath(path, src));
}

const rawAlt = node => tidy(isPlaceholder(node) ? node.textContent : node.getAttribute('alt') || '');

// Algunos editores ponen el nombre del archivo o "image" como descripción.
function altText(node) {
  const alt = rawAlt(node);
  return /^(image|img|imagen|picture|cover|portada|ilustraci[oó]n|illustration|\[.*\])$|\.(jpe?g|png|gif|svg|webp)\b/i.test(alt) ? '' : alt;
}

function extractItems(root, path, zip, ornaments, items, anchors) {
  let buffer = '', capital = '', before = [], after = [];
  const flush = () => {
    const text = tidy(buffer);
    buffer = '';
    items.push(...before);
    if (text) for (const x of splitSentences(text)) items.push({ t: 's', x });
    items.push(...after);
    before = [];
    after = [];
  };
  const mark = node => {
    const id = node.getAttribute('id') || (node.localName === 'a' && node.getAttribute('name'));
    if (id) anchors.set(path + '#' + id, items.length);
  };
  // Una imagen en medio de un párrafo no parte la frase: sale antes o después.
  const addImage = item => (buffer.trim() ? after : before).push(item);

  const walk = node => {
    if (node.nodeType === 3 || node.nodeType === 4) {
      let text = node.nodeValue;
      if (capital && text.trim()) { text = capital + text.trimStart(); capital = ''; }
      buffer += text;
      return;
    }
    if (node.nodeType !== 1) return;
    const tag = node.localName.toLowerCase();
    if (SKIP.has(tag)) return;

    const heading = /^h[1-6]$/.test(tag);
    const block = heading || BLOCKS.has(tag);
    if (block) flush();
    mark(node);

    if (tag === 'br') { buffer += ' '; return; }
    if (isImage(node)) {
      const alt = rawAlt(node);
      // Letra capital dibujada: se une a la palabra que sigue ("A" + "LICE").
      if (/^["'«“‘¿¡—]*\p{L}$/u.test(alt)) { capital = alt; return; }
      const src = imageSource(zip, path, node);
      if (src && !ornaments.has(src)) addImage({ t: 'i', src, x: altText(node) });
      return;
    }
    if (tag === 'svg' && !byTag(node, 'image').length) {
      addImage({ t: 'i', src: 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(node)), x: tidy(node.getAttribute('aria-label') || '') });
      return;
    }

    // Ilustración con pie: la imagen sigue en pantalla mientras se lee el pie.
    const caption = !heading && tag !== 'body' && [...node.children].find(c =>
      c.localName === 'figcaption' || /(^|[\s_-])caption/i.test(c.getAttribute('class') || ''));
    if (caption) {
      const images = imagesIn(node);
      const src = images.length === 1 && imageSource(zip, path, images[0]);
      const text = tidy(caption.textContent);
      if (src && splitSentences(text).length && tidy(node.textContent) === text) {
        flush();
        for (const el of node.getElementsByTagName('*')) mark(el);
        for (const x of splitSentences(text)) items.push({ t: 'i', src, x });
        return;
      }
    }

    if (heading) {
      for (const img of imagesIn(node)) walk(img);
      flush();
      const x = tidy([...node.childNodes].map(function read(n) {
        if (n.nodeType === 3) return n.nodeValue;
        if (n.nodeType !== 1 || SKIP.has(n.localName) || isPlaceholder(n)) return '';
        return n.localName === 'br' ? ' ' : [...n.childNodes].map(read).join('');
      }).join(''));
      if (x) items.push({ t: 'h', x: capital + x });
      if (x) capital = '';
      return;
    }
    for (const child of node.childNodes) walk(child);
    if (block) flush();
  };
  walk(root);
  flush();
}

/* ---------- Libro ---------- */
export async function openEpub(buffer) {
  const zip = new Zip(buffer);
  if (!zip.has('META-INF/container.xml')) throw new Error('El archivo no es un EPUB (falta container.xml).');

  const container = parseMarkup(await zip.text('META-INF/container.xml'), 'application/xml');
  const opfPath = byTag(container, 'rootfile')[0]?.getAttribute('full-path');
  if (!opfPath) throw new Error('El EPUB no indica dónde está su contenido.');
  const opf = parseMarkup(await zip.text(opfPath), 'application/xml');

  zip.remote = gutenbergBase(opf);

  const manifest = new Map();
  for (const el of byTag(opf, 'item')) {
    manifest.set(el.getAttribute('id'), {
      path: resolvePath(opfPath, el.getAttribute('href') || ''),
      type: el.getAttribute('media-type') || '',
      props: (el.getAttribute('properties') || '').split(/\s+/),
    });
  }
  const spine = byTag(opf, 'itemref')
    .filter(el => el.getAttribute('linear') !== 'no')
    .map(el => manifest.get(el.getAttribute('idref')))
    .filter(it => it && zip.has(it.path) && !it.props.includes('nav'));

  // Las fuentes ofuscadas no molestan; el texto cifrado (DRM) sí.
  if (zip.has('META-INF/encryption.xml')) {
    const enc = parseMarkup(await zip.text('META-INF/encryption.xml'), 'application/xml');
    const locked = new Set(byTag(enc, 'CipherReference').map(el => resolvePath('', el.getAttribute('URI') || '')));
    if (spine.some(it => locked.has(it.path))) throw new Error('Este libro tiene protección DRM y no se puede leer aquí.');
  }

  const items = [], anchors = new Map(), uses = new Map(), pages = [];
  for (const it of spine) {
    const body = byTag(parseMarkup(await zip.text(it.path), 'application/xhtml+xml'), 'body')[0];
    if (!body) continue;
    pages.push({ path: it.path, body });
    for (const img of imagesIn(body)) {
      const src = imageSource(zip, it.path, img);
      uses.set(src, (uses.get(src) || 0) + 1);
    }
  }
  // Una imagen que se repite tanto es un adorno (separadores, viñetas), no una ilustración.
  const ornaments = new Set([...uses].filter(([, n]) => n >= 4).map(([src]) => src));
  for (const { path, body } of pages) {
    anchors.set(path, items.length);
    extractItems(body, path, zip, ornaments, items, anchors);
  }
  if (!items.length) throw new Error('No se encontró texto en este EPUB.');

  const all = [...manifest.values()];
  const coverId = byTag(opf, 'meta').find(m => m.getAttribute('name') === 'cover')?.getAttribute('content');
  const coverItem = all.find(i => i.props.includes('cover-image')) || manifest.get(coverId);
  const book = {
    title: tidy(byTag(opf, 'title')[0]?.textContent || '') || 'Libro sin título',
    author: byTag(opf, 'creator').map(e => tidy(e.textContent)).filter(Boolean).join(', '),
    items,
    chapters: await readChapters(zip, all, opf, manifest, anchors, items),
    async image(path) {
      if (path.startsWith('data:')) return (await fetch(path)).blob();
      const type = IMAGE_TYPES[path.split('.').pop().toLowerCase()] || all.find(i => i.path === path)?.type || '';
      return new Blob([await zip.bytes(path)], { type });
    },
  };
  book.cover = coverItem && coverItem.type.startsWith('image/') && zip.has(coverItem.path)
    ? await book.image(coverItem.path) : null;
  return book;
}

async function readChapters(zip, all, opf, manifest, anchors, items) {
  const raw = [];
  const add = (base, href, title) => {
    const path = resolvePath(base, href);
    const at = anchors.get(path + '#' + fragment(href)) ?? anchors.get(path);
    if (at !== undefined && at < items.length && tidy(title)) raw.push({ title: tidy(title), at });
  };

  const nav = all.find(i => i.props.includes('nav'));
  if (nav && zip.has(nav.path)) {
    const doc = parseMarkup(await zip.text(nav.path), 'application/xhtml+xml');
    const navs = byTag(doc, 'nav');
    const toc = navs.find(n => (n.getAttributeNS('http://www.idpf.org/2007/ops', 'type') || n.getAttribute('epub:type')) === 'toc') || navs[0];
    if (toc) for (const a of byTag(toc, 'a')) add(nav.path, a.getAttribute('href') || '', a.textContent);
  }
  if (!raw.length) {
    const ncx = manifest.get(byTag(opf, 'spine')[0]?.getAttribute('toc')) || all.find(i => i.type === 'application/x-dtbncx+xml');
    if (ncx && zip.has(ncx.path)) {
      const doc = parseMarkup(await zip.text(ncx.path), 'application/xml');
      for (const point of byTag(doc, 'navPoint')) {
        add(ncx.path, byTag(point, 'content')[0]?.getAttribute('src') || '', byTag(point, 'text')[0]?.textContent || '');
      }
    }
  }
  if (!raw.length) items.forEach((it, at) => { if (it.t === 'h') raw.push({ title: it.x, at }); });

  raw.sort((a, b) => a.at - b.at);
  const chapters = raw.filter((c, i) => i === 0 || c.at !== raw[i - 1].at);
  if (!chapters.length || chapters[0].at > 0) chapters.unshift({ title: 'Inicio', at: 0 });
  return chapters;
}
