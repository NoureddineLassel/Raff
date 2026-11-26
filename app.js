'use strict';
/* مكتبة رفّ — قارئ PDF عربي مع ملاحظات وكتابة بالقلم واستخراج نص وإحصائيات. */

// ---------- Helpers ----------
const $ = (s, r = document) => r.querySelector(s);
const PROPS = new Set(['value', 'checked', 'disabled', 'hidden', 'textContent']);
function el(tag, props, ...kids) {
  const e = tag === 'svg' || tag === 'path' || tag === 'rect' || tag === 'text' || tag === 'line' || tag === 'g'
    ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.setAttribute('class', v);
    else if (k === 'style') e.style.cssText = v;
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else if (PROPS.has(k)) e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : String(c));
  return e;
}
const ICONS = {
  back: 'M9 6l6 6-6 6',
  thumbs: 'M4 4h6v7H4zM14 4h6v7h-6zM4 15h6v5H4zM14 15h6v5h-6z',
  bookmark: 'M6 3h12v18l-6-4-6 4z',
  pen: 'M4 20l4-1 11-11-3-3L5 16zM14 6l3 3',
  pencil: 'M4 20l3-1 10-10-2-2L5 17zM15 5l2-2 4 4-2 2',
  marker: 'M9 15l-4 5h6l2-2M9 15l7-11 4 3-7 11z',
  eraser: 'M16 3l5 5-11 11H5l-2-2zM9 9l6 6',
  text: 'M5 5h14M12 5v14M8 19h8',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3',
  redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3',
  plus: 'M12 5v14M5 12h14',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  close: 'M6 6l12 12M18 6L6 18',
  translate: 'M4 5h8M8 3v2M6 5c0 4 3 7 6 8M10 5c-1 4-3 7-6 8M13 21l4-9 4 9M14.5 18h5',
  note: 'M5 3h11l3 3v15H5zM8 10h8M8 14h6',
  underline: 'M7 4v6a5 5 0 0010 0V4M5 20h14',
  copy: 'M8 8h12v12H8zM4 16V4h12',
  scan: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 9h8M8 12h8M8 15h5',
  spread: 'M12 6.5C10 5 7 4.5 3 5v13c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5V5c-4-.5-7 0-9 1.5zM12 6.5v13',
  list: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  palette: 'M12 3a9 9 0 100 18c1.1 0 1.5-.8 1.5-1.6 0-1-.8-1.4-.8-2.4 0-.9.7-1.5 1.6-1.5H17a4 4 0 004-4c0-4.7-4-8.5-9-8.5zM7.5 11h.01M10 7.5h.01M14.5 7.5h.01',
  upload: 'M12 16V4M7 9l5-5 5 5M4 20h16',
  type: 'M3 7h18M3 12h18M3 17h10',
  clear: 'M5 5l14 14M4 12a8 8 0 1016 0 8 8 0 10-16 0',
  tag: 'M3 12V4h8l10 10-8 8zM7.5 8.5h.01',
  pin: 'M9 4h6M10 4v6l-3 4h10l-3-4V4M12 14v7',
  autohide: 'M4 4h6v16H4zM14 12h7M17 9l-3 3 3 3',
  float: 'M3 8h12v12H3zM9 4h12v12M3 11h12',
  info: 'M12 3a9 9 0 100 18 9 9 0 100-18zM12 11v6M12 7.5h.01',
  globe: 'M12 3a9 9 0 100 18 9 9 0 100-18zM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9M12 3C9.5 5.6 8.2 8.6 8.2 12s1.3 6.4 3.8 9',
  pillars: 'M3 9l9-5 9 5M5 9v9M9.7 9v9M14.3 9v9M19 9v9M3 20h18',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0012 3z',
  target: 'M12 3a9 9 0 100 18 9 9 0 100-18zM12 7a5 5 0 100 10 5 5 0 100-10zM12 11a1 1 0 100 2 1 1 0 100-2z',
  chat: 'M4 5h16v11H9l-5 4z',
  cap: 'M2 9l10-5 10 5-10 5zM6 11.2V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.8M22 9v5',
  book: 'M4 5c2.5-1.3 5.5-1.3 8 0v14c-2.5-1.3-5.5-1.3-8 0zM12 5c2.5-1.3 5.5-1.3 8 0v14c-2.5-1.3-5.5-1.3-8 0z',
  search: 'M10.5 4a6.5 6.5 0 100 13 6.5 6.5 0 100-13zM15.5 15.5L20 20',
  eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 100-6z',
  clock: 'M12 3a9 9 0 100 18 9 9 0 100-18zM12 7v5l3 2',
  zoom: 'M10.5 4a6.5 6.5 0 100 13 6.5 6.5 0 100-13zM15.5 15.5L21 21M8 10.5h5M10.5 8v5',
};
function icon(name, extra) {
  const s = el('svg', { class: 'icon', viewBox: '0 0 24 24', 'aria-hidden': 'true', style: extra || null });
  s.append(el('path', { d: ICONS[name] }));
  if (name === 'more') s.style.strokeWidth = '3.2';
  return s;
}
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const nf = new Intl.NumberFormat('ar-u-nu-latn');
const fmt = (n) => nf.format(Math.round(n));
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
const later = new Map();
const APP_VERSION = 'raff-v38'; // يطابق VERSION في sw.js
// تشخيص القلم: يعرض على الشاشة ما يصل من أحداث Apple Pencil وما يحدث عند الثبات
const inkDiag = { on: false, el: null, n: {}, last: '', hold: '', shape: '', log(k, v) {
  if (!this.on) return;
  if (k === 'ev') this.n[v] = (this.n[v] || 0) + 1; else this[k] = v;
  if (!this.el || !this.el.isConnected) { this.el = el('pre', { class: 'ink-diag', dir: 'ltr' }); document.body.append(this.el); }
  this.el.textContent = `${APP_VERSION}\n${Object.entries(this.n).map(([a, b]) => `${a}: ${b}`).join('\n')}\nlast: ${this.last}\nhold: ${this.hold}\nshape: ${this.shape}`;
} };
function saveLater(key, fn, ms = 500) {
  const prev = later.get(key); if (prev) clearTimeout(prev.t);
  later.set(key, { fn, t: setTimeout(() => { later.delete(key); fn(); }, ms) });
}
/** ينفّذ كل الحفظ المؤجَّل فورًا (عند إخفاء التطبيق أو إغلاقه). */
function flushLater() { const jobs = [...later.values()]; later.clear(); jobs.forEach((j) => { clearTimeout(j.t); j.fn(); }); }
function toast(msg, action) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const t = el('div', { class: 'toast', role: 'status' }, msg,
    action ? el('button', { class: 'toast-act', onclick: () => { t.remove(); action.fn(); } }, action.label) : null);
  document.body.append(t);
  setTimeout(() => t.remove(), action ? 7000 : 2600);
}
const isArabic = (s) => (s.match(/[؀-ۿ]/g) || []).length > s.replace(/\s/g, '').length * 0.3;

// ---------- Claude runtime capabilities (optional) ----------
const caps = {};
function cap(name) {
  if (!(name in caps)) caps[name] = (window.claude && window.claude.use) ? window.claude.use(name).catch(() => null) : Promise.resolve(null);
  return caps[name];
}

// ---------- Storage ----------
// داخل Claude تُحفظ البيانات في حسابك (قاعدة بيانات التطبيق وملفاته)، فتبقى بعد إغلاق التطبيق وتظهر على أجهزتك الأخرى.
// خارج Claude تُحفظ في IndexedDB في هذا المتصفح فقط. ملفات PDF تُنسخ دائمًا في IndexedDB لتُفتح بسرعة.
const STORES = ['books', 'files', 'notes', 'marks', 'ink', 'ocr', 'daily', 'meta', 'shelves'];
const MAX_ASSET = 20 * 1024 * 1024;
const Local = {
  db: null, ok: true, mem: new Map(),
  async open() {
    try {
      this.db = await new Promise((res, rej) => {
        const r = indexedDB.open('raff-library', 2);
        r.onupgradeneeded = () => { for (const s of STORES) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); };
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
        r.onblocked = () => rej(new Error('blocked'));
      });
    } catch (e) { this.ok = false; }
  },
  m(s) { if (!this.mem.has(s)) this.mem.set(s, new Map()); return this.mem.get(s); },
  req(s, mode, fn) {
    return new Promise((res, rej) => {
      const t = this.db.transaction(s, mode); const r = fn(t.objectStore(s));
      t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    });
  },
  async get(s, k) { if (!this.ok) return this.m(s).get(k); try { return await this.req(s, 'readonly', (st) => st.get(k)); } catch { return undefined; } },
  async all(s) { if (!this.ok) return [...this.m(s).values()]; try { return await this.req(s, 'readonly', (st) => st.getAll()); } catch { return []; } },
  async keys(s) { if (!this.ok) return [...this.m(s).keys()]; try { return await this.req(s, 'readonly', (st) => st.getAllKeys()); } catch { return []; } },
  async put(s, k, v) { if (!this.ok) { this.m(s).set(k, v); return; } await this.req(s, 'readwrite', (st) => st.put(v, k)); },
  async del(s, k) { if (!this.ok) { this.m(s).delete(k); return; } await this.req(s, 'readwrite', (st) => st.delete(k)); },
};
const Cloud = {
  ok: false, base: null, latest: new Map(), running: new Map(),
  async init() {
    try {
      const [db, user] = await Promise.all([cap('db'), cap('user')]);
      if (!db || !user) return false;
      const id = await user.id();
      if (!id) return false;
      this.base = db.doc(`data/users/${id}/raff`);
      await this.base.collection('meta').doc('settings').get();
      this.ok = true;
    } catch (e) { console.warn('cloud storage unavailable', e); this.ok = false; }
    return this.ok;
  },
  ref(s, k) { return this.base.collection(s).doc(String(k)); },
  enc(v) { return JSON.parse(JSON.stringify(Array.isArray(v) ? { isList: true, list: v } : v)); },
  dec(d) { return d && d.isList ? d.list : d; },
  async get(s, k) { const d = await this.ref(s, k).get(); return d.exists ? this.dec(d.data()) : undefined; },
  async all(s) { const q = await this.base.collection(s).get(); return q.docs.map((d) => this.dec(d.data())); },
  async keys(s) { const q = await this.base.collection(s).get(); return q.docs.map((d) => d.id); },
  put(s, k, v) { const body = this.enc(v); return this.queue(`${s}/${k}`, () => this.ref(s, k).set(body)); },
  del(s, k) { return this.queue(`${s}/${k}`, () => this.ref(s, k).delete()); },
  // كتابة واحدة في كل مرة لكل مستند، ويُكتفى بآخر قيمة إن تراكمت التعديلات.
  queue(key, job) {
    this.latest.set(key, job);
    if (this.running.has(key)) return this.running.get(key);
    const p = (async () => {
      try {
        while (this.latest.has(key)) {
          const j = this.latest.get(key); this.latest.delete(key);
          try { await j(); } catch (e) {
            if (e?.code !== 'unavailable') throw e;
            await new Promise((r) => setTimeout(r, 700 + Math.random() * 800));
            await j();
          }
        }
      } finally { this.running.delete(key); }
    })();
    this.running.set(key, p);
    return p;
  },
};
// كتابة القلم تُضغط في نص قصير حتى تتسع الصفحة الواحدة لآلاف النقاط.
const packInk = (strokes) => (strokes || []).map((k) => ({ t: k.t, c: k.c, w: k.w, d: k.p.map(([x, y, p]) => `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(p * 100)}`).join(' ') }));
const unpackInk = (list) => (list || []).map((k) => typeof k.d !== 'string' ? k
  : { t: k.t, c: k.c, w: k.w, p: k.d ? k.d.split(' ').map((q) => { const [x, y, p] = q.split(',').map(Number); return [x / 1e4, y / 1e4, p / 100]; }) : [] });
const Store = {
  pending: 0,
  be(s) { return s === 'files' || !Cloud.ok ? Local : Cloud; },
  async get(s, k) { try { const v = await this.be(s).get(s, k); return s === 'ink' && v ? unpackInk(v) : v; } catch { return undefined; } },
  async all(s) { try { return await this.be(s).all(s); } catch { return []; } },
  async keys(s) { try { return await this.be(s).keys(s); } catch { return []; } },
  put(s, k, v, quiet) { if (s === 'ink' && Cloud.ok) v = packInk(v); return this.write(() => this.be(s).put(s, k, v), quiet); },
  del(s, k, quiet) { return this.write(() => this.be(s).del(s, k), quiet); },
  async write(fn, quiet) {
    if (!quiet) { this.pending++; setSaveState('saving'); }
    try { await fn(); } catch (e) {
      console.error(e);
      toast(e?.code === 'quota_exceeded' ? 'امتلأت مساحة الحفظ في حسابك. احذف كتبًا أو ملاحظات لا تحتاجها.'
        : e?.code === 'invalid_argument' ? 'هذه الصفحة أكبر من أن تُحفظ دفعة واحدة. وزّع الكتابة على صفحة جديدة.'
        : 'تعذّر الحفظ. تحقّق من الاتصال بالإنترنت.');
    } finally { if (!quiet) { this.pending--; if (!this.pending) setSaveState('saved'); } }
  },
};
function setSaveState(st) {
  const n = $('#saveState'); if (!n) return;
  n.dataset.state = st;
  const where = Cloud.ok ? 'في حسابك' : Local.ok ? 'على هذا الجهاز' : '';
  if (!where) n.textContent = 'الحفظ مؤقت: التخزين غير متاح';
  else n.textContent = st === 'saving' ? 'جارٍ الحفظ…' : `حُفظ ${where} ${new Date().toLocaleTimeString('ar-u-nu-latn', { hour: '2-digit', minute: '2-digit' })}`;
}

// ---------- App state ----------
const DEFAULTS = {
  translateTo: 'en', ocrEngine: 'local', penOnly: true, readSize: 22, seeded: false,
  pen: { tool: 'pen', color: '#1C2220', width: 3 }, lastColor: 'yellow', claudeKey: '', noKeyTranslator: 'claude',
  shelf: 'all', allTheme: 'auto', skin: 'auto', pageMode: 'auto', turnAnim: 'curl',
};
const S = { books: [], shelves: [], notes: [], marks: [], customize: false, daily: {}, settings: structuredClone(DEFAULTS), view: 'library', noteId: null, notesTab: 'notebook', noteMode: 'type', noteQuery: '' };
const bus = new EventTarget();
const changed = (topic) => bus.dispatchEvent(new CustomEvent('change', { detail: topic }));
const saveSettings = () => Store.put('meta', 'settings', S.settings);
const saveBook = (b, quiet) => saveLater('book:' + b.id, () => Store.put('books', b.id, b, quiet), 400);
// كتابة القلم في الدفتر تُحفظ في مستندات منفصلة لكل صفحة، والملاحظة نفسها تحمل النص فقط.
const noteForSave = (n) => ({ ...n, pages: n.pages.map(({ strokes, ...p }) => p) });
const saveNote = (n) => saveLater('note:' + n.id, () => Store.put('notes', n.id, noteForSave(n)), 500);
const saveNoteInk = (pg) => saveLater('ink:np:' + pg.id, () => Store.put('ink', 'np:' + pg.id, pg.strokes || []), 300);
const saveDaily = (d) => saveLater('daily:' + d.date, () => Store.put('daily', d.date, d, true), 15000);
function todayRec() { const k = dayKey(); return (S.daily[k] ||= { date: k, sec: 0, pages: [], books: {} }); }

// ---------- PDF ----------
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('vendor/pdf.worker.min.js', location.href).href;
async function renderToCanvas(pdf, n, width, canvas) {
  const page = await pdf.getPage(n);
  const vp1 = page.getViewport({ scale: 1 });
  const vp = page.getViewport({ scale: width / vp1.width });
  canvas = canvas || document.createElement('canvas');
  canvas.width = Math.round(vp.width); canvas.height = Math.round(vp.height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport: vp }).promise;
  return canvas;
}
async function addBook(file, title) {
  const buf = await file.arrayBuffer();
  let pdf;
  try { pdf = await pdfjsLib.getDocument({ data: buf.slice(0) }).promise; } catch { toast(`«${file.name}» ليس ملف PDF صالحًا.`); return; }
  const c = await renderToCanvas(pdf, 1, 360);
  const dir = await detectDir(pdf);
  const book = {
    id: uid(), title: title || file.name.replace(/\.pdf$/i, ''), pages: pdf.numPages, cover: c.toDataURL('image/jpeg', 0.8),
    added: Date.now(), lastOpened: 0, lastPage: 1, seen: [], bookmarks: [], secs: 0, size: buf.byteLength, dir,
    shelf: S.settings.shelf !== 'all' && S.shelves.some((x) => x.id === S.settings.shelf) ? S.settings.shelf : null,
  };
  pdf.destroy();
  S.books.push(book);
  changed('books');
  await Store.write(() => storeBookFile(book, buf));
  await Store.put('books', book.id, book);
  changed('books');
  return book;
}
/** ينسخ الملف في هذا الجهاز، ويرفعه إلى حسابك إن كان 20 م.ب أو أقل. */
async function storeBookFile(book, buf) {
  await Local.put('files', book.id, buf);
  book.localOnly = true;
  if (!Cloud.ok) return;
  if (buf.byteLength > MAX_ASSET) { toast(`«${book.title}» أكبر من 20 م.ب، فحُفظ ملفه على هذا الجهاز فقط.`); return; }
  const assets = await cap('assets');
  if (!assets) return;
  try {
    const r = await assets.upload(new Blob([buf], { type: 'application/pdf' }), { type: 'application/pdf' });
    book.assetId = r.id; book.localOnly = false;
  } catch (e) {
    console.error(e);
    toast(`تعذّر رفع «${book.title}» إلى حسابك، فحُفظ على هذا الجهاز فقط.`);
  }
}
async function loadBookFile(book) {
  const cached = await Local.get('files', book.id);
  if (cached) return cached;
  if (!book.assetId) return null;
  try {
    const res = await fetch('/_blob/' + book.assetId);
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    Local.put('files', book.id, buf.slice(0)).catch(() => {});
    return buf;
  } catch { return null; }
}
async function deleteBook(id) {
  const book = S.books.find((b) => b.id === id);
  if (book?.assetId) cap('assets').then((a) => a?.delete(book.assetId)).catch(() => {});
  S.books = S.books.filter((b) => b.id !== id);
  const gone = S.marks.filter((m) => m.bookId === id);
  S.marks = S.marks.filter((m) => m.bookId !== id);
  await Store.del('books', id); await Local.del('files', id).catch(() => {});
  for (const m of gone) await Store.del('marks', m.id);
  for (const s of ['ink', 'ocr']) for (const k of await Store.keys(s)) if (String(k).startsWith(id + ':')) await Store.del(s, k);
  changed('books');
}

// ---------- Ink (Apple Pencil) ----------
// ---------- Ink geometry: hold-to-snap shapes and handwriting refinement ----------
// كل الحسابات بالبكسل الفعلي على الشاشة، ثم تُعاد إلى إحداثيات نسبية.
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const pathLen = (P) => { let L = 0; for (let i = 1; i < P.length; i++) L += dist(P[i - 1], P[i]); return L; };
function resample(P, n) {
  const L = pathLen(P), step = L / (n - 1), out = [P[0]]; let acc = 0;
  for (let i = 1; i < P.length && out.length < n; i++) {
    let a = P[i - 1]; const b = P[i]; let d = dist(a, b);
    while (acc + d >= step && out.length < n) {
      const t = (step - acc) / d, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      out.push(q); a = q; d = dist(a, b); acc = 0;
    }
    acc += d;
  }
  while (out.length < n) out.push(P.at(-1));
  return out;
}
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
function rdp(P, eps) {
  if (P.length < 3) return P.slice();
  let idx = 0, md = 0;
  for (let i = 1; i < P.length - 1; i++) { const d = segDist(P[i], P[0], P.at(-1)); if (d > md) { md = d; idx = i; } }
  if (md <= eps) return [P[0], P.at(-1)];
  return rdp(P.slice(0, idx + 1), eps).slice(0, -1).concat(rdp(P.slice(idx), eps));
}
const turnDeg = (a, b, c) => {
  let d = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
  while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  return Math.abs(d * 180 / Math.PI);
};
/** يزيل الرؤوس التي لا تشكّل زاوية حقيقية في مضلّع مغلق. */
function cleanCorners(V) {
  let changed = true;
  while (changed && V.length > 3) {
    changed = false;
    for (let i = 0; i < V.length; i++) {
      const a = V[(i - 1 + V.length) % V.length], b = V[i], c = V[(i + 1) % V.length];
      if (turnDeg(a, b, c) < 28 || dist(a, b) < 6) { V.splice(i, 1); changed = true; break; }
    }
  }
  return V;
}
const polyErr = (R, V, closed) => {
  const E = closed ? V.map((v, i) => [v, V[(i + 1) % V.length]]) : V.slice(1).map((v, i) => [V[i], v]);
  return R.reduce((s, p) => s + Math.min(...E.map(([a, b]) => segDist(p, a, b))), 0) / R.length;
};
function snapAxis(a, b) { // يجعل الخط أفقيًا أو عموديًا إن كان قريبًا من ذلك
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, m = ((ang % 90) + 90) % 90;
  if (m < 5 || m > 85) return Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? [b[0], a[1]] : [a[0], b[1]];
  return b;
}
/** يتعرّف على الشكل المرسوم: خط، دائرة، قطع ناقص، مثلث، مستطيل، مضلّع، أو خط منكسر. */
function recognizeShape(P) {
  const L = pathLen(P); if (L < 30) return null;
  const R = resample(P, 72), a = R[0], z = R.at(-1), chord = dist(a, z);
  const line = fitLine(R, L);
  if (line) return { kind: 'line', pts: [line[0], snapAxis(line[0], line[1])] };
  const closed = chord < Math.max(18, L * 0.2);
  if (closed) {
    // القطع الناقص: محوره من التحليل إلى المكوّنات الرئيسية
    const cx = R.reduce((s, p) => s + p[0], 0) / R.length, cy = R.reduce((s, p) => s + p[1], 0) / R.length;
    let sxx = 0, syy = 0, sxy = 0; for (const [x, y] of R) { sxx += (x - cx) ** 2; syy += (y - cy) ** 2; sxy += (x - cx) * (y - cy); }
    let th = 0.5 * Math.atan2(2 * sxy, sxx - syy);
    if (Math.abs(th) < 0.1 || Math.abs(Math.abs(th) - Math.PI / 2) < 0.1) th = Math.round(th / (Math.PI / 2)) * (Math.PI / 2);
    const cos = Math.cos(th), sin = Math.sin(th), Q = R.map(([x, y]) => [(x - cx) * cos + (y - cy) * sin, -(x - cx) * sin + (y - cy) * cos]);
    const minX = Math.min(...Q.map((q) => q[0])), maxX = Math.max(...Q.map((q) => q[0])), minY = Math.min(...Q.map((q) => q[1])), maxY = Math.max(...Q.map((q) => q[1]));
    let ea = (maxX - minX) / 2, eb = (maxY - minY) / 2; const ox = (maxX + minX) / 2, oy = (maxY + minY) / 2;
    const ellErr = Q.reduce((s, [x, y]) => s + Math.abs(Math.hypot((x - ox) / ea, (y - oy) / eb) - 1), 0) / Q.length;
    const V = cleanCorners(rdp(R.concat([R[0]]), L * 0.035).slice(0, -1));
    const pErr = V.length >= 3 ? polyErr(R, V, true) / L : 1;
    const asPoly = V.length >= 3 && V.length <= 8 && (pErr < 0.006 || (pErr < 0.012 && ellErr > 0.06));
    if (!asPoly && ellErr < 0.1) {
      if (ea / eb > 0.86 && ea / eb < 1.16) ea = eb = (ea + eb) / 2;
      const ccx = cx + ox * cos - oy * sin, ccy = cy + ox * sin + oy * cos, pts = [];
      for (let i = 0; i <= 96; i++) { const t = (i / 96) * 2 * Math.PI, x = ea * Math.cos(t), y = eb * Math.sin(t); pts.push([ccx + x * cos - y * sin, ccy + x * sin + y * cos]); }
      return { kind: ea === eb ? 'circle' : 'ellipse', pts };
    }
    if (V.length >= 3 && V.length <= 8 && pErr < 0.02) {
      let W = V;
      if (V.length === 4 && V.every((v, i) => Math.abs(180 - turnDeg(V[(i + 3) % 4], v, V[(i + 1) % 4]) - 90) < 15)) {
        // مستطيل: محاذاة على أطول ضلع، وأفقي/عمودي إن كان قريبًا من ذلك
        let best = 0; for (let i = 0; i < 4; i++) if (dist(V[i], V[(i + 1) % 4]) > dist(V[best], V[(best + 1) % 4])) best = i;
        let ang = Math.atan2(V[(best + 1) % 4][1] - V[best][1], V[(best + 1) % 4][0] - V[best][0]);
        const deg = ((ang * 180 / Math.PI) % 90 + 90) % 90; if (deg < 7 || deg > 83) ang = Math.round(ang / (Math.PI / 2)) * (Math.PI / 2);
        const u = [Math.cos(ang), Math.sin(ang)], v = [-u[1], u[0]], pu = V.map((p) => p[0] * u[0] + p[1] * u[1]), pv = V.map((p) => p[0] * v[0] + p[1] * v[1]);
        const [u0, u1, v0, v1] = [Math.min(...pu), Math.max(...pu), Math.min(...pv), Math.max(...pv)];
        W = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([s, t]) => [s * u[0] + t * v[0], s * u[1] + t * v[1]]);
      }
      return { kind: V.length === 3 ? 'triangle' : V.length === 4 ? 'rectangle' : 'polygon', pts: sharpPath(W.concat([W[0]])) };
    }
    return null;
  }
  const V = rdp(R, L * 0.04);
  if (V.length >= 3 && V.length <= 5 && polyErr(R, V, false) / L < 0.008) {
    const W = V.slice(); for (let i = 1; i < W.length; i++) W[i] = snapAxis(W[i - 1], W[i]);
    return { kind: 'polyline', pts: sharpPath(W) };
  }
  return null;
}
/** خط مستقيم تقريبي؟ تُهمل الالتواءات الصغيرة عند نزول القلم ورفعه، ويُطابق بأفضل خط يمر بالنقاط. */
function fitLine(R, L) {
  const trim = Math.min(14, L * 0.08), cum = [0];
  for (let i = 1; i < R.length; i++) cum.push(cum[i - 1] + dist(R[i - 1], R[i]));
  const T = R.filter((_, i) => cum[i] >= trim && cum[i] <= L - trim);
  if (T.length < 6) return null;
  const mx = T.reduce((s, p) => s + p[0], 0) / T.length, my = T.reduce((s, p) => s + p[1], 0) / T.length;
  let sxx = 0, syy = 0, sxy = 0; for (const [x, y] of T) { sxx += (x - mx) ** 2; syy += (y - my) ** 2; sxy += (x - mx) * (y - my); }
  const th = 0.5 * Math.atan2(2 * sxy, sxx - syy), u = [Math.cos(th), Math.sin(th)];
  const along = (p) => (p[0] - mx) * u[0] + (p[1] - my) * u[1], across = (p) => Math.abs(-(p[0] - mx) * u[1] + (p[1] - my) * u[0]);
  const t = T.map(along), span = Math.max(...t) - Math.min(...t), dev = Math.max(...T.map(across));
  const Lt = pathLen(T);
  // مستقيم بما يكفي، ولا يعود على نفسه
  if (span < 24 || span / Lt < 0.9 || dev > Math.max(7, span * 0.08)) return null;
  const proj = (p) => { const k = along(p); return [mx + k * u[0], my + k * u[1]]; };
  return [proj(R[0]), proj(R.at(-1))];
}
/** نقاط إضافية قرب كل رأس حتى تبقى الزوايا حادة مع رسم المنحنيات الناعم. */
function sharpPath(V) {
  const out = [];
  for (let i = 0; i < V.length - 1; i++) {
    const a = V[i], b = V[i + 1], at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    out.push(a, at(0.01), at(0.5), at(0.99));
  }
  out.push(V.at(-1));
  return out;
}
/** تنعيم خفيف لرجفة اليد في الخط وضغطه، مع تثبيت طرفيه. */
function smoothStroke(P, w, h) {
  const px = P.map(([x, y, p]) => [x * w, y * h, p]).filter((q, i, A) => i === 0 || i === A.length - 1 || dist(q, A[i - 1]) > 0.6);
  if (px.length < 5) return P;
  const K = [1, 2, 3, 2, 1], out = px.map((q, i) => {
    if (i === 0 || i === px.length - 1) return q;
    let sx = 0, sy = 0, sp = 0, sw = 0;
    for (let k = -2; k <= 2; k++) { const j = Math.max(0, Math.min(px.length - 1, i + k)), wt = K[k + 2]; sx += px[j][0] * wt; sy += px[j][1] * wt; sp += px[j][2] * wt; sw += wt; }
    return [sx / sw, sy / sw, sp / sw];
  });
  return out.map(([x, y, p]) => [+(x / w).toFixed(4), +(y / h).toFixed(4), +p.toFixed(2)]);
}
/** تقويم سطر مكتوب: يُدار ليصير أفقيًا، وتُقرّب كلماته من خط واحد. */
function straightenLine(strokes, w, h) {
  const info = strokes.map((s) => {
    const P = s.p.map(([x, y]) => [x * w, y * h]);
    const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
    return { s, P, len: Math.max(pathLen(P), 1), cx: xs.reduce((a, b) => a + b, 0) / xs.length, cy: ys.reduce((a, b) => a + b, 0) / ys.length,
      x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  });
  const gx0 = Math.min(...info.map((i) => i.x0)), gx1 = Math.max(...info.map((i) => i.x1));
  const hts = info.map((i) => i.y1 - i.y0).sort((a, b) => a - b), mh = Math.max(hts[hts.length >> 1], 8);
  if (info.length < 3 || gx1 - gx0 < Math.max(60, mh * 2.5)) return false;
  let W = 0, mx = 0, my = 0; for (const i of info) { W += i.len; mx += i.cx * i.len; my += i.cy * i.len; } mx /= W; my /= W;
  let num = 0, den = 0; for (const i of info) { num += i.len * (i.cx - mx) * (i.cy - my); den += i.len * (i.cx - mx) ** 2; }
  const ang = den ? Math.atan(num / den) : 0, deg = Math.abs(ang * 180 / Math.PI);
  if (deg > 20) return false;
  const rot = deg >= 1.2 ? -ang : 0, cos = Math.cos(rot), sin = Math.sin(rot);
  const R = (x, y) => [mx + (x - mx) * cos - (y - my) * sin, my + (x - mx) * sin + (y - my) * cos];
  for (const i of info) { i.P = i.P.map(([x, y]) => R(x, y)); [i.cx, i.cy] = R(i.cx, i.cy); i.x0 = Math.min(...i.P.map((p) => p[0])); i.x1 = Math.max(...i.P.map((p) => p[0])); }
  // الكلمات: مجموعات الخطوط المتداخلة أفقيًا (تشمل النقاط والحركات)
  const order = info.slice().sort((a, b) => a.x0 - b.x0), words = [];
  for (const i of order) { const wd = words.at(-1); if (wd && i.x0 <= wd.x1 + mh * 0.25) { wd.items.push(i); wd.x1 = Math.max(wd.x1, i.x1); } else words.push({ items: [i], x1: i.x1 }); }
  let moved = rot !== 0;
  for (const wd of words) {
    const ww = wd.items.reduce((a, i) => a + i.len, 0), wy = wd.items.reduce((a, i) => a + i.cy * i.len, 0) / ww;
    const dy = Math.max(-mh * 0.5, Math.min(mh * 0.5, (my - wy) * 0.7));
    if (Math.abs(dy) > 0.5) { moved = true; for (const i of wd.items) i.P = i.P.map(([x, y]) => [x, y + dy]); }
  }
  if (!moved) return false;
  for (const i of info) i.s.p = i.P.map(([x, y], k) => [+(x / w).toFixed(4), +(y / h).toFixed(4), i.s.p[k][2]]);
  return true;
}

class Ink {
  constructor(host, { onCommit, onStart, blend } = {}) {
    this.host = host; host.classList.add('ink-layer');
    if (blend === false) host.style.mixBlendMode = 'normal';
    this.base = el('canvas'); this.live = el('canvas'); host.append(this.base, this.live);
    this.strokes = []; this.undoS = []; this.redoS = []; this.enabled = false; this.w = 0; this.h = 0; this.dpr = 1;
    this.onCommit = onCommit; this.onStart = onStart; this.recent = [];
    host.addEventListener('pointerdown', (e) => this.down(e));
    host.addEventListener('pointermove', (e) => this.move(e));
    host.addEventListener('pointerup', (e) => this.up(e));
    host.addEventListener('pointercancel', (e) => this.up(e));
    if (inkDiag.on) for (const t of ['pointerdown', 'pointerup', 'pointercancel', 'touchstart', 'touchend', 'touchcancel', 'lostpointercapture', 'contextmenu', 'selectstart'])
      host.addEventListener(t, (e) => { inkDiag.log('ev', `${t}${e.pointerType ? '/' + e.pointerType : ''}${e.changedTouches ? '/' + [...e.changedTouches].map((x) => x.touchType || '?').join(',') : ''}`); inkDiag.log('last', `${t} @${Math.round(performance.now() - (this.moveT || 0))}ms after last move`); }, true);
    host.addEventListener('touchmove', (e) => { if (this.pid != null) e.preventDefault(); }, { passive: false });
    // في iPad يلغي إيماءُ الضغط المطوّل في النظام (التحديد والعدسة) أحداثَ القلم حين يثبت، فيُمنع على طبقة الرسم
    host.addEventListener('touchstart', (e) => {
      if (!this.enabled) return;
      const stylus = [...e.changedTouches].some((t) => t.touchType === 'stylus');
      if (stylus || !S.settings.penOnly) e.preventDefault();
    }, { passive: false });
    host.addEventListener('contextmenu', (e) => { if (this.enabled) e.preventDefault(); });
  }
  setEnabled(b) { this.enabled = b; this.host.classList.toggle('active', b); }
  load(strokes) { this.strokes = strokes || []; this.undoS = []; this.redoS = []; this.recent = []; clearTimeout(this.lineT); this.draw(); }
  resize() {
    const r = this.host.getBoundingClientRect(); if (!r.width) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(8e6 / Math.max(1, r.width * r.height))); this.w = r.width; this.h = r.height; // حدّ للصفحات المكبَّرة
    for (const c of [this.base, this.live]) { c.width = Math.round(r.width * this.dpr); c.height = Math.round(r.height * this.dpr); }
    this.draw();
  }
  pt(e) {
    const r = this.host.getBoundingClientRect();
    const p = e.pointerType === 'pen' ? (e.pressure || 0.5) : 0.5;
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, p];
  }
  down(e) {
    if (!this.enabled || e.button > 0) return;
    if (e.pointerType === 'touch' && S.settings.penOnly) return; // رفض راحة اليد: الإصبع لا يرسم
    e.preventDefault(); e.stopPropagation();
    try { this.host.setPointerCapture(e.pointerId); } catch {}
    this.pid = e.pointerId; if (!this.w) this.resize();
    this.onStart && this.onStart(this);
    const p = S.settings.pen;
    if (p.tool === 'eraser') { this.erasing = []; this.eraseAt(this.pt(e)); return; }
    clearTimeout(this.lineT);
    this.cur = { t: p.tool, c: p.color, w: p.width, p: [this.pt(e)] };
    this.holdRef = this.cur.p[0]; this.moveT = performance.now(); this.armHold();
    this.drawLive();
  }
  move(e) {
    if (e.pointerId !== this.pid) return;
    e.preventDefault(); e.stopPropagation();
    const evs = (e.getCoalescedEvents && e.getCoalescedEvents()) || [];
    if (this.cur?.shape) { // بعد ضبط الخط يتبع طرفُه القلمَ حتى رفعه
      if (this.cur.shape === 'line') { const q = this.pt(e), a = this.cur.p[0], b = snapAxis([a[0] * this.w, a[1] * this.h], [q[0] * this.w, q[1] * this.h]); this.cur.p[1] = [b[0] / this.w, b[1] / this.h, a[2]]; this.drawLive(); }
      return;
    }
    for (const ev of evs.length ? evs : [e]) { const q = this.pt(ev); if (this.erasing) this.eraseAt(q); else if (this.cur) this.cur.p.push(q); }
    if (this.cur) {
      const q = this.cur.p.at(-1);
      if (Math.hypot((q[0] - this.holdRef[0]) * this.w, (q[1] - this.holdRef[1]) * this.h) > 4) { this.holdRef = q; this.moveT = performance.now(); this.armHold(); }
      else inkDiag.log('ev', 'move (still)');
      this.drawLive();
    }
  }
  /** الضغط المستمر دون حركة بعد رسم خط أو شكل يجعله مضبوطًا. */
  armHold() { clearTimeout(this.holdT); if (S.settings.inkShapes !== false) this.holdT = setTimeout(() => this.snap(), 480); }
  snap(force) {
    const s = this.cur;
    inkDiag.log('hold', `timer fired${force ? ' (cancel)' : ''}: cur=${!!s} shape=${s?.shape || '-'} tool=${s?.t} pid=${this.pid} pts=${s?.p.length} w=${Math.round(this.w)}`);
    if (!s || s.shape || s.t === 'eraser' || (this.pid == null && !force)) return;
    const shape = recognizeShape(s.p.map(([x, y]) => [x * this.w, y * this.h]));
    inkDiag.log('shape', shape ? shape.kind : `none (len ${Math.round(pathLen(s.p.map(([x, y]) => [x * this.w, y * this.h])))}px)`);
    if (!shape) return;
    const ps = s.p.map((q) => q[2]).sort((a, b) => a - b), pr = ps[ps.length >> 1] || 0.5;
    s.p = shape.pts.map(([x, y]) => [x / this.w, y / this.h, pr]); s.shape = shape.kind;
    this.drawLive();
    this.host.classList.remove('snapped'); void this.host.offsetWidth; this.host.classList.add('snapped');
    this.host.dispatchEvent(new CustomEvent('inkshape', { bubbles: true, detail: shape.kind }));
  }
  up(e) {
    if (e.pointerId !== this.pid) return; this.pid = null; clearTimeout(this.holdT);
    // إن ألغى النظامُ القلمَ وهو ثابت، فذلك ضغط مستمر: يُضبط الشكل قبل الحفظ
    if (e.type === 'pointercancel' && this.cur && S.settings.inkShapes !== false && performance.now() - this.moveT > 250) this.snap(true);
    if (this.erasing) { if (this.erasing.length) { this.undoS.push({ type: 'erase', items: this.erasing }); this.redoS = []; this.commit(); } this.erasing = null; return; }
    if (!this.cur) return;
    const s = this.cur; this.cur = null;
    const refine = S.settings.inkRefine !== false && !s.shape && s.t !== 'marker';
    if (refine) s.p = smoothStroke(s.p, this.w, this.h);
    s.p = s.p.map(([x, y, p]) => [+x.toFixed(4), +y.toFixed(4), +p.toFixed(2)]);
    this.strokes.push(s); this.undoS.push({ type: 'add', stroke: s }); this.redoS = [];
    this.live.getContext('2d').clearRect(0, 0, this.live.width, this.live.height);
    this.stroke(this.base.getContext('2d'), s);
    this.commit();
    if (refine) this.queueLine(s);
  }
  /** يجمع خطوط السطر الجاري، ويقوّمه بعد توقف قصير عن الكتابة أو عند الانتقال إلى سطر جديد. */
  queueLine(s) {
    const ys = s.p.map((q) => q[1] * this.h), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const g = this.recent.filter((k) => this.strokes.includes(k));
    if (g.length) {
      const gy = g.flatMap((k) => k.p.map((q) => q[1] * this.h)), gy0 = Math.min(...gy), gy1 = Math.max(...gy);
      const lh = Math.max(gy1 - gy0, y1 - y0, 24); // النقاط الصغيرة لا تُحسب سطرًا جديدًا
      if (Math.abs((y0 + y1) / 2 - (gy0 + gy1) / 2) > lh * 1.1) { this.recent = g; this.refineLine(); }
    }
    this.recent = this.recent.filter((k) => this.strokes.includes(k)).concat(s);
    clearTimeout(this.lineT); this.lineT = setTimeout(() => this.refineLine(), 1100);
  }
  refineLine() {
    const g = this.recent.filter((k) => this.strokes.includes(k)); this.recent = [];
    if (g.length && straightenLine(g, this.w, this.h)) { this.draw(); this.commit(); }
  }
  eraseAt([x, y]) {
    let hit = false;
    for (let i = this.strokes.length - 1; i >= 0; i--) {
      const s = this.strokes[i];
      if (s.p.some(([px, py]) => Math.hypot((px - x) * this.w, (py - y) * this.h) < 14)) { this.erasing.push({ stroke: s, index: i }); this.strokes.splice(i, 1); hit = true; }
    }
    if (hit) this.draw();
  }
  undo() {
    const op = this.undoS.pop(); if (!op) return;
    if (op.type === 'add') this.strokes.splice(this.strokes.lastIndexOf(op.stroke), 1);
    else if (op.type === 'erase') [...op.items].sort((a, b) => a.index - b.index).forEach((it) => this.strokes.splice(it.index, 0, it.stroke));
    else if (op.type === 'clear') this.strokes = op.prev.slice();
    this.redoS.push(op); this.draw(); this.commit();
  }
  redo() {
    const op = this.redoS.pop(); if (!op) return;
    if (op.type === 'add') this.strokes.push(op.stroke);
    else if (op.type === 'erase') op.items.forEach((it) => { const i = this.strokes.indexOf(it.stroke); if (i >= 0) this.strokes.splice(i, 1); });
    else if (op.type === 'clear') this.strokes = [];
    this.undoS.push(op); this.draw(); this.commit();
  }
  clear() { if (!this.strokes.length) return; this.undoS.push({ type: 'clear', prev: this.strokes.slice() }); this.strokes = []; this.redoS = []; this.draw(); this.commit(); }
  commit() { this.onCommit && this.onCommit(this.strokes); }
  draw() { const c = this.base.getContext('2d'); c.clearRect(0, 0, this.base.width, this.base.height); for (const s of this.strokes) this.stroke(c, s); }
  drawLive() { const c = this.live.getContext('2d'); c.clearRect(0, 0, this.live.width, this.live.height); this.stroke(c, this.cur); }
  stroke(ctx, s) {
    if (!this.w) return;
    const W = this.w * this.dpr, H = this.h * this.dpr, lw = s.w * (this.w / 800) * this.dpr;
    const P = s.p.map(([x, y, p]) => [x * W, y * H, p]);
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = s.c; ctx.fillStyle = s.c;
    if (s.t === 'marker') {
      ctx.globalAlpha = 0.33; ctx.lineWidth = lw * 5; ctx.lineCap = 'square';
      ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]);
      for (let i = 1; i < P.length; i++) { const m = [(P[i - 1][0] + P[i][0]) / 2, (P[i - 1][1] + P[i][1]) / 2]; ctx.quadraticCurveTo(P[i - 1][0], P[i - 1][1], m[0], m[1]); }
      if (P.length > 1) ctx.lineTo(P.at(-1)[0], P.at(-1)[1]); else ctx.lineTo(P[0][0] + 0.1, P[0][1]);
      ctx.stroke();
    } else {
      const k = s.t === 'pencil' ? 0.7 : 1; ctx.globalAlpha = s.t === 'pencil' ? 0.72 : 1;
      if (P.length === 1) { ctx.beginPath(); ctx.arc(P[0][0], P[0][1], lw * k * 0.6, 0, Math.PI * 2); ctx.fill(); }
      let prev = P[0], prevMid = P[0];
      for (let i = 1; i < P.length; i++) {
        const cur = P[i], mid = [(prev[0] + cur[0]) / 2, (prev[1] + cur[1]) / 2];
        ctx.beginPath(); ctx.moveTo(prevMid[0], prevMid[1]); ctx.quadraticCurveTo(prev[0], prev[1], mid[0], mid[1]);
        ctx.lineWidth = Math.max(0.6, lw * k * (0.35 + ((prev[2] + cur[2]) / 2) * 1.1)); ctx.stroke();
        prevMid = mid; prev = cur;
      }
      if (P.length > 1) { ctx.beginPath(); ctx.moveTo(prevMid[0], prevMid[1]); ctx.lineTo(prev[0], prev[1]); ctx.stroke(); }
    }
    ctx.restore();
  }
}

const PEN_COLORS = ['#1C2220', '#2C6FB8', '#B3362F', '#1E6A64', '#F2C230', '#F07AA5'];
const PEN_WIDTHS = [2, 3.5, 7];
const TOOL_NAMES = { pen: 'قلم حبر', pencil: 'قلم رصاص', marker: 'قلم تظليل', eraser: 'ممحاة' };
function penBar(getInk, extra) {
  const bar = el('div', { class: 'pen-bar', role: 'toolbar', 'aria-label': 'أدوات القلم' });
  let baseCss = '', swallowClick = false, quickOpen = false, lastTap = 0;
  // الضغط المطوّل بالإصبع على الشريط يطويه في دائرة صغيرة يمكن سحبها.
  // نقرة على الدائرة تفتح لوحة سريعة للأدوات والألوان والسماكة، والنقر المزدوج يعيد الشريط كاملًا.
  const p0 = () => S.settings.pen;
  const setTool = (t) => { const p = p0(); p.tool = t; if (t === 'marker' && !['#F2C230', '#F07AA5'].includes(p.color)) p.color = '#F2C230'; saveSettings(); render(); };
  const setColor = (c) => { const p = p0(); p.color = c; if (p.tool === 'eraser') p.tool = 'pen'; saveSettings(); render(); };
  const setWidth = (w) => { p0().width = w; saveSettings(); render(); };
  const onOutside = (e) => {
    if (!bar.isConnected) return document.removeEventListener('pointerdown', onOutside, true);
    if (quickOpen && !bar.contains(e.target)) { quickOpen = false; render(); }
  };
  document.addEventListener('pointerdown', onOutside, true);
  const collapse = (x, y) => {
    S.settings.penMini = true;
    if (x != null) S.settings.penMiniPos = { x: x / innerWidth, y: y / innerHeight };
    saveSettings(); render();
  };
  const expand = () => { S.settings.penMini = false; quickOpen = false; saveSettings(); render(); };
  bar.addEventListener('pointerdown', (e) => {
    if (S.settings.penMini || e.pointerType === 'pen' || e.button > 0) return;
    const x0 = e.clientX, y0 = e.clientY;
    const t = setTimeout(() => { swallowClick = true; collapse(x0, y0); navigator.vibrate?.(10); }, 550);
    const stop = () => { clearTimeout(t); if (swallowClick) setTimeout(() => { swallowClick = false; }, 0); removeEventListener('pointermove', mv); removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop); };
    const mv = (ev) => { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8) stop(); };
    addEventListener('pointermove', mv); addEventListener('pointerup', stop); addEventListener('pointercancel', stop);
  });
  bar.addEventListener('click', (e) => { if (swallowClick) { swallowClick = false; e.stopPropagation(); e.preventDefault(); } }, true);
  bar.addEventListener('contextmenu', (e) => e.preventDefault());
  const renderMini = () => {
    const p = S.settings.pen, pos = S.settings.penMiniPos || { x: 0.5, y: 0.12 };
    if (!bar.classList.contains('is-mini')) baseCss = bar.style.cssText;
    bar.classList.add('is-mini');
    const place = (x, y) => {
      const r = 30, cx = Math.max(r + 6, Math.min(innerWidth - r - 6, x)), cy = Math.max(r + 6, Math.min(innerHeight - r - 6, y));
      bar.style.cssText = `position:fixed;left:${cx - r}px;top:${cy - r}px;transform:none;margin:0;width:auto`;
      return [cx, cy];
    };
    const [pcx, pcy] = place(pos.x * innerWidth, pos.y * innerHeight);
    const btn = el('button', { class: 'pen-mini', 'aria-expanded': String(quickOpen), style: `--c:${p.tool === 'eraser' ? 'var(--muted)' : p.color}`, 'aria-label': `${TOOL_NAMES[p.tool]}: انقر لاختيار الأداة واللون، وانقر مرتين لإظهار الشريط كاملًا، أو اسحب لتحريكها` }, icon(p.tool));
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      const x0 = e.clientX, y0 = e.clientY, r0 = bar.getBoundingClientRect(); let dragged = false;
      try { btn.setPointerCapture(e.pointerId); } catch {}
      const mv = (ev) => {
        if (!dragged && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
        if (!dragged && quickOpen) { quickOpen = false; bar.querySelector('.pen-quick')?.remove(); }
        dragged = true; const [cx, cy] = place(r0.left + 30 + ev.clientX - x0, r0.top + 30 + ev.clientY - y0);
        S.settings.penMiniPos = { x: cx / innerWidth, y: cy / innerHeight };
      };
      const up = () => {
        btn.removeEventListener('pointermove', mv); btn.removeEventListener('pointerup', up); btn.removeEventListener('pointercancel', up);
        if (dragged) { saveSettings(); lastTap = 0; return; }
        const now = Date.now();
        if (now - lastTap < 350) { lastTap = 0; expand(); return; }
        lastTap = now; quickOpen = !quickOpen; render();
      };
      btn.addEventListener('pointermove', mv); btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up);
    });
    bar.replaceChildren(btn);
    if (!quickOpen) return;
    // اللوحة السريعة: تُفتح في الجهة التي فيها متسع بجانب الدائرة
    const quick = el('div', { class: 'pen-quick', role: 'group', 'aria-label': 'اختيار سريع للأداة واللون' },
      el('div', { class: 'pq-row' }, ...Object.keys(TOOL_NAMES).map((t) => el('button', { class: 'icon-btn', title: TOOL_NAMES[t], 'aria-label': TOOL_NAMES[t], 'aria-pressed': String(p.tool === t), onclick: () => setTool(t) }, icon(t)))),
      el('div', { class: 'pq-row' }, ...PEN_COLORS.map((c) => el('button', { class: 'swatch', style: `background:${c}`, 'aria-label': 'لون', 'aria-pressed': String(p.color === c && p.tool !== 'eraser'), onclick: () => setColor(c) }))),
      el('div', { class: 'pq-row' },
        ...PEN_WIDTHS.map((w) => el('button', { class: 'width-dot', 'aria-label': 'السماكة', 'aria-pressed': String(p.width === w), onclick: () => setWidth(w) }, el('i', { style: `width:${w * 2 + 2}px;height:${w * 2 + 2}px` }))),
        el('span', { class: 'sep' }),
        el('button', { class: 'icon-btn', title: 'تراجع', 'aria-label': 'تراجع', onclick: () => getInk()?.undo() }, icon('undo')),
        el('button', { class: 'icon-btn', title: 'إعادة', 'aria-label': 'إعادة', onclick: () => getInk()?.redo() }, icon('redo'))));
    bar.append(quick);
    const qw = quick.offsetWidth, qh = quick.offsetHeight, gap = 12;
    const right = pcx + 30 + gap + qw <= innerWidth - 6 || pcx < innerWidth / 2;
    const left = right ? 60 + gap : -(qw + gap);
    const top = Math.max(6, Math.min(innerHeight - qh - 6, pcy - qh / 2)) - (pcy - 30);
    quick.style.cssText = `left:${left}px;top:${top}px`;
  };
  const render = () => {
    const p = S.settings.pen;
    if (S.settings.penMini) return renderMini();
    if (bar.classList.contains('is-mini')) { bar.classList.remove('is-mini'); bar.style.cssText = baseCss; }
    bar.replaceChildren(
      ...Object.keys(TOOL_NAMES).map((t) => el('button', { class: 'icon-btn', title: TOOL_NAMES[t], 'aria-label': TOOL_NAMES[t], 'aria-pressed': String(p.tool === t), onclick: () => setTool(t) }, icon(t))),
      el('span', { class: 'sep' }),
      ...PEN_COLORS.map((c) => el('button', { class: 'swatch', style: `background:${c}`, 'aria-label': 'لون', 'aria-pressed': String(p.color === c), onclick: () => setColor(c) })),
      el('span', { class: 'sep' }),
      ...PEN_WIDTHS.map((w) => el('button', { class: 'width-dot', 'aria-label': 'السماكة', 'aria-pressed': String(p.width === w), onclick: () => setWidth(w) }, el('i', { style: `width:${w * 2 + 2}px;height:${w * 2 + 2}px` }))),
      el('span', { class: 'sep' }),
      el('button', { class: 'icon-btn', title: 'تراجع', 'aria-label': 'تراجع', onclick: () => getInk()?.undo() }, icon('undo')),
      el('button', { class: 'icon-btn', title: 'إعادة', 'aria-label': 'إعادة', onclick: () => getInk()?.redo() }, icon('redo')),
      el('button', { class: 'icon-btn', title: 'مسح الصفحة', 'aria-label': 'مسح الصفحة', onclick: () => { getInk()?.clear(); toast('مُسحت الكتابة. اضغط «تراجع» لاستعادتها.'); } }, icon('clear')),
      el('button', { class: 'toggle-chip', 'aria-pressed': String(S.settings.penOnly), title: 'عند التفعيل لا يرسم إلا Apple Pencil، والإصبع يقلب الصفحات', onclick: () => { S.settings.penOnly = !S.settings.penOnly; saveSettings(); R.els?.stage.classList.toggle('pen-only', S.settings.penOnly); render(); } }, 'القلم فقط'),
      el('button', { class: 'toggle-chip', 'aria-pressed': String(S.settings.inkRefine !== false), title: 'ينعّم الخط المكتوب بيدك ويقوّم السطر المائل بعد توقفك عن الكتابة', onclick: () => { S.settings.inkRefine = S.settings.inkRefine === false; saveSettings(); render(); } }, 'تحسين الخط'),
      ...(extra ? [extra] : []),
    );
  };
  render();
  return bar;
}

// ---------- Rail / views ----------
const main = $('#main');
document.querySelectorAll('.rail-btn').forEach((b) => b.addEventListener('click', () => {
  // زر المكتبة يُظهر الرفوف تحته ويخفيها مع كل ضغطة
  if (b.dataset.view === 'library') {
    S.settings.railShelves = S.view === 'library' ? !(S.settings.railShelves ?? true) : true;
    saveSettings();
    if (S.view === 'library') return renderRailShelves();
  }
  showView(b.dataset.view);
}));
function showView(v) {
  S.view = v;
  document.querySelectorAll('.rail-btn').forEach((b) => b.setAttribute('aria-current', b.dataset.view === v ? 'page' : 'false'));
  ({ library: renderLibrary, notes: renderNotes, stats: renderStats, settings: renderSettings })[v]();
  renderRailShelves();
}
// أيقونة كل رف: يختارها القارئ من «تخصيص»، وإلا تُستنتج من اسم الرف
// ---------- Shelf glyphs ----------
// أيقونات الرفوف عائلة واحدة على شبكة 24: خط مستدير بسمك واحد، وطبقة تعبئة خفيفة تبرز الشكل الأساسي (ثنائية الدرجة).
// d: الخطوط، f: الجزء المعبّأ. المفاتيح القديمة (book، globe، pillars…) باقية كما هي لأن الرفوف المحفوظة تشير إليها.
const SHELF_GLYPHS = {
  books: { l: 'مجموعة كتب', d: 'M4 4h4v16H4zM9 4h4v16H9zM14.6 5.3l3.8-1 3.9 14.5-3.8 1zM4 8h4M9 16h4', f: 'M9 4h4v16H9z' },
  book: { l: 'كتاب', d: 'M12 6.5C10 5 7 4.6 3.5 5v13c3.5-.4 6.5 0 8.5 1.5 2-1.5 5-1.9 8.5-1.5V5C17 4.6 14 5 12 6.5zM12 6.5v13', f: 'M12 6.5C10 5 7 4.6 3.5 5v13c3.5-.4 6.5 0 8.5 1.5z' },
  notebook: { l: 'مذكرات وأطروحات', d: 'M6 3.5h12a1 1 0 011 1v15a1 1 0 01-1 1H6zM9 3.5v17M12 8h4M12 11.5h4', f: 'M6 3.5h3v17H6z' },
  bookmark: { l: 'مرجع', d: 'M6.5 3.5h11v17L12 16.5l-5.5 4z', f: 'M6.5 3.5h11v17L12 16.5l-5.5 4z' },
  star: { l: 'المفضّلة', d: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z', f: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z' },
  clock: { l: 'للقراءة لاحقًا', d: 'M12 3a9 9 0 100 18 9 9 0 100-18zM12 7v5l3.2 2', f: 'M12 3a9 9 0 100 18 9 9 0 100-18z' },
  check: { l: 'مقروءة', d: 'M12 3a9 9 0 100 18 9 9 0 100-18zM8 12.2l2.8 2.8L16.2 9.5', f: 'M12 3a9 9 0 100 18 9 9 0 100-18z' },
  archive: { l: 'أرشيف', d: 'M3.5 4.5h17v4h-17zM5 8.5v11h14v-11M10 12h4', f: 'M3.5 4.5h17v4h-17z' },
  tag: { l: 'وسم', d: 'M3.5 12.5V4h8.5l9 9-8.5 8.5zM8 8.5h.01', f: 'M3.5 12.5V4h8.5l9 9-8.5 8.5z' },
  globe: { l: 'علاقات دولية', d: 'M12 3a9 9 0 100 18 9 9 0 100-18zM3 12h18M12 3c2.6 2.4 3.9 5.4 3.9 9s-1.3 6.6-3.9 9c-2.6-2.4-3.9-5.4-3.9-9S9.4 5.4 12 3z', f: 'M12 3c2.6 2.4 3.9 5.4 3.9 9s-1.3 6.6-3.9 9c-2.6-2.4-3.9-5.4-3.9-9S9.4 5.4 12 3z' },
  pillars: { l: 'علم السياسة', d: 'M3 9.5L12 4l9 5.5zM5.5 10v8M10 10v8M14 10v8M18.5 10v8M3 20.5h18', f: 'M3 9.5L12 4l9 5.5z' },
  ballot: { l: 'انتخابات', d: 'M4 13h16v7.5H4zM8 13V4.5h8V13M10.3 8.7l1.3 1.3 2.4-2.5', f: 'M4 13h16v7.5H4z' },
  flag: { l: 'دبلوماسية', d: 'M5.5 21V3.5M5.5 4h12l-2.5 4.5 2.5 4.5h-12', f: 'M5.5 4h12l-2.5 4.5 2.5 4.5h-12z' },
  target: { l: 'استراتيجية', d: 'M12 3.5a8.5 8.5 0 108.5 8.5M12 7.5a4.5 4.5 0 104.5 4.5M12 12l7-7M16.5 4.5H19.5V7.5', f: 'M12 7.5a4.5 4.5 0 104.5 4.5H12z' },
  shield: { l: 'أمن ودفاع', d: 'M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6zM9 12l2.2 2.2L15.5 10', f: 'M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z' },
  scales: { l: 'قانون', d: 'M12 4v16M8 20h8M5 7h14M5 7l-2.5 6a2.8 2.8 0 005 0zM19 7l-2.5 6a2.8 2.8 0 005 0z', f: 'M2.5 13a2.8 2.8 0 005 0zM16.5 13a2.8 2.8 0 005 0z' },
  chart: { l: 'اقتصاد', d: 'M3.5 20.5h17M6 17v-5h3v5zM10.5 17V7.5h3V17zM15 17v-7h3v7z', f: 'M6 17v-5h3v5zM10.5 17V7.5h3V17zM15 17v-7h3v7z' },
  coins: { l: 'مالية', d: 'M9 4c3 0 5.5 1.1 5.5 2.5S12 9 9 9 3.5 7.9 3.5 6.5 6 4 9 4zM3.5 6.5v4C3.5 11.9 6 13 9 13M3.5 10.5v4C3.5 15.9 6 17 9 17M15 11.5c3 0 5.5 1.1 5.5 2.5S18 16.5 15 16.5 9.5 15.4 9.5 14s2.5-2.5 5.5-2.5zM9.5 14v3.5C9.5 18.9 12 20 15 20s5.5-1.1 5.5-2.5V14', f: 'M15 11.5c3 0 5.5 1.1 5.5 2.5S18 16.5 15 16.5 9.5 15.4 9.5 14s2.5-2.5 5.5-2.5z' },
  bulb: { l: 'نظريات', d: 'M9 18h6M10 21h4M12 3a6 6 0 00-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0012 3z', f: 'M12 3a6 6 0 00-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0012 3z' },
  hourglass: { l: 'تاريخ', d: 'M6 3h12M6 21h12M7.5 3c0 4.5 4.5 5.5 4.5 9s-4.5 4.5-4.5 9M16.5 3c0 4.5-4.5 5.5-4.5 9s4.5 4.5 4.5 9', f: 'M8.6 20c.9-2.4 3.4-3.6 3.4-5.5 0 1.9 2.5 3.1 3.4 5.5z' },
  dome: { l: 'حضارة إسلامية', d: 'M3.5 21h17M5 21v-8h14v8M12 4.5c-3 1.9-5 4.4-5 6.9V13h10v-1.6c0-2.5-2-5-5-6.9zM12 4.5V2.5M10 21v-3.5a2 2 0 014 0V21', f: 'M12 4.5c-3 1.9-5 4.4-5 6.9V13h10v-1.6c0-2.5-2-5-5-6.9z' },
  people: { l: 'علم الاجتماع', d: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5M16 4.6a3.2 3.2 0 010 6.2M18 14.8c1.9.7 3.1 2.5 3.5 5.2', f: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7z' },
  brain: { l: 'علم النفس', d: 'M11 4.5A3 3 0 006 6.8 3 3 0 004 12a3 3 0 001.8 4.8A3 3 0 0011 19.5zM13 4.5a3 3 0 015 2.3 3 3 0 012 5.2 3 3 0 01-1.8 4.8 3 3 0 01-5.2 2.7zM7.5 10.5h1.5M15 13.5h1.5', f: 'M11 4.5A3 3 0 006 6.8 3 3 0 004 12a3 3 0 001.8 4.8A3 3 0 0011 19.5z' },
  map: { l: 'جغرافيا', d: 'M3.5 6.5L9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5-5.5 2.5zM9 4v13.5M15 6.5V20', f: 'M9 4l6 2.5V20l-6-2.5z' },
  compass: { l: 'دراسات إقليمية', d: 'M12 3a9 9 0 100 18 9 9 0 100-18zM15.5 8.5l-2 5-5 2 2-5z', f: 'M15.5 8.5l-2 5-5 2 2-5z' },
  chat: { l: 'نقاشات', d: 'M5 4.5h14A1.5 1.5 0 0120.5 6v9a1.5 1.5 0 01-1.5 1.5h-9l-4.5 3.5v-3.5H5A1.5 1.5 0 013.5 15V6A1.5 1.5 0 015 4.5zM8 9h8M8 12h5', f: 'M5 4.5h14A1.5 1.5 0 0120.5 6v9a1.5 1.5 0 01-1.5 1.5h-9l-4.5 3.5v-3.5H5A1.5 1.5 0 013.5 15V6A1.5 1.5 0 015 4.5z' },
  news: { l: 'إعلام', d: 'M4 5h12.5v13a2 2 0 002 2H6a2 2 0 01-2-2zM16.5 9H20v9a1.75 1.75 0 01-3.5 0M7 8.5h6.5M7 12h6.5M7 15.5h4', f: 'M7 8.5h6.5V12H7z' },
  cap: { l: 'تدريس', d: 'M2 9l10-5 10 5-10 5zM6 11.2V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.8M22 9v5', f: 'M2 9l10-5 10 5-10 5z' },
  quill: { l: 'أدب', d: 'M19.5 4.5C12.5 4.5 8 9.5 7 16.5M19.5 4.5c0 6-3.5 10.5-9.5 11.5M19.5 4.5L9 15M7 16.5L4.5 20', f: 'M19.5 4.5C12.5 4.5 8 9.5 7 16.5L10 16c6-1 9.5-5.5 9.5-11.5z' },
  latin: { l: 'لغة لاتينية', t: 'A' },
  arabic: { l: 'لغة عربية', t: 'ع' },
  palette: { l: 'فنون', d: 'M12 3a9 9 0 100 18c1.1 0 1.6-.8 1.6-1.6 0-1-.8-1.4-.8-2.4 0-.9.8-1.6 1.8-1.6H17a4 4 0 004-4C21 6.7 17 3 12 3zM7.5 11.5h.01M10 7.5h.01M15 7.5h.01', f: 'M12 3a9 9 0 100 18c1.1 0 1.6-.8 1.6-1.6 0-1-.8-1.4-.8-2.4 0-.9.8-1.6 1.8-1.6H17a4 4 0 004-4C21 6.7 17 3 12 3z' },
  atom: { l: 'علوم', d: 'M12 3c2 0 3.5 4 3.5 9s-1.5 9-3.5 9-3.5-4-3.5-9S10 3 12 3zM4.2 7.5c1-1.7 5.3-1 9.6 1.5s7 5.8 6 7.5-5.3 1-9.6-1.5-7-5.8-6-7.5zM19.8 7.5c1 1.7-1.7 5-6 7.5s-8.6 3.2-9.6 1.5 1.7-5 6-7.5 8.6-3.2 9.6-1.5z', f: 'M12 10.2a1.8 1.8 0 100 3.6 1.8 1.8 0 100-3.6z' },
  flask: { l: 'منهجية البحث', d: 'M9 3h6M10 3v6.2L4.9 18A2 2 0 006.6 21h10.8a2 2 0 001.7-3L14 9.2V3M7.4 15h9.2', f: 'M7.4 15h9.2l2.5 3a2 2 0 01-1.7 3H6.6a2 2 0 01-1.7-3z' },
  code: { l: 'تقنية', d: 'M8.5 8L4.5 12l4 4M15.5 8l4 4-4 4M13.5 5.5l-3 13', f: 'M3.5 4.5h17v15h-17z' },
  bolt: { l: 'طاقة', d: 'M13 2.5L5 13.5h6l-1 8 8-11h-6z', f: 'M13 2.5L5 13.5h6l-1 8 8-11h-6z' },
  leaf: { l: 'بيئة', d: 'M5 19C5 10 10 4.5 20 4c0 10-5.5 15-15 15zM5 19c3-4 6-6.5 10-8.5', f: 'M5 19C5 10 10 4.5 20 4c0 10-5.5 15-15 15z' },
  heart: { l: 'صحة', d: 'M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0112 7.3 4.3 4.3 0 0119.5 10c0 5.6-7.5 10-7.5 10zM8 12h2l1-2 2 4 1-2h2', f: 'M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0112 7.3 4.3 4.3 0 0119.5 10c0 5.6-7.5 10-7.5 10z' },
};
const SHELF_GROUPS = [
  ['القراءة والتنظيم', ['books', 'book', 'notebook', 'bookmark', 'star', 'clock', 'check', 'archive', 'tag']],
  ['السياسة والعلاقات الدولية', ['globe', 'pillars', 'ballot', 'flag', 'target', 'shield', 'scales', 'chart', 'coins']],
  ['العلوم الإنسانية', ['bulb', 'hourglass', 'dome', 'people', 'brain', 'map', 'compass', 'chat', 'news', 'cap', 'quill', 'latin', 'arabic', 'palette']],
  ['العلوم والتقنية', ['atom', 'flask', 'code', 'bolt', 'leaf', 'heart']],
];
const SHELF_ICONS = SHELF_GROUPS.flatMap(([, ks]) => ks.map((k) => [k, SHELF_GLYPHS[k].l]));
// الاسم يقترح أيقونة: أول قاعدة تطابق الاسم تفوز، فالقواعد الأدق أولًا
const SHELF_RULES = [
  [/english|anglais|français|french|إنجليز|فرنس|لاتيني|latin/, 'latin'], [/عربي|العربية|نحو|بلاغ|arab/, 'arabic'], [/لغ|langu|lingu/, 'latin'],
  [/قانون|حقوق|تشريع|قضا|دستور|law|legal|droit/, 'scales'], [/انتخاب|ديمقراط|برلمان|elect|vote|democr/, 'ballot'],
  [/دبلوماس|سفار|تفاوض|diplom|negoti/, 'flag'], [/أمن|دفاع|عسكر|حرب|نزاع|إرهاب|secur|defen|milit|war|conflict|terror/, 'shield'],
  [/استراتيج|خارجي|جيوسياس|strateg|foreign|geopol/, 'target'], [/دولي|عالم|عولم|international|world|global/, 'globe'],
  [/اقتصاد|تنمية|تجار|econom|develop|trade/, 'chart'], [/مال|بنك|نقد|financ|bank|money/, 'coins'],
  [/سياس|politic|حكم|دولة|state|govern|إدار/, 'pillars'], [/تاريخ|history|histoire|حضار|civiliz/, 'hourglass'],
  [/إسلام|فقه|شريع|دين|islam|relig/, 'dome'], [/اجتماع|مجتمع|sociol|societ/, 'people'], [/نفس|psych/, 'brain'],
  [/جغراف|geograph|خرائط|map/, 'map'], [/إقليم|إفريقي|أفريقي|آسي|أوروب|عربية|مغارب|شرق أوسط|region|africa|asia|europe|middle east/, 'compass'],
  [/إعلام|صحاف|اتصال|media|journal|press|communic/, 'news'], [/أدب|رواي|شعر|literat|novel|poet/, 'quill'], [/فن|art|design|تصميم/, 'palette'],
  [/منهج|بحث علمي|method|research/, 'flask'], [/علوم|فيزياء|كيمياء|scien|physic|chem/, 'atom'], [/تقني|برمج|حاسوب|رقمي|ذكاء|tech|comput|digital|code|ai\b/, 'code'],
  [/طاقة|نفط|غاز|energy|oil|gas/, 'bolt'], [/بيئ|مناخ|environ|climat/, 'leaf'], [/صحة|طب|health|medic/, 'heart'],
  [/نظري|theor|فكر|فلسف|philos/, 'bulb'], [/مناقش|نقاش|حوار|debat|discuss/, 'chat'], [/أطروح|مذكر|رسال|thes|memoir|dissert/, 'notebook'],
  [/تدريس|درس|محاضر|طلب|مقرر|teach|course|lecture|class/, 'cap'], [/مفضل|favou?r/, 'star'], [/لاحق|later|to read|قائمة/, 'clock'],
  [/مقروء|منته|done|finished|read$/, 'check'], [/أرشيف|archiv/, 'archive'], [/مرجع|موسوع|معجم|قاموس|refer|dictionar|encyclop/, 'bookmark'],
];
function shelfIcon(x) {
  if (x.icon && SHELF_GLYPHS[x.icon]) return x.icon;
  const n = x.name.toLowerCase();
  return SHELF_RULES.find(([re]) => re.test(n))?.[1] || 'book';
}
/** أيقونة رف: خط بلون النص مع تعبئة خفيفة بالون نفسه. */
function shelfIconEl(k) {
  const g = SHELF_GLYPHS[k];
  if (!g) return icon(k);
  if (g.t) return el('b', { class: 'rs-letter', lang: g.t === 'ع' ? 'ar' : 'en' }, g.t);
  const s = el('svg', { class: 'icon sg', viewBox: '0 0 24 24', 'aria-hidden': 'true' });
  if (g.f) s.append(el('path', { class: 'sg-f', d: g.f }));
  s.append(el('path', { d: g.d }));
  return s;
}
const GLASS = ['148 160 156', '88 160 210', '96 178 140', '226 150 90', '200 110 160', '150 120 210', '214 180 70', '80 170 170', '220 110 110', '120 140 200'];
/** الرفوف في الشريط الجانبي تحت زر المكتبة. */
function renderRailShelves() {
  const box = $('#railShelves'); if (!box) return;
  box.hidden = S.view !== 'library' || !(S.settings.railShelves ?? true);
  $('.rail-btn[data-view="library"]').setAttribute('aria-expanded', String(!box.hidden));
  if (box.hidden) return;
  // أزرار نصية مستطيلة بألوان زجاجية؛ يأخذ كل رف لونًا أقل استعمالًا عند أول ظهور ويحتفظ به
  for (const x of S.shelves) if (x.glass == null) {
    const used = S.shelves.map((y) => y.glass).filter((g) => g != null);
    x.glass = 1 + [...Array(GLASS.length - 1).keys()].sort((a, b) => used.filter((g) => g === a + 1).length - used.filter((g) => g === b + 1).length)[0];
    Store.put('shelves', x.id, x);
  }
  const tint = (id) => (id === 'all' ? 0 : S.shelves.find((x) => x.id === id)?.glass || 1);
  const item = (id, name, n, ic) => el('button', { class: 'rail-shelf', role: 'tab', 'aria-selected': String(S.settings.shelf === id), title: `${name} (${bookCount(n)})`, style: `--g:${GLASS[tint(id)]}`, onclick: () => selectShelf(id) },
    el('span', { class: 'rs-name' }, name), el('span', { class: 'rs-ic', 'aria-hidden': 'true' }, shelfIconEl(ic)));
  const kids = [item('all', 'كل الكتب', S.books.length, 'books'), ...S.shelves.map((x) => item(x.id, x.name, shelfBooks(x.id).length, shelfIcon(x)))];
  if (addingShelf) {
    const inp = el('input', { class: 'rs-input', placeholder: 'اسم الرف', 'aria-label': 'اسم الرف الجديد', enterkeyhint: 'done' });
    const done = () => { const v = inp.value.trim(); addingShelf = false; if (v) addShelf(v); else renderRailShelves(); };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') done(); if (e.key === 'Escape') { addingShelf = false; renderRailShelves(); } });
    inp.addEventListener('blur', () => setTimeout(() => { if (addingShelf) done(); }, 150));
    kids.push(inp); setTimeout(() => inp.focus(), 0);
  } else kids.push(el('button', { class: 'rail-shelf add', onclick: () => { addingShelf = true; renderRailShelves(); } }, el('span', { class: 'rs-name' }, '+ رف جديد')));
  box.replaceChildren(...kids);
  kids.slice(1, 1 + S.shelves.length).forEach((k, i) => { k.dataset.idx = i; }); // «كل الكتب» ثابت في الأعلى
  shelfDrag(box);
}
/** ترتيب الرفوف بالسحب: ضغطة مطوّلة بالإصبع (أو سحب بالفأرة) ترفع الرف، ثم يُسحب إلى الأعلى أو الأسفل. */
function shelfDrag(box) {
  if (box.dataset.drag) return; box.dataset.drag = '1'; // تُربط مرة واحدة، فالأزرار تُبنى من جديد
  let d = null, swallow = false;
  const items = () => [...box.querySelectorAll('.rail-shelf[data-idx]')];
  const start = () => {
    d.on = true; swallow = true;
    d.list = items(); d.h = d.el.getBoundingClientRect().height + 5;
    d.el.classList.add('dragging'); box.classList.add('sorting');
    navigator.vibrate?.(8);
  };
  box.addEventListener('pointerdown', (e) => {
    const it = e.target.closest('.rail-shelf[data-idx]'); if (!it || e.button > 0) return;
    d = { el: it, id: e.pointerId, y0: e.clientY, from: +it.dataset.idx, to: +it.dataset.idx, on: false, mouse: e.pointerType === 'mouse' };
    if (!d.mouse) d.timer = setTimeout(() => { if (d && !d.on) { start(); try { box.setPointerCapture(d.id); } catch {} } }, 350);
  });
  box.addEventListener('pointermove', (e) => {
    if (!d || e.pointerId !== d.id) return;
    const dy = e.clientY - d.y0;
    if (!d.on) {
      if (Math.abs(dy) > 8) { if (d.mouse) { start(); try { box.setPointerCapture(d.id); } catch {} } else { clearTimeout(d.timer); d = null; } }
      return;
    }
    const n = d.list.length, to = Math.max(0, Math.min(n - 1, d.from + Math.round(dy / d.h)));
    d.to = to;
    d.el.style.transform = `translateY(${dy}px) scale(1.06)`;
    // الرفوف الأخرى تتنحّى لتفسح مكانًا للرف المسحوب
    d.list.forEach((x, i) => {
      if (x === d.el) return;
      const shift = d.from < to && i > d.from && i <= to ? -d.h : d.from > to && i < d.from && i >= to ? d.h : 0;
      x.style.transform = shift ? `translateY(${shift}px)` : '';
    });
  });
  // أثناء السحب بالإصبع لا تُمرَّر القائمة
  box.addEventListener('touchmove', (e) => { if (d?.on) e.preventDefault(); }, { passive: false });
  const end = (e) => {
    if (!d || e.pointerId !== d.id) return;
    clearTimeout(d.timer);
    const { on, from, to } = d; d = null;
    box.classList.remove('sorting');
    if (!on) return;
    if (to !== from) {
      const [moved] = S.shelves.splice(from, 1); S.shelves.splice(to, 0, moved);
      S.shelves.forEach((x, i) => { if (x.order !== i) { x.order = i; Store.put('shelves', x.id, x); } });
      if (S.view === 'library') renderLibrary(); else renderRailShelves();
    } else renderRailShelves();
    setTimeout(() => { swallow = false; }, 0);
  };
  box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
  box.addEventListener('click', (e) => { if (swallow) { e.stopPropagation(); e.preventDefault(); swallow = false; } }, true);
  box.addEventListener('contextmenu', (e) => { if (e.target.closest('.rail-shelf')) e.preventDefault(); });
}
bus.addEventListener('change', debounce((e) => {
  if ($('#reader').hidden === false && S.view !== 'stats') return;
  if (S.view === 'stats') renderStats();
  else if (S.view === 'library' && ['books', 'pages'].includes(e.detail)) renderLibrary();
}, 120));

// ---------- Shelves and themes ----------
const SHELF_THEMES = {
  walnut: { name: 'جوز', back: '#E6DED3', hi: '#8A6142', board: '#5B3F2C', lo: '#3B281B', ink: '#2A1F17', grain: true },
  oak: { name: 'بلوط', back: '#EFE5D2', hi: '#CDA66C', board: '#A67C45', lo: '#76552C', ink: '#2B2116', grain: true },
  maple: { name: 'قيقب فاتح', back: '#F7F2E8', hi: '#EBD3A8', board: '#D6B582', lo: '#B08F5A', ink: '#2B2116', grain: true },
  ebony: { name: 'أبنوس', back: '#2B2624', hi: '#5A4C43', board: '#2E2420', lo: '#120D0B', ink: '#EEE7DE', grain: true },
  green: { name: 'مكتبة خضراء', back: '#1F4A43', hi: '#9A7550', board: '#6B4A30', lo: '#3E2A1D', ink: '#EAF2EE', grain: true },
  white: { name: 'أبيض حديث', back: '#F3F4F2', hi: '#FFFFFF', board: '#DEE1DC', lo: '#B9BDB6', ink: '#1C2220', grain: false },
  royal: { name: 'خشب مصقول', back: '#F6F1E6', hi: '#D9A86A', board: '#9A6431', lo: '#4E2F12', ink: '#2B1D10', grain: false, royal: true },
  classic: { name: 'مكتبة خشبية تقليدية', back: '#2E1B10', hi: '#B07A48', board: '#7A4A26', lo: '#2A170C', ink: '#F4E7D2', grain: false, classic: true },
  night: { name: 'ليلي مطلي', back: '#141C33', hi: '#56688F', board: '#2C3A5E', lo: '#0A0F21', ink: '#E3E8F2', grain: false },
  glass: { name: 'زجاج', back: '#E3EEEE', hi: 'rgba(255,255,255,.95)', board: 'rgba(186,212,211,.9)', lo: 'rgba(110,150,150,.75)', ink: '#1C2A28', grain: false },
};
// ثيمات التطبيق كله: كل ثيم مجموعة ألوان كاملة (الخلفية، الأسطح، النص، الخطوط، اللون المميّز…)
const T = (paper, surface, surface2, ink, muted, line, accent, accentSoft, onAccent, danger, page, chart2) =>
  ({ paper, surface, 'surface-2': surface2, ink, muted, line, accent, 'accent-soft': accentSoft, 'on-accent': onAccent, danger, page, 'chart-1': accent, 'chart-2': chart2 });
const THEMES = [
  { key: 'royal', name: 'المكتبة الرقمية', tone: 'light', c: { ...T('#F3F0E8', '#FFFFFF', '#EEE9DD', '#0E2350', '#4C5A78', '#DCD4C2', '#173E86', '#E2E9F6', '#FFFFFF', '#B3362F', '#FFFFFF', '#AFC1E3'), gold: '#D4AF5A', 'gold-hi': '#F4D98C', 'gold-lo': '#A57A28', navy: '#173E86', 'navy-deep': '#0B2257' } },
  { key: 'light', name: 'نعناع', tone: 'light', c: T('#ECEDE8', '#F9F9F6', '#F1F2EE', '#1C2220', '#5D6662', '#D3D6CF', '#1E6A64', '#D6E8E5', '#FFFFFF', '#B3362F', '#FFFFFF', '#A3C4BF') },
  { key: 'mist', name: 'ضباب', tone: 'light', c: T('#E8ECF1', '#F7F9FB', '#EEF2F6', '#1B2430', '#5A6574', '#D2D9E2', '#3A62A7', '#DCE5F4', '#FFFFFF', '#B3362F', '#FFFFFF', '#AFC3E3') },
  { key: 'sage', name: 'مريمية', tone: 'light', c: T('#E6EBE2', '#F6F8F3', '#EDF1E8', '#1F2A1F', '#5D6A5B', '#CFD8C9', '#44692F', '#DCE7D2', '#FFFFFF', '#A9452F', '#FFFFFF', '#B5CDA6') },
  { key: 'sand', name: 'رمال', tone: 'light', c: T('#F0E8DE', '#FBF7F2', '#F3EBE1', '#2E2420', '#73645A', '#E0D3C4', '#9C452E', '#F3DDD0', '#FFFFFF', '#A33A2C', '#FFFDF9', '#E3B8A6') },
  { key: 'lavender', name: 'خزامى', tone: 'light', c: T('#EBE8F2', '#F9F8FC', '#F0EDF6', '#231F2E', '#625C72', '#D8D3E4', '#6A4DB0', '#E4DCF5', '#FFFFFF', '#B3362F', '#FFFFFF', '#C6B6E8') },
  { key: 'sepia', name: 'ورقي', tone: 'light', c: T('#EFE5D0', '#F8F1E2', '#EADFC7', '#3A2E22', '#75654E', '#D9C9AA', '#7A4C20', '#EBD8BB', '#FFFFFF', '#A63A2C', '#FBF5E8', '#D8BD94') },
  { key: 'dark', name: 'داكن', tone: 'dark', c: T('#121514', '#1A1F1D', '#222826', '#E5E8E3', '#9AA39E', '#2E3532', '#5EB6AC', '#1F3A37', '#0D1312', '#E0675F', '#F4F2EC', '#2F5450') },
  { key: 'midnight', name: 'منتصف الليل', tone: 'dark', c: T('#0E1320', '#161C2B', '#1D2436', '#E3E8F2', '#98A2B6', '#2A3247', '#7DA8FF', '#1E2B48', '#0B1020', '#F07A70', '#F4F2EC', '#33466E') },
  { key: 'forest', name: 'غابة', tone: 'dark', c: T('#0E1612', '#15201A', '#1B2921', '#E1EBE4', '#93A69A', '#26362D', '#6FCF97', '#1C3326', '#08130D', '#EE7B6E', '#F4F2EC', '#2E5440') },
  { key: 'nightgold', name: 'ليل ذهبي', tone: 'dark', c: T('#0A1226', '#101B36', '#172344', '#ECE7DA', '#A6AEC2', '#25314F', '#D9B45A', '#2E2A1B', '#1A1306', '#F07A70', '#F4F0E6', '#3A4A78') },
  { key: 'graphite', name: 'فحم', tone: 'dark', c: T('#0B0B0C', '#151517', '#1D1D20', '#ECECEC', '#9D9DA4', '#2A2A2E', '#E6AA58', '#33281A', '#1A1206', '#F07A70', '#F2EFE8', '#5A4628') },
];
const SKINS = [['auto', 'تلقائي'], ...THEMES.map((t) => [t.key, t.name])];
const themeOf = (k) => THEMES.find((t) => t.key === k);
const darkMQ = matchMedia('(prefers-color-scheme: dark)');
darkMQ.addEventListener?.('change', () => { if (!themeOf(S.settings.skin)) applySkin(); });
// «يتبع الثيم»: خامة الرف التي تنسجم مع ألوان كل ثيم
const THEME_SHELF = { royal: 'royal', light: 'maple', mist: 'glass', sage: 'oak', sand: 'maple', lavender: 'glass', sepia: 'oak', dark: 'ebony', midnight: 'night', forest: 'green', graphite: 'ebony', nightgold: 'night' };
const effShelf = (key) => (key && key !== 'auto' && SHELF_THEMES[key] ? key : THEME_SHELF[document.documentElement.dataset.skin] || 'walnut');
function shelfVars(key) {
  const t = SHELF_THEMES[effShelf(key)];
  return `--sh-back:${t.back};--sh-hi:${t.hi};--sh-board:${t.board};--sh-lo:${t.lo};--sh-ink:${t.ink};--sh-grain:${t.grain ? 'var(--grain)' : 'none'}`;
}
const shelfCls = (key) => { const t = SHELF_THEMES[effShelf(key)]; return t.classic ? ' classic' : t.royal ? ' royal-shelf' : ''; };
// Procedural wood grain for the classic bookcase: drawn once, exposed as --wood-h / --wood-v.
function woodTexture() {
  const W = 512, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d'), img = ctx.createImageData(W, H), d = img.data;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const G = 32, grid = Array.from({ length: G * G }, rnd);
  const lerp = (a, b, t) => a + (b - a) * t, sm = (t) => t * t * (3 - 2 * t);
  const noise = (x, y) => { // tileable value noise, x,y in grid units
    const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi), at = (i, j) => grid[((j % G + G) % G) * G + ((i % G + G) % G)];
    return lerp(lerp(at(xi, yi), at(xi + 1, yi), xf), lerp(at(xi, yi + 1), at(xi + 1, yi + 1), xf), yf);
  };
  const fine = new Float32Array(H).map(() => rnd());
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const warp = noise(x / 64, y / 32) * 6 + noise(x / 16, y / 8) * 0.8;
    const ring = Math.sin((y / 256) * 2 * Math.PI * 9 + warp * 2.2) * 0.5 + 0.5;
    const streak = fine[(y + Math.round(noise(x / 40, y / 20) * 10)) % H];
    const v = 0.72 + ring * 0.22 + (streak - 0.5) * 0.12 + (noise(x / 4, y) - 0.5) * 0.05;
    const i = (y * W + x) * 4;
    d[i] = 128 * v; d[i + 1] = 78 * v; d[i + 2] = 42 * v; d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const rot = document.createElement('canvas'); rot.width = H; rot.height = W;
  const r = rot.getContext('2d'); r.translate(H, 0); r.rotate(Math.PI / 2); r.drawImage(cv, 0, 0);
  const root = document.documentElement.style;
  root.setProperty('--wood-h', `url(${cv.toDataURL('image/jpeg', 0.82)})`);
  root.setProperty('--wood-v', `url(${rot.toDataURL('image/jpeg', 0.82)})`);
}
function applySkin() {
  // «تلقائي» يتبع الوضع الفاتح أو الداكن في النظام
  const t = themeOf(S.settings.skin) || themeOf(darkMQ.matches ? 'dark' : 'light');
  const root = document.documentElement;
  for (const [k, v] of Object.entries(t.c)) root.style.setProperty('--' + k, v);
  const dark = t.tone === 'dark';
  root.style.setProperty('--shadow', dark ? '0 1px 2px rgba(0,0,0,.4), 0 8px 24px rgba(0,0,0,.35)' : '0 1px 2px rgba(20,28,25,.08), 0 8px 24px rgba(20,28,25,.10)');
  root.style.colorScheme = dark ? 'dark' : 'light';
  root.dataset.skin = t.key; root.dataset.tone = t.tone;
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', t.c.paper));
}
/** بطاقات معاينة الثيمات: كل بطاقة نموذج مصغّر للتطبيق بألوان الثيم. */
function themePicker(onPick) {
  const cur = S.settings.skin || 'auto';
  const card = (key, name, c, c2) => el('button', { class: 'theme-card', 'aria-pressed': String(cur === key), onclick: () => { S.settings.skin = key; saveSettings(); applySkin(); onPick?.(); } },
    el('span', { class: 'tc-prev', style: `--p:${c.paper};--s:${c.surface};--i:${c.ink};--a:${c.accent};--l:${c.line};--m:${c.muted}` + (c2 ? `;--p2:${c2.paper};--s2:${c2.surface};--a2:${c2.accent}` : '') },
      el('i', { class: 'tc-rail' }), el('i', { class: 'tc-card' }, el('b'), el('b'), el('em')), c2 ? el('i', { class: 'tc-half' }) : null),
    el('span', { class: 'tc-name' }, name));
  return el('div', { class: 'theme-cards' },
    card('auto', 'تلقائي', themeOf('light').c, themeOf('dark').c),
    ...THEMES.map((t) => card(t.key, t.name, t.c)));
}
const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const currentShelf = () => S.shelves.find((x) => x.id === S.settings.shelf) || null;
const shelfBooks = (id) => S.books.filter((b) => b.shelf === id);
function selectShelf(id) { S.settings.shelf = id; saveSettings(); S.customize = false; renderLibrary(); }
function addShelf(name) {
  const sh = { id: uid(), name, theme: 'auto', created: Date.now(), order: S.shelves.length };
  S.shelves.push(sh); Store.put('shelves', sh.id, sh);
  selectShelf(sh.id);
  toast(`أُنشئ رف «${name}». الكتب التي تضيفها الآن تذهب إليه.`);
}
function deleteShelf(sh) {
  S.shelves = S.shelves.filter((x) => x.id !== sh.id);
  Store.del('shelves', sh.id);
  for (const b of shelfBooks(sh.id)) { b.shelf = null; saveBook(b); }
  selectShelf('all');
  toast(`حُذف رف «${sh.name}». كتبه باقية في «كل الكتب».`);
}
function moveBook(b, shelfId) {
  b.shelf = shelfId; saveBook(b); closeMenu(); renderLibrary();
  const sh = S.shelves.find((x) => x.id === shelfId);
  toast(sh ? `نُقل «${b.title}» إلى رف «${sh.name}».` : `أُخرج «${b.title}» من رفّه.`);
}

// ---------- Library ----------
let openMenu = null, addingShelf = false;
const bookCount = (n) => n === 0 ? 'لا كتب' : n === 1 ? 'كتاب واحد' : n === 2 ? 'كتابان' : n <= 10 ? `${fmt(n)} كتب` : `${fmt(n)} كتابًا`;
// ---------- Tags and sorting ----------
// الوسوم تُحفظ في كل كتاب (b.tags)، وقائمتها تُستخلص من الكتب نفسها، فيختفي الوسم حين لا يبقى كتاب يحمله.
const bookTags = (b) => b.tags || [];
function allTags(books = S.books) {
  const m = new Map();
  for (const b of books) for (const t of bookTags(b)) m.set(t, (m.get(t) || 0) + 1);
  return [...m].sort((a, z) => z[1] - a[1] || a[0].localeCompare(z[0], 'ar'));
}
function setBookTags(b, tags) {
  b.tags = [...new Set(tags.map((t) => t.trim().replace(/\s+/g, ' ')).filter(Boolean))];
  saveBook(b); changed('books');
}
const SORTS = [
  ['recent', 'آخر قراءة', (a, b) => (b.lastOpened || b.added) - (a.lastOpened || a.added)],
  ['added', 'تاريخ الإضافة', (a, b) => b.added - a.added],
  ['title', 'العنوان', (a, b) => a.title.localeCompare(b.title, 'ar')],
  ['progress', 'نسبة القراءة', (a, b) => b.seen.length / (b.pages || 1) - a.seen.length / (a.pages || 1)],
  ['tag', 'الوسم', (a, b) => (bookTags(a)[0] || '￿').localeCompare(bookTags(b)[0] || '￿', 'ar') || a.title.localeCompare(b.title, 'ar')],
];
function tagBar(scope) {
  const sel = new Set(S.settings.tagFilter || []), tags = allTags(scope);
  const toggle = (t) => { sel.has(t) ? sel.delete(t) : sel.add(t); S.settings.tagFilter = [...sel]; saveSettings(); renderLibrary(); };
  const sort = el('select', { class: 'sort-sel', 'aria-label': 'ترتيب الكتب', onchange: (e) => { S.settings.sortBy = e.target.value; saveSettings(); renderLibrary(); } },
    ...SORTS.map(([k, l]) => el('option', { value: k, selected: (S.settings.sortBy || 'recent') === k }, l)));
  return el('div', { class: 'tag-bar' },
    tags.length ? el('span', { class: 'muted tb-l' }, icon('tag'), 'الوسوم:') : el('span', { class: 'muted tb-l' }, 'أضف وسومًا لكتبك من قائمة ⋯ تحت الغلاف لتفرزها بها.'),
    ...tags.map(([t, n]) => el('button', { class: 'tag-chip', 'aria-pressed': String(sel.has(t)), onclick: () => toggle(t) }, t, el('span', { class: 'n num' }, fmt(n)))),
    sel.size ? el('button', { class: 'btn ghost tb-clear', onclick: () => { S.settings.tagFilter = []; saveSettings(); renderLibrary(); } }, 'إلغاء التصفية') : null,
    el('label', { class: 'tb-sort' }, el('span', { class: 'muted' }, 'الترتيب:'), sort));
}
// ---------- «المكتبة الرقمية»: الشعار ورسم الواجهة ----------
const isRoyal = () => document.documentElement.dataset.skin === 'royal';
/** الشعار: كتاب مفتوح ذهبي، مرسوم لا صورة. */
function goldBook(cls) {
  const d = el('span', { class: 'gold-book ' + (cls || ''), 'aria-hidden': 'true' });
  d.innerHTML = `<svg viewBox="0 0 120 84"><defs><linearGradient id="gbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7DE96"/><stop offset=".55" stop-color="#D4AF5A"/><stop offset="1" stop-color="#9C7224"/></linearGradient></defs>
    <g fill="url(#gbg)" stroke="#8A6420" stroke-width="1.2" stroke-linejoin="round">
      <path d="M60 78 C48 70 26 66 6 70 L6 18 C26 14 48 18 60 28 Z"/><path d="M60 78 C72 70 94 66 114 70 L114 18 C94 14 72 18 60 28 Z"/>
      <path d="M60 72 C50 62 32 58 14 60 L14 10 C32 8 50 14 60 24 Z" opacity=".92"/><path d="M60 72 C70 62 88 58 106 60 L106 10 C88 8 70 14 60 24 Z" opacity=".92"/>
      <path d="M60 66 C52 54 40 49 24 49 L24 3 C40 3 52 10 60 20 Z" opacity=".85"/><path d="M60 66 C68 54 80 49 96 49 L96 3 C80 3 68 10 60 20 Z" opacity=".85"/></g>
    <path d="M60 20 L60 78" stroke="#7A5418" stroke-width="2"/></svg>`;
  return d;
}
let heroSvg = '';
/** خلفية الرأس: رفوف كتب باهتة خلف العنوان، وكرة أرضية زرقاء تتصل نقاطها بخطوط مضيئة، وموجة تفصلها عن المحتوى. */
function heroArt() {
  if (heroSvg) return heroSvg;
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let shelves = '';
  for (const y of [14, 84, 154]) {
    let x = 560;
    while (x < 1200) { const w = 9 + rnd() * 16, h = 46 + rnd() * 18, c = ['#7E98C8', '#9DB1D6', '#5F7DB6', '#B7C6E2', '#6C86BC'][Math.floor(rnd() * 5)]; shelves += `<rect x="${x.toFixed(1)}" y="${(y + 62 - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="1.5" fill="${c}"/>`; x += w + 1.5 + (rnd() < .08 ? 14 : 0); }
    shelves += `<rect x="550" y="${y + 62}" width="650" height="6" fill="#8FA4CC"/>`;
  }
  // الكرة: نقاط على سطحها تُسقط على الشاشة، وتُوصل الجارة منها
  const cx = 330, cy = 196, r = 168, pts = [];
  for (let i = 0; i < 70; i++) {
    const lat = Math.asin(2 * rnd() - 1), lon = rnd() * Math.PI * 2, x = Math.cos(lat) * Math.sin(lon), z = Math.cos(lat) * Math.cos(lon);
    if (z > 0.05) pts.push([cx + r * x, cy - r * Math.sin(lat), z]);
  }
  let links = '';
  pts.forEach((a, i) => pts.slice(i + 1).forEach((b) => { const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d < 70) links += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke-opacity="${(0.55 - d / 160).toFixed(2)}"/>`; }));
  const nodes = pts.map(([x, y, z], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.2 + z * 2.2).toFixed(1)}" fill="${i % 5 ? '#FFFFFF' : '#F4D98C'}" opacity="${(0.5 + z * 0.5).toFixed(2)}"/>`).join('');
  let grid = '';
  for (let k = -3; k <= 3; k++) grid += `<ellipse cx="${cx}" cy="${cy}" rx="${Math.abs(Math.cos((k * Math.PI) / 8) * r).toFixed(1)}" ry="${r}" />`;
  for (let k = -3; k <= 3; k++) { const yy = cy - Math.sin((k * Math.PI) / 8) * r, rx = Math.cos((k * Math.PI) / 8) * r; grid += `<ellipse cx="${cx}" cy="${yy.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${(rx * 0.16).toFixed(1)}" />`; }
  heroSvg = `<svg viewBox="0 0 1200 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<defs>
<linearGradient id="hsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9D8EF"/><stop offset=".6" stop-color="#E4EAF4"/><stop offset="1" stop-color="#F3F0E8"/></linearGradient>
<radialGradient id="hglobe" cx=".38" cy=".3" r=".75"><stop offset="0" stop-color="#5E90DE"/><stop offset=".55" stop-color="#2353A6"/><stop offset="1" stop-color="#0B2257"/></radialGradient>
<radialGradient id="hhalo"><stop offset=".72" stop-color="#9DC0FF" stop-opacity=".55"/><stop offset="1" stop-color="#9DC0FF" stop-opacity="0"/></radialGradient>
<linearGradient id="hfade" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#F3F0E8" stop-opacity=".92"/><stop offset=".32" stop-color="#F3F0E8" stop-opacity=".55"/><stop offset=".55" stop-color="#F3F0E8" stop-opacity="0"/></linearGradient>
<filter id="hsoft"><feGaussianBlur stdDeviation="1.8"/></filter>
<linearGradient id="hgold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#D4AF5A" stop-opacity="0"/><stop offset=".3" stop-color="#E9C771"/><stop offset=".7" stop-color="#D4AF5A"/><stop offset="1" stop-color="#D4AF5A" stop-opacity="0"/></linearGradient>
</defs>
<rect width="1200" height="240" fill="url(#hsky)"/>
<g opacity=".5" filter="url(#hsoft)">${shelves}</g>
<circle cx="${cx}" cy="${cy}" r="${r + 26}" fill="url(#hhalo)"/>
<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#hglobe)"/>
<g fill="none" stroke="#BFD6FF" stroke-opacity=".28" stroke-width="1">${grid}</g>
<g stroke="#E8F0FF" stroke-width="1">${links}</g>${nodes}
<path d="M170 96 C 260 40 420 40 520 110" fill="none" stroke="#F4D98C" stroke-opacity=".6" stroke-width="1.4"/>
<path d="M120 150 C 230 90 400 80 560 160" fill="none" stroke="#FFFFFF" stroke-opacity=".35" stroke-width="1"/>
<rect width="1200" height="240" fill="url(#hfade)"/>
<path d="M0 214 C 220 246 470 190 720 212 S 1060 236 1200 204 L1200 240 L0 240 Z" fill="#F3F0E8"/>
<path d="M0 214 C 220 246 470 190 720 212 S 1060 236 1200 204" fill="none" stroke="url(#hgold)" stroke-width="2"/>
</svg>`;
  return heroSvg;
}
function renderLibrary() {
  if (S.settings.shelf !== 'all' && !currentShelf()) S.settings.shelf = 'all';
  const shelf = currentShelf();
  const themeKey = shelf ? shelf.theme : S.settings.allTheme;
  const cmp = (SORTS.find(([k]) => k === S.settings.sortBy) || SORTS[0])[2];
  const onShelf = (shelf ? S.books.filter((b) => b.shelf === shelf.id) : S.books).slice().sort(cmp);
  // وسوم التصفية غير الموجودة في هذا الرف لا تُطبَّق عليه
  const known = new Set(allTags(onShelf).map(([t]) => t)), want = (S.settings.tagFilter || []).filter((t) => known.has(t));
  const tagged = want.length ? onShelf.filter((b) => want.every((t) => bookTags(b).includes(t))) : onShelf;
  // البحث في الكتب: العنوان، والعنوان الكامل والمؤلفون من بيانات الكتاب، والوسوم
  const q = (S.libQuery || '').trim().toLowerCase();
  const books = q ? tagged.filter((b) => [b.title, b.meta?.title, ...(b.meta?.creators || []).map((c) => c.name), ...bookTags(b)].some((t) => (t || '').toLowerCase().includes(q))) : tagged;

  const chip = (id, name, n, theme, glyph) => el('button', { class: 'shelf-chip', role: 'tab', 'aria-selected': String(S.settings.shelf === id), onclick: () => selectShelf(id) },
    el('span', { class: 'chip-ic', 'aria-hidden': 'true' }, shelfIconEl(glyph)), name, el('span', { class: 'n num' }, fmt(n)));
  const tabs = el('div', { class: 'shelf-tabs in-lib', role: 'tablist', 'aria-label': 'الرفوف' },
    chip('all', 'كل الكتب', S.books.length, S.settings.allTheme, 'books'),
    ...S.shelves.map((x) => chip(x.id, x.name, shelfBooks(x.id).length, x.theme, shelfIcon(x))));
  if (addingShelf) {
    const inp = el('input', { class: 'input shelf-name-in', placeholder: 'اسم الرف، مثل: دراسة', 'aria-label': 'اسم الرف الجديد', id: 'newShelfName' });
    const done = () => { const v = inp.value.trim(); addingShelf = false; if (v) addShelf(v); else renderLibrary(); };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') done(); if (e.key === 'Escape') { addingShelf = false; renderLibrary(); } });
    tabs.append(inp, el('button', { class: 'btn primary', onclick: done }, 'إنشاء'));
    setTimeout(() => inp.focus(), 0);
  } else {
    tabs.append(el('button', { class: 'shelf-chip add', onclick: () => { addingShelf = true; renderLibrary(); } }, icon('plus'), 'رف جديد'));
  }

  const subText = q ? `${bookCount(books.length)} تطابق «${S.libQuery.trim()}»` : want.length ? `${bookCount(books.length)} بالوسم ${want.map((t) => `«${t}»`).join(' و')}` : `${bookCount(books.length)} على ${shelf ? 'هذا الرف' : 'الرفوف'}`;
  const royal = isRoyal();
  // رأس المكتبة ثابت أعلى الشاشة: يختفي عند النزول بين الكتب، ويعود فور الصعود ولو قليلًا
  const top = royal ? royalHeader(shelf, subText, onShelf) : el('div', { class: 'lib-top' }, el('div', { class: 'view-head' },
      el('div', {}, el('h1', {}, shelf ? shelf.name : 'المكتبة'), el('div', { class: 'sub' }, subText)),
      el('div', { class: 'row lib-actions' }, libSearch('ابحث في الكتب…'),
        el('button', { class: 'btn', 'aria-pressed': String(S.customize), onclick: () => { S.customize = !S.customize; renderLibrary(); } }, icon('palette'), 'تخصيص'),
        el('button', { class: 'btn primary', onclick: () => $('#fileIn').click() }, icon('upload'), 'إضافة ملف PDF'))),
    S.books.length ? tagBar(onShelf) : null);
  const view = el('div', { class: 'view' }, el('div', { class: 'view-inner' }, top,
    Cloud.ok || isInstalled() || S.settings.hideInstallTip ? null : el('div', { class: 'notice install-tip' },
      el('span', {}, 'لتثبيت «رفّ» على iPad: اضغط زر المشاركة في Safari ثم «إضافة إلى الشاشة الرئيسية». يفتح بعدها مباشرة بملء الشاشة، ويعمل دون إنترنت.'),
      el('button', { class: 'icon-btn', 'aria-label': 'إخفاء هذه الملاحظة', title: 'إخفاء', onclick: () => { S.settings.hideInstallTip = true; saveSettings(); renderLibrary(); } }, icon('close'))),
    tabs,
    S.customize ? customizePanel(shelf, themeKey) : null,
    books.length ? el('div', { class: 'shelf' + shelfCls(themeKey), style: shelfVars(themeKey) }, books.map(bookCard))
      : el('div', { class: 'shelf empty-shelf' + shelfCls(themeKey), style: shelfVars(themeKey) },
          el('p', {}, want.length ? 'لا كتب تحمل كل هذه الوسوم معًا.' : shelf ? 'هذا الرف فارغ. أضف ملف PDF إليه، أو انقل كتابًا من قائمة ⋯ تحت غلافه.' : 'لا توجد كتب بعد.'),
          el('button', { class: 'btn primary', onclick: () => $('#fileIn').click() }, 'إضافة ملف PDF')),
    el('div', { class: 'drop-hint' }, 'اسحب ملفات PDF إلى هنا، أو اخترها من تطبيق «الملفات» على iPad عبر زر «إضافة ملف PDF».'),
  ));
  const keep = main.querySelector('.view')?.scrollTop || 0;
  const focused = document.activeElement?.classList.contains('lib-search-in');
  main.replaceChildren(view); view.scrollTop = keep;
  view.classList.toggle('royal-view', royal);
  if (focused) { const si = view.querySelector('.lib-search-in'); si?.focus(); si?.setSelectionRange(si.value.length, si.value.length); }
  // الرأس الكبير يُطوى عند التمرير؛ ويُحجز مكانه الأصلي حتى لا يقصر المحتوى فيقفز موضع التمرير
  const fullH = top.offsetHeight;
  const setStuck = (on) => {
    top.classList.toggle('stuck', on);
    if (royal) top.style.marginBottom = on ? `${Math.max(0, fullH - top.offsetHeight)}px` : '';
  };
  setStuck(keep > 8);
  let lastY = view.scrollTop;
  view.addEventListener('scroll', () => {
    const y = view.scrollTop, dy = y - lastY;
    if (Math.abs(dy) < 4) return;
    top.classList.toggle('hide', dy > 0 && y > fullH + 40);
    if ((y > 8) !== top.classList.contains('stuck')) setStuck(y > 8);
    lastY = y;
  }, { passive: true });
  renderRailShelves();
}
/** خانة البحث في الكتب (العنوان والمؤلف والوسم)، في رأس المكتبة بكل الثيمات. */
function libSearch(ph, bare) {
  const inp = el('input', { class: 'lib-search-in', type: 'search', placeholder: ph, 'aria-label': 'بحث في الكتب: العنوان أو المؤلف أو الوسم', value: S.libQuery || '', enterkeyhint: 'search' });
  inp.addEventListener('input', debounce(() => { S.libQuery = inp.value; renderLibrary(); }, 220));
  return bare ? inp : el('label', { class: 'lib-search' }, icon('search'), inp);
}
/** رأس «المكتبة الرقمية»: الشعار والعنوان والبحث على خلفية مرسومة، والأزرار والترتيب في جهتها الأخرى. */
function royalHeader(shelf, subText, onShelf) {
  const art = el('div', { class: 'hero-art' }); art.innerHTML = heroArt();
  const search = libSearch('ابحث في مكتبتك الرقمية…', true);
  const sort = el('select', { class: 'sort-sel hero-sort', 'aria-label': 'ترتيب الكتب', onchange: (e) => { S.settings.sortBy = e.target.value; saveSettings(); renderLibrary(); } },
    ...SORTS.map(([k, l]) => el('option', { value: k, selected: (S.settings.sortBy || 'recent') === k }, l)));
  return el('div', { class: 'lib-top royal-top' },
    el('div', { class: 'hero' }, art,
      el('div', { class: 'hero-main' },
        el('div', { class: 'hero-brand' }, goldBook('hero-logo'), el('h1', { class: 'sr-only' }, shelf ? shelf.name : 'المكتبة')),
        el('label', { class: 'hero-search' }, search, icon('search'))),
      el('div', { class: 'hero-side' },
        el('div', { class: 'row' },
          el('button', { class: 'btn hero-btn', 'aria-pressed': String(S.customize), onclick: () => { S.customize = !S.customize; renderLibrary(); } }, icon('palette'), 'تخصيص'),
          el('button', { class: 'btn primary hero-add', onclick: () => $('#fileIn').click() }, icon('upload'), 'إضافة ملف PDF')),
        el('label', { class: 'hero-sort-l' }, el('span', {}, 'الترتيب:'), sort))),
    el('div', { class: 'royal-sub' }, el('b', {}, shelf ? shelf.name : 'كل الكتب'), el('span', {}, subText)),
    S.books.length ? tagBar(onShelf) : null);
}
const effKey = (k) => (k && k !== 'auto' && SHELF_THEMES[k] ? k : 'auto');
function customizePanel(shelf, themeKey) {
  const setTheme = (k) => {
    if (shelf) { shelf.theme = k; Store.put('shelves', shelf.id, shelf); } else { S.settings.allTheme = k; saveSettings(); }
    renderLibrary();
  };
  const panel = el('div', { class: 'customize' });
  if (shelf) {
    const name = el('input', { class: 'input', value: shelf.name, 'aria-label': 'اسم الرف', id: 'shelfName' });
    name.addEventListener('change', () => { const v = name.value.trim(); if (v) { shelf.name = v; Store.put('shelves', shelf.id, shelf); renderLibrary(); } });
    panel.append(el('div', { class: 'cz-row' }, el('b', {}, 'اسم الرف'), name));
    // الأيقونات في مجموعات بحسب الموضوع، و«تلقائي» يعيد اختيارها من اسم الرف
    const cur = shelf.icon && SHELF_GLYPHS[shelf.icon] ? shelf.icon : null;
    const pick = (k) => { if (k) shelf.icon = k; else delete shelf.icon; Store.put('shelves', shelf.id, shelf); renderLibrary(); };
    const opt = (k, l, glyph) => el('button', { class: 'ip-opt', role: 'radio', 'aria-checked': String(cur === k), title: l, onclick: () => pick(k) },
      el('span', { class: 'ip-ic' }, glyph), el('span', { class: 'ip-l' }, l));
    panel.append(el('div', { class: 'cz-row cz-icons' }, el('b', {}, 'أيقونة الرف'),
      el('div', { class: 'icon-pick', role: 'radiogroup', 'aria-label': 'أيقونة الرف' },
        el('div', { class: 'ip-group' }, el('div', { class: 'ip-grid' }, opt(null, 'تلقائي من الاسم', shelfIconEl(shelfIcon({ name: shelf.name }))))),
        ...SHELF_GROUPS.map(([title, ks]) => el('div', { class: 'ip-group' }, el('small', { class: 'ip-title' }, title),
          el('div', { class: 'ip-grid' }, ...ks.map((k) => opt(k, SHELF_GLYPHS[k].l, shelfIconEl(k)))))))));
  }
  panel.append(
    el('div', { class: 'cz-row' }, el('b', {}, shelf ? 'شكل هذا الرف' : 'شكل رف «كل الكتب»'),
      el('div', { class: 'theme-grid' }, ...[['auto', { name: 'يتبع ثيم التطبيق' }], ...Object.entries(SHELF_THEMES)].map(([k, t]) => el('button', { class: 'theme-opt', 'aria-pressed': String(effKey(themeKey) === k), onclick: () => setTheme(k) },
        el('span', { class: 'theme-prev' + shelfCls(k), style: shelfVars(k) }, el('i'), el('i'), el('i')), t.name)))),
    el('div', { class: 'cz-row' }, el('b', {}, 'ثيم التطبيق'), themePicker(renderLibrary)));
  if (shelf) {
    let armed = false;
    const del = el('button', { class: 'btn ghost danger', onclick: () => {
      if (!armed) { armed = true; del.lastChild.textContent = 'اضغط مرة أخرى لحذف الرف'; setTimeout(() => { armed = false; if (del.isConnected) del.lastChild.textContent = 'حذف الرف'; }, 3000); return; }
      deleteShelf(shelf);
    } }, icon('trash'), el('span', {}, 'حذف الرف'));
    panel.append(el('div', { class: 'cz-row' }, el('span', { class: 'muted' }, 'حذف الرف لا يحذف كتبه، بل تبقى في «كل الكتب».'), del));
  }
  return panel;
}
function bookCard(b) {
  const pct = b.pages ? Math.round((b.seen.length / b.pages) * 100) : 0;
  const card = el('div', { class: 'book' });
  const more = el('button', { class: 'icon-btn more', 'aria-label': 'خيارات الكتاب', onclick: (e) => { e.stopPropagation(); toggleMenu(card, b); } }, icon('more'));
  card.append(...[
    el('button', { class: 'cover-btn', 'aria-label': `فتح ${b.title}${b.finishedAt ? ' (مقروء)' : ''}`, onclick: () => openReader(b.id) }, el('img', { class: 'cover', src: b.cover, alt: '' }),
      b.finishedAt ? el('i', { class: 'read-ribbon', title: `مقروء · ${new Date(b.finishedAt).toLocaleDateString('ar-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' })}` }) : null),
    el('div', { class: 'book-progress' + (pct === 0 ? ' unread' : b.finishedAt ? ' done' : ''), title: pct ? `قُرئ ${pct}%` : 'لم يُفتح بعد' }, el('i', { style: `width:${pct}%` })),
    el('div', { class: 'book-meta' }, el('div', { class: 'book-title', title: b.title }, b.title), more),
    bookTags(b).length ? el('div', { class: 'book-tags', title: bookTags(b).join('، ') }, ...bookTags(b).map((t) => el('span', {}, t))) : null,
  ].filter(Boolean)); // append الأصلية تكتب null نصًا
  if (b.localOnly && Cloud.ok) card.append(el('span', { class: 'local-badge', title: 'ملف هذا الكتاب محفوظ على هذا الجهاز فقط' }, 'على هذا الجهاز'));
  return card;
}
function toggleMenu(card, b) {
  if (openMenu) { const was = openMenu.parentNode === card; openMenu.remove(); openMenu = null; if (was) return; }
  const m = el('div', { class: 'menu', role: 'menu' });
  const base = () => m.replaceChildren(
    el('div', { class: 'muted', style: 'padding:6px 12px;font-size:13px' }, `${fmt(b.pages)} صفحة · ${Math.round((b.secs || 0) / 60)} دقيقة قراءة`),
    el('button', { role: 'menuitem', onclick: () => rename() }, icon('pen'), 'إعادة التسمية'),
    el('button', { role: 'menuitem', onclick: () => moveMenu() }, icon('thumbs'), 'نقل إلى رف'),
    el('button', { role: 'menuitem', onclick: () => openMetaSheet(b) }, icon('info'), 'بيانات الكتاب وZotero'),
    el('button', { role: 'menuitem', onclick: () => tagMenu() }, icon('tag'), bookTags(b).length ? `الوسوم (${fmt(bookTags(b).length)})` : 'إضافة وسوم'),
    el('button', { role: 'menuitem', onclick: () => { b.dir = b.dir === 'ltr' ? 'rtl' : 'ltr'; Store.put('books', b.id, b); closeMenu(); toast(b.dir === 'ltr' ? `«${b.title}»: التصفح من اليسار إلى اليمين.` : `«${b.title}»: التصفح من اليمين إلى اليسار.`); } },
      el('span', { class: 'dir-label', style: 'width:22px;text-align:center' }, b.dir === 'ltr' ? 'A→' : '←ع'),
      b.dir === 'ltr' ? 'اتجاه التصفح: لاتيني (يسار ← يمين)' : 'اتجاه التصفح: عربي (يمين ← يسار)'),
    el('button', { role: 'menuitem', class: 'btn danger', style: 'border:0', onclick: () => confirmDel() }, icon('trash'), 'حذف من المكتبة'),
  );
  const rename = () => {
    const inp = el('input', { class: 'input', value: b.title, 'aria-label': 'العنوان الجديد' });
    const done = () => { const v = inp.value.trim(); if (v) { b.title = v; saveBook(b); changed('books'); } closeMenu(); };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') done(); if (e.key === 'Escape') closeMenu(); });
    m.replaceChildren(inp, el('button', { onclick: done }, 'حفظ'));
    setTimeout(() => inp.focus(), 0);
  };
  const moveMenu = () => m.replaceChildren(...[
    el('div', { class: 'muted', style: 'padding:6px 12px;font-size:13px' }, 'اختر الرف'),
    ...S.shelves.map((x) => el('button', { role: 'menuitemradio', 'aria-checked': String(b.shelf === x.id), onclick: () => moveBook(b, x.id) },
      el('i', { class: 'sw' + shelfCls(x.theme), style: shelfVars(x.theme) }), x.name, b.shelf === x.id ? ' ✓' : '')),
    S.shelves.length ? null : el('div', { class: 'confirm' }, 'لا توجد رفوف بعد. أنشئ رفًا من زر «رف جديد» أعلى المكتبة.'),
    b.shelf ? el('button', { onclick: () => moveBook(b, null) }, 'إخراجه من الرف') : null,
    el('button', { onclick: base }, 'رجوع'),
  ].filter(Boolean));
  // محرّر الوسوم: الوسوم المعروفة كخيارات تُفعَّل وتُلغى، وحقل لوسم جديد (يمكن كتابة عدة وسوم مفصولة بفاصلة)
  const tagMenu = () => {
    const inp = el('input', { class: 'input', placeholder: 'وسم جديد، مثل: نظريات', 'aria-label': 'وسم جديد', enterkeyhint: 'done' });
    const add = () => { const v = inp.value.split(/[,،]/); if (v.some((x) => x.trim())) { setBookTags(b, bookTags(b).concat(v)); renderLibrary(); } };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); if (e.key === 'Escape') closeMenu(); });
    const known = allTags().map(([t]) => t);
    for (const t of bookTags(b)) if (!known.includes(t)) known.push(t);
    m.replaceChildren(
      el('div', { class: 'muted', style: 'padding:6px 12px;font-size:13px' }, `وسوم «${b.title}»`),
      known.length ? el('div', { class: 'tag-pick' }, ...known.map((t) => el('button', { class: 'tag-chip', role: 'menuitemcheckbox', 'aria-checked': String(bookTags(b).includes(t)), 'aria-pressed': String(bookTags(b).includes(t)),
        onclick: () => { setBookTags(b, bookTags(b).includes(t) ? bookTags(b).filter((x) => x !== t) : bookTags(b).concat(t)); renderLibrary(); } }, t))) : null,
      el('div', { class: 'tag-add' }, inp, el('button', { class: 'btn primary', onclick: add }, 'إضافة')),
      el('button', { onclick: base }, 'رجوع'));
    setTimeout(() => inp.focus(), 0);
  };
  const confirmDel = () => m.replaceChildren(
    el('div', { class: 'confirm' }, 'سيُحذف الكتاب مع تظليلاته وكتابة القلم عليه.'),
    el('button', { class: 'danger', style: 'color:var(--danger)', onclick: async () => { closeMenu(); await deleteBook(b.id); toast('حُذف الكتاب.'); } }, icon('trash'), 'نعم، احذف'),
    el('button', { onclick: base }, 'إلغاء'),
  );
  base(); card.append(m); openMenu = m;
}
function closeMenu() { if (openMenu) { openMenu.remove(); openMenu = null; } }
document.addEventListener('pointerdown', (e) => { if (openMenu && !openMenu.contains(e.target) && !e.target.closest('.more')) closeMenu(); });

$('#fileIn').addEventListener('change', async (e) => {
  const files = [...e.target.files]; e.target.value = '';
  await importFiles(files);
});
async function importFiles(files) {
  const pdfs = files.filter((f) => /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name));
  if (!pdfs.length) return;
  toast(`جارٍ إضافة ${fmt(pdfs.length)} ملف…`);
  let last;
  for (const f of pdfs) last = (await addBook(f)) || last;
  if (last) toast(pdfs.length === 1 ? `أُضيف «${last.title}» إلى الرف.` : 'أُضيفت الملفات إلى الرف.');
}
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', (e) => { e.preventDefault(); importFiles([...(e.dataTransfer?.files || [])]); });

// ---------- Reader ----------
// الكتاب يُعرض صفحة واحدة أو صفحتين متقابلتين. في الكتاب العربي الصفحة الفردية يمينًا والزوجية يسارًا،
// وتقليب الصفحة التالية يرفع الصفحة اليسرى ويقلبها نحو اليمين حول كعب الكتاب.
const R = { book: null, pdf: null, page: 1, mode: 'single', slots: [], activeInk: null, size: null, panel: false, pen: false, thumbs: false, drawer: false, ocrBusy: false, turning: false, filt: { type: 'all', colors: new Set() }, inkIndex: new Map(), picking: null };
const readerEl = $('#reader');
const pageKey = (n = R.page) => `${R.book.id}:${n}`;
const dprCap = () => Math.min(window.devicePixelRatio || 1, 2);
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function viewMode() {
  const m = S.settings.pageMode || 'auto';
  if (m !== 'auto') return m;
  const r = R.els?.stage.getBoundingClientRect();
  return r && r.width > r.height * 1.1 && r.width >= 900 ? 'double' : 'single';
}
const stepSize = () => (R.mode === 'double' ? 2 : 1);
// اتجاه التصفح لكل كتاب: rtl للكتب العربية (الصفحة الأولى يمينًا)، وltr للكتب اللاتينية (الصفحة الأولى يسارًا)
const isLtr = () => R.book?.dir === 'ltr';
const slotX = (slot) => (slot.side === 'right' ? R.size.vw : 0);
const spineHinge = (slot) => (slot.side === 'right' ? 'left' : 'right');
/** يخمّن اتجاه الكتاب من نص صفحاته الأولى؛ الكتب المصوّرة تُعدّ عربية حتى يغيّرها القارئ. */
async function detectDir(pdf) {
  let ar = 0, la = 0;
  for (let n = 1; n <= Math.min(pdf.numPages, 6); n++) {
    const tc = await pdf.getPage(n).then((p) => p.getTextContent()).catch(() => null);
    const t = tc ? tc.items.map((i) => i.str || '').join(' ') : '';
    ar += (t.match(/[\u0600-\u06FF]/g) || []).length;
    la += (t.match(/[A-Za-z\u00C0-\u024F]/g) || []).length;
  }
  return la > 40 && la > ar * 1.5 ? 'ltr' : 'rtl';
}
const spreadStart = (n) => (R.mode === 'double' ? (n % 2 ? n : n - 1) : n);
const spreadPages = (start) => (R.mode === 'double' ? [start, start + 1] : [start]).filter((p) => p >= 1 && p <= R.book.pages);

async function openReader(id, page, withPanel) {
  closeMenu();
  if (metaWin && (S.settings.metaMode || 'docked') !== 'float') metaWin.close(true); // النافذة المثبّتة تخص الشاشة التي فُتحت فيها
  const book = S.books.find((b) => b.id === id); if (!book) return;
  if (!(await Local.get('files', id))) toast('جارٍ تحميل الكتاب…');
  const buf = await loadBookFile(book);
  if (!buf) {
    toast(book.localOnly ? 'ملف هذا الكتاب محفوظ على الجهاز الذي أُضيف منه فقط. أضِف الملف من جديد هنا.' : 'تعذّر تحميل ملف الكتاب. تحقّق من الاتصال بالإنترنت.');
    return;
  }
  try { R.pdf = await pdfjsLib.getDocument({ data: buf }).promise; } catch { toast('تعذّر فتح الملف.'); return; }
  R.book = book; R.pen = false; R.thumbs = false; R.drawer = false; R.turning = false; R.panel = !!withPanel || R.panel; R.zoom = 1;
  if (sizePop) { sizePop.remove(); sizePop = null; }
  comfortPop = null; findPop = null; pnumPop = null; R.find = null;
  R.page = page || book.lastPage || 1;
  if (!book.dir) book.dir = await detectDir(R.pdf);
  book.lastOpened = Date.now(); saveBook(book);
  buildReader();
  readerEl.hidden = false;
  await buildInkIndex();
  if (['pinned', 'float'].includes(drawerMode()) && S.settings.drawerOpen) setDrawer(true);
  else setDrawer(false);
  await layout();
  afterPageChange();
  repairMarkTexts(book).catch((e) => console.warn('repair marks', e));
  const pdf = R.pdf;
  detectPageNumbers(book, pdf).then(() => { saveBook(book); if (R.book === book && R.pdf === pdf) afterPageNum(); }).catch((e) => console.warn('page numbers', e));
}
// ---------- Repairing highlights saved with reversed Arabic ligatures ----------
// قبل تصحيح pdf.js كانت الحروف المركّبة (في، لا، على، تج…) تُحفظ مقلوبة. يُطابَق نص كل تظليل قديم
// مع نص الصفحة المصحّح، مع السماح بتبادل مواضع الحروف داخل المسافة القصيرة نفسها، ثم يُستبدل.
const MARK_TEXT_V = 2;
function matchLoose(old, page) {
  const O = [...old.replace(/[\s\u0000]+/g, '')];
  const F = [], idx = [];
  [...page].forEach((c, i) => { if (!/[\s\u0000]/.test(c)) { F.push(c); idx.push(i); } });
  if (O.length < 2 || O.length > F.length) return null;
  const bag = (A) => { const m = new Map(); for (const c of A) m.set(c, (m.get(c) || 0) + 1); return m; };
  const want = bag(O);
  outer: for (let s = 0; s + O.length <= F.length; s++) {
    for (let k = 0; k < O.length; k++) {
      let ok = false;
      for (let d = -2; d <= 2 && !ok; d++) { const j = k + d; ok = j >= 0 && j < O.length && F[s + j] === O[k]; }
      if (!ok) continue outer;
    }
    const got = bag(F.slice(s, s + O.length));
    if ([...want].some(([c, n]) => got.get(c) !== n)) continue;
    return page.slice(idx[s], idx[s + O.length - 1] + 1).replace(/\s+/g, ' ').trim();
  }
  return null;
}
async function repairMarkTexts(book) {
  const todo = S.marks.filter((m) => m.bookId === book.id && m.rects && (m.txv || 0) < MARK_TEXT_V);
  if (!todo.length) return;
  const pages = new Map(); let fixed = 0;
  for (const m of todo) {
    if (R.book !== book) return; // أُغلق الكتاب
    if (!pages.has(m.page)) pages.set(m.page, ((await nativeText(m.page)) || []).join(' '));
    const t = matchLoose(m.text, pages.get(m.page));
    if (t && t.replace(/\s/g, '') !== m.text.replace(/[\s\u0000]/g, '')) { m.text = t; fixed++; }
    m.txv = MARK_TEXT_V; Store.put('marks', m.id, m);
  }
  if (fixed) { changed('marks'); if (R.drawer) renderDrawer(); toast(`صُحّح نص ${fixed === 1 ? 'تظليل واحد' : fixed === 2 ? 'تظليلين' : `${fmt(fixed)} تظليلات`} كانت حروفه مبعثرة.`); }
}
function closeReader() {
  hideSelBar();
  if (metaWin && (S.settings.metaMode || 'docked') !== 'float') metaWin.close(true);
  readerEl.hidden = true; readerEl.replaceChildren(); comfortPop = null; findPop = null; pnumPop = null; R.find = null;
  if (R.pdf) R.pdf.destroy();
  R.pdf = null; R.book = null; R.slots = []; R.activeInk = null;
  pageCache.clear(); textCache.clear();
  showView(S.view);
}
const inkInfo = (strokes) => ({ count: strokes.length, colors: [...new Set(strokes.map((k) => colorCat(k.t === 'eraser' ? '' : k.c)))] });
async function buildInkIndex() {
  R.inkIndex = new Map();
  const pre = R.book.id + ':';
  for (const k of await Store.keys('ink')) {
    if (!String(k).startsWith(pre)) continue;
    const v = await Store.get('ink', k);
    if (v && v.length) R.inkIndex.set(+String(k).slice(pre.length), inkInfo(v));
  }
}
function buildReader() {
  const b = R.book;
  R.els = {};
  const E = R.els;
  E.pageNo = el('button', { class: 'r-pageno num', dir: 'ltr', title: 'ترقيم الصفحات', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', onclick: () => togglePnumPop() });
  E.modeBtn = el('button', { class: 'icon-btn', title: 'صفحة واحدة أو صفحتان', 'aria-label': 'عرض صفحتين', onclick: toggleMode }, icon('spread'));
  E.bmBtn = el('button', { class: 'icon-btn', title: 'علامة مرجعية', 'aria-label': 'علامة مرجعية', onclick: toggleBookmark }, icon('bookmark'));
  E.penBtn = el('button', { class: 'icon-btn', title: 'الكتابة بالقلم', 'aria-label': 'الكتابة بالقلم', onclick: () => setPen(!R.pen) }, icon('pen'));
  E.txtBtn = el('button', { class: 'icon-btn', title: 'النص المستخرج', 'aria-label': 'النص المستخرج', onclick: () => setPanel(!R.panel) }, icon('text'));
  E.thBtn = el('button', { class: 'icon-btn', title: 'الصفحات', 'aria-label': 'الصفحات', onclick: () => setThumbs(!R.thumbs) }, icon('thumbs'));
  E.dirBtn = el('button', { class: 'icon-btn dir-btn', title: 'اتجاه التصفح', 'aria-label': 'اتجاه التصفح', onclick: toggleDir }, el('span', { class: 'dir-label' }));
  E.drawerBtn = el('button', { class: 'icon-btn', title: 'العلامات والملاحظات', 'aria-label': 'العلامات والملاحظات', onclick: () => setDrawer(!R.drawer) }, icon('list'));
  E.metaBtn = el('button', { class: 'icon-btn', title: 'بيانات الكتاب وZotero', 'aria-label': 'بيانات الكتاب', onclick: () => openMetaSheet(R.book) }, icon('info'));
  E.autoTrBtn = el('button', { class: 'icon-btn', title: 'الترجمة الآلية للنص المحدد', 'aria-label': 'الترجمة الآلية', 'aria-pressed': String(!!S.settings.autoTranslate), onclick: () => setAutoTranslate(!S.settings.autoTranslate) }, icon('translate'));
  E.sizeBtn = el('button', { class: 'icon-btn', title: 'حجم الصفحة', 'aria-label': 'حجم الصفحة', 'aria-haspopup': 'dialog', onclick: () => toggleSizePop() }, icon('zoom'));
  const top = el('div', { class: 'r-top' },
    el('button', { class: 'icon-btn', 'aria-label': 'العودة إلى المكتبة', title: 'المكتبة', onclick: closeReader }, icon('back')),
    el('div', { class: 'r-title', dir: 'auto', title: b.title }, b.title), E.pageNo,
    // الأدوات في مجموعات بحسب الغرض؛ وفي الشاشة الضيقة تُمرَّر أفقيًا ويبقى العنوان ظاهرًا
    el('div', { class: 'r-tools', role: 'toolbar', 'aria-label': 'أدوات القراءة' },
      el('div', { class: 'r-group', role: 'group', 'aria-label': 'العرض' }, E.modeBtn, E.sizeBtn, E.dirBtn),
      el('div', { class: 'r-group', role: 'group', 'aria-label': 'التدوين' }, E.penBtn, E.bmBtn, E.txtBtn),
      el('div', { class: 'r-group', role: 'group', 'aria-label': 'التنقل' }, E.thBtn, E.drawerBtn),
      el('div', { class: 'r-group', role: 'group', 'aria-label': 'مساعدة' }, E.autoTrBtn, E.metaBtn)));
  E.bookEl = el('div', { class: 'book-view' });
  E.tapNext = el('button', { class: 'tap-zone next', 'aria-label': 'الصفحة التالية', onclick: () => goto(R.page + stepSize(), 1) });
  E.tapPrev = el('button', { class: 'tap-zone prev', 'aria-label': 'الصفحة السابقة', onclick: () => goto(R.page - stepSize(), -1) });
  // الصفحة المكبَّرة أو بملاءمة العرض تُمرَّر داخل هذا الإطار
  E.scroller = el('div', { class: 'scroller' }, el('div', { class: 'scroll-inner' }, E.bookEl));
  E.comfortBtn = el('button', { class: 'dock-btn', title: 'راحة العين', 'aria-label': 'راحة العين', 'aria-haspopup': 'dialog', onclick: toggleComfortPop }, icon('eye'));
  E.findBtn = el('button', { class: 'dock-btn', title: 'البحث في الكتاب', 'aria-label': 'البحث في الكتاب', 'aria-haspopup': 'dialog', onclick: () => (findPop ? closeFindPop() : openFindPop()) }, icon('search'));
  E.dock = el('div', { class: 'page-dock', role: 'toolbar', 'aria-label': 'راحة العين والبحث' }, E.comfortBtn, E.findBtn);
  E.stage = el('div', { class: 'stage' }, E.scroller, E.tapNext, E.tapPrev, E.dock);
  setupPinch(E);
  E.penBar = penBar(() => R.activeInk || R.slots[0]?.ink); E.penBar.hidden = true; E.stage.append(E.penBar);
  E.thumbs = el('div', { class: 'thumbs', hidden: true }); E.stage.append(E.thumbs);
  E.panel = el('aside', { class: 'panel', 'aria-label': 'النص المستخرج' });
  E.drawer = el('aside', { class: 'drawer', hidden: true, 'aria-label': 'العلامات والملاحظات' });
  E.drHandle = el('button', { class: 'dr-handle', hidden: true, 'aria-label': 'إظهار العلامات والملاحظات', title: 'العلامات والملاحظات', onclick: () => setDrawer(true) }, icon('list'));
  E.body = el('div', { class: 'r-body' }, E.stage, E.panel, E.drawer, E.drHandle);
  // الإخفاء التلقائي: أي لمسة خارج الإطار (على الصفحة أو الأدوات) تخفيه
  E.body.addEventListener('pointerdown', (e) => {
    if (R.drawer && drawerMode() === 'auto' && !E.drawer.contains(e.target) && !E.drHandle.contains(e.target)) setDrawer(false);
  }, true);
  new ResizeObserver(debounce(() => { if (R.drawer && drawerMode() === 'float') saveFloatRect(); }, 300)).observe(E.drawer);
  E.range = el('input', { type: 'range', min: 1, max: b.pages, value: 1, 'aria-label': 'الانتقال إلى صفحة', oninput: (e) => { showPageNo([+e.target.value]); }, onchange: (e) => goto(+e.target.value, 0) });
  E.pct = el('span', { class: 'muted num', style: 'font-size:13px;white-space:nowrap' });
  const bottom = el('div', { class: 'r-bottom' }, E.range, E.pct);
  readerEl.replaceChildren(top, E.body, bottom);
  setupDrag(E);
  new ResizeObserver(debounce(() => {
    const r = E.stage.getBoundingClientRect(), last = R.stageSize || { w: 0, h: 0 };
    if (!R.book || R.turning || (Math.abs(r.width - last.w) < 2 && Math.abs(r.height - last.h) < 2)) return;
    layout();
  }, 150)).observe(E.stage);
  setPanel(R.panel, true);
  applyComfort();
}

/** يحسب مقاس الصفحة ويبني خانة لكل صفحة ظاهرة، ثم يعرضها دون حركة. */
async function layout() {
  const E = R.els; if (!E || !R.pdf) return;
  R.mode = viewMode();
  E.modeBtn.setAttribute('aria-pressed', String(R.mode === 'double'));
  const start = spreadStart(Math.max(1, Math.min(R.book.pages, R.page)));
  R.page = start;
  const vp = (await R.pdf.getPage(start)).getViewport({ scale: 1 });
  const cs = getComputedStyle(E.stage), sr = E.stage.getBoundingClientRect();
  R.stageSize = { w: sr.width, h: sr.height };
  const aw = sr.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const ah = sr.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  if (aw <= 0 || ah <= 0) return;
  const cols = R.mode === 'double' ? 2 : 1;
  // حجم الصفحة: ملاءمة الصفحة كلها أو العرض، مع قص الهوامش البيضاء إن طُلب، ثم التكبير
  const view = R.book.view || {}, c = view.trim && R.book.crop ? R.book.crop : NO_CROP;
  const fw = 1 - c.l - c.r, fh = 1 - c.t - c.b;
  const fit = view.fit === 'width' ? aw / (vp.width * fw * cols) : Math.min(aw / (vp.width * fw * cols), ah / (vp.height * fh));
  const scale = fit * (R.zoom || 1);
  const w = Math.floor(vp.width * scale), h = Math.floor(vp.height * scale);
  R.size = { w, h, cols, crop: c, vw: Math.round(w * fw), vh: Math.round(h * fh) };
  E.bookEl.style.width = R.size.vw * cols + 'px'; E.bookEl.style.height = R.size.vh + 'px';
  E.bookEl.classList.toggle('double', cols === 2);
  E.stage.classList.toggle('wide', R.size.vw * cols > aw + 1);
  E.stage.classList.toggle('tall', R.size.vh > ah + 1);
  applyDirChrome();
  buildSlots();
  updateChrome();
  await showSpread(start);
  placeDock();
}
function buildSlots() {
  const E = R.els, { w, h, cols, vw, vh, crop: c } = R.size;
  E.bookEl.replaceChildren();
  // الخانة الأولى هي الصفحة التي تُقرأ أولًا في الصفحتين المتقابلتين.
  // كل صفحة كاملة (.pg) داخل نافذة (.pgclip) تُخفي الهوامش المقصوصة، فتبقى إحداثيات التظليل والقلم كما هي.
  R.slots = (cols === 2 ? (isLtr() ? ['left', 'right'] : ['right', 'left']) : ['single']).map((side) => {
    const canvas = el('canvas', { class: 'pdf', style: `left:${c.l * w}px;top:${c.t * h}px;width:${vw}px;height:${vh}px` });
    const inkHost = el('div');
    const flag = el('div', { class: 'bookmark-flag', hidden: true });
    const hl = el('div', { class: 'hl-layer' });
    const fl = el('div', { class: 'find-layer' });
    const tl = el('div', { class: 'textLayer' });
    const node = el('div', { class: 'pg', 'data-side': side, style: `left:${-c.l * w}px;top:${-c.t * h}px;width:${w}px;height:${h}px` }, canvas, hl, fl, tl, inkHost);
    const clip = el('div', { class: 'pgclip', 'data-side': side, style: `left:${side === 'right' ? vw : 0}px;width:${vw}px;height:${vh}px` }, node, flag);
    E.bookEl.append(clip);
    const slot = { side, node, clip, canvas, hl, fl, tl, flag, page: null };
    bindTextLayer(tl);
    slot.ink = new Ink(inkHost, {
      onStart: (k) => { R.activeInk = k; },
      onCommit: (strokes) => {
        if (slot.page == null) return;
        const k = pageKey(slot.page);
        if (strokes.length) R.inkIndex.set(slot.page, inkInfo(strokes)); else R.inkIndex.delete(slot.page);
        saveLater('ink:' + k, () => Store.put('ink', k, strokes.slice()), 300);
        changed('ink');
        if (R.drawer) renderDrawer();
      },
    });
    slot.ink.setEnabled(R.pen);
    return slot;
  });
  if (cols === 2) E.bookEl.append(el('div', { class: 'spine' }));
  R.activeInk = null;
}

// صور الصفحات المرسومة تُحفظ مؤقتًا ليكون التقليب فوريًا
const pageCache = new Map(), pageInflight = new Map();
const NO_CROP = { l: 0, t: 0, r: 0, b: 0 };
// دقة الرسم محدودة بعدد البكسلات، لأن Safari يرفض اللوحات الكبيرة جدًا عند التكبير
const areaDpr = (w, h, max = 9e6) => Math.min(dprCap(), Math.sqrt(max / Math.max(1, w * h)));
/** أبعاد الصفحة الكاملة داخل صورة لا تحوي إلا الجزء الظاهر منها (بعد قص الهوامش). */
function fullBox(canvas) {
  const c = R.size.crop || NO_CROP, W = canvas.width / (1 - c.l - c.r), H = canvas.height / (1 - c.t - c.b);
  return { W, H, ox: -c.l * W, oy: -c.t * H };
}
async function pageCanvas(n) {
  const { w, h, vw, vh, crop: cr } = R.size, dpr = areaDpr(vw, vh), key = `${R.book.id}:${n}:${w}x${h}:${cr.l},${cr.t},${cr.r},${cr.b}`;
  if (pageCache.has(key)) { const c = pageCache.get(key); pageCache.delete(key); pageCache.set(key, c); return c; }
  if (pageInflight.has(key)) return pageInflight.get(key);
  const job = (async () => {
    const page = await R.pdf.getPage(n);
    const vp1 = page.getViewport({ scale: 1 });
    // يُرسم الجزء الظاهر وحده بالدقة الكاملة
    const c = document.createElement('canvas'); c.width = Math.round(vw * dpr); c.height = Math.round(vh * dpr);
    const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    const { W, ox, oy } = fullBox(c);
    await page.render({ canvasContext: ctx, viewport: page.getViewport({ scale: W / vp1.width, offsetX: ox, offsetY: oy }) }).promise;
    pageCache.set(key, c);
    while (pageCache.size > 14) pageCache.delete(pageCache.keys().next().value);
    return c;
  })().finally(() => pageInflight.delete(key));
  pageInflight.set(key, job);
  return job;
}
function drawStrokes(ctx, strokes, cssW, cssH, dpr = ctx.canvas.width / cssW) {
  const fake = { w: cssW, h: cssH, dpr };
  ctx.save(); ctx.globalCompositeOperation = 'multiply';
  for (const s of strokes) Ink.prototype.stroke.call(fake, ctx, s);
  ctx.restore();
}
/** صورة صفحة مع كتابة القلم عليها، لوجهَي الورقة المقلوبة. */
async function pageSnapshot(n) {
  if (!n || n < 1 || n > R.book.pages) return null;
  const live = R.slots.find((s) => s.page === n);
  if (live) return slotSnapshot(live);
  const base = await pageCanvas(n);
  const strokes = (await Store.get('ink', pageKey(n))) || [];
  if (!strokes.length && !pdfMarks(n).length) return base;
  return decorate(base, n, strokes);
}
function slotSnapshot(slot) {
  if (slot.page == null) return null;
  return decorate(slot.canvas, slot.page, slot.ink.strokes);
}
/** نسخة من صورة الصفحة الظاهرة مع التظليل وكتابة القلم (المحفوظة بإحداثيات الصفحة الكاملة). */
function decorate(src, n, strokes) {
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const ctx = c.getContext('2d'); ctx.drawImage(src, 0, 0);
  const box = fullBox(c);
  ctx.save(); ctx.translate(box.ox, box.oy);
  drawPageMarks(ctx, n, box.W, box.H);
  if (strokes.length) drawStrokes(ctx, strokes, R.size.w, R.size.h, box.W / R.size.w);
  ctx.restore();
  return c;
}
async function fillSlot(slot, n) {
  slot.page = n ?? null;
  slot.node.classList.toggle('blank', !n); slot.clip.classList.toggle('blank', !n);
  slot.tl.replaceChildren(); slot.hl.replaceChildren(); slot.fl.replaceChildren(); slot.hasText = false;
  if (!n) { slot.canvas.width = 1; slot.canvas.height = 1; slot.ink.load([]); slot.flag.hidden = true; return; }
  const src = await pageCanvas(n);
  if (slot.page !== n) return;
  if (slot.canvas.width !== src.width || slot.canvas.height !== src.height) { slot.canvas.width = src.width; slot.canvas.height = src.height; }
  slot.canvas.getContext('2d').drawImage(src, 0, 0);
  slot.ink.resize();
  renderPageMarks(slot);
  renderFindHits(slot);
  const strokes = (await Store.get('ink', pageKey(n))) || [];
  if (slot.page === n) slot.ink.load(strokes);
  slot.flag.hidden = !R.book.bookmarks.includes(n);
  renderTextLayer(slot, n);
}

// ---------- Selectable text on the page ----------
// في ملفات PDF النصية تُرسم فوق الصفحة طبقة نص شفافة، فيُحدَّد النص ويُلوَّن ويُترجم مباشرة من الكتاب.
const textCache = new Map();
function pageTextContent(n) {
  const k = `${R.book.id}:${n}`;
  if (!textCache.has(k)) textCache.set(k, R.pdf.getPage(n).then((p) => p.getTextContent()).catch(() => null));
  return textCache.get(k);
}
async function renderTextLayer(slot, n) {
  const tc = await pageTextContent(n);
  if (!tc || slot.page !== n) return;
  if (tc.items.reduce((a, it) => a + (it.str ? it.str.trim().length : 0), 0) < 10) return; // صفحة مصوّرة
  const page = await R.pdf.getPage(n);
  const vp = page.getViewport({ scale: R.size.w / page.getViewport({ scale: 1 }).width });
  slot.tl.replaceChildren();
  slot.tl.style.setProperty('--scale-factor', vp.scale);
  await pdfjsLib.renderTextLayer({ textContentSource: tc, container: slot.tl, viewport: vp, textDivs: [] }).promise.catch(() => {});
  if (slot.page !== n) return;
  reorderTextLayer(slot.tl);
  slot.tl.append(el('div', { class: 'endOfContent' }));
  slot.hasText = true;
}
// كما في قارئ pdf.js: حين يمرّ السحب فوق الفراغات بين الكلمات لا يقفز التحديد إلى آخر الصفحة
function bindTextLayer(tl) {
  tl.addEventListener('pointerdown', (e) => {
    const end = tl.querySelector('.endOfContent'); if (!end) return;
    if (e.target !== tl) {
      const b = tl.getBoundingClientRect();
      end.style.top = (Math.max(0, (e.clientY - b.top) / b.height) * 100).toFixed(2) + '%';
    }
    end.classList.add('active');
  });
  const reset = () => { const end = tl.querySelector('.endOfContent'); if (end) { end.style.top = ''; end.classList.remove('active'); } };
  document.addEventListener('pointerup', reset);
  document.addEventListener('pointercancel', reset);
}
const pdfMarks = (page) => S.marks.filter((m) => m.bookId === R.book?.id && m.page === page && m.rects);
function renderPageMarks(slot) {
  slot.hl.replaceChildren();
  if (!slot.page) return;
  for (const m of pdfMarks(slot.page)) for (const [x, y, w, h] of m.rects) {
    slot.hl.append(el('i', { 'data-id': m.id, 'data-style': m.style, 'data-color': m.color, class: m.note ? 'has-note' : null,
      style: `left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${h * 100}%` }));
  }
}
function refreshPageMarks() { R.slots.forEach(renderPageMarks); }
/** يرسم تظليلات الصفحة على صورتها، لوجهَي الورقة أثناء التقليب. */
function drawPageMarks(ctx, page, W = ctx.canvas.width, H = ctx.canvas.height) {
  ctx.save(); ctx.globalCompositeOperation = 'multiply';
  for (const m of pdfMarks(page)) for (const [x, y, w, h] of m.rects) {
    if (m.style === 'underline') { ctx.fillStyle = COLORS[m.color] || '#5AA2EC'; ctx.fillRect(x * W, (y + h) * H - 3, w * W, 3); }
    else { ctx.globalAlpha = 0.45; ctx.fillStyle = COLORS[m.color] || '#F2C230'; ctx.fillRect(x * W, y * H, w * W, h * H); ctx.globalAlpha = 1; }
  }
  ctx.restore();
}
/** نص التحديد بترتيب القراءة، مأخوذًا من مواضع الكلمات على الصفحة. */
function selectedPageText(range, tl) {
  const items = [...tl.querySelectorAll('span')].filter((sp) => sp.firstChild?.nodeType === 3 && range.intersectsNode(sp)).map((sp) => {
    const tn = sp.firstChild; let a = 0, z = tn.length;
    if (range.startContainer === tn) a = range.startOffset;
    if (range.endContainer === tn) z = range.endOffset;
    const r = sp.getBoundingClientRect();
    return { text: tn.data.slice(a, z).replace(/[\u0000-\u001f\u200b\ufeff]/g, '').trim(), bbox: { x0: r.left, x1: r.right }, cy: r.top + r.height / 2, h: r.height };
  }).filter((it) => it.text);
  return readingLines(items).map(joinByGap).join(' ').replace(/\s+/g, ' ').trim();
}
/** يعيد ترتيب كلمات طبقة النص بترتيب القراءة، فيتبع التحديد الطبيعي اتجاه السطر العربي. */
function reorderTextLayer(tl) {
  const items = [...tl.querySelectorAll('span')].filter((sp) => sp.firstChild?.nodeType === 3 && sp.textContent.trim()).map((sp) => {
    const r = sp.getBoundingClientRect();
    return { sp, text: sp.textContent, bbox: { x0: r.left, x1: r.right }, cy: r.top + r.height / 2, h: r.height };
  });
  tl.replaceChildren();
  for (const line of readingLines(items)) { tl.append(...line.map((i) => i.sp)); tl.append(el('br')); }
}
/** يدمج مستطيلات التحديد المتجاورة على السطر الواحد، ويقصّها على حدود الصفحة. */
function selectionRects(range, box) {
  const rs = [...range.getClientRects()]
    .map((r) => ({ l: Math.max(r.left, box.left), t: Math.max(r.top, box.top), r: Math.min(r.right, box.right), b: Math.min(r.bottom, box.bottom) }))
    .filter((r) => r.r - r.l > 1 && r.b - r.t > 2)
    .sort((a, z) => a.t - z.t || a.l - z.l);
  const out = [];
  for (const r of rs) {
    const h = r.b - r.t;
    const same = out.find((o) => Math.abs((o.t + o.b) / 2 - (r.t + r.b) / 2) < Math.min(h, o.b - o.t) * 0.5 && r.l <= o.r + h * 0.8 && r.r >= o.l - h * 0.8);
    if (same) { same.l = Math.min(same.l, r.l); same.r = Math.max(same.r, r.r); same.t = Math.min(same.t, r.t); same.b = Math.max(same.b, r.b); }
    else out.push({ ...r });
  }
  return out.map((r) => [(r.l - box.left) / box.width, (r.t - box.top) / box.height, (r.r - r.l) / box.width, (r.b - r.t) / box.height].map((v) => +v.toFixed(4)));
}
async function showSpread(start) {
  const pages = spreadPages(start);
  const want = R.size.cols === 2 ? [start, start + 1 <= R.book.pages ? start + 1 : null] : [start];
  await Promise.all(R.slots.map((slot, i) => fillSlot(slot, want[i])));
  prefetch(start, pages);
}
function prefetch(start) {
  const st = stepSize();
  for (const p of [...spreadPages(start + st), ...spreadPages(start - st)]) pageCanvas(p).catch(() => {});
}
function setAnchor(start) {
  if (start !== R.page && R.els?.scroller) R.els.scroller.scrollTop = 0; // الصفحة الجديدة تبدأ من أعلاها
  R.page = start; R.book.lastPage = start; saveBook(R.book, true);
  updateChrome();
}

// ---------- Page size: fit, margin crop, zoom ----------
const ZOOM_MAX = 4;
/** يكتشف الهوامش البيضاء المشتركة بين صفحات الكتاب، بعيّنة من صفحاته الداخلية. */
async function detectCrop(pdf, pages) {
  const picks = [...new Set(Array.from({ length: Math.min(8, pages) }, (_, i) => Math.max(1, Math.round(((i + 1) * pages) / (Math.min(8, pages) + 1)))))];
  const boxes = [];
  for (const n of picks) {
    const cv = await renderToCanvas(pdf, n, 260).catch(() => null); if (!cv) continue;
    const { width: W, height: H } = cv, px = cv.getContext('2d').getImageData(0, 0, W, H).data;
    const rows = new Uint32Array(H), cols = new Uint32Array(W);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (px[i] + px[i + 1] + px[i + 2] < 600) { rows[y]++; cols[x]++; } // أغمق من الأبيض المائل
    }
    // سطر أو عمود فيه نقاط قليلة جدًا يُعدّ غبار مسح لا محتوى
    const on = (arr, len) => arr.map((v) => (v > Math.max(1, len * 0.004) ? 1 : 0));
    const R1 = on(rows, W), C1 = on(cols, H), first = (a) => a.indexOf(1), last = (a) => a.lastIndexOf(1);
    if (first(R1) < 0 || first(C1) < 0) continue; // صفحة فارغة
    const b = { l: first(C1) / W, r: 1 - (last(C1) + 1) / W, t: first(R1) / H, b: 1 - (last(R1) + 1) / H };
    if (b.l + b.r < 0.03 && b.t + b.b < 0.03) continue; // صورة تملأ الصفحة لا تُحتسب
    boxes.push(b);
  }
  if (!boxes.length) return { ...NO_CROP };
  // الهامش المشترك: أصغر هامش في كل جهة، مع فسحة صغيرة حول النص
  // ولا يُقص أكثر من ربع الصفحة من أي جهة، احتياطًا لكتاب عيّنته صفحات قليلة المحتوى
  const pad = 0.018, m = (k) => Math.min(0.25, Math.max(0, Math.min(...boxes.map((b) => b[k])) - pad));
  const c = { l: m('l'), r: m('r'), t: m('t'), b: m('b') };
  if (c.l + c.r > 0.6 || c.t + c.b > 0.6) return { ...NO_CROP };
  return Object.fromEntries(Object.entries(c).map(([k, v]) => [k, +v.toFixed(4)]));
}
async function setView(patch) {
  const b = R.book; b.view = { ...(b.view || {}), ...patch }; saveBook(b);
  if (b.view.trim && !b.crop) {
    toast('جارٍ كشف الهوامش…');
    b.crop = await detectCrop(R.pdf, b.pages); saveBook(b);
    const total = b.crop.l + b.crop.r + b.crop.t + b.crop.b;
    toast(total < 0.02 ? 'هوامش هذا الكتاب صغيرة أصلًا.' : 'قُصّت الهوامش البيضاء.');
  }
  await layout(); renderSizePop();
}
/** يغيّر التكبير مع إبقاء النقطة التي تحت الإصبعين (أو وسط الشاشة) في مكانها. */
async function setZoom(z, cx, cy) {
  const E = R.els; if (!E || R.turning) return;
  z = Math.max(1, Math.min(ZOOM_MAX, Math.round(z * 100) / 100));
  if (z === (R.zoom || 1)) return renderSizePop();
  const sr = E.scroller.getBoundingClientRect();
  cx ??= sr.left + sr.width / 2; cy ??= sr.top + sr.height / 2;
  const br = E.bookEl.getBoundingClientRect(), fx = (cx - br.left) / br.width, fy = (cy - br.top) / br.height;
  R.zoom = z;
  await layout();
  const nb = E.bookEl.getBoundingClientRect();
  E.scroller.scrollLeft += nb.left + fx * nb.width - cx;
  E.scroller.scrollTop += nb.top + fy * nb.height - cy;
  renderSizePop();
}
let sizePop = null;
function toggleSizePop() {
  if (sizePop) { sizePop.remove(); sizePop = null; R.els.sizeBtn.setAttribute('aria-pressed', 'false'); return; }
  sizePop = el('div', { class: 'size-pop', role: 'dialog', 'aria-label': 'حجم الصفحة' });
  readerEl.append(sizePop); R.els.sizeBtn.setAttribute('aria-pressed', 'true');
  renderSizePop();
}
function renderSizePop() {
  if (!sizePop || !R.book) return;
  const v = R.book.view || {}, z = R.zoom || 1;
  const seg = (items, cur, fn) => el('div', { class: 'seg' }, ...items.map(([k, l]) => el('button', { 'aria-pressed': String(cur === k), onclick: () => fn(k) }, l)));
  sizePop.replaceChildren(
    el('b', {}, 'حجم الصفحة'),
    seg([['page', 'ملاءمة الصفحة'], ['width', 'ملاءمة العرض']], v.fit || 'page', (k) => setView({ fit: k })),
    el('button', { class: 'toggle-chip sp-trim', 'aria-pressed': String(!!v.trim), onclick: () => setView({ trim: !v.trim }) }, 'قص الهوامش البيضاء'),
    v.trim ? el('button', { class: 'btn ghost sp-redetect', onclick: async () => { R.book.crop = null; await setView({ trim: true }); } }, 'إعادة كشف الهوامش') : null,
    el('div', { class: 'sp-zoom' },
      el('button', { class: 'icon-btn', 'aria-label': 'تصغير', disabled: z <= 1, onclick: () => setZoom(z <= 1.25 ? 1 : z / 1.25) }, '−'),
      el('span', { class: 'num', dir: 'ltr' }, `${Math.round(z * 100)}%`),
      el('button', { class: 'icon-btn', 'aria-label': 'تكبير', disabled: z >= ZOOM_MAX, onclick: () => setZoom(z * 1.25) }, '+'),
      el('button', { class: 'btn ghost', disabled: z === 1, onclick: () => setZoom(1) }, 'إعادة')),
    el('small', { class: 'muted' }, 'يمكنك التكبير والتصغير بإصبعين على الصفحة أيضًا.'));
}
document.addEventListener('pointerdown', (e) => {
  if (sizePop && !sizePop.contains(e.target) && !R.els?.sizeBtn.contains(e.target)) { sizePop.remove(); sizePop = null; R.els?.sizeBtn.setAttribute('aria-pressed', 'false'); }
}, true);
// ---------- Printed page numbers ----------
// رقم الصفحة المطبوع على الورق يختلف عن ترتيبها في الملف (الغلاف والمقدمات). المصادر بالترتيب:
// تعديل القارئ يدويًا، ثم ترقيم الصفحات المحفوظ داخل ملف PDF، ثم رقم يُكتشف من رأس الصفحة أو ذيلها.
const AR_DIGITS = { '٠': 0, '١': 1, '٢': 2, '٣': 3, '٤': 4, '٥': 5, '٦': 6, '٧': 7, '٨': 8, '٩': 9, '۰': 0, '۱': 1, '۲': 2, '۳': 3, '۴': 4, '۵': 5, '۶': 6, '۷': 7, '۸': 8, '۹': 9 };
const toLatinDigits = (s) => String(s).replace(/[٠-٩۰-۹]/g, (d) => AR_DIGITS[d]);
const ROMAN = [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']];
const roman = (n) => ROMAN.reduce((s, [v, r]) => { while (n >= v) { s += r; n -= v; } return s; }, '');
/** الرقم المطبوع لصفحة الملف n، أو null إن لم يُعرف ترقيم مختلف. */
function pageLabel(b, n) {
  const p = b?.pageNum; if (!p || !n) return null;
  if (p.labels) return p.labels[n - 1] || null;
  if (typeof p.offset === 'number') {
    const v = n - p.offset;
    if (v >= 1) return String(v);
    return p.front === 'roman' ? roman(n) : null; // صفحات ما قبل المتن
  }
  return null;
}
/** نص رقم الصفحة للعرض: المطبوع إن عُرف، وإلا رقمها في الملف. */
const pgText = (b, n) => pageLabel(b, n) ?? String(n);
const pgRange = (b, pages) => { const a = pages.map((n) => pgText(b, n)); return a.length > 1 && /^\d+$/.test(a[0]) && /^\d+$/.test(a[1]) ? `${a[0]}–${a[1]}` : a.join('، '); };
/** يقرأ ترقيم الملف، وإلا يكتشف الفرق بين ترتيب الصفحة ورقمها المطبوع من عيّنة من صفحات الكتاب. */
async function detectPageNumbers(book, pdf) {
  if (book.pageNum?.manual || book.pageNum?.v === 2) return false;
  let labels = null;
  try { labels = await pdf.getPageLabels(); } catch {}
  if (labels && labels.some((l, i) => l && l !== String(i + 1))) {
    book.pageNum = { v: 2, src: 'pdf', labels: labels.map((l, i) => l || String(i + 1)) };
    return true;
  }
  const N = pdf.numPages, votes = new Map(); let sampled = 0;
  const picks = [...new Set(Array.from({ length: 14 }, (_, i) => Math.round(N * (0.12 + (0.8 * i) / 13))))].filter((n) => n >= 1 && n <= N);
  for (const n of picks) {
    const page = await pdf.getPage(n).catch(() => null); if (!page) continue;
    const tc = await page.getTextContent().catch(() => null); if (!tc?.items?.length) continue;
    sampled++;
    const H = page.getViewport({ scale: 1 }).height, seen = new Set();
    for (const it of tc.items) {
      const s = toLatinDigits((it.str || '').trim()).replace(/^[-–—\[(]\s*|\s*[-–—\])]$/g, '');
      if (!/^\d{1,4}$/.test(s)) continue;
      const y = it.transform[5];
      if (y > H * 0.13 && y < H * 0.87) continue; // الرقم في رأس الصفحة أو ذيلها فقط
      const off = n - +s;
      if (off < 0 || off > 200 || seen.has(off)) continue;
      seen.add(off); votes.set(off, (votes.get(off) || 0) + 1);
    }
  }
  const [best, count] = [...votes].sort((a, b) => b[1] - a[1])[0] || [0, 0];
  book.pageNum = count >= 3 && count >= sampled * 0.4 && best > 0 ? { v: 2, src: 'auto', offset: best } : { v: 2, src: 'none' };
  return book.pageNum.src === 'auto';
}
let pnumPop = null;
function closePnumPop() { pnumPop?.remove(); pnumPop = null; R.els?.pageNo?.setAttribute('aria-expanded', 'false'); }
function togglePnumPop() {
  if (pnumPop) return closePnumPop();
  const b = R.book, n = R.page, p = b.pageNum || {};
  const inp = el('input', { class: 'input num', type: 'text', inputmode: 'numeric', dir: 'ltr', value: pageLabel(b, n) ?? '', placeholder: String(n), 'aria-label': 'رقم هذه الصفحة في الكتاب المطبوع' });
  const save = () => {
    const v = +toLatinDigits(inp.value.trim());
    if (!Number.isInteger(v) || v < 1) { toast('اكتب رقمًا صحيحًا كما هو مطبوع على الصفحة.'); return; }
    b.pageNum = { v: 2, src: 'manual', manual: true, offset: n - v };
    afterPageNum(); closePnumPop(); toast(`صارت هذه الصفحة رقم ${v}، وعُدّلت أرقام بقية الصفحات تبعًا لها.`);
  };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') closePnumPop(); });
  const src = { pdf: 'الترقيم مأخوذ من ملف PDF نفسه.', auto: 'الترقيم مكتشَف تلقائيًا من أرقام الصفحات المطبوعة.', manual: 'الترقيم مضبوط يدويًا.' }[p.src] || 'لم يُعثر على ترقيم مطبوع؛ تظهر الصفحات بترتيبها في الملف.';
  pnumPop = el('div', { class: 'dock-pop pnum-pop', role: 'dialog', 'aria-label': 'ترقيم الصفحات' },
    el('div', { class: 'dp-head' }, el('b', {}, 'ترقيم الصفحات'), el('button', { class: 'icon-btn', 'aria-label': 'إغلاق', onclick: closePnumPop }, icon('close'))),
    el('small', { class: 'muted' }, `هذه الصفحة رقم ${fmt(n)} من ${fmt(b.pages)} في الملف. ${src}`),
    el('label', { class: 'pn-row' }, el('span', {}, 'رقمها المطبوع في الكتاب'), inp),
    el('div', { class: 'dp-foot' },
      p.src && p.src !== 'none' ? el('button', { class: 'btn ghost', onclick: () => { b.pageNum = { v: 2, src: 'none', manual: true }; afterPageNum(); closePnumPop(); toast('تظهر الصفحات الآن بترتيبها في الملف.'); } }, 'استعمال ترتيب الملف') : el('span'),
      el('button', { class: 'btn primary', onclick: save }, 'حفظ')));
  readerEl.append(pnumPop); R.els.pageNo.setAttribute('aria-expanded', 'true');
  const r = R.els.pageNo.getBoundingClientRect();
  pnumPop.style.top = Math.round(r.bottom + 8) + 'px';
  pnumPop.style.left = Math.round(Math.max(12, Math.min(r.left + r.width / 2 - pnumPop.offsetWidth / 2, innerWidth - pnumPop.offsetWidth - 12))) + 'px';
  inp.focus(); inp.select();
}
document.addEventListener('pointerdown', (e) => { if (pnumPop && !pnumPop.contains(e.target) && !R.els?.pageNo?.contains(e.target)) closePnumPop(); }, true);
function afterPageNum() {
  saveBook(R.book); updateChrome();
  if (R.drawer) renderDrawer();
  if (R.thumbs) buildThumbs();
  if (R.find) renderFindPop();
  changed('marks');
}
// ---------- Page dock: eye comfort and search, beside the page ----------
// شريط صغير ملاصق لحافة الصفحة فيه زرّان: راحة العين، والبحث داخل الكتاب.
const COMFORT_TONES = [['none', 'أصلي'], ['warm', 'دافئ'], ['sepia', 'ورقي'], ['gray', 'رمادي هادئ'], ['night', 'ليلي'], ['dusk', 'ليلي دافئ']];
const comfort = () => ({ tone: 'none', bright: 1, warm: 0, ...(S.settings.comfort || {}) });
function comfortFilter(c) {
  const f = {
    warm: ['sepia(.22)', 'saturate(1.08)'], sepia: ['sepia(.55)', 'brightness(.97)', 'contrast(.94)'], gray: ['grayscale(1)', 'contrast(.88)', 'brightness(.95)'],
    night: ['invert(.9)', 'hue-rotate(180deg)', 'contrast(.92)'], dusk: ['invert(.88)', 'hue-rotate(180deg)', 'sepia(.5)', 'contrast(.9)'],
  }[c.tone] || [];
  if (c.warm > 0) f.push(`sepia(${(c.warm * 0.6).toFixed(2)})`, `saturate(${(1 + c.warm * 0.3).toFixed(2)})`);
  if (c.bright < 1) f.push(`brightness(${c.bright.toFixed(2)})`);
  return f.length ? f.join(' ') : 'none';
}
function applyComfort() {
  const st = R.els?.stage; if (!st) return;
  const c = comfort();
  st.style.setProperty('--page-filter', comfortFilter(c));
  st.dataset.comfort = c.tone;
  R.els.comfortBtn?.setAttribute('aria-pressed', String(c.tone !== 'none' || c.bright < 1 || c.warm > 0));
}
function setComfort(patch) { S.settings.comfort = { ...comfort(), ...patch }; saveSettings(); applyComfort(); renderComfortPop(); }
let comfortPop = null, findPop = null;
function closeComfortPop() { comfortPop?.remove(); comfortPop = null; R.els?.comfortBtn?.classList.remove('open'); }
function toggleComfortPop() {
  if (comfortPop) return closeComfortPop();
  closeFindPop();
  comfortPop = el('div', { class: 'dock-pop comfort-pop', role: 'dialog', 'aria-label': 'راحة العين' });
  readerEl.append(comfortPop); R.els.comfortBtn.classList.add('open');
  renderComfortPop();
}
function renderComfortPop() {
  if (!comfortPop) return;
  const c = comfort();
  const slider = (label, key, min, max, val, fmtV) => {
    const out = el('span', { class: 'num muted' }, fmtV(val));
    const inp = el('input', { type: 'range', min, max, value: Math.round(val * 100), 'aria-label': label,
      oninput: (e) => { const v = +e.target.value / 100; out.textContent = fmtV(v); S.settings.comfort = { ...comfort(), [key]: v }; applyComfort(); },
      onchange: () => saveSettings() });
    return el('label', { class: 'cf-slider' }, el('span', { class: 'cf-l' }, label, out), inp);
  };
  comfortPop.replaceChildren(
    el('div', { class: 'dp-head' }, el('b', {}, 'راحة العين'), el('button', { class: 'icon-btn', 'aria-label': 'إغلاق', onclick: closeComfortPop }, icon('close'))),
    el('div', { class: 'cf-tones', role: 'radiogroup', 'aria-label': 'لون الصفحة' }, ...COMFORT_TONES.map(([k, l]) =>
      el('button', { class: 'cf-tone', role: 'radio', 'aria-checked': String(c.tone === k), onclick: () => setComfort({ tone: k }) },
        el('span', { class: 'cf-sw', style: `filter:${comfortFilter({ tone: k, bright: 1, warm: 0 })}`, 'aria-hidden': 'true' }, el('i'), el('i'), el('i')), l))),
    slider('السطوع', 'bright', 45, 100, c.bright, (v) => `${Math.round(v * 100)}%`),
    slider('تخفيف الضوء الأزرق', 'warm', 0, 100, c.warm, (v) => (v ? `${Math.round(v * 100)}%` : 'متوقف')),
    el('div', { class: 'dp-foot' },
      el('small', { class: 'muted' }, 'يُطبَّق على صفحات كل الكتب، ولا يغيّر الملف.'),
      el('button', { class: 'btn ghost', disabled: c.tone === 'none' && c.bright === 1 && !c.warm, onclick: () => setComfort({ tone: 'none', bright: 1, warm: 0 }) }, 'إعادة الضبط')));
  placePop(comfortPop);
}
/** يضع الشريط ملاصقًا لحافة الصفحة، أو داخل زاويتها حين لا يتسع المكان بجانبها. */
function placeDock() {
  const E = R.els; if (!E?.dock || !R.size) return;
  const s = E.stage.getBoundingClientRect(), b = E.bookEl.getBoundingClientRect(), W = E.dock.offsetWidth || 46;
  let x = b.right + 10;
  if (E.stage.classList.contains('wide') || x + W > s.right - 6) x = Math.min(b.right, s.right) - W - 10;
  const y = Math.max(s.top + 10, b.top);
  E.dock.style.left = Math.round(x - s.left) + 'px'; E.dock.style.top = Math.round(y - s.top) + 'px';
  if (comfortPop) placePop(comfortPop);
  if (findPop) placePop(findPop);
}
function placePop(pop) {
  const d = R.els.dock.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight, m = 12;
  let left = d.left - w - 10, top = d.top;
  if (left < m) {
    if (d.right + 10 + w <= innerWidth - m) left = d.right + 10;
    else { left = Math.max(m, (innerWidth - w) / 2); top = d.bottom + 8; } // الشاشة الضيقة: تحت الشريط فلا تغطيه
  }
  pop.style.left = Math.round(left) + 'px';
  pop.style.top = Math.round(Math.max(m, Math.min(top, innerHeight - h - m))) + 'px';
}
document.addEventListener('pointerdown', (e) => {
  if (comfortPop && !comfortPop.contains(e.target) && !R.els?.comfortBtn?.contains(e.target)) closeComfortPop();
}, true);

// ---------- Search inside the book ----------
// يُطابَق النص بعد توحيد الهمزات والياء والتاء المربوطة وحذف التشكيل والتطويل، وحالة الأحرف اللاتينية ونبراتها.
const FOLD = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ى': 'ي', 'ة': 'ه' };
function foldChar(ch) {
  if (/[ً-ٰٟـ\u0000​-‏﻿]/.test(ch)) return '';
  if (/\s/.test(ch)) return ' ';
  return [...ch.normalize('NFKD').replace(/[̀-ًͯ-ٰٟ]/g, '').toLowerCase()].map((c) => FOLD[c] || c).join('');
}
function foldQuery(q) { return [...q].map(foldChar).join('').replace(/ +/g, ' ').trim(); }
const findCache = new Map();
/** نص الصفحة المطوي، مع موضع كل حرف في النص الأصلي وفي عناصر الصفحة (لرسم مواضع النتائج). */
async function findIndex(n) {
  const key = `${R.book.id}:${n}`;
  if (findCache.has(key)) return findCache.get(key);
  let items = null, vp = null, parts = [];
  const tc = await pageTextContent(n);
  const its = (tc?.items || []).filter((it) => typeof it.str === 'string');
  if (its.reduce((a, it) => a + it.str.trim().length, 0) >= 10) {
    items = its; vp = (await R.pdf.getPage(n)).getViewport({ scale: 1 });
    parts = its.map((it, i) => [it.str, i]);
  } else {
    const rec = await Store.get('ocr', pageKey(n)); // الصفحات المصوّرة: نص التعرّف الضوئي إن وُجد، دون مواضع
    if (rec?.paras?.length) parts = [[rec.paras.join(' '), -1]];
  }
  let orig = '', norm = '';
  const map = []; // لكل حرف مطوي: [موضعه في الأصل، رقم العنصر، موضعه في العنصر]
  for (const [str, i] of parts) {
    for (let k = 0; k < str.length; k++) {
      const f = foldChar(str[k]);
      for (const c of f) { if (c === ' ' && (!norm || norm.endsWith(' '))) continue; norm += c; map.push([orig.length + k, i, k]); }
    }
    orig += str + ' ';
    if (!norm.endsWith(' ')) { norm += ' '; map.push([orig.length - 1, -1, 0]); }
  }
  const idx = { orig, norm, map, items, vp };
  findCache.set(key, idx);
  if (findCache.size > 400) findCache.delete(findCache.keys().next().value);
  return idx;
}
/** مستطيلات النتيجة بنسبة الصفحة الكاملة، محسوبة من موضع الكلمة داخل عنصر النص. */
function hitRects(idx, a, z) {
  if (!idx.items) return [];
  const per = new Map();
  for (let p = a; p < z; p++) { const [, i, k] = idx.map[p]; if (i < 0) continue; const r = per.get(i) || [k, k]; r[0] = Math.min(r[0], k); r[1] = Math.max(r[1], k); per.set(i, r); }
  const { vp } = idx, out = [];
  for (const [i, [k0, k1]] of per) {
    const it = idx.items[i], len = Math.max(1, it.str.length);
    const tx = pdfjsLib.Util.transform(vp.transform, it.transform), fh = Math.hypot(tx[2], tx[3]) || 10;
    const w = it.width * vp.scale || fh * len * 0.5;
    const rtl = it.dir === 'rtl' || isArabic(it.str);
    const f0 = k0 / len, f1 = (k1 + 1) / len;
    const x = rtl ? tx[4] + w * (1 - f1) : tx[4] + w * f0;
    out.push([x / vp.width, (tx[5] - fh * 1.05) / vp.height, (w * (f1 - f0)) / vp.width, (fh * 1.3) / vp.height]);
  }
  return out;
}
function closeFindPop() {
  if (!findPop) return;
  findPop.remove(); findPop = null; R.els?.findBtn?.classList.remove('open');
  if (R.find) R.find.token++;
  R.find = null; R.slots.forEach(renderFindHits);
}
function openFindPop(prefill) {
  if (findPop) { findPop.querySelector('input').focus(); return; }
  closeComfortPop();
  R.find = R.find || { q: '', hits: [], idx: -1, token: 0, done: true, scanned: 0 };
  const inp = el('input', { class: 'input', type: 'search', placeholder: 'ابحث في هذا الكتاب', 'aria-label': 'البحث في الكتاب', dir: 'auto', enterkeyhint: 'search', value: prefill || R.find.q });
  const status = el('div', { class: 'fd-status muted', 'aria-live': 'polite' });
  const prev = el('button', { class: 'icon-btn', 'aria-label': 'النتيجة السابقة', title: 'السابقة', onclick: () => stepHit(-1) }, icon('back'));
  const next = el('button', { class: 'icon-btn fd-next', 'aria-label': 'النتيجة التالية', title: 'التالية', onclick: () => stepHit(1) }, icon('back'));
  const list = el('ol', { class: 'fd-list' });
  findPop = el('div', { class: 'dock-pop find-pop', role: 'dialog', 'aria-label': 'البحث في الكتاب' },
    el('div', { class: 'dp-head' }, el('b', {}, 'البحث في الكتاب'), el('button', { class: 'icon-btn', 'aria-label': 'إغلاق البحث', onclick: closeFindPop }, icon('close'))),
    el('div', { class: 'fd-row' }, inp, el('div', { class: 'fd-nav' }, prev, next)), status, list);
  R.els.find = { inp, status, list, prev, next };
  readerEl.append(findPop); R.els.findBtn.classList.add('open');
  const run = debounce(() => runFind(inp.value), 280);
  inp.addEventListener('input', run);
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); if (foldQuery(inp.value) !== foldQuery(R.find.q)) runFind(inp.value); else stepHit(e.shiftKey ? -1 : 1); }
    if (e.key === 'Escape') { e.stopPropagation(); closeFindPop(); }
  });
  renderFindPop(); placePop(findPop);
  inp.focus(); inp.select();
  if (prefill) runFind(prefill);
}
async function runFind(q) {
  const F = R.find; if (!F) return;
  const token = ++F.token, fq = foldQuery(q);
  Object.assign(F, { q, hits: [], idx: -1, done: !fq, scanned: 0 });
  R.slots.forEach(renderFindHits);
  renderFindPop();
  if (fq.length < 2) { F.done = true; renderFindPop(); return; }
  const book = R.book, total = book.pages;
  // تُعرض النتائج بترتيب الصفحات، ثم يُنتقل إلى أول نتيجة من الصفحة الحالية فما بعدها
  for (let n = 1; n <= total; n++) {
    if (R.find !== F || F.token !== token || R.book !== book) return;
    const idx = await findIndex(n);
    for (let p = idx.norm.indexOf(fq); p >= 0 && F.hits.length < 2000; p = idx.norm.indexOf(fq, p + 1)) {
      const a = idx.map[p][0], z = idx.map[p + fq.length - 1][0] + 1;
      const s0 = Math.max(0, a - 38), s1 = Math.min(idx.orig.length, z + 38);
      F.hits.push({ page: n, rects: hitRects(idx, p, p + fq.length),
        before: (s0 ? '…' : '') + idx.orig.slice(s0, a).replace(/\s+/g, ' '), match: idx.orig.slice(a, z), after: idx.orig.slice(z, s1).replace(/\s+/g, ' ') + (s1 < idx.orig.length - 1 ? '…' : '') });
    }
    F.scanned = n;
    if (n % 8 === 0 || n === total) { renderFindPop(); R.slots.forEach(renderFindHits); await new Promise((r) => setTimeout(r)); }
  }
  F.done = true;
  // أول نتيجة في الصفحة الحالية أو بعدها
  if (F.hits.length && F.idx < 0) { const i = F.hits.findIndex((h) => h.page >= R.page); showHit(i < 0 ? 0 : i, true); }
  renderFindPop();
}
function renderFindPop() {
  const F = R.find, f = R.els?.find; if (!F || !f || !findPop) return;
  const n = F.hits.length, pages = new Set(F.hits.map((h) => h.page)).size;
  f.status.textContent = !foldQuery(F.q) ? 'اكتب كلمة أو عبارة، ثم اضغط إدخال للانتقال بين النتائج.'
    : foldQuery(F.q).length < 2 ? 'اكتب حرفين على الأقل.'
    : !F.done ? `جارٍ البحث… الصفحة ${fmt(F.scanned)} من ${fmt(R.book.pages)}${n ? ` — ${fmt(n)} نتيجة حتى الآن` : ''}`
    : n ? `${F.idx >= 0 ? `${fmt(F.idx + 1)} من ` : ''}${fmt(n)} ${n === 1 ? 'نتيجة' : 'نتيجة'} في ${pages === 1 ? 'صفحة واحدة' : `${fmt(pages)} صفحات`}`
    : 'لا نتائج. جرّب كلمة أقصر، أو شغّل التعرّف الضوئي إن كانت الصفحات مصوّرة.';
  f.prev.disabled = f.next.disabled = !n;
  const shown = F.hits.slice(0, 300);
  // كتابة رقم صفحة تعرض زر الانتقال إليها بالرقم المطبوع
  const q = toLatinDigits(F.q.trim()).toLowerCase(), b = R.book;
  let jump = null;
  if (/^(\d{1,4}|[ivxlcdm]{1,7})$/.test(q)) { for (let k = 1; k <= b.pages && !jump; k++) if (pgText(b, k).toLowerCase() === q) jump = k; if (!jump && /^\d+$/.test(q) && +q >= 1 && +q <= b.pages && !b.pageNum?.offset && !b.pageNum?.labels) jump = +q; }
  f.list.replaceChildren(...[jump ? el('li', {}, el('button', { class: 'fd-hit fd-jump', onclick: () => { goto(jump, 0); } }, el('span', { class: 'fd-pg num' }, icon('back')), el('span', {}, `الانتقال إلى الصفحة ${pgText(b, jump)}`, jump !== +q ? el('small', { class: 'muted' }, ` (${fmt(jump)} في الملف)`) : null))) : null, ...shown.map((h, i) => el('li', {},
    el('button', { class: 'fd-hit', 'aria-current': String(i === F.idx), onclick: () => showHit(i) },
      el('span', { class: 'fd-pg num' }, `ص ${pgText(R.book, h.page)}`),
      el('span', { class: 'fd-snip', dir: 'auto' }, h.before, el('mark', {}, h.match), h.after)))),
    n > shown.length ? el('li', { class: 'muted fd-more' }, `و${fmt(n - shown.length)} نتيجة أخرى. انتقل إليها بالسهمين.`) : null].filter(Boolean));
  f.list.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' });
}
function stepHit(d) { const F = R.find; if (!F?.hits.length) return; showHit((F.idx + d + F.hits.length) % F.hits.length); }
async function showHit(i, quiet) {
  const F = R.find; if (!F?.hits[i]) return;
  F.idx = i; const h = F.hits[i];
  renderFindPop();
  if (!spreadPages(R.page).includes(h.page)) await goto(h.page, 0);
  R.slots.forEach(renderFindHits);
  if (!quiet) R.els.bookEl.querySelector('.find-layer i.cur')?.scrollIntoView({ block: 'center', inline: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
}
function renderFindHits(slot) {
  if (!slot.fl) return;
  slot.fl.replaceChildren();
  const F = R.find; if (!F || !slot.page) return;
  F.hits.forEach((h, i) => {
    if (h.page !== slot.page) return;
    for (const [x, y, w, hh] of h.rects) slot.fl.append(el('i', { class: i === F.idx ? 'cur' : null, style: `left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${hh * 100}%` }));
  });
}
document.addEventListener('keydown', (e) => {
  if (readerEl.hidden || !R.book) return;
  if ((e.metaKey || e.ctrlKey) && (e.key === 'f' || e.key === 'F')) { e.preventDefault(); const sel = String(getSelection() || '').trim(); openFindPop(sel && sel.length < 80 ? sel : ''); }
});
/** التكبير بإصبعين (وعلى الحاسوب: ctrl مع عجلة الفأرة أو لوحة اللمس). */
function setupPinch(E) {
  let pinch = null;
  const dist2 = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const mid = (t) => [(t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2];
  E.scroller.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 2 || R.turning) return;
    const br = E.bookEl.getBoundingClientRect(), [mx, my] = mid(e.touches);
    pinch = { d0: dist2(e.touches), s: 1, mx, my };
    E.bookEl.style.transformOrigin = `${mx - br.left}px ${my - br.top}px`;
    E.stage.dispatchEvent(new CustomEvent('pinchstart'));
  }, { passive: true });
  E.scroller.addEventListener('touchmove', (e) => {
    if (!pinch || e.touches.length !== 2) return;
    e.preventDefault();
    const z = R.zoom || 1;
    pinch.s = Math.max(1 / z, Math.min(ZOOM_MAX / z, dist2(e.touches) / pinch.d0));
    E.bookEl.style.transform = `scale(${pinch.s})`;
  }, { passive: false });
  const end = (e) => {
    if (!pinch || e.touches.length >= 2) return;
    const p = pinch; pinch = null;
    E.bookEl.style.transform = ''; E.bookEl.style.transformOrigin = '';
    if (Math.abs(p.s - 1) > 0.04) setZoom((R.zoom || 1) * p.s, p.mx, p.my);
  };
  E.scroller.addEventListener('touchend', end); E.scroller.addEventListener('touchcancel', end);
  // Safari يكبّر الصفحة كلها بالإصبعين ما لم يُمنع
  E.scroller.addEventListener('gesturestart', (e) => e.preventDefault());
  let wheelZ = null, wheelT;
  E.scroller.addEventListener('wheel', (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    wheelZ = (wheelZ ?? (R.zoom || 1)) * Math.exp(-e.deltaY / 200);
    clearTimeout(wheelT); wheelT = setTimeout(() => { setZoom(wheelZ, e.clientX, e.clientY); wheelZ = null; }, 120);
  }, { passive: false });
}
let seenTimer;
function afterPageChange() {
  if (R.panel) loadPanel();
  if (R.drawer) renderDrawer();
  clearTimeout(seenTimer);
  const pages = spreadPages(R.page);
  seenTimer = setTimeout(() => pages.forEach(markSeen), 1500);
}
/**
 * شبكة أمان للتقليب: إن بقي التقليب «جاريًا» دون أي نشاط (صفحة تعذّر رسمها، أو لمسة ضاع نهايتها،
 * أو خرج القارئ من التطبيق في منتصف القلب) يُلغى ويُعاد عرض الصفحات، بدل أن يتوقف التقليب نهائيًا.
 */
function unstickTurn(force) {
  if (!R.turning || (!force && performance.now() - (R.turnT || 0) < 2500)) return false;
  console.warn('page turn was stuck; resetting');
  document.querySelectorAll('.curl-canvas').forEach((c) => c.remove());
  R.turning = false; R.els?.stage.classList.remove('dragging');
  if (R.book && R.size) showSpread(R.page).catch(() => {});
  return true;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) unstickTurn(); });
async function goto(n, dir = 0) {
  if (R.turning) unstickTurn();
  if (!R.book || R.turning || !R.size) return;
  const start = spreadStart(Math.max(1, Math.min(R.book.pages, n)));
  if (start === R.page && R.slots[0]?.page === start) return;
  hideSelBar();
  const from = R.page;
  dir = dir || Math.sign(start - from);
  const anim = reducedMotion() ? 'none' : (S.settings.turnAnim || 'curl');
  if (anim === 'curl' && Math.abs(start - from) === stepSize()) {
    const t = await beginTurn(dir);
    if (t) { await t.finish(true, 620); afterPageChange(); return; }
  }
  setAnchor(start);
  await showSpread(start);
  if (anim === 'slide' && dir) { const b = R.els.bookEl; b.classList.remove('turn-next', 'turn-prev'); void b.offsetWidth; b.classList.add((dir > 0) !== isLtr() ? 'turn-next' : 'turn-prev'); }
  afterPageChange();
}

// ---------- Page turn (paper curl) ----------
// الورقة تُطوى كالورق الحقيقي: يبدأ الطي من الزاوية، وخط الطي هو المنصِّف العمودي بين الزاوية وموضعها الجديد،
// فيظهر وجه الصفحة الحالية، وعلى ظهر الجزء المطوي الصفحة التالية بكتابتها الحقيقية، وتحته الصفحة المكشوفة.
function clipHalf(poly, side, positive) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const A = poly[i], B = poly[(i + 1) % poly.length];
    const sa = side(A), sb = side(B), inA = positive ? sa > 0 : sa <= 0, inB = positive ? sb > 0 : sb <= 0;
    if (inA) out.push(A);
    if (inA !== inB) { const t = sa / (sa - sb); out.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]); }
  }
  return out.length >= 3 ? out : [];
}
function makeCurl({ w, h, front, back, hinge, x, corner }) {
  const E = R.els;
  const sr = E.stage.getBoundingClientRect(), br = E.bookEl.getBoundingClientRect();
  const ox = br.left - sr.left, oy = br.top - sr.top, dpr = dprCap();
  const cv = el('canvas', { class: 'curl-canvas', style: `width:${sr.width}px;height:${sr.height}px` });
  cv.width = Math.round(sr.width * dpr); cv.height = Math.round(sr.height * dpr);
  const ctx = cv.getContext('2d');
  const X0 = x, X1 = x + w;
  const xs = hinge === 'left' ? X0 : X1; // الكعب
  const cx = hinge === 'left' ? X1 : X0; // الحافة الحرة
  const cy = corner === 'top' ? 0 : h;
  const landX = hinge === 'left' ? X0 - w : X1; // موضع الظهر حين تكتمل الطيّة
  const sheet = [[X0, 0], [X1, 0], [X1, h], [X0, h]];
  const S1 = [xs, cy], S2 = [xs, h - cy], diag = Math.hypot(w, h);
  let P = [cx, cy];
  // الورقة لا تتمدد: الزاوية تبقى على بعد عرض الصفحة من الكعب على حافتها، وعلى بعد القطر من الزاوية المقابلة
  const clampP = ([px, py]) => {
    let dx = px - S1[0], dy = py - S1[1], d = Math.hypot(dx, dy);
    if (d > w) { px = S1[0] + (dx * w) / d; py = S1[1] + (dy * w) / d; }
    dx = px - S2[0]; dy = py - S2[1]; d = Math.hypot(dx, dy);
    if (d > diag) { px = S2[0] + (dx * diag) / d; py = S2[1] + (dy * diag) / d; }
    return [px, py];
  };
  const path = (poly) => { ctx.beginPath(); poly.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath(); };
  const drawImg = (img, X) => { if (img) ctx.drawImage(img, X, 0, w, h); else { ctx.fillStyle = '#FBFAF6'; ctx.fillRect(X, 0, w, h); } };
  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.setTransform(dpr, 0, 0, dpr, dpr * ox, dpr * oy);
    const vx = cx - P[0], vy = cy - P[1], len = Math.hypot(vx, vy);
    if (len < 0.5) { drawImg(front, X0); return; }
    const n = [vx / len, vy / len], M = [(cx + P[0]) / 2, (cy + P[1]) / 2];
    const side = (q) => (q[0] - M[0]) * n[0] + (q[1] - M[1]) * n[1];
    const folded = clipHalf(sheet, side, true), flat = clipHalf(sheet, side, false);
    const flap = folded.map((q) => { const t = 2 * side(q); return [q[0] - t * n[0], q[1] - t * n[1]]; });
    // 1) الجزء الذي لم يُطوَ بعد من الورقة
    if (flat.length) { ctx.save(); path(flat); ctx.clip(); drawImg(front, X0); ctx.restore(); }
    // 2) ظل الطيّة على الصفحة المكشوفة تحتها
    if (folded.length) {
      ctx.save(); path(folded); ctx.clip();
      const L = Math.min(len * 0.55, w * 0.45) + 1, g = ctx.createLinearGradient(M[0], M[1], M[0] + n[0] * L, M[1] + n[1] * L);
      g.addColorStop(0, 'rgba(0,0,0,.34)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(X0 - w, -h, 3 * w, 3 * h); ctx.restore();
    }
    if (!flap.length) return;
    // 3) الجزء المطوي: ظل يسقط تحته، ثم ظهر الورقة بالصفحة التالية معكوسة كما على الورق
    ctx.save(); path(flap);
    ctx.shadowColor = 'rgba(0,0,0,.38)'; ctx.shadowBlur = 20 * dpr; ctx.shadowOffsetX = (n[0] < 0 ? 4 : -4) * dpr;
    ctx.fillStyle = '#FBFAF6'; ctx.fill(); ctx.restore();
    ctx.save(); path(flap); ctx.clip();
    const k = 2 * (M[0] * n[0] + M[1] * n[1]);
    ctx.transform(1 - 2 * n[0] * n[0], -2 * n[0] * n[1], -2 * n[0] * n[1], 1 - 2 * n[1] * n[1], k * n[0], k * n[1]); // انعكاس حول خط الطي
    ctx.transform(-1, 0, 0, 1, 2 * xs, 0); // انعكاس حول الكعب
    drawImg(back, landX);
    ctx.restore();
    // 4) ضوء وظل على انحناءة الورقة قرب خط الطي
    ctx.save(); path(flap); ctx.clip();
    const L2 = len / 2 + 1, g2 = ctx.createLinearGradient(M[0], M[1], M[0] - n[0] * L2, M[1] - n[1] * L2);
    g2.addColorStop(0, 'rgba(0,0,0,.26)'); g2.addColorStop(0.1, 'rgba(0,0,0,.08)');
    g2.addColorStop(0.45, 'rgba(255,255,255,.10)'); g2.addColorStop(1, 'rgba(0,0,0,.14)');
    ctx.fillStyle = g2; ctx.fillRect(X0 - 2 * w, -h, 5 * w, 3 * h); ctx.restore();
  }
  const lift = corner === 'top' ? 1 : -1;
  return {
    el: cv, cx, cy, xs,
    get P() { return P.slice(); },
    point(px, py) { P = clampP([px, py]); draw(); },
    /** التقدّم: نصف المسافة من الحافة الحرة إلى موضعها بعد القلب. */
    progress() { return Math.min(1, Math.abs(P[0] - cx) / (2 * w)); },
    /** مسار القلب الآلي: ترتفع الزاوية أولًا قطريًا، ثم يستقيم خط الطي حتى تنقلب الصفحة كلها. */
    set(p) { this.point(cx + (2 * xs - 2 * cx) * p, cy + lift * Math.sin(Math.PI * p) * h * 0.32); },
    /** سحب الإصبع: تتبع الزاوية الإصبع، مع رفع خفيف يجعل الطي يبدأ من الزاوية. */
    drag(dx, dy) {
      const prog = Math.min(1, Math.abs(dx) / (2 * w));
      this.point(cx + dx, cy + dy + lift * Math.sin(Math.PI * prog) * h * 0.22);
      return this.progress();
    },
  };
}
function animateP(from, to, ms, onFrame) {
  return new Promise((done) => {
    const t0 = performance.now();
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const tick = (now) => {
      const t = Math.min(1, (now - t0) / Math.max(1, ms));
      onFrame(from + (to - from) * ease(t));
      if (t < 1) requestAnimationFrame(tick); else done();
    };
    requestAnimationFrame(tick);
  });
}
/** يجهّز تقليب صفحة واحدة في الاتجاه dir (1 = التالية). يعيد أداة تحكم بالتقدّم، أو null عند طرف الكتاب. */
/** يجهّز تقليب صفحة واحدة في الاتجاه dir (1 = التالية). يعيد أداة تحكم بالتقدّم، أو null عند طرف الكتاب. */
async function beginTurn(dir, opts = {}) {
  if (R.turning || !R.size) return null;
  const from = R.page, to = from + dir * stepSize();
  if (to < 1 || to > R.book.pages) return null;
  R.turning = true; R.turnT = performance.now();
  try { return await prepareTurn(dir, opts, from, to); }
  catch (e) { console.warn('turn failed', e); unstickTurn(true); return null; }
}
async function prepareTurn(dir, opts, from, to) {
  const { vw: w, vh: h, cols } = R.size; // الورقة المقلوبة بحجمها الظاهر
  let leafOpts, underSlot, underPage, finishSlot, finishPage, restorePage, reverse = false;
  if (cols === 2) {
    // إلى الأمام تنقلب الصفحة الثانية فوق الكعب، وإلى الخلف تنقلب الأولى
    const [first, second] = R.slots;
    const nextSecond = to + 1 <= R.book.pages ? to + 1 : null;
    if (dir > 0) {
      leafOpts = { front: slotSnapshot(second), back: await pageSnapshot(to), hinge: spineHinge(second), x: slotX(second) };
      underSlot = second; underPage = nextSecond; restorePage = second.page; finishSlot = first; finishPage = to;
    } else {
      leafOpts = { front: slotSnapshot(first), back: await pageSnapshot(nextSecond), hinge: spineHinge(first), x: slotX(first) };
      underSlot = first; underPage = to; restorePage = first.page; finishSlot = second; finishPage = nextSecond;
    }
  } else {
    // الصفحة الواحدة تدور حول حافتها الداخلية: اليمنى في الكتاب العربي واليسرى في اللاتيني
    const slot = R.slots[0], hinge = isLtr() ? 'left' : 'right';
    if (dir > 0) {
      leafOpts = { front: slotSnapshot(slot), back: await pageSnapshot(to), hinge, x: 0 };
      underSlot = slot; underPage = to; restorePage = slot.page;
    } else {
      leafOpts = { front: await pageSnapshot(to), back: slotSnapshot(slot), hinge, x: 0 };
      reverse = true; finishSlot = slot; finishPage = to;
    }
  }
  // الزاوية التي تُمسك: العليا إن بدأ السحب في النصف العلوي من الصفحة
  const top = opts.clientY != null && opts.clientY - R.els.bookEl.getBoundingClientRect().top < h / 2;
  const curl = makeCurl({ w, h, ...leafOpts, corner: top ? 'top' : 'bottom' });
  let cur = 0, byFinger = false;
  const set = (p) => { R.turnT = performance.now(); cur = p; byFinger = false; curl.set(reverse ? 1 - p : p); };
  set(0);
  R.els.stage.append(curl.el);
  if (underSlot) await fillSlot(underSlot, underPage);
  return {
    set,
    drag: reverse ? null : (dx, dy) => { R.turnT = performance.now(); byFinger = true; return curl.drag(dx, dy); },
    async finish(complete, ms) {
      try { await finishTurn(complete, ms); }
      catch (e) { console.warn('turn finish failed', e); if (R.book && R.size) showSpread(R.page).catch(() => {}); }
      finally { curl.el.remove(); R.turning = false; }
    },
  };
  async function finishTurn(complete, ms) {
      R.turnT = performance.now() + 2000; // الحركة نفسها لا تُعدّ تعطّلًا
      if (byFinger) {
        const P0 = curl.P, T = complete ? [2 * curl.xs - curl.cx, curl.cy] : [curl.cx, curl.cy];
        const dist = Math.hypot(T[0] - P0[0], T[1] - P0[1]) / (2 * w);
        await animateP(0, 1, ms ?? Math.max(160, 520 * dist), (t) => curl.point(P0[0] + (T[0] - P0[0]) * t, P0[1] + (T[1] - P0[1]) * t));
      } else {
        const target = complete ? 1 : 0;
        await animateP(cur, target, ms ?? Math.max(180, 560 * Math.abs(target - cur)), set);
      }
      if (complete) {
        if (finishSlot) await fillSlot(finishSlot, finishPage);
        setAnchor(to);
        prefetch(to);
      } else if (underSlot) {
        await fillSlot(underSlot, restorePage);
      }
  }
}
/** سحب الصفحة بالإصبع: الورقة تتبع الإصبع، وتكتمل أو ترجع حسب المسافة والسرعة. */
function setupDrag(E) {
  let st = null, suppressClick = false, recovering = null;
  const fingers = new Set();
  E.stage.addEventListener('click', (e) => { if (suppressClick) { e.stopPropagation(); e.preventDefault(); suppressClick = false; } }, true);
  const lift = (e) => fingers.delete(e.pointerId);
  E.stage.addEventListener('pointerup', lift, true); E.stage.addEventListener('pointercancel', lift, true);
  E.stage.addEventListener('pointerdown', (e) => {
    // لمسة جديدة (الإصبع الأول) تبدأ العدّ من الصفر: إصبع ضاع رفعه سابقًا لا يجعل كل لمسة «تكبيرًا»
    if (e.isPrimary) {
      fingers.clear();
      // سحبة سابقة لم تصل نهايتها: تُطوى ورقتها وتُنهى قبل بدء اللمسة الجديدة
      if (st && st.id !== e.pointerId) { const old = st; st = null; E.stage.classList.remove('dragging'); recovering = (old.pending || Promise.resolve()).then((t) => t?.finish(false, 1)).catch(() => {}).finally(() => { recovering = null; }); }
    }
    if (e.pointerType === 'touch') fingers.add(e.pointerId);
    if (R.turning && !st) unstickTurn();
    // إصبعان: تكبير، لا تقليب
    if (fingers.size > 1) {
      if (st) { const s = st; st = null; E.stage.classList.remove('dragging'); s.pending?.then((t) => t?.finish(false)); }
      return;
    }
    if ((R.turning && !recovering) || e.button > 0 || e.pointerType === 'pen') return;
    if (R.pen && !(e.pointerType === 'touch' && S.settings.penOnly)) return;
    if (e.target.closest('.pen-bar, .thumbs, .page-dock')) return;
    const sel = getSelection();
    // سحب الفأرة فوق النص، أو سحب مقابض التحديد، يحدّد النص ولا يقلب الصفحة؛
    // وحين تكون الصفحة أعرض من الشاشة يحرّكها الإصبع بدل أن يقلبها
    const noDrag = (e.pointerType === 'mouse' && !!e.target.closest('.textLayer span')) || (sel && !sel.isCollapsed && !!sel.anchorNode && E.bookEl.contains(sel.anchorNode)) || E.stage.classList.contains('wide');
    st = { x: e.clientX, y: e.clientY, id: e.pointerId, dir: 0, p: 0, vx: 0, lastX: e.clientX, lastT: performance.now(), t0: performance.now(), noDrag };
  });
  E.stage.addEventListener('pointermove', async (e) => {
    if (!st || e.pointerId !== st.id) return;
    const dx = e.clientX - st.x, dy = e.clientY - st.y;
    const now = performance.now();
    st.vx = (e.clientX - st.lastX) / Math.max(1, now - st.lastT); st.lastX = e.clientX; st.lastT = now;
    if (st.noDrag) return;
    if (!st.dir) {
      if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy)) { if (Math.abs(dy) > 24) st = null; return; }
      st.sx = dx > 0 ? 1 : -1; // اتجاه حركة الإصبع على الشاشة
      st.dir = isLtr() ? -st.sx : st.sx; suppressClick = true;
      // سحب الصفحة يقلبها ولا يحدّد نصها
      getSelection().removeAllRanges(); E.stage.classList.add('dragging');
      try { E.stage.setPointerCapture(e.pointerId); } catch {}
      if (!reducedMotion() && (S.settings.turnAnim || 'curl') === 'curl') { const d = st.dir, y = st.y; st.pending = (recovering || Promise.resolve()).then(() => beginTurn(d, { clientY: y })); }
    }
    if (st.pending && !st.turn) { st.turn = await st.pending; if (!st) return; }
    if (st?.turn) {
      if (st.turn.drag) st.p = st.turn.drag(dx, dy);
      else { st.p = Math.max(0, Math.min(1, (dx * st.sx) / (R.size.vw * R.size.cols))); st.turn.set(st.p); }
    }
  });
  const end = async (e) => {
    if (!st || e.pointerId !== st.id) return;
    const s = st; st = null;
    E.stage.classList.remove('dragging');
    if (s.dir) getSelection().removeAllRanges();
    if (s.pending && !s.turn) s.turn = await s.pending;
    if (s.turn) {
      const complete = s.p > 0.3 || (s.p > 0.1 && s.vx * s.sx > 0.45);
      await s.turn.finish(complete);
      if (complete) afterPageChange();
      return;
    }
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (s.dir && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) {
      // تقليب سابق ما زال يُغلق (طيّ ورقة معلّقة مثلًا): تنتظر السحبة لحظة بدل أن تضيع
      for (let i = 0; i < 40 && R.turning; i++) await new Promise((r) => setTimeout(r, 30));
      goto(R.page + s.dir * stepSize(), s.dir);
    }
    else if (!s.dir && e.type === 'pointerup' && Math.hypot(dx, dy) < 10 && performance.now() - s.t0 < 450) handleTap(e);
  };
  E.stage.addEventListener('pointerup', end);
  E.stage.addEventListener('pointercancel', end);
  // إن ضاع التقاط الإصبع (إيماءة من النظام مثلًا) تُنهى السحبة بدل أن تبقى معلّقة
  E.stage.addEventListener('lostpointercapture', (e) => { if (st && e.target === E.stage && e.pointerId === st.id) end(e); });
  addEventListener('pointerup', (e) => fingers.delete(e.pointerId), true);
  addEventListener('pointercancel', (e) => fingers.delete(e.pointerId), true);
}

function handleTap(e) {
  const sel = getSelection();
  if (sel && !sel.isCollapsed && sel.rangeCount) {
    // نقرة داخل التحديد الحالي تتركه كما هو، ونقرة خارجه تلغيه ثم تُعامل كنقرة عادية
    const inside = [...sel.getRangeAt(0).getClientRects()].some((r) => e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom);
    if (inside) return;
    sel.removeAllRanges();
  }
  for (const slot of R.slots) {
    if (!slot.page) continue;
    const box = slot.node.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width, y = (e.clientY - box.top) / box.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) continue;
    const m = pdfMarks(slot.page).find((k) => k.rects.some(([rx, ry, rw, rh]) => x >= rx && x <= rx + rw && y >= ry - 0.005 && y <= ry + rh + 0.005));
    if (m) { setTimeout(() => showSelBar(slot.hl.querySelector(`[data-id="${m.id}"]`).getBoundingClientRect(), m), 0); return; }
  }
  if (R.pen) return;
  const sr = R.els.stage.getBoundingClientRect(), fx = (e.clientX - sr.left) / sr.width;
  const leftDir = isLtr() ? -1 : 1; // النقر على الطرف الأيسر: التالية في العربي، والسابقة في اللاتيني
  if (fx < 0.18) goto(R.page + leftDir * stepSize(), leftDir);
  else if (fx > 0.82) goto(R.page - leftDir * stepSize(), -leftDir);
}
function applyDirChrome() {
  const E = R.els, ltr = isLtr();
  E.dirBtn.querySelector('.dir-label').textContent = ltr ? 'A→' : '←ع';
  E.dirBtn.title = ltr ? 'اتجاه التصفح: من اليسار إلى اليمين (كتاب لاتيني)' : 'اتجاه التصفح: من اليمين إلى اليسار (كتاب عربي)';
  E.dirBtn.setAttribute('aria-pressed', String(ltr));
  E.range.style.direction = ltr ? 'ltr' : 'rtl';
  E.thumbs.dir = ltr ? 'ltr' : 'rtl';
  E.stage.classList.toggle('ltr', ltr);
}
function toggleDir() {
  if (R.turning) return;
  R.book.dir = isLtr() ? 'rtl' : 'ltr';
  Store.put('books', R.book.id, R.book);
  toast(isLtr() ? 'التصفح من اليسار إلى اليمين (كتاب لاتيني).' : 'التصفح من اليمين إلى اليسار (كتاب عربي).');
  layout().then(afterPageChange);
  if (R.thumbs) buildThumbs();
}
function toggleMode() {
  S.settings.pageMode = R.mode === 'double' ? 'single' : 'double';
  saveSettings();
  toast(S.settings.pageMode === 'double' ? 'عرض صفحتين متقابلتين.' : 'عرض صفحة واحدة.');
  layout().then(afterPageChange);
}
function setPen(on) {
  R.pen = on; const E = R.els;
  E.penBtn.setAttribute('aria-pressed', String(on));
  E.penBar.hidden = !on; E.tapNext.hidden = on; E.tapPrev.hidden = on;
  E.stage.classList.toggle('pen-on', on);
  E.stage.classList.toggle('pen-only', !!S.settings.penOnly);
  R.slots.forEach((s) => s.ink.setEnabled(on));
  layout();
  if (on) setThumbs(false);
}
function setThumbs(on) {
  R.thumbs = on; const E = R.els;
  E.thBtn.setAttribute('aria-pressed', String(on)); E.thumbs.hidden = !on;
  if (on) buildThumbs();
}
function setPanel(on, silent) {
  R.panel = on; const E = R.els;
  E.txtBtn.setAttribute('aria-pressed', String(on));
  E.body.classList.toggle('with-panel', on); E.panel.hidden = !on;
  if (!on) hideSelBar();
  if (on && !silent) loadPanel();
}
function toggleBookmark() {
  const b = R.book; const i = b.bookmarks.indexOf(R.page);
  if (i >= 0) b.bookmarks.splice(i, 1); else b.bookmarks.push(R.page);
  saveBook(b); updateChrome(); if (R.drawer) renderDrawer();
  toast(i >= 0 ? 'أُزيلت العلامة.' : `وُضعت علامة على الصفحة ${pgText(R.book, R.page)}.`);
}
/** عدّاد الصفحات: الرقم المطبوع بخط واضح، وموضع الصفحة في الملف بخط خافت. */
function showPageNo(pages) {
  const E = R.els, b = R.book; if (!E) return;
  const label = pages.map((n) => pageLabel(b, n));
  if (label.some((l) => l != null)) E.pageNo.replaceChildren(el('b', {}, `ص ${pgRange(b, pages)}`), el('small', { dir: 'ltr' }, `${pages.join('–')} / ${b.pages}`));
  else E.pageNo.replaceChildren(`${pages.join('–')} / ${b.pages}`);
}
function updateChrome() {
  const E = R.els, b = R.book; if (!E) return;
  const pages = spreadPages(R.page);
  showPageNo(pages);
  E.range.value = R.page;
  E.pct.textContent = `قُرئ ${Math.round((b.seen.length / b.pages) * 100)}%`;
  E.bmBtn.setAttribute('aria-pressed', String(b.bookmarks.includes(R.page)));
  R.slots.forEach((s) => { s.flag.hidden = !(s.page && b.bookmarks.includes(s.page)); });
  E.thumbs.querySelectorAll('button').forEach((t) => t.setAttribute('aria-current', String(pages.includes(+t.dataset.page))));
}
function markSeen(n) {
  if (!R.book || !spreadPages(R.page).includes(n)) return;
  const b = R.book, d = todayRec(), key = `${b.id}:${n}`;
  if (!b.seen.includes(n)) { b.seen.push(n); saveBook(b); }
  if (!d.pages.includes(key)) { d.pages.push(key); saveDaily(d); }
  updateChrome(); changed('pages');
  if (!b.finishedAt && b.pages > 1 && b.seen.length >= b.pages) { b.finishedAt = Date.now(); saveBook(b); showFinished(b); }
}
// ---------- Finishing a book ----------
// لحظة ختم الكتاب: تُعرض مرة واحدة حين تُقرأ كل صفحاته، بما بذله القارئ فيه، دون أن توقف القراءة.
const minutesText = (sec) => { const m = Math.max(1, Math.round((sec || 0) / 60)); return m < 60 ? `${fmt(m)} دقيقة` : `${fmt(Math.floor(m / 60))} س ${m % 60 ? fmt(m % 60) + ' د' : ''}`.trim(); };
function showFinished(b) {
  document.querySelector('.finish-card')?.remove();
  const gs = groupMarks().filter((g) => g.bookId === b.id);
  const notes = gs.filter((g) => g.note || g.trans).length;
  const days = Math.max(1, Math.round((b.finishedAt - (b.added || b.finishedAt)) / 864e5));
  const fact = (v, l) => el('div', { class: 'fc-fact' }, el('b', { class: 'num' }, v), el('span', {}, l));
  const close = () => { card.classList.add('leaving'); setTimeout(() => card.remove(), 260); };
  const card = el('div', { class: 'finish-card', role: 'status', 'aria-live': 'polite' },
    el('i', { class: 'fc-ribbon', 'aria-hidden': 'true' }),
    el('div', { class: 'fc-body' },
      el('b', { class: 'fc-title' }, 'ختمتَ الكتاب'),
      el('span', { class: 'fc-book', dir: 'auto' }, b.title),
      el('div', { class: 'fc-facts' }, fact(minutesText(b.secs), 'من القراءة'), fact(fmt(gs.length), gs.length === 1 ? 'تظليل' : 'تظليلات'), fact(fmt(notes), 'ملاحظات وترجمات'), fact(fmt(days), days === 1 ? 'يوم' : 'أيام'))),
    el('div', { class: 'fc-actions' },
      gs.length ? el('button', { class: 'btn', onclick: () => { close(); openMetaSheet(b); } }, 'إرسال ملاحظاته إلى Zotero') : null,
      el('button', { class: 'icon-btn', 'aria-label': 'إغلاق', onclick: close }, icon('close'))));
  document.body.append(card);
  setTimeout(() => { if (card.isConnected && !card.matches(':hover, :focus-within')) close(); }, 12000);
}
const thumbCache = new Map();
async function thumbURL(n, withInk) {
  const k = `${R.book.id}:${n}`;
  if (!thumbCache.has(k)) { const c = await renderToCanvas(R.pdf, n, 110); thumbCache.set(k, c); }
  const base = thumbCache.get(k);
  if (!withInk) return base.toDataURL('image/jpeg', 0.7);
  const c = document.createElement('canvas'); c.width = base.width; c.height = base.height;
  const ctx = c.getContext('2d'); ctx.drawImage(base, 0, 0);
  drawStrokes(ctx, (await Store.get('ink', pageKey(n))) || [], base.width, base.height);
  return c.toDataURL('image/jpeg', 0.75);
}
function buildThumbs() {
  const E = R.els, b = R.book;
  E.thumbs.replaceChildren();
  const io = new IntersectionObserver((ents) => ents.forEach(async (en) => {
    if (!en.isIntersecting) return; io.unobserve(en.target);
    en.target.querySelector('img').src = await thumbURL(+en.target.dataset.page, R.inkIndex.has(+en.target.dataset.page));
  }), { root: E.thumbs });
  const pages = spreadPages(R.page);
  for (let n = 1; n <= b.pages; n++) {
    const t = el('button', { 'data-page': n, 'aria-label': `الصفحة ${pgText(R.book, n)}`, 'aria-current': String(pages.includes(n)), onclick: () => goto(n) },
      el('img', { alt: '', src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', style: 'width:92px;height:130px' }),
      el('span', {}, b.bookmarks.includes(n) ? `◆ ${n}` : n));
    E.thumbs.append(t); io.observe(t);
  }
  E.thumbs.querySelector('[aria-current="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
}
document.addEventListener('keydown', (e) => {
  if (readerEl.hidden || /input|textarea/i.test(e.target.tagName)) return;
  const leftDir = isLtr() ? -1 : 1;
  if (e.key === 'ArrowLeft') goto(R.page + leftDir * stepSize(), leftDir);
  else if (e.key === 'ArrowRight') goto(R.page - leftDir * stepSize(), -leftDir);
  else if (e.key === 'Escape') { if (comfortPop) closeComfortPop(); else if (findPop) closeFindPop(); else if ($('.sel-bar') || $('.pop')) { hideSelBar(); getSelection().removeAllRanges(); } else if (R.drawer) setDrawer(false); else closeReader(); }
  else if ((e.metaKey || e.ctrlKey) && e.key === 'z' && R.pen) { e.preventDefault(); const k = R.activeInk || R.slots[0]?.ink; e.shiftKey ? k?.redo() : k?.undo(); }
});

// ---------- Annotations drawer ----------
// إطار جانبي على اليسار يجمع علامات الكتاب وتظليلاته وملاحظاته وصفحات القلم، مع تصفية حسب النوع واللون.
const DRAWER_TYPES = [['all', 'الكل'], ['bookmark', 'العلامات'], ['highlight', 'التظليل'], ['underline', 'التسطير'], ['note', 'الملاحظات'], ['ink', 'كتابة القلم']];
const COLOR_NAMES = { yellow: 'أصفر', green: 'أخضر', pink: 'وردي', blue: 'أزرق', red: 'أحمر', black: 'أسود' };
// ألوان التصفية تشمل ألوان التظليل وألوان أقلام الكتابة معًا
const FILTER_COLORS = { yellow: '#F2C230', green: '#6CC35E', pink: '#EC6E9F', blue: '#5AA2EC', red: '#B3362F', black: '#1C2220' };
const COLOR_REFS = [['yellow', '#F2C230'], ['green', '#6CC35E'], ['green', '#1E6A64'], ['pink', '#EC6E9F'], ['pink', '#F07AA5'], ['blue', '#5AA2EC'], ['blue', '#2C6FB8'], ['red', '#B3362F'], ['black', '#1C2220']];
function colorCat(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return 'black';
  const n = parseInt(m[1], 16), rgb = [n >> 16, (n >> 8) & 255, n & 255];
  let best = 'black', bd = Infinity;
  for (const [k, h] of COLOR_REFS) {
    const v = parseInt(h.slice(1), 16), d = (rgb[0] - (v >> 16)) ** 2 + (rgb[1] - ((v >> 8) & 255)) ** 2 + (rgb[2] - (v & 255)) ** 2;
    if (d < bd) { bd = d; best = k; }
  }
  return best;
}
const itemColors = (it) => (it.g ? [it.g.color] : it.type === 'ink' ? it.colors : ['red']);
// أوضاع الإطار: ثابت بجانب الكتاب، أو فوق الصفحة، أو يختفي تلقائيًا عند العودة إلى القراءة، أو نافذة عائمة مستقلة
const DRAWER_MODES = [['pinned', 'ثابتة', 'pin', 'تبقى مفتوحة بجانب الكتاب، وتصغر الصفحات لتتسع لها'], ['overlay', 'فوق الصفحة', 'list', 'تُفتح فوق الصفحة وتبقى حتى تغلقها'],
  ['auto', 'إخفاء تلقائي', 'autohide', 'تختفي حين تعود إلى الصفحة، وتظهر من اللسان على حافة الشاشة'], ['float', 'مستقلة', 'float', 'نافذة عائمة تسحبها وتغيّر حجمها، وتبقى مفتوحة أثناء القراءة']];
const drawerMode = () => S.settings.drawerMode || 'overlay';
function setDrawer(on) {
  const E = R.els, mode = drawerMode();
  R.drawer = on; R.picking = null;
  E.drawerBtn.setAttribute('aria-pressed', String(on));
  E.drawer.hidden = !on;
  E.drawer.classList.toggle('is-float', mode === 'float');
  E.body.classList.toggle('drawer-pinned', on && mode === 'pinned');
  E.drHandle.hidden = on || mode !== 'auto';
  if (mode === 'float') placeFloat(); else E.drawer.style.cssText = '';
  if (mode === 'pinned' || mode === 'float') { S.settings.drawerOpen = on; saveSettings(); }
  if (on) renderDrawer();
}
function setDrawerMode(mode) {
  if (mode !== 'float') S.settings.drawerDock = mode;
  S.settings.drawerMode = mode; saveSettings();
  setDrawer(true);
}
function placeFloat() {
  const d = R.els.drawer, f = S.settings.drawerRect || { x: innerWidth - 400, y: 90, w: 360, h: Math.min(620, innerHeight - 140) };
  const w = Math.max(280, Math.min(innerWidth - 16, f.w)), h = Math.max(260, Math.min(innerHeight - 16, f.h));
  const x = Math.max(8, Math.min(innerWidth - w - 8, f.x)), y = Math.max(8, Math.min(innerHeight - h - 8, f.y));
  d.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
}
function saveFloatRect() {
  const r = R.els.drawer.getBoundingClientRect();
  if (r.width) { S.settings.drawerRect = { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; saveSettings(); }
}
/** سحب النافذة العائمة من رأسها. */
function floatDrag(head) {
  head.addEventListener('pointerdown', (e) => {
    if (drawerMode() !== 'float' || e.target.closest('button, input, select') || e.button > 0) return;
    e.preventDefault();
    const d = R.els.drawer, r = d.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY;
    try { head.setPointerCapture(e.pointerId); } catch {}
    const mv = (ev) => {
      const x = Math.max(8, Math.min(innerWidth - r.width - 8, r.left + ev.clientX - x0)), y = Math.max(8, Math.min(innerHeight - r.height - 8, r.top + ev.clientY - y0));
      d.style.left = x + 'px'; d.style.top = y + 'px';
    };
    const up = () => { head.removeEventListener('pointermove', mv); head.removeEventListener('pointerup', up); head.removeEventListener('pointercancel', up); saveFloatRect(); };
    head.addEventListener('pointermove', mv); head.addEventListener('pointerup', up); head.addEventListener('pointercancel', up);
  });
}
function drawerItems() {
  const b = R.book, items = [];
  for (const n of b.bookmarks) items.push({ type: 'bookmark', page: n });
  for (const g of groupMarks().filter((x) => x.bookId === b.id)) items.push({ type: g.style === 'underline' ? 'underline' : 'highlight', page: g.page, g });
  for (const [n, info] of R.inkIndex) items.push({ type: 'ink', page: n, count: info.count, colors: info.colors });
  const order = { bookmark: 0, ink: 1, highlight: 2, underline: 2 };
  return items.sort((a, z) => a.page - z.page || order[a.type] - order[z.type] || (a.g?.created || 0) - (z.g?.created || 0));
}
function matchesFilter(it) {
  const { type, colors } = R.filt;
  if (colors.size && !itemColors(it).some((c) => colors.has(c))) return false;
  if (type === 'all') return true;
  if (type === 'note') return !!(it.g?.note || it.g?.trans);
  return it.type === type;
}
function renderDrawer() {
  const E = R.els, all = drawerItems();
  const count = (t) => all.filter((it) => (t === 'all' ? true : t === 'note' ? !!(it.g?.note || it.g?.trans) : it.type === t)).length;
  const list = all.filter(matchesFilter);
  const spread = spreadPages(R.page);
  const chips = el('div', { class: 'dr-chips', role: 'group', 'aria-label': 'تصفية حسب النوع' },
    ...DRAWER_TYPES.map(([k, l]) => el('button', { class: 'dr-chip', 'aria-pressed': String(R.filt.type === k), onclick: () => { R.filt.type = k; renderDrawer(); } }, l, el('span', { class: 'n num' }, fmt(count(k))))));
  const dots = el('div', { class: 'dr-colors', role: 'group', 'aria-label': 'تصفية حسب اللون' },
    el('span', { class: 'muted' }, 'اللون:'),
    ...Object.entries(FILTER_COLORS).map(([k, c]) => el('button', { class: 'dot', style: `background:${c}`, 'aria-pressed': String(R.filt.colors.has(k)), 'aria-label': COLOR_NAMES[k],
      title: `${COLOR_NAMES[k]} (${all.filter((it) => itemColors(it).includes(k)).length})`,
      onclick: () => { R.filt.colors.has(k) ? R.filt.colors.delete(k) : R.filt.colors.add(k); renderDrawer(); } })),
    R.filt.colors.size || R.filt.type !== 'all' ? el('button', { class: 'btn ghost', style: 'min-height:32px;padding:2px 10px;font-size:13px', onclick: () => { R.filt = { type: 'all', colors: new Set() }; renderDrawer(); } }, 'إلغاء التصفية') : null);
  const ul = el('div', { class: 'dr-list' });
  if (!list.length) ul.append(el('p', { class: 'muted', style: 'padding:16px;line-height:1.8' }, all.length ? 'لا عناصر تطابق هذه التصفية.' : 'لا شيء هنا بعد. ضع علامة على صفحة، أو ظلّل نصًا، أو اكتب بالقلم، وسيظهر هنا.'));
  const picking = R.picking;
  if (picking) for (const k of [...picking]) if (!list.some((it) => itemKey(it) === k)) picking.delete(k);
  for (const it of list) ul.append(drawerItem(it, spread.includes(it.page)));
  const pickBtn = list.length || picking ? el('button', { class: 'btn ghost dr-pick', 'aria-pressed': String(!!picking), onclick: () => { R.picking = picking ? null : new Set(); renderDrawer(); } }, picking ? 'تم' : 'تحديد') : null;
  const mode = drawerMode();
  const modes = el('div', { class: 'dr-modes', role: 'radiogroup', 'aria-label': 'طريقة عرض الإطار' },
    ...DRAWER_MODES.map(([k, l, ic, tip]) => el('button', { role: 'radio', 'aria-checked': String(mode === k), title: tip, onclick: () => setDrawerMode(k) }, icon(ic), el('span', {}, l))));
  const head = el('div', { class: 'dr-head' }, el('h2', {}, 'علامات وملاحظات الكتاب'), pickBtn,
    mode === 'float' ? el('button', { class: 'icon-btn', 'aria-label': 'إرجاع الإطار إلى التطبيق', title: 'إرجاع إلى جانب الكتاب', onclick: () => setDrawerMode(S.settings.drawerDock || 'pinned') }, icon('pin')) : null,
    el('button', { class: 'icon-btn', 'aria-label': 'إخفاء', title: 'إخفاء', onclick: () => setDrawer(false) }, icon('close')));
  floatDrag(head);
  E.drawer.replaceChildren(el('div', { class: 'dr-top' }, head, modes), chips, dots, ul, drawerActions(list));
}
// ---------- Deleting from the drawer ----------
// يُحذف عنصر واحد، أو المحدد، أو كل ما تعرضه التصفية الحالية (بالنوع و/أو اللون)، مع إمكانية التراجع.
const itemKey = (it) => `${it.type}:${it.page}:${it.g?.group || ''}`;
const notesOnly = () => R.filt.type === 'note'; // في تصفية «الملاحظات» يُمحى نص الملاحظة ويبقى التظليل
function filterLabel(n) {
  const cs = [...R.filt.colors].map((c) => COLOR_NAMES[c]).join(' و');
  const t = DRAWER_TYPES.find(([k]) => k === R.filt.type)[1];
  if (R.filt.type === 'all' && !cs) return `حذف الكل (${fmt(n)})`;
  return `حذف ${R.filt.type === 'all' ? 'كل ما' : t}${cs ? ` بلون ${cs}` : ''} (${fmt(n)})`;
}
function drawerActions(list) {
  const picking = R.picking;
  if (!list.length) return el('div', { class: 'dr-actions', hidden: true });
  const targets = picking ? list.filter((it) => picking.has(itemKey(it))) : list;
  let armed = false, timer = 0;
  const label = picking ? `حذف المحدد (${fmt(targets.length)})` : filterLabel(targets.length);
  const del = el('button', { class: 'btn danger dr-delall', disabled: !targets.length, onclick: () => {
    if (!armed) {
      armed = true; del.textContent = `اضغط مجددًا لتأكيد حذف ${fmt(targets.length)}`; del.classList.add('armed');
      timer = setTimeout(() => { armed = false; del.textContent = label; del.classList.remove('armed'); }, 3500);
      return;
    }
    clearTimeout(timer); R.picking = null; deleteItems(targets);
  } }, icon('trash'), label);
  return el('div', { class: 'dr-actions' },
    picking ? el('button', { class: 'btn ghost', onclick: () => {
      if (targets.length === list.length) picking.clear(); else list.forEach((it) => picking.add(itemKey(it)));
      renderDrawer();
    } }, targets.length === list.length ? 'إلغاء تحديد الكل' : 'تحديد الكل') : null,
    del);
}
async function inkStrokes(page) {
  const slot = R.slots.find((s) => s.page === page);
  return slot ? slot.ink.strokes.slice() : ((await Store.get('ink', pageKey(page))) || []);
}
function setInkStrokes(page, strokes) {
  const k = pageKey(page);
  if (strokes.length) R.inkIndex.set(page, inkInfo(strokes)); else R.inkIndex.delete(page);
  saveLater('ink:' + k, () => Store.put('ink', k, strokes.slice()), 0);
  const slot = R.slots.find((s) => s.page === page);
  if (slot) slot.ink.load(strokes.slice());
}
async function deleteItems(items) {
  const b = R.book, onlyNotes = notesOnly(), colors = new Set(R.filt.colors);
  const undo = { bookmarks: b.bookmarks.slice(), marks: [], notes: [], ink: new Map() };
  const groups = new Set(items.filter((it) => it.g).map((it) => it.g.group));
  const pages = new Set(items.filter((it) => it.type === 'bookmark').map((it) => it.page));
  let n = 0;
  if (pages.size) { b.bookmarks = b.bookmarks.filter((p) => !pages.has(p)); saveBook(b); n += pages.size; }
  if (groups.size) {
    const hit = S.marks.filter((m) => groups.has(m.group));
    if (onlyNotes) {
      for (const m of hit) { undo.notes.push([m, m.note, m.trans]); m.note = ''; delete m.trans; Store.put('marks', m.id, m); }
    } else {
      undo.marks = hit;
      S.marks = S.marks.filter((m) => !groups.has(m.group));
      hit.forEach((m) => Store.del('marks', m.id));
    }
    hit.forEach((m) => refreshPara(m.page, m.para));
    n += groups.size;
  }
  for (const it of items.filter((x) => x.type === 'ink')) {
    const prev = await inkStrokes(it.page);
    undo.ink.set(it.page, prev);
    // مع تصفية اللون تُحذف خطوط ذلك اللون وحدها، وتبقى بقية الكتابة على الصفحة
    setInkStrokes(it.page, colors.size ? prev.filter((k) => k.t === 'eraser' || !colors.has(colorCat(k.c))) : []);
    n++;
  }
  afterDelete();
  toast(`حُذف ${n === 1 ? 'عنصر واحد' : n === 2 ? 'عنصران' : `${fmt(n)} عناصر`}.`, { label: 'تراجع', fn: () => {
    b.bookmarks = undo.bookmarks; saveBook(b);
    for (const m of undo.marks) { S.marks.push(m); Store.put('marks', m.id, m); refreshPara(m.page, m.para); }
    for (const [m, note, trans] of undo.notes) { m.note = note; if (trans) m.trans = trans; Store.put('marks', m.id, m); refreshPara(m.page, m.para); }
    for (const [p, strokes] of undo.ink) setInkStrokes(p, strokes);
    afterDelete();
  } });
}
function afterDelete() {
  refreshPageMarks(); updateChrome();
  if (R.thumbs) buildThumbs();
  if (R.drawer) renderDrawer();
  changed('marks'); changed('ink');
}
function drawerItem(it, current) {
  const meta = (t) => el('small', { class: 'dr-meta' }, `الصفحة ${pgText(R.book, it.page)} · ${t}`);
  let body, thumb = null;
  if (it.type === 'bookmark') {
    body = el('div', { class: 'dr-body' }, el('b', {}, 'علامة مرجعية'), meta('اضغط للانتقال'));
    thumb = el('img', { class: 'dr-thumb', alt: '' });
  } else if (it.type === 'ink') {
    body = el('div', { class: 'dr-body' }, el('b', {}, 'كتابة بالقلم'), meta(`${fmt(it.count)} ${it.count === 1 ? 'خط' : 'خطوط'}`),
      el('span', { class: 'dr-inks' }, ...it.colors.map((c) => el('i', { style: `background:${FILTER_COLORS[c]}`, title: COLOR_NAMES[c] }))));
    thumb = el('img', { class: 'dr-thumb', alt: '' });
  } else {
    const g = it.g;
    body = el('div', { class: 'dr-body' },
      el('q', { dir: isArabic(g.text) ? 'rtl' : 'ltr' }, g.text),
      g.note ? el('span', { class: 'dr-note' }, '✎ ' + g.note) : null,
      g.trans ? el('span', { class: 'dr-trans', dir: g.trans.to === 'ar' ? 'rtl' : 'ltr', lang: g.trans.to }, g.trans.text) : null,
      meta(`${it.type === 'underline' ? 'تسطير' : 'تظليل'} ${COLOR_NAMES[g.color] || ''}${g.rects ? ' · على الصفحة' : ''}`));
  }
  const picking = R.picking, key = itemKey(it);
  const row = el('div', { class: 'dr-item', 'data-type': it.type, 'data-color': it.g?.color || '', 'data-place': it.g?.rects ? 'page' : '', 'aria-current': String(current) },
    picking ? el('span', { class: 'dr-check', 'aria-hidden': 'true' }) : null,
    el('button', { class: 'dr-open', 'aria-pressed': picking ? String(picking.has(key)) : null,
      onclick: () => { if (!picking) return jumpTo(it); picking.has(key) ? picking.delete(key) : picking.add(key); renderDrawer(); } }, thumb, body));
  if (picking) row.classList.toggle('picked', picking.has(key));
  else {
    const what = notesOnly() ? 'حذف الملاحظة' : it.type === 'bookmark' ? 'إزالة العلامة' : it.type === 'ink' ? (R.filt.colors.size ? 'حذف خطوط هذا اللون' : 'حذف كتابة القلم') : 'حذف التظليل';
    row.append(el('button', { class: 'icon-btn dr-del', 'aria-label': what, title: what, onclick: () => deleteItems([it]) }, icon('trash')));
    if (it.g) row.append(copyBtn(it.g, 'dr-copy'));
  }
  if (thumb) thumbURL(it.page, it.type === 'ink').then((u) => { thumb.src = u; }).catch(() => {});
  return row;
}
async function jumpTo(it) {
  await goto(it.page);
  if (!it.g) return;
  if (['overlay', 'auto'].includes(drawerMode())) setDrawer(false); // الإطار يغطي جزءًا من الكتاب، فيُغلق ليظهر التظليل
  if (it.g.rects) {
    await new Promise((r) => setTimeout(r, 60));
    R.slots.forEach((sl) => sl.hl.querySelectorAll(`[data-id="${it.g.id}"]`).forEach((x) => { x.classList.remove('flash'); void x.offsetWidth; x.classList.add('flash'); }));
    return;
  }
  if (!R.panel) setPanel(true, true);
  await loadPanel();
  const mk = $(`#ocrText mark[data-id="${it.g.id}"]`);
  if (mk) { mk.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' }); mk.classList.remove('flash'); void mk.offsetWidth; mk.classList.add('flash'); }
}

// ---------- Reading time ----------
let lastAct = Date.now();
['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((ev) => addEventListener(ev, () => { lastAct = Date.now(); }, { capture: true, passive: true }));
setInterval(() => {
  if (!R.book || document.hidden || Date.now() - lastAct > 120000) return;
  const d = todayRec(), b = R.book;
  d.sec++; d.books[b.id] = (d.books[b.id] || 0) + 1; b.secs = (b.secs || 0) + 1;
  saveDaily(d); saveBook(b, true);
  if (d.sec % 10 === 0) changed('time');
}, 1000);

// ---------- Text panel: extraction (OCR) ----------
async function loadPanel() {
  const E = R.els; if (!E || !R.book) return;
  const start = R.page, list = [];
  for (const n of spreadPages(start)) {
    let rec = await Store.get('ocr', pageKey(n));
    if (!rec) {
      const paras = await nativeText(n);
      if (paras) { rec = { paras, engine: 'pdf', at: Date.now() }; await Store.put('ocr', pageKey(n), rec); }
    }
    list.push({ n, rec });
  }
  if (R.page !== start || !R.book) return;
  renderPanel(list);
}
function renderPanel(list) {
  const E = R.els, pages = list.map((x) => x.n);
  const missing = list.filter((x) => !x.rec).map((x) => x.n);
  const head = el('div', { class: 'panel-head' },
    el('h2', {}, pages.length > 1 ? `نص الصفحتين ${pgRange(R.book, pages)}` : `نص الصفحة ${pgText(R.book, pages[0])}`),
    el('button', { class: 'icon-btn', title: 'تصغير الخط', 'aria-label': 'تصغير الخط', onclick: () => setReadSize(-2) }, el('span', { style: 'font-size:14px;font-weight:600' }, 'أ-')),
    el('button', { class: 'icon-btn', title: 'تكبير الخط', 'aria-label': 'تكبير الخط', onclick: () => setReadSize(2) }, el('span', { style: 'font-size:18px;font-weight:600' }, 'أ+')),
    missing.length < pages.length ? el('button', { class: 'icon-btn', title: 'نسخ النص', 'aria-label': 'نسخ النص المستخرج', onclick: () => copyPanelText(list) }, icon('copy')) : null,
    missing.length < pages.length ? el('button', { class: 'btn ghost', disabled: R.ocrBusy, onclick: () => runOCR(pages, true) }, icon('scan'), 'إعادة الاستخراج') : null,
    el('button', { class: 'icon-btn', 'aria-label': 'إغلاق', onclick: () => setPanel(false) }, icon('close')));
  E.progress = el('div', { class: 'progress', hidden: !R.ocrBusy }, el('span', {}, R.ocrStatus || ''), el('div', { class: 'bar' }, el('i', { style: `width:${(R.ocrPct || 0) * 100}%` })));
  const body = el('div', { class: 'ocr-text', id: 'ocrText', lang: 'ar', style: `--read-size:${S.settings.readSize}px` });
  for (const { n, rec } of list) {
    const sec = el('section', { 'data-page': n }, pages.length > 1 ? el('h3', { class: 'pg-label' }, el('span', {}, `الصفحة ${pgText(R.book, n)}`),
      rec?.paras.length ? el('button', { class: 'icon-btn copy-pg', title: `نسخ نص الصفحة ${n}`, 'aria-label': `نسخ نص الصفحة ${n}`, onclick: () => copyPanelText([{ n, rec }]) }, icon('copy')) : null) : null);
    if (rec) {
      rec.paras.forEach((t, i) => sec.append(paraEl(t, i, n)));
      if (!rec.paras.length) sec.append(el('p', { class: 'muted' }, 'لم يُعثر على نص في هذه الصفحة.'));
    } else {
      sec.append(el('div', { class: 'panel-empty' },
        el('p', {}, 'هذه الصفحة صورة ممسوحة، فلا يمكن تحديد نصها بعد. استخرج النص لتتمكّن من تحديده وتلوينه وتسطيره وترجمته.'),
        el('div', { class: 'row' },
          el('button', { class: 'btn primary', disabled: R.ocrBusy, onclick: () => runOCR([n], true) }, icon('scan'), pages.length > 1 ? `استخراج الصفحة ${n}` : 'استخراج نص هذه الصفحة'),
          el('button', { class: 'btn', disabled: R.ocrBusy, onclick: () => runOCR(Array.from({ length: R.book.pages }, (_, i) => i + 1)) }, 'كل الصفحات'))));
    }
    body.append(sec);
  }
  if (missing.length) body.append(el('p', { class: 'muted', style: 'font-size:13px;font-family:var(--font-ui);line-height:1.7' }, S.settings.ocrEngine === 'claude' && window.claude
    ? 'المحرّك: Claude. تُرسل صورة الصفحة إلى Claude لقراءتها.' : 'يعمل الاستخراج على الجهاز دون إرسال الصفحة إلى أي خادم، ويتعرّف على العربية والحروف اللاتينية معًا.'));
  body.addEventListener('click', onMarkTap);
  E.panel.replaceChildren(head, E.progress, body);
}
/** ينسخ النص المستخرج كاملًا، فقراته مفصولة بسطر فارغ. */
async function copyPanelText(list) {
  const withText = list.filter((x) => x.rec?.paras.length);
  const text = withText.map((x) => x.rec.paras.join('\n\n')).join('\n\n');
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    toast(withText.length > 1 ? `نُسخ نص الصفحتين ${withText.map((x) => x.n).join(' و')}.` : `نُسخ نص الصفحة ${withText[0].n}.`);
  } catch {
    // إن رفض المتصفح النسخ يُحدَّد النص ليُنسخ من قائمة iPad
    const root = withText.length === 1 ? $(`#ocrText section[data-page="${withText[0].n}"]`) : $('#ocrText');
    if (root) { const r = document.createRange(); r.selectNodeContents(root); getSelection().removeAllRanges(); getSelection().addRange(r); }
    toast('حُدّد النص. اضغط «نسخ» من قائمة iPad.');
  }
}
function setReadSize(d) { S.settings.readSize = Math.max(16, Math.min(34, S.settings.readSize + d)); saveSettings(); const t = $('#ocrText'); if (t) t.style.setProperty('--read-size', S.settings.readSize + 'px'); }
function paraEl(text, i, page) {
  const p = el('p', { 'data-para': i, dir: isArabic(text) || !/[A-Za-z]/.test(text) ? 'rtl' : 'ltr' });
  const marks = S.marks.filter((m) => m.bookId === R.book.id && m.page === page && m.para === i).sort((a, b) => a.created - b.created);
  const cuts = new Set([0, text.length]); marks.forEach((m) => { cuts.add(Math.max(0, m.start)); cuts.add(Math.min(text.length, m.end)); });
  const pts = [...cuts].sort((a, b) => a - b);
  for (let k = 0; k < pts.length - 1; k++) {
    const a = pts[k], z = pts[k + 1]; if (a >= z) continue;
    let node = document.createTextNode(text.slice(a, z));
    for (const m of marks) if (m.start <= a && m.end >= z) {
      node = el('mark', { 'data-id': m.id, 'data-style': m.style, 'data-color': m.color, class: m.note ? 'has-note' : null }, node);
    }
    p.append(node);
  }
  return p;
}
function refreshPara(page, i) {
  const old = $(`#ocrText section[data-page="${page}"] p[data-para="${i}"]`); if (!old) return;
  old.replaceWith(paraEl(old.textContent, i, page));
}
async function nativeText(n) {
  try {
    const page = await R.pdf.getPage(n);
    const tc = await page.getTextContent();
    const items = tc.items.filter((it) => it.str && it.str.trim());
    if (items.reduce((a, it) => a + it.str.length, 0) < 25) return null;
    const lines = [];
    for (const it of items) {
      const y = it.transform[5], x = it.transform[4], hgt = Math.abs(it.transform[3]) || 10;
      let ln = lines.find((l) => Math.abs(l.y - y) < hgt * 0.5);
      if (!ln) { ln = { y, h: hgt, items: [] }; lines.push(ln); }
      ln.items.push({ x, s: it.str });
    }
    lines.sort((a, b) => b.y - a.y);
    const txt = lines.map((l) => { const rtl = isArabic(l.items.map((i) => i.s).join('')); l.items.sort((a, b) => rtl ? b.x - a.x : a.x - b.x); return l.items.map((i) => i.s).join(' ').replace(/\s+/g, ' ').trim(); });
    const paras = []; let cur = '';
    lines.forEach((l, i) => {
      const gap = i ? lines[i - 1].y - l.y : 0;
      if (i && gap > l.h * 1.9) { paras.push(cur.trim()); cur = ''; }
      cur += ' ' + txt[i];
    });
    if (cur.trim()) paras.push(cur.trim());
    return paras.filter(Boolean);
  } catch { return null; }
}
const absUrl = (p) => new URL(p, location.href).href;
function ocrProgress(status, pct) {
  R.ocrStatus = status; R.ocrPct = pct;
  const P = R.els?.progress; if (!P) return;
  P.hidden = false; P.firstChild.textContent = status; P.querySelector('i').style.width = `${Math.round(pct * 100)}%`;
}
// عاملان: العربي وحده أدق للنص العربي، والعربي مع الإنجليزي يقرأ الكلمات اللاتينية. الثاني يُحمَّل فقط عند الحاجة.
const tess = {};
function getTess(langs) {
  return (tess[langs] ||= Tesseract.createWorker(langs, 1, {
    workerPath: absUrl('vendor/tesseract/worker-wrap.js'), corePath: absUrl('vendor/tesseract/'), langPath: absUrl('vendor/tessdata'),
    workerBlobURL: false, cacheMethod: 'none',
    logger: (m) => {
      if (m.status === 'recognizing text') ocrProgress(R.ocrLabel + (langs === 'ara+eng' ? ' — التعرّف على الكلمات اللاتينية' : ' — التعرّف على النص'), m.progress);
      else ocrProgress('تحميل محرّك التعرّف على النص…', m.progress || 0);
    },
  }).then(async (w) => { await w.setParameters({ preserve_interword_spaces: '1' }); return w; })
    .catch((e) => { delete tess[langs]; throw e; }));
}
const clean = (t) => (t.includes('«') || !/[\u0600-\u06FF]/.test(t) ? t : t.replace(/»/g, '،')).replace(/\s*\n\s*/g, ' ').replace(/[ \t]{2,}/g, ' ').replace(/\s+([،.؛:؟!])/g, '$1').trim();
const LATIN = /[A-Za-z]/;
const ARABIC_CH = /[؀-ۿ]/;
const JUNK = /[A-Za-z0-9[\]{}()*:;|\\/<>~&@#$%^_=+]/; // ما يكتبه النموذج العربي حين يقرأ حروفًا لاتينية
const ocrWord = (w) => ({ text: w.text.replace(/[‎‏]/g, '').trim(), conf: w.confidence, bbox: w.bbox });
function overlapX(a, b) {
  const o = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
  return o <= 0 ? 0 : o / Math.max(1, Math.min(a.x1 - a.x0, b.x1 - b.x0));
}
/** يرتّب كلمات السطر من اليمين إلى اليسار، ويُبقي كل مقطع لاتيني متصل بترتيبه من اليسار إلى اليمين. */
function orderItems(words) {
  const out = []; let run = [];
  const flush = () => { out.push(...run.reverse()); run = []; };
  for (const w of [...words].sort((a, b) => b.bbox.x1 - a.bbox.x1)) {
    if (LATIN.test(w.text) && !ARABIC_CH.test(w.text)) run.push(w); else { flush(); out.push(w); }
  }
  flush();
  return out;
}
const orderWords = (words) => orderItems(words).map((w) => w.text).join(' ');
/** يجمع كلمات السطر الواحد في أسطر، ويرتّب كل سطر بترتيب القراءة (العربي من اليمين، واللاتيني من اليسار). */
function readingLines(items) {
  const lines = [];
  for (const it of [...items].sort((p, q) => p.cy - q.cy)) {
    const ln = lines.find((l) => Math.abs(l.cy - it.cy) < Math.min(l.h, it.h) * 0.5);
    if (ln) ln.items.push(it); else lines.push({ cy: it.cy, h: it.h, items: [it] });
  }
  return lines.map((l) => (isArabic(l.items.map((i) => i.text).join('')) ? orderItems(l.items) : l.items.sort((p, q) => p.bbox.x0 - q.bbox.x0)));
}
/** يصل أجزاء السطر بمسافة فقط حيث توجد فجوة حقيقية على الصفحة. */
function joinByGap(items) {
  return items.reduce((acc, it, i) => {
    if (!i) return it.text;
    const p = items[i - 1], gap = Math.max(it.bbox.x0 - p.bbox.x1, p.bbox.x0 - it.bbox.x1);
    return acc + (gap > Math.min(p.h, it.h) * 0.08 ? ' ' : '') + it.text;
  }, '');
}
async function ocrLocal(canvas) {
  if (isLtr()) return ocrLatin(canvas);
  const { data } = await (await getTess('ara')).recognize(canvas);
  const lines = (data.lines || []).filter((l) => l.bbox).map((l) => ({ bbox: l.bbox, words: (l.words || []).map(ocrWord).filter((w) => w.text) }));
  if (lines.some((l) => l.words.some((w) => JUNK.test(w.text)))) {
    const mix = (await (await getTess('ara+eng')).recognize(canvas)).data;
    const latin = (mix.words || []).map(ocrWord)
      .filter((w) => w.conf >= 80 && LATIN.test(w.text) && /^[\p{Script=Latin}\d.,'’\-:;!?()&/+]+$/u.test(w.text));
    for (const lw of latin) {
      const cy = (lw.bbox.y0 + lw.bbox.y1) / 2;
      const line = lines.find((l) => cy >= l.bbox.y0 && cy <= l.bbox.y1);
      if (!line) continue;
      const over = line.words.filter((w) => overlapX(w.bbox, lw.bbox) > 0.3);
      const best = Math.max(0, ...over.map((w) => w.conf));
      if (over.length && !over.some((w) => JUNK.test(w.text)) && lw.conf <= best + 10) continue;
      line.words = line.words.filter((w) => !over.includes(w));
      line.words.push(lw);
    }
  }
  // حروف منفردة بثقة منخفضة غالبًا بقع أو زخارف
  const textLines = lines.map((l) => ({ bbox: l.bbox, text: orderWords(l.words.filter((w) => !(w.conf < 30 && w.text.replace(/[^\p{L}]/gu, '').length <= 2))) }))
    .filter((l) => l.text);
  let paras = linesToParas(textLines);
  if (!paras.length) paras = (data.text || '').split(/\n\s*\n/).map(clean).filter(Boolean);
  // أرقام الصفحات والرموز المنفردة ليست فقرات
  return paras.filter((p) => p.replace(/[^\p{L}]/gu, '').length >= 2);
}
/** الكتب اللاتينية: نموذج إنجليزي وحده، وكلمات كل سطر من اليسار إلى اليمين. */
async function ocrLatin(canvas) {
  const { data } = await (await getTess('eng')).recognize(canvas);
  const lines = (data.lines || []).filter((l) => l.bbox).map((l) => ({
    bbox: l.bbox,
    text: (l.words || []).map(ocrWord).filter((w) => w.text && !(w.conf < 30 && w.text.length <= 2)).sort((a, b) => a.bbox.x0 - b.bbox.x0).map((w) => w.text).join(' '),
  })).filter((l) => l.text);
  let paras = linesToParas(lines);
  if (!paras.length) paras = (data.text || '').split(/\n\s*\n/).map(clean).filter(Boolean);
  return paras.filter((p) => p.replace(/[^\p{L}]/gu, '').length >= 2);
}
// Tesseract يدمج الفقرات أحيانًا، فنقسمها حسب المسافة العمودية بين الأسطر
function linesToParas(lines) {
  lines = lines.filter((l) => l.text && l.text.trim() && l.bbox).sort((a, b) => a.bbox.y0 - b.bbox.y0);
  if (!lines.length) return [];
  const gaps = lines.slice(1).map((l, i) => l.bbox.y0 - lines[i].bbox.y1).filter((g) => g > 0).sort((a, b) => a - b);
  const med = gaps.length ? gaps[Math.floor(gaps.length / 2)] : 0;
  const hts = lines.map((l) => l.bbox.y1 - l.bbox.y0).sort((a, b) => a - b), mh = hts[Math.floor(hts.length / 2)];
  const limit = Math.max(med * 1.8, mh * 0.6);
  const paras = []; let cur = clean(lines[0].text);
  for (let i = 1; i < lines.length; i++) {
    const gap = lines[i].bbox.y0 - lines[i - 1].bbox.y1;
    if (gap > limit) { paras.push(cur); cur = ''; }
    cur = (cur + ' ' + clean(lines[i].text)).trim();
  }
  paras.push(cur);
  return paras.filter(Boolean);
}
async function ocrClaude(canvas) {
  const sample = await cap('sample');
  if (!sample) throw new Error('claude-unavailable');
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.85));
  ocrProgress(R.ocrLabel + ' — يقرؤها Claude…', 0.5);
  const res = await sample('The attached image is one scanned page of a book. Transcribe all of its text exactly, in its original language (mostly Arabic), in reading order. Separate paragraphs with one blank line. Output only the transcription: no commentary, no headings you invented, no translation.', { images: [blob], modelTier: 'default' });
  return res.text.split(/\n\s*\n/).map(clean).filter(Boolean);
}
async function runOCR(pages, force) {
  if (R.ocrBusy) return;
  R.ocrBusy = true; const book = R.book, pdf = R.pdf;
  await loadPanel();
  let done = 0;
  try {
    for (const n of pages) {
      if (R.book !== book) break;
      R.ocrLabel = pages.length > 1 ? `الصفحة ${n} (${done + 1} من ${pages.length})` : `الصفحة ${n}`;
      ocrProgress(R.ocrLabel + ' — تجهيز الصورة', 0);
      const k = `${book.id}:${n}`;
      if (!force && await Store.get('ocr', k)) { done++; continue; }
      const canvas = await renderToCanvas(pdf, n, S.settings.ocrEngine === 'claude' && window.claude ? 1600 : 2200);
      let paras, engine = window.claude ? S.settings.ocrEngine : 'local';
      if (engine === 'claude') {
        try { paras = await ocrClaude(canvas); } catch (e) { engine = 'local'; toast('Claude غير متاح هنا، فاستُخدم المحرّك المحلي.'); }
      }
      if (!paras) paras = await ocrLocal(canvas);
      await Store.put('ocr', k, { paras, engine, at: Date.now() });
      // مواضع التظليلات القديمة لا تطابق النص الجديد
      const stale = S.marks.filter((m) => m.bookId === book.id && m.page === n);
      if (stale.length) { S.marks = S.marks.filter((m) => !stale.includes(m)); stale.forEach((m) => Store.del('marks', m.id, true)); changed('marks'); }
      done++;
      if (R.book === book && spreadPages(R.page).includes(n)) await loadPanel();
    }
    toast(pages.length > 1 ? `استُخرج نص ${fmt(done)} صفحة.` : 'استُخرج النص. حدّد أي جملة لتلوينها أو ترجمتها.');
  } catch (e) {
    console.error(e); toast('تعذّر استخراج النص. حاول مرة أخرى.');
  } finally {
    R.ocrBusy = false; R.ocrStatus = '';
    if (R.book === book) loadPanel();
    changed('ocr');
  }
}

// ---------- Selection toolbar: color / underline / translate ----------
const COLORS = { yellow: '#F2C230', green: '#6CC35E', pink: '#EC6E9F', blue: '#5AA2EC' };
let selBar = null, pop = null, curSel = null;
function hideSelBar() { selBar?.remove(); selBar = null; pop?.remove(); pop = null; }
function offsetIn(root, node, off) { const r = document.createRange(); r.setStart(root, 0); r.setEnd(node, off); return r.toString().length; }
function rangeParts(range) {
  const root = $('#ocrText'); if (!root) return [];
  const parts = [];
  root.querySelectorAll('section[data-page] p[data-para]').forEach((p) => {
    if (!range.intersectsNode(p)) return;
    const page = +p.closest('section').dataset.page;
    const len = p.textContent.length;
    const s = p.contains(range.startContainer) ? offsetIn(p, range.startContainer, range.startOffset) : 0;
    const e = p.contains(range.endContainer) ? offsetIn(p, range.endContainer, range.endOffset) : len;
    if (e > s) parts.push({ page, para: +p.dataset.para, start: s, end: e, text: p.textContent.slice(s, e) });
  });
  return parts;
}
document.addEventListener('selectionchange', debounce(() => {
  if (readerEl.hidden) return;
  const sel = getSelection(), root = $('#ocrText');
  if (!sel.rangeCount || sel.isCollapsed) return;
  const range = sel.getRangeAt(0);
  const startEl = range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement;
  const tl = startEl?.closest?.('.textLayer');
  if (tl) {
    const slot = R.slots.find((x) => x.tl === tl);
    const text = selectedPageText(range, tl) || sel.toString().replace(/\s+/g, ' ').trim();
    if (!slot?.page || !text) return;
    const rects = selectionRects(range, slot.node.getBoundingClientRect());
    if (!rects.length) return;
    curSel = { source: 'pdf', page: slot.page, rects, text, rect: range.getBoundingClientRect() };
    showSelBar(curSel.rect, null); maybeAutoTranslate();
    return;
  }
  if (!root || !root.contains(range.commonAncestorContainer)) return;
  const parts = rangeParts(range); if (!parts.length) return;
  curSel = { parts, text: sel.toString().trim(), rect: range.getBoundingClientRect() };
  showSelBar(curSel.rect, null); maybeAutoTranslate();
}, 220));
function place(node, rect, gap = 12) {
  document.body.append(node);
  const fit = () => {
    const w = node.offsetWidth, h = node.offsetHeight, vw = innerWidth, vh = innerHeight;
    if (node.dataset.moved) { // نقلها القارئ: تبقى حيث وضعها، داخل الشاشة فقط
      const r = node.getBoundingClientRect();
      node.style.left = Math.max(8, Math.min(vw - w - 8, r.left)) + 'px'; node.style.top = Math.max(8, Math.min(vh - h - 8, r.top)) + 'px';
      return;
    }
    // تحت النص المحدد إن اتسعت الشاشة، وإلا فوقه، وإلا أقرب موضع يُظهرها كلها
    let top = rect.bottom + gap;
    if (top + h > vh - 12) top = rect.top - h - gap >= 12 ? rect.top - h - gap : Math.max(12, vh - h - 12);
    const left = Math.max(12, Math.min(vw - w - 12, rect.left + rect.width / 2 - w / 2));
    node.style.top = top + 'px'; node.style.left = left + 'px';
  };
  fit();
  // الترجمة تُكتب تدريجيًا فتطول النافذة: يُعاد ضبط موضعها كلما تغيّر حجمها
  const ro = new ResizeObserver(() => { if (!node.isConnected) return ro.disconnect(); fit(); });
  ro.observe(node);
  const head = node.querySelector('h3');
  if (head) popDrag(node, head);
}
/** سحب النافذة من رأسها إلى أي مكان في الشاشة. */
function popDrag(node, head) {
  head.classList.add('pop-grip');
  head.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, a, input, select') || e.button > 0) return;
    e.preventDefault();
    const r = node.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY;
    try { head.setPointerCapture(e.pointerId); } catch {}
    node.classList.add('moving');
    const mv = (ev) => {
      node.dataset.moved = '1';
      node.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, r.left + ev.clientX - x0)) + 'px';
      node.style.top = Math.max(8, Math.min(innerHeight - r.height - 8, r.top + ev.clientY - y0)) + 'px';
    };
    const up = () => { node.classList.remove('moving'); head.removeEventListener('pointermove', mv); head.removeEventListener('pointerup', up); head.removeEventListener('pointercancel', up); };
    head.addEventListener('pointermove', mv); head.addEventListener('pointerup', up); head.addEventListener('pointercancel', up);
  });
}
function showSelBar(rect, mark) {
  hideSelBar();
  const group = mark ? S.marks.filter((m) => m.group === mark.group) : null;
  const text = mark ? group.map((m) => m.text).join(' ') : curSel.text;
  const b = el('div', { class: 'sel-bar', role: 'toolbar', 'aria-label': 'خيارات النص المحدد' });
  b.addEventListener('pointerdown', (e) => { if (!e.target.closest('textarea')) e.preventDefault(); });
  b.append(...Object.entries(COLORS).map(([k, c]) => el('button', { class: 'dot', style: `background:${c}`, 'aria-label': `تلوين ${k}`, title: 'تلوين',
    onclick: () => mark ? updateGroup(mark.group, { color: k, style: 'highlight' }) : addMarks('highlight', k) })));
  b.append(el('span', { class: 'sep' }),
    el('button', { onclick: () => mark ? updateGroup(mark.group, { style: mark.style === 'underline' ? 'highlight' : 'underline' }) : addMarks('underline', S.settings.lastColor === 'yellow' ? 'blue' : S.settings.lastColor) }, icon('underline'), mark?.style === 'underline' ? 'تظليل' : 'تسطير'),
    el('button', { onclick: () => translatePop(text, rect, { sel: mark ? null : curSel, mark }) }, icon('translate'), 'ترجمة'),
    el('button', { onclick: () => notePop(mark ? mark.group : addMarks('highlight', 'yellow', true), rect) }, icon('note'), 'ملاحظة'),
    el('button', { onclick: () => copyText(text) }, icon('copy'), 'نسخ'),
    ...(mark ? [el('button', { onclick: () => removeGroup(mark.group) }, icon('trash'), 'إزالة')] : [])); // append الأصلية تكتب null نصًا
  place(b, rect); selBar = b;
}
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); toast('نُسخ النص.'); } catch { toast('تعذّر النسخ تلقائيًا. استخدم قائمة النسخ في iPad.'); }
  hideSelBar();
}
function addMarks(style, color, keepBar) {
  if (!curSel) return null;
  const group = uid(), now = Date.now();
  if (curSel.source === 'pdf') {
    const m = { id: uid(), group, bookId: R.book.id, page: curSel.page, rects: curSel.rects, text: curSel.text.replace(/\u0000/g, ''), color, style, note: '', created: now, txv: MARK_TEXT_V };
    S.marks.push(m); Store.put('marks', m.id, m);
    S.settings.lastColor = color; saveSettings();
    getSelection().removeAllRanges(); curSel = null;
    refreshPageMarks();
    if (R.drawer) renderDrawer();
    if (!keepBar) hideSelBar();
    changed('marks');
    return group;
  }
  for (const p of curSel.parts) {
    const m = { id: uid(), group, bookId: R.book.id, page: p.page, para: p.para, start: p.start, end: p.end, text: p.text, color, style, note: '', created: now };
    S.marks.push(m); Store.put('marks', m.id, m);
  }
  S.settings.lastColor = color; saveSettings();
  const parts = curSel.parts;
  getSelection().removeAllRanges(); curSel = null;
  parts.forEach((p) => refreshPara(p.page, p.para));
  if (R.drawer) renderDrawer();
  if (!keepBar) hideSelBar();
  changed('marks');
  return group;
}
function updateGroup(group, patch) {
  for (const m of S.marks.filter((x) => x.group === group)) { Object.assign(m, patch); Store.put('marks', m.id, m); refreshPara(m.page, m.para); }
  refreshPageMarks();
  if (R.drawer) renderDrawer();
  if (patch.color) { S.settings.lastColor = patch.color; saveSettings(); }
  hideSelBar(); changed('marks');
}
function removeGroup(group) {
  const gone = S.marks.filter((x) => x.group === group);
  S.marks = S.marks.filter((x) => x.group !== group);
  gone.forEach((m) => { Store.del('marks', m.id); refreshPara(m.page, m.para); });
  refreshPageMarks();
  if (R.drawer) renderDrawer();
  hideSelBar(); changed('marks'); toast('أُزيل التظليل.');
}
function onMarkTap(e) {
  const mk = e.target.closest('mark'); if (!mk) return;
  const sel = getSelection(); if (sel && !sel.isCollapsed) return;
  const m = S.marks.find((x) => x.id === mk.dataset.id); if (!m) return;
  showSelBar(mk.getBoundingClientRect(), m);
}
const LANGS = { en: 'الإنجليزية', fr: 'الفرنسية', es: 'الإسبانية', tr: 'التركية', ar: 'العربية' };
const LANG_EN = { en: 'English', fr: 'French', es: 'Spanish', tr: 'Turkish', ar: 'Arabic' };
// ---------- Translation chain ----------
// كل الترجمة تجري داخل نافذة مصغّرة في التطبيق، ولا يُفتح المتصفح إلا بزر صريح.
// 1) المساعد الأكاديمي عبر Claude بمفتاح API (يُضاف من النافذة نفسها مرة واحدة).
// 2) بلا مفتاح أو عند التعذّر: ترجمة Google داخل النافذة، ثم MyMemory.
const ACADEMIC_SYSTEM = `You are a senior academic translator specialising in political science, international relations, security and strategic studies, international law, diplomacy and foreign policy.
Translate the user's text into the requested target language with the precision expected in peer-reviewed scholarship:
- Use the established terminology of the field as it appears in reputable academic literature in the target language (for Arabic, the terms used in Arab universities and journals), not literal word-for-word renderings.
- Preserve meaning, nuance, hedging and register; keep proper names, acronyms and titles accurate, adding the original term in parentheses after a key technical term when that helps the reader.
- Keep the paragraph structure.
- If the text is a single term or short expression, give its best equivalent first, then up to three alternative specialised equivalents, each with a few words on when it is used.
Output only the translation (or the term list), with no preamble.
Write plain text only: no Markdown or other formatting (no asterisks, underscores, hash signs or backticks); the text is shown exactly as written.`;
/** يزيل علامات Markdown (** و__ و# و`) إن وصلت في الترجمة، ويُبقي النص والأسطر كما هي. */
const plainText = (t) => String(t || '')
  .replace(/\*\*([^*]+?)\*\*/g, '$1').replace(/__([^_]+?)__/g, '$1')
  .replace(/(^|[\s(«"])\*([^*\s][^*]*?)\*(?=[\s).,،؛:!?»"]|$)/gm, '$1$2')
  .replace(/^\s{0,3}#{1,6}\s+/gm, '').replace(/`([^`]+)`/g, '$1')
  .replace(/\*\*/g, '');
const LANG_DEEPL = { en: 'en', fr: 'fr', es: 'es', tr: 'tr', ar: 'ar' };
const claudeAppUrl = (text, to) => `https://claude.ai/new?q=${encodeURIComponent(`ترجم النص التالي ترجمة أكاديمية متخصصة إلى ${LANGS[to]}:\n\n${text.slice(0, 6000)}`)}`;
const deeplUrl = (text, from, to) => `https://www.deepl.com/translator#${from}/${LANG_DEEPL[to]}/${encodeURIComponent(text.slice(0, 5000).replace(/\//g, '\\/'))}`;
const googleUrl = (text, to) => `https://translate.google.com/?sl=auto&tl=${to}&text=${encodeURIComponent(text.slice(0, 4000))}&op=translate`;
let anthropicMod = null;
async function claudeClient() {
  anthropicMod ||= import('./vendor/anthropic-sdk.mjs').catch((e) => { anthropicMod = null; throw e; });
  const { default: Anthropic } = await anthropicMod;
  return { Anthropic, client: new Anthropic({ apiKey: S.settings.claudeKey, dangerouslyAllowBrowser: true, maxRetries: 1 }) };
}
/** ترجمة أكاديمية داخل التطبيق عبر Claude، تُعرض أثناء كتابتها. */
async function translateClaudeApi(text, to, onText, signal) {
  const { Anthropic, client } = await claudeClient();
  try {
    const stream = client.beta.messages.stream({
      model: 'claude-opus-5-5',
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low' },
      system: ACADEMIC_SYSTEM,
      messages: [{ role: 'user', content: `Target language: ${LANG_EN[to]}\n\n<text>\n${text}\n</text>` }],
    }, { signal });
    stream.on('text', (_delta, snapshot) => onText(snapshot));
    const msg = await stream.finalMessage();
    if (msg.stop_reason === 'refusal') throw Object.assign(new Error('refusal'), { reason: 'رفض الطلب' });
    return msg.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) e.reason = 'مفتاح Claude غير صالح';
    else if (e instanceof Anthropic.RateLimitError) e.reason = 'تجاوز حد الاستخدام مؤقتًا';
    else if (e instanceof Anthropic.APIConnectionError) e.reason = 'تعذّر الاتصال';
    else if (e instanceof Anthropic.APIError) e.reason = 'خطأ من خدمة Claude';
    throw e;
  }
}
/**
 * نافذة الترجمة. الأولوية: المساعد الأكاديمي (Claude) ← DeepL ← Google ← MyMemory.
 * opts.sel: التحديد الذي تُرجم (لحفظ الترجمة ملاحظةً عليه)، opts.mark: تظليل موجود تُضاف إليه الترجمة.
 */
async function translatePop(text, rect, opts = {}) {
  hideSelBar();
  const to = isArabic(text) ? S.settings.translateTo : 'ar';
  const from = isArabic(text) ? 'ar' : 'en';
  const online = navigator.onLine !== false;
  const hasKey = !!S.settings.claudeKey;
  const ctrl = new AbortController();
  const badge = el('span', { class: 'tr-badge' }, '');
  const out = el('div', { class: 'out', dir: to === 'ar' ? 'rtl' : 'ltr', lang: to }, 'جارٍ الترجمة…');
  const note = el('div', { class: 'tr-note', hidden: true });
  const link = (href, label) => el('a', { class: 'tr-ext', href, target: '_blank', rel: 'noopener' }, label);
  // تفعيل المساعد الأكاديمي من النافذة نفسها: يُلصق المفتاح مرة واحدة ثم تُعاد الترجمة في مكانها
  const keyIn = el('input', { class: 'input', type: 'password', placeholder: 'sk-ant-…', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'مفتاح Claude API', style: 'direction:ltr' });
  const activate = el('div', { class: 'tr-activate', hidden: true },
    el('div', {}, 'لتظهر هنا ترجمة المساعد الأكاديمي المتخصصة، الصق مفتاح Claude API مرة واحدة (من console.anthropic.com). يُحفظ على هذا الجهاز فقط.'),
    el('div', { class: 'row' }, keyIn, el('button', { class: 'btn primary', onclick: () => {
      const v = keyIn.value.trim(); if (!v) return keyIn.focus();
      S.settings.claudeKey = v; saveSettings(); ctrl.abort(); hideSelBar(); translatePop(text, rect, opts);
    } }, 'تفعيل')));
  // حفظ الترجمة ملاحظةً: يُظلَّل النص باللون المختار ويُحفظ معه النصان الأصلي والمترجم
  let result = null, engine = '';
  const canSave = !!(opts.sel || opts.mark);
  const save = el('div', { class: 'tr-save', hidden: true },
    el('span', {}, 'حفظ كملاحظة:'),
    ...Object.entries(COLORS).map(([k, c]) => el('button', { class: 'dot', style: `background:${c}`, 'aria-label': `حفظ الترجمة ملاحظةً بلون ${COLOR_NAMES[k] || k}`, title: COLOR_NAMES[k] || k,
      onclick: () => saveTranslation(k) })));
  const saveTranslation = (color) => {
    if (!result) return;
    const trans = { text: result, to, engine, at: Date.now() };
    let group = opts.mark?.group;
    if (group) updateGroup(group, { color, style: 'highlight' });
    else { curSel = opts.sel; group = addMarks('highlight', color, true); }
    if (!group) return toast('تعذّر الحفظ: حدّد النص من جديد.');
    for (const m of S.marks.filter((x) => x.group === group)) { m.trans = trans; Store.put('marks', m.id, m); refreshPara(m.page, m.para); }
    refreshPageMarks(); changed('marks'); if (R.drawer) renderDrawer();
    ctrl.abort(); hideSelBar(); getSelection().removeAllRanges();
    toast('حُفظت الترجمة ملاحظةً مع النص الأصلي.');
  };
  const p = el('div', { class: 'pop', role: 'dialog', 'aria-label': 'الترجمة' },
    el('h3', {}, el('span', {}, `الترجمة إلى ${LANGS[to]}`), badge,
      el('button', { class: 'icon-btn', 'aria-label': 'إغلاق', onclick: () => { ctrl.abort(); hideSelBar(); } }, icon('close'))),
    el('div', { class: 'src', lang: from }, text), out, note, activate, canSave ? save : null,
    el('div', { class: 'row tr-actions' },
      el('button', { class: 'btn', onclick: async () => { try { await navigator.clipboard.writeText(out.textContent); toast('نُسخت الترجمة.'); } catch { toast('تعذّر النسخ.'); } } }, icon('copy'), 'نسخ'),
      el('span', { class: 'tr-ext-l' }, 'فتح خارج التطبيق:'),
      link(claudeAppUrl(text, to), 'Claude'), link(deeplUrl(text, from, to), 'DeepL'), link(googleUrl(text, to), 'Google')));
  place(p, rect); pop = p;
  const setBadge = (t) => { badge.textContent = t; };
  const failed = [];
  const done = (t, eng) => {
    t = plainText(t).trim();
    if (pop !== p) return true;
    out.textContent = t; result = t; engine = eng; save.hidden = false;
    if (failed.length) { note.hidden = false; note.textContent = `${failed.join('، ')}. هذه ترجمة ${eng}.`; }
    return true;
  };
  if (!online) { out.textContent = 'الترجمة تحتاج اتصالًا بالإنترنت.'; return; }

  // 1) المساعد الأكاديمي عبر Claude: بحساب Claude حين يُفتح التطبيق داخله، أو بمفتاح API
  const sample = await cap('sample');
  if (!sample && !hasKey) activate.hidden = false;
  if (sample || hasKey) {
    setBadge('المساعد الأكاديمي · Claude');
    try {
      const t = sample
        ? (await sample(`${ACADEMIC_SYSTEM}\n\nTarget language: ${LANG_EN[to]}\n<text>\n${text}\n</text>`, { modelTier: 'quick', onText: ({ text: x }) => { if (x) out.textContent = plainText(x); } })).text.trim()
        : await translateClaudeApi(text, to, (x) => { if (x) out.textContent = plainText(x); }, ctrl.signal);
      return done(t, 'المساعد الأكاديمي');
    } catch (e) {
      if (ctrl.signal.aborted || pop !== p) return;
      console.warn('claude translation failed', e);
      failed.push(`تعذّر المساعد الأكاديمي (${e.reason || 'خطأ غير متوقع'})`);
      if (e.reason === 'مفتاح Claude غير صالح') activate.hidden = false;
    }
  }
  // 2) DeepL بمفتاح القارئ
  if (S.settings.deeplKey) {
    setBadge('DeepL');
    try { return done(await translateDeepL(text, to), 'DeepL'); }
    catch (e) { if (ctrl.signal.aborted || pop !== p) return; console.warn('deepl failed', e); failed.push(`تعذّر DeepL (${e.reason || 'خطأ غير متوقع'})`); }
  }
  // 3) Google ثم MyMemory
  setBadge('ترجمة سريعة · Google');
  try { return done(await translateGoogle(text, to), 'Google'); }
  catch (e) { if (ctrl.signal.aborted || pop !== p) return; console.warn('google translation failed', e); }
  setBadge('ترجمة سريعة · MyMemory');
  try { done(await translateFree(text, from === 'ar' ? 'ar' : 'Autodetect', to), 'MyMemory'); }
  catch { out.textContent = 'تعذّرت الترجمة الآن. حاول مجددًا بعد قليل.'; setBadge(''); }
}
/** DeepL بمفتاح القارئ (المفتاح المجاني ينتهي بـ :fx). يُرسل طلبًا بسيطًا دون ترويسات خاصة. */
async function translateDeepL(text, to) {
  const key = S.settings.deeplKey.trim();
  const host = key.endsWith(':fx') ? 'api-free.deepl.com' : 'api.deepl.com';
  const target = { en: 'EN-US', fr: 'FR', es: 'ES', tr: 'TR', ar: 'AR' }[to] || 'AR';
  let res;
  try { res = await fetch(`https://${host}/v2/translate`, { method: 'POST', body: new URLSearchParams({ auth_key: key, text: text.slice(0, 30000), target_lang: target }) }); }
  catch (e) { throw Object.assign(e, { reason: 'لا يقبل DeepL الاتصال المباشر من تطبيق الويب' }); }
  if (!res.ok) throw Object.assign(new Error('deepl ' + res.status), { reason: res.status === 403 ? 'مفتاح DeepL غير صالح' : res.status === 456 ? 'انتهت حصة DeepL الشهرية' : `خطأ ${res.status}` });
  const j = await res.json();
  const t = (j.translations || []).map((x) => x.text).join('\n').trim();
  if (!t) throw Object.assign(new Error('deepl empty'), { reason: 'لم تصل ترجمة' });
  return t;
}
// الترجمة الآلية: حين تُفعَّل تُترجم الفقرة المحددة وحدها بعد أن يستقر التحديد
let autoTrT = 0;
function maybeAutoTranslate() {
  clearTimeout(autoTrT);
  if (!S.settings.autoTranslate || !curSel) return;
  const snap = curSel;
  autoTrT = setTimeout(() => {
    const sel = getSelection();
    if (curSel !== snap || !sel || sel.isCollapsed || readerEl.hidden) return;
    translatePop(snap.text, snap.rect, { sel: snap, auto: true });
  }, 650);
}
function setAutoTranslate(on) {
  S.settings.autoTranslate = on; saveSettings();
  R.els?.autoTrBtn?.setAttribute('aria-pressed', String(on));
  toast(on ? 'الترجمة الآلية مفعّلة: حدّد فقرة لتُترجم مباشرة.' : 'أُوقفت الترجمة الآلية.');
}
/** ترجمة Google السريعة، تُعرض داخل النافذة دون فتح المتصفح. */
async function translateGoogle(text, to) {
  const res = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${to}&dt=t&q=${encodeURIComponent(text.slice(0, 4500))}`);
  if (!res.ok) throw new Error('google ' + res.status);
  const j = await res.json();
  const t = (j?.[0] || []).map((x) => x?.[0] || '').join('').trim();
  if (!t) throw new Error('google empty');
  return t;
}
/** ترجمة مجانية عبر خدمة MyMemory، على دفعات لا تتجاوز 450 حرفًا. */
async function translateFree(text, from, to) {
  const parts = []; let cur = '';
  for (const piece of text.split(/(?<=[.!?؟،؛\n])\s+/)) {
    if ((cur + ' ' + piece).length > 450 && cur) { parts.push(cur); cur = piece; } else cur = (cur + ' ' + piece).trim();
  }
  if (cur) parts.push(cur);
  const out = [];
  for (const q of parts) {
    const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(q.slice(0, 480))}&langpair=${from}|${to}`);
    const j = await res.json();
    if (j.responseStatus !== 200 && j.responseStatus !== '200') throw new Error(j.responseDetails || 'translate failed');
    out.push(j.responseData.translatedText);
  }
  return out.join(' ');
}
function notePop(group, rect) {
  hideSelBar(); if (!group) return;
  const ms = S.marks.filter((m) => m.group === group);
  const ta = el('textarea', { 'aria-label': 'نص الملاحظة', placeholder: 'اكتب ملاحظتك… (تُحفظ تلقائيًا)', value: ms[0]?.note || '' });
  ta.addEventListener('input', () => {
    for (const m of ms) { m.note = ta.value; saveLater('mark:' + m.id, () => Store.put('marks', m.id, m), 400); }
    saveLater('notepara:' + group, () => { ms.forEach((m) => refreshPara(m.page, m.para)); refreshPageMarks(); changed('marks'); if (R.drawer) renderDrawer(); }, 600);
  });
  const p = el('div', { class: 'pop', role: 'dialog', 'aria-label': 'ملاحظة' },
    el('h3', {}, el('span', {}, 'ملاحظة على التظليل'), el('button', { class: 'icon-btn', 'aria-label': 'إغلاق', onclick: () => { hideSelBar(); ms.forEach((m) => refreshPara(m.page, m.para)); } }, icon('close'))),
    el('div', { class: 'src', lang: 'ar' }, ms.map((m) => m.text).join(' ')), ta);
  place(p, rect); pop = p; setTimeout(() => ta.focus(), 50);
}
document.addEventListener('pointerdown', (e) => {
  if ((selBar && selBar.contains(e.target)) || (pop && pop.contains(e.target))) return;
  if (selBar && !pop) setTimeout(() => { const s = getSelection(); if (!s || s.isCollapsed) { selBar?.remove(); selBar = null; } }, 250);
  else if (pop) hideSelBar();
});

// ---------- Notes ----------
function newNote(sample) {
  const pages = (sample?.pages || [{ text: '', strokes: [] }]).map((p) => ({ id: uid(), ...p }));
  const n = { id: uid(), title: sample?.title || 'ملاحظة جديدة', created: Date.now(), updated: Date.now(), paper: 'lined', pages };
  S.notes.push(n); Store.put('notes', n.id, noteForSave(n)); S.noteId = n.id; changed('notes');
  return n;
}
let noteInks = [], activeInk = null;
function renderNotes() {
  const q = S.noteQuery.trim();
  const notes = [...S.notes].sort((a, b) => b.updated - a.updated).filter((n) => !q || (n.title + ' ' + n.pages.map((p) => p.text).join(' ')).includes(q));
  if (!S.noteId || !S.notes.some((n) => n.id === S.noteId)) S.noteId = notes[0]?.id || null;
  const search = el('input', { class: 'input', type: 'search', placeholder: 'بحث في الملاحظات', 'aria-label': 'بحث', value: S.noteQuery, id: 'noteSearch' });
  search.addEventListener('input', debounce(() => { S.noteQuery = search.value; renderNotes(); $('#noteSearch')?.focus(); }, 250));
  const tabs = el('div', { class: 'seg' },
    el('button', { 'aria-pressed': String(S.notesTab === 'notebook'), onclick: () => { S.notesTab = 'notebook'; S.notesDetail = false; renderNotes(); } }, 'الدفتر'),
    el('button', { 'aria-pressed': String(S.notesTab === 'annos'), onclick: () => { S.notesTab = 'annos'; S.notesDetail = false; renderNotes(); } }, `من الكتب (${fmt(new Set(S.marks.map((m) => m.group)).size)})`));
  const list = el('div', { class: 'notes-items' });
  if (S.notesTab === 'notebook') {
    notes.forEach((n) => list.append(el('button', { class: 'note-item', 'aria-current': String(n.id === S.noteId), onclick: () => { S.noteId = n.id; S.notesDetail = true; renderNotes(); } },
      el('b', {}, n.title || 'بدون عنوان'),
      el('small', {}, new Date(n.updated).toLocaleDateString('ar-u-nu-latn', { day: 'numeric', month: 'long' }) + ' · ' + (n.pages.map((p) => p.text).join(' ').trim().slice(0, 60) || `${n.pages.length} صفحة`)))));
    if (!notes.length) list.append(el('p', { class: 'muted', style: 'padding:12px' }, q ? 'لا نتائج.' : 'لا توجد ملاحظات.'));
  } else {
    const groups = groupMarks().filter((g) => !q || (g.text + g.note + (g.trans?.text || '')).includes(q));
    groups.forEach((g) => {
      const b = S.books.find((x) => x.id === g.bookId);
      list.append(el('div', { class: 'anno-row' }, copyBtn(g), el('button', { class: 'note-item anno-item', 'data-color': g.color, 'aria-current': String(S.annoSel === g.group), onclick: () => { S.annoSel = g.group; S.notesDetail = true; renderNotes(); } },
        el('q', {}, g.text.length > 140 ? g.text.slice(0, 140) + '…' : g.text),
        g.note ? el('small', { style: 'white-space:normal;color:var(--ink)' }, '✎ ' + g.note) : null,
        g.trans ? el('small', { class: 'anno-trans', dir: g.trans.to === 'ar' ? 'rtl' : 'ltr', lang: g.trans.to }, g.trans.text.length > 260 ? g.trans.text.slice(0, 260) + '…' : g.trans.text) : null,
        el('small', {}, `${b?.title || 'كتاب محذوف'} · صفحة ${pgText(b, g.page)}${g.style === 'underline' ? ' · تسطير' : ''}${g.trans ? ` · ترجمة ${g.trans.engine}` : ''}`))));
    });
    if (!groups.length) list.append(el('p', { class: 'muted', style: 'padding:12px;line-height:1.8' }, 'ظلّل نصًا داخل أي كتاب وسيظهر هنا مع ملاحظاتك.'));
  }
  const side = el('section', { class: 'notes-list' },
    el('div', { class: 'notes-list-head' },
      el('div', { class: 'row', style: 'justify-content:space-between' }, el('h1', {}, 'الملاحظات'),
        el('button', { class: 'btn primary', onclick: () => { S.notesTab = 'notebook'; newNote(); S.notesDetail = true; renderNotes(); } }, icon('plus'), 'جديدة')),
      tabs, search),
    list);
  const note = S.notes.find((n) => n.id === S.noteId);
  const editor = el('section', { class: 'notes-editor' });
  const anno = S.notesTab === 'annos' && groupMarks().find((g) => g.group === S.annoSel);
  if (note && S.notesTab === 'notebook') buildEditor(editor, note);
  else if (anno) annoDetail(editor, anno);
  else editor.append(el('div', { class: 'empty' }, S.notesTab === 'annos' ? 'اختر تظليلًا لتقرأ نصه كاملًا مع ترجمته وملاحظتك.' : 'أنشئ ملاحظة جديدة لتكتب بلوحة المفاتيح أو بالقلم.'));
  // في الهاتف: القائمة شاشة، والملاحظة المفتوحة شاشة أخرى بزر رجوع
  editor.prepend(el('button', { class: 'btn ghost notes-back', onclick: () => { S.notesDetail = false; renderNotes(); } }, icon('back'), 'كل الملاحظات'));
  main.replaceChildren(el('div', { class: 'notes-layout' + (S.notesDetail ? ' show-detail' : '') }, side, editor));
}
function groupMarks() {
  const m = new Map();
  for (const x of [...S.marks].sort((a, b) => b.created - a.created)) {
    if (!m.has(x.group)) m.set(x.group, { ...x, text: '' });
    const g = m.get(x.group); g.text = (g.text + ' ' + x.text).trim();
  }
  return [...m.values()];
}
/** نسخ ملاحظة من الكتب: النص الأصلي، أو الترجمة، أو الاثنان معًا. */
async function copyNote(g, what) {
  const t = what === 'src' ? g.text : what === 'trans' ? g.trans.text : `${g.text}\n\n${g.trans.text}`;
  const label = what === 'src' ? 'النص الأصلي' : what === 'trans' ? 'الترجمة' : 'النص الأصلي والترجمة';
  try { await navigator.clipboard.writeText(t); toast(`نُسخ ${label}.`); } catch { toast('تعذّر النسخ.'); }
}
let copyMenuEl = null, metaWin = null;
const closeCopyMenu = () => { copyMenuEl?.remove(); copyMenuEl = null; };
document.addEventListener('pointerdown', (e) => { if (copyMenuEl && !copyMenuEl.contains(e.target) && !e.target.closest('.copy-btn')) closeCopyMenu(); }, true);
/** زر النسخ في مربع الملاحظة: بلا ترجمة ينسخ النص مباشرة، ومعها يعرض قائمة الاختيار. */
function copyBtn(g, extra = '') {
  return el('button', { class: 'icon-btn copy-btn ' + extra, 'aria-label': 'نسخ', title: g.trans ? 'نسخ النص الأصلي أو الترجمة أو الاثنين' : 'نسخ النص', 'aria-haspopup': g.trans ? 'menu' : null,
    onclick: (e) => {
      e.stopPropagation();
      if (!g.trans) return copyNote(g, 'src');
      const was = copyMenuEl?.dataset.group === g.group; closeCopyMenu(); if (was) return;
      const m = el('div', { class: 'copy-menu', role: 'menu', 'data-group': g.group },
        ...[['src', 'النص الأصلي'], ['trans', 'الترجمة'], ['both', 'الاثنان معًا']].map(([k, l]) =>
          el('button', { role: 'menuitem', onclick: () => { closeCopyMenu(); copyNote(g, k); } }, icon('copy'), l)));
      document.body.append(m); copyMenuEl = m;
      const r = e.currentTarget.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
      m.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left)) + 'px';
      m.style.top = (r.bottom + h + 6 < innerHeight ? r.bottom + 6 : Math.max(8, r.top - h - 6)) + 'px';
    } }, icon('copy'));
}
/** التظليل كاملًا: النص الأصلي والترجمة والملاحظة، في جزء يُمرَّر، مع فتحه في الكتاب. */
function annoDetail(host, g) {
  const b = S.books.find((x) => x.id === g.bookId), ms = S.marks.filter((m) => m.group === g.group);
  const copy = async (t, what) => { try { await navigator.clipboard.writeText(t); toast(`نُسخ ${what}.`); } catch { toast('تعذّر النسخ.'); } };
  const ta = el('textarea', { class: 'anno-note-in', placeholder: 'اكتب ملاحظتك على هذا النص… (تُحفظ تلقائيًا)', 'aria-label': 'ملاحظتك', value: g.note || '' });
  ta.addEventListener('input', () => {
    for (const m of ms) { m.note = ta.value; saveLater('mark:' + m.id, () => Store.put('marks', m.id, m), 400); }
    saveLater('annonote', () => changed('marks'), 800);
  });
  const dirOf = (t) => (isArabic(t) ? 'rtl' : 'ltr');
  host.append(
    el('div', { class: 'editor-bar' },
      el('div', { class: 'anno-head' }, el('b', {}, b?.title || 'كتاب محذوف'), el('small', { class: 'muted' }, `صفحة ${pgText(b, g.page)} · ${g.style === 'underline' ? 'تسطير' : 'تظليل'} ${COLOR_NAMES[g.color] || ''}`)),
      g.trans ? el('button', { class: 'btn', onclick: () => copyNote(g, 'both') }, icon('copy'), 'نسخ النصين') : null,
      b ? el('button', { class: 'btn primary', onclick: () => openReader(g.bookId, g.page, !g.rects) }, icon('back'), 'فتح في الكتاب') : null),
    el('div', { class: 'editor-scroll anno-detail', 'data-color': g.color },
      el('section', {},
        el('div', { class: 'ad-label' }, el('span', {}, 'النص الأصلي'), el('button', { class: 'icon-btn', title: 'نسخ', 'aria-label': 'نسخ النص الأصلي', onclick: () => copy(g.text, 'النص الأصلي') }, icon('copy'))),
        el('blockquote', { class: 'ad-src', dir: dirOf(g.text) }, g.text)),
      g.trans ? el('section', {},
        el('div', { class: 'ad-label' }, el('span', {}, `الترجمة · ${g.trans.engine}`), el('button', { class: 'icon-btn', title: 'نسخ', 'aria-label': 'نسخ الترجمة', onclick: () => copy(g.trans.text, 'الترجمة') }, icon('copy'))),
        el('div', { class: 'ad-trans', dir: g.trans.to === 'ar' ? 'rtl' : 'ltr', lang: g.trans.to }, g.trans.text)) : null,
      el('section', {}, el('div', { class: 'ad-label' }, el('span', {}, 'ملاحظتك')), ta)));
}
function buildEditor(host, note) {
  noteInks = []; activeInk = null;
  const touch = () => { note.updated = Date.now(); saveNote(note); };
  const title = el('input', { class: 'title-in', value: note.title, 'aria-label': 'عنوان الملاحظة', id: 'noteTitle' });
  title.addEventListener('input', () => { note.title = title.value; touch(); saveLater('notes-list', () => changed('notes'), 800); });
  const drawing = S.noteMode === 'draw';
  let delStage = false;
  const delBtn = el('button', { class: 'btn ghost danger', onclick: () => {
    if (!delStage) { delStage = true; delBtn.lastChild.textContent = 'اضغط مرة أخرى للحذف'; setTimeout(() => { delStage = false; if (delBtn.isConnected) delBtn.lastChild.textContent = 'حذف'; }, 3000); return; }
    S.notes = S.notes.filter((n) => n.id !== note.id); Store.del('notes', note.id);
    note.pages.forEach((p) => Store.del('ink', 'np:' + p.id, true)); S.noteId = null; changed('notes'); renderNotes(); toast('حُذفت الملاحظة.');
  } }, icon('trash'), el('span', {}, 'حذف'));
  const bar = el('div', { class: 'editor-bar' }, title,
    el('div', { class: 'seg', role: 'group', 'aria-label': 'وضع الإدخال' },
      el('button', { 'aria-pressed': String(!drawing), onclick: () => { S.noteMode = 'type'; renderNotes(); } }, 'كتابة'),
      el('button', { 'aria-pressed': String(drawing), onclick: () => { S.noteMode = 'draw'; renderNotes(); } }, 'رسم بالقلم')),
    el('div', { class: 'seg', role: 'group', 'aria-label': 'نوع الورق' },
      ...[['lined', 'مسطّر'], ['grid', 'مربعات'], ['plain', 'سادة']].map(([k, l]) => el('button', { 'aria-pressed': String(note.paper === k), onclick: () => { note.paper = k; touch(); host.querySelectorAll('.note-page').forEach((p) => p.dataset.paper = k); bar.querySelectorAll('[data-paper-btn]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.paperBtn === k))); }, 'data-paper-btn': k }, l))),
    delBtn);
  const scroll = el('div', { class: 'editor-scroll' });
  if (drawing) { const pb = penBar(() => activeInk || noteInks[0]); pb.style.cssText = 'position:sticky;top:0;transform:none;left:auto;margin:0 auto 18px;width:max-content'; scroll.append(pb); }
  const ro = new ResizeObserver((ents) => ents.forEach((en) => en.target._ink?.resize()));
  note.pages.forEach((pg, i) => {
    const ta = el('textarea', { 'aria-label': `نص الصفحة ${i + 1}`, placeholder: i === 0 ? 'اكتب هنا…' : '', value: pg.text, readonly: drawing });
    ta.addEventListener('input', () => { pg.text = ta.value; touch(); });
    const inkHost = el('div');
    const page = el('div', { class: 'note-page', 'data-paper': note.paper }, ta, inkHost, el('div', { class: 'page-no' }, `${i + 1}`));
    if (note.pages.length > 1) page.append(el('button', { class: 'icon-btn del-page', 'aria-label': 'حذف الصفحة', title: 'حذف الصفحة', onclick: () => { const [gone] = note.pages.splice(i, 1); Store.del('ink', 'np:' + gone.id, true); touch(); renderNotes(); } }, icon('trash')));
    const ink = new Ink(inkHost, { blend: false, onStart: (k) => { activeInk = k; }, onCommit: (s) => { pg.strokes = s.slice(); saveNoteInk(pg); touch(); } });
    ink.load(pg.strokes); ink.setEnabled(drawing); page._ink = ink; noteInks.push(ink);
    ro.observe(page); scroll.append(page);
  });
  scroll.append(el('div', { style: 'text-align:center' }, el('button', { class: 'btn', onclick: () => { note.pages.push({ id: uid(), text: '', strokes: [] }); touch(); renderNotes(); requestAnimationFrame(() => { const s = $('.editor-scroll'); s && (s.scrollTop = s.scrollHeight); }); } }, icon('plus'), 'صفحة جديدة')));
  host.append(bar, scroll);
}

// ---------- Stats ----------
function lastDays(n) { const out = []; const d = new Date(); d.setHours(12); for (let i = n - 1; i >= 0; i--) { const x = new Date(d); x.setDate(d.getDate() - i); out.push(x); } return out; }
function streak() {
  let s = 0; const d = new Date(); d.setHours(12);
  if (!((S.daily[dayKey(d)]?.sec || 0) >= 60)) d.setDate(d.getDate() - 1);
  while ((S.daily[dayKey(d)]?.sec || 0) >= 60) { s++; d.setDate(d.getDate() - 1); }
  return s;
}
function niceMax(v) { if (v <= 5) return 5; const p = Math.pow(10, Math.floor(Math.log10(v))); for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p; return v; }
function barChart(days) {
  const W = 640, H = 230, padL = 36, padR = 8, padT = 22, padB = 40, n = days.length;
  const vals = days.map((d) => (S.daily[dayKey(d)]?.sec || 0) / 60);
  const max = niceMax(Math.max(...vals, 1));
  const iw = W - padL - padR, ih = H - padT - padB, bw = iw / n;
  const svg = el('svg', { class: 'chart', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'دقائق القراءة في آخر 14 يومًا' });
  for (const t of [0, max / 2, max]) {
    const y = padT + ih - (t / max) * ih;
    svg.append(el('line', { class: 'grid', x1: padL, x2: W - padR, y1: y, y2: y }));
    svg.append(el('text', { x: padL - 6, y: y + 4, 'text-anchor': 'end' }, fmt(t)));
  }
  days.forEach((d, i) => {
    // الزمن يجري من اليمين إلى اليسار: الأقدم يمينًا واليوم يسارًا
    const x = padL + (n - 1 - i) * bw, v = vals[i], h = (v / max) * ih, y = padT + ih - h;
    const today = i === n - 1;
    svg.append(el('rect', { class: 'bar' + (today ? ' today' : ''), x: x + bw * 0.18, y, width: bw * 0.64, height: Math.max(h, v > 0 ? 2 : 0), rx: 3 }));
    if (v >= 1) svg.append(el('text', { class: 'val', x: x + bw / 2, y: y - 6, 'text-anchor': 'middle' }, fmt(v)));
    if (i % 2 === (n - 1) % 2) {
      svg.append(el('text', { x: x + bw / 2, y: H - padB + 18, 'text-anchor': 'middle' }, today ? 'اليوم' : d.toLocaleDateString('ar-u-nu-latn', { weekday: 'short' })));
      svg.append(el('text', { x: x + bw / 2, y: H - padB + 34, 'text-anchor': 'middle' }, fmt(d.getDate())));
    }
  });
  return svg;
}
function renderStats() {
  const days7 = lastDays(7), days14 = lastDays(14);
  const sum = (days, f) => days.reduce((a, d) => a + f(S.daily[dayKey(d)] || { sec: 0, pages: [] }), 0);
  const weekMin = sum(days7, (r) => r.sec) / 60;
  const prevWeekMin = lastDays(14).slice(0, 7).reduce((a, d) => a + (S.daily[dayKey(d)]?.sec || 0), 0) / 60;
  const weekPages = sum(days7, (r) => r.pages.length);
  const groups = groupMarks();
  const tile = (k, v, unit, extra) => el('div', { class: 'tile' }, el('div', { class: 'k' }, k), el('div', { class: 'v' }, fmt(v), unit ? el('small', {}, unit) : null), extra ? el('div', { class: 'muted', style: 'font-size:12.5px' }, extra) : null);
  const delta = weekMin - prevWeekMin;
  const books = [...S.books].sort((a, b) => (b.seen.length / b.pages) - (a.seen.length / a.pages));
  const byColor = Object.keys(COLORS).map((c) => [c, groups.filter((g) => g.color === c).length]);
  const totalMarks = groups.length || 1;
  const colorNames = { yellow: 'أصفر', green: 'أخضر', pink: 'وردي', blue: 'أزرق' };
  const view = el('div', { class: 'view' }, el('div', { class: 'view-inner' },
    el('div', { class: 'view-head' }, el('div', {}, el('h1', {}, 'إحصائيات القراءة'), el('div', { class: 'sub' }, 'تتحدّث تلقائيًا أثناء القراءة والتظليل والكتابة.'))),
    el('div', { class: 'tiles' },
      tile('القراءة هذا الأسبوع', weekMin, 'دقيقة', prevWeekMin || weekMin ? `${delta >= 0 ? '+' : '−'}${fmt(Math.abs(delta))} عن الأسبوع الماضي` : null),
      tile('صفحات هذا الأسبوع', weekPages, 'صفحة'),
      tile('أيام متتالية', streak(), 'يوم', 'يُحتسب اليوم بدقيقة قراءة واحدة على الأقل'),
      tile('التظليلات', groups.length, null, `${fmt(groups.filter((g) => g.note).length)} منها بملاحظة`),
      tile('الملاحظات', S.notes.length, null, `${fmt(S.notes.reduce((a, n) => a + n.pages.length, 0))} صفحة في الدفتر`)),
    el('div', { class: 'cards' },
      el('div', { class: 'card', style: 'grid-column:1/-1' }, el('h2', {}, 'دقائق القراءة يوميًا'), el('div', { class: 'hint' }, 'آخر 14 يومًا. العمود الداكن هو اليوم.'), el('div', { style: 'overflow-x:auto' }, barChart(days14))),
      el('div', { class: 'card' }, el('h2', {}, 'التقدّم في الكتب'), el('div', { class: 'hint' }, 'نسبة الصفحات التي فُتحت من كل كتاب.'),
        books.length ? books.map((b) => {
          const pct = Math.round((b.seen.length / b.pages) * 100);
          return el('div', { class: 'pbar' }, el('div', { class: 't' }, b.title), el('div', { class: 'n' }, `${pct}% · ${fmt(b.seen.length)}/${fmt(b.pages)} · ${fmt((b.secs || 0) / 60)} د`), el('div', { class: 'track' }, el('i', { style: `width:${pct}%` })));
        }) : el('p', { class: 'muted' }, 'أضف كتابًا لترى تقدّمك.')),
      el('div', { class: 'card' }, el('h2', {}, 'التظليلات حسب اللون'), el('div', { class: 'hint' }, 'استخدم الألوان لتصنيف ما تقرؤه: تعريفات، أفكار، أسئلة…'),
        byColor.map(([c, v]) => el('div', { class: 'pbar' }, el('div', { class: 't' }, colorNames[c]), el('div', { class: 'n' }, fmt(v)), el('div', { class: 'track' }, el('i', { style: `width:${(v / totalMarks) * 100}%;background:${COLORS[c]}` })))))),
  ));
  const keep = main.querySelector('.view')?.scrollTop || 0;
  main.replaceChildren(view); view.scrollTop = keep;
}

// ---------- Settings ----------
function renderSettings() {
  const st = S.settings;
  const seg = (opts, cur, set) => el('div', { class: 'seg' }, ...opts.map(([k, l]) => el('button', { 'aria-pressed': String(cur === k), onclick: () => { set(k); saveSettings(); renderSettings(); } }, l)));
  const usage = el('span', { class: 'muted num', style: 'font-size:14px' }, '');
  if (Cloud.ok) cap('assets').then((a) => a?.list()).then((r) => { if (r?.usage) usage.textContent = `الكتب المرفوعة: ${fmt(r.usage.bytes / 1048576)} م.ب من ${fmt(r.usage.maxBytes / 1048576)} م.ب`; }).catch(() => {});
  else navigator.storage?.estimate?.().then((e) => { usage.textContent = `المستخدم ${(e.usage / 1048576).toFixed(1)} م.ب`; }).catch(() => {});
  const view = el('div', { class: 'view' }, el('div', { class: 'view-inner' },
    el('div', { class: 'view-head' }, el('div', {}, el('h1', {}, 'الإعدادات'), el('div', { class: 'sub' }, Cloud.ok ? 'كل التغييرات تُحفظ فورًا في حسابك.' : 'كل التغييرات تُحفظ فورًا على هذا الجهاز.'))),
    el('div', { class: 'settings' },
      el('div', { class: 'set-row' }, el('div', { class: 'l' }, el('b', {}, 'مكان الحفظ'),
        el('span', {}, Cloud.ok ? 'حسابك في Claude. تبقى مكتبتك بعد إغلاق التطبيق وتظهر على أجهزتك الأخرى. ملفات PDF حتى 20 م.ب تُرفع إلى حسابك، والأكبر تبقى على الجهاز الذي أُضيفت منه.'
          : 'على هذا الـ iPad نفسه، وتبقى بعد إغلاق التطبيق. لا تحذف التطبيق من الشاشة الرئيسية لأن حذفه يحذف مكتبته، وصدّر نسخة احتياطية من حين لآخر.')), usage),
      el('div', { class: 'set-row theme-row' }, el('div', { class: 'l' }, el('b', {}, 'ثيم التطبيق'), el('span', {}, 'ألوان التطبيق كله. شكل الرفوف نفسها تختاره من زر «تخصيص» في المكتبة.'),
        themePicker(renderSettings))),
      el('div', { class: 'set-row' }, el('div', { class: 'l' }, el('b', {}, 'عرض الصفحات'), el('span', {}, 'التلقائي يعرض صفحتين متقابلتين حين يكون الـ iPad أفقيًا، وصفحة واحدة حين يكون عموديًا.')),
        seg([['auto', 'تلقائي'], ['single', 'صفحة واحدة'], ['double', 'صفحتان']], st.pageMode, (k) => { st.pageMode = k; })),
      el('div', { class: 'set-row' }, el('div', { class: 'l' }, el('b', {}, 'قلب الصفحة'), el('span', {}, 'الواقعي ينحني كالورق ويتبع إصبعك حين تسحب طرف الصفحة.')),
        seg([['curl', 'واقعي'], ['slide', 'انزلاق'], ['none', 'دون حركة']], st.turnAnim, (k) => { st.turnAnim = k; })),
      translationSettings(),
      el('div', { class: 'set-row' }, el('div', { class: 'l' }, el('b', {}, 'لغة الترجمة'), el('span', {}, 'يُترجم النص العربي إليها، ويُترجم غير العربي إلى العربية.')),
        seg([['en', 'الإنجليزية'], ['fr', 'الفرنسية'], ['es', 'الإسبانية'], ['tr', 'التركية']], st.translateTo, (k) => { st.translateTo = k; })),
      !window.claude ? null : el('div', { class: 'set-row' }, el('div', { class: 'l' }, el('b', {}, 'محرّك استخراج النص'), el('span', {}, 'المحلي يعمل دون إنترنت ولا يرسل الصفحة. Claude أدقّ مع الخطوط العربية الصعبة.')),
        seg([['local', 'على الجهاز'], ['claude', 'Claude']], st.ocrEngine, (k) => { st.ocrEngine = k; })),
      el('div', { class: 'set-row' }, el('div', { class: 'l' }, el('b', {}, 'الرسم بـ Apple Pencil فقط'), el('span', {}, 'يتجاهل لمس الإصبع وراحة اليد أثناء الكتابة، ويبقى الإصبع لتقليب الصفحات.')),
        seg([[true, 'مفعّل'], [false, 'الإصبع يرسم أيضًا']], st.penOnly, (k) => { st.penOnly = k; })),
      el('div', { class: 'set-row' }, el('div', { class: 'l' }, el('b', {}, 'ضبط الأشكال تلقائيًا'), el('span', {}, 'ارسم خطًا أو دائرة أو مستطيلًا أو مثلثًا، ثم أبقِ القلم ثابتًا على الشاشة لحظة دون رفعه: يتحوّل إلى شكل مضبوط. الخط المضبوط يبقى طرفه تابعًا للقلم حتى ترفعه.')),
        seg([[true, 'مفعّل'], [false, 'متوقف']], st.inkShapes !== false, (k) => { st.inkShapes = k; })),
      el('div', { class: 'set-row' }, el('div', { class: 'l' }, el('b', {}, 'تشخيص القلم'), el('span', {}, 'يعرض في زاوية الشاشة ما يصل من Apple Pencil عند الكتابة والثبات. فعّله، ثم افتح كتابًا وارسم خطًا وأبقِ القلم ثابتًا، والتقط صورة للشاشة.')),
        seg([[true, 'مفعّل'], [false, 'متوقف']], !!st.inkDiag, (k) => { st.inkDiag = k; inkDiag.on = k; if (!k) inkDiag.el?.remove(); })),
      el('div', { class: 'set-row' }, el('div', { class: 'l' }, el('b', {}, 'إصدار التطبيق'), el('span', { dir: 'ltr', class: 'num' }, APP_VERSION))),
      el('div', { class: 'set-row' }, el('div', { class: 'l' }, el('b', {}, 'تحسين خط اليد'), el('span', {}, 'ينعّم رجفة اليد في الكتابة العربية واللاتينية، وبعد توقفك لحظة يقوّم السطر المائل ويقرّب كلماته من خط واحد.')),
        seg([[true, 'مفعّل'], [false, 'متوقف']], st.inkRefine !== false, (k) => { st.inkRefine = k; })),
      el('div', { class: 'set-row' }, el('div', { class: 'l' }, el('b', {}, 'حجم خط النص المستخرج'), el('span', { class: 'num' }, `${st.readSize} بكسل`)),
        el('div', { class: 'row' }, el('button', { class: 'btn', onclick: () => { setReadSize(-2); renderSettings(); } }, 'أصغر'), el('button', { class: 'btn', onclick: () => { setReadSize(2); renderSettings(); } }, 'أكبر'))),
      el('div', { class: 'set-row' }, el('div', { class: 'l' }, el('b', {}, 'نسخة احتياطية'), el('span', {}, 'تصدير الملاحظات والتظليلات والكتابة بالقلم والإحصائيات في ملف واحد. ملفات PDF نفسها لا تُضمَّن.')),
        el('div', { class: 'row' }, el('button', { class: 'btn', onclick: exportBackup }, 'تصدير'), el('button', { class: 'btn', onclick: () => $('#backupIn').click() }, 'استيراد'))),
      el('div', { class: 'set-row' }, el('div', { class: 'l' }, el('b', {}, 'على iPad'), el('span', {}, isInstalled() ? 'التطبيق مثبّت على الشاشة الرئيسية ويعمل دون إنترنت.' : 'افتح رابط التطبيق في Safari، ثم «مشاركة» ← «إضافة إلى الشاشة الرئيسية». يفتح بعدها مباشرة بملء الشاشة ويعمل دون إنترنت.')))),
  ));
  main.replaceChildren(view);
}
function translationSettings() {
  const st = S.settings;
  const key = el('input', { class: 'input', type: 'password', id: 'claudeKey', placeholder: 'sk-ant-…', value: st.claudeKey, autocomplete: 'off', spellcheck: 'false', 'aria-label': 'مفتاح Claude API', style: 'max-width:280px;direction:ltr' });
  const status = el('span', { class: 'muted', style: 'font-size:13px' }, st.claudeKey ? 'المفتاح محفوظ على هذا الجهاز فقط.' : 'بلا مفتاح: تظهر ترجمة سريعة في النافذة نفسها.');
  const save = () => { st.claudeKey = key.value.trim(); saveSettings(); status.textContent = st.claudeKey ? 'حُفظ المفتاح على هذا الجهاز فقط.' : 'أُزيل المفتاح.'; };
  key.addEventListener('change', save);
  const test = el('button', { class: 'btn', onclick: async () => {
    save(); if (!st.claudeKey) return;
    status.textContent = 'جارٍ الاختبار…';
    try { const r = await translateClaudeApi('sovereignty', 'ar', () => {}); status.textContent = `يعمل. مثال: sovereignty ← ${r.split('\n')[0].slice(0, 40)}`; }
    catch (e) { status.textContent = `لم ينجح: ${e.reason || 'خطأ غير متوقع'}.`; }
  } }, 'اختبار');
  // DeepL: الخيار الثاني بمفتاح القارئ
  const dkey = el('input', { class: 'input', type: 'password', placeholder: 'مفتاح DeepL API', value: st.deeplKey || '', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'مفتاح DeepL API', style: 'max-width:280px;direction:ltr' });
  const dstatus = el('span', { class: 'muted', style: 'font-size:13px' }, st.deeplKey ? 'مفتاح DeepL محفوظ على هذا الجهاز فقط.' : 'اختياري.');
  const dsave = () => { st.deeplKey = dkey.value.trim(); saveSettings(); dstatus.textContent = st.deeplKey ? 'حُفظ مفتاح DeepL.' : 'أُزيل مفتاح DeepL.'; };
  dkey.addEventListener('change', dsave);
  const dtest = el('button', { class: 'btn', onclick: async () => {
    dsave(); if (!st.deeplKey) return;
    dstatus.textContent = 'جارٍ الاختبار…';
    try { const r = await translateDeepL('sovereignty', 'ar'); dstatus.textContent = `يعمل. مثال: sovereignty ← ${r.slice(0, 40)}`; }
    catch (e) { dstatus.textContent = `لم ينجح: ${e.reason || 'خطأ غير متوقع'}.`; }
  } }, 'اختبار');
  const auto = el('div', { class: 'seg', style: 'margin-top:10px' }, ...[[true, 'الترجمة الآلية مفعّلة'], [false, 'عند الضغط على «ترجمة»']].map(([k, l]) =>
    el('button', { 'aria-pressed': String(!!st.autoTranslate === k), onclick: () => { st.autoTranslate = k; saveSettings(); renderSettings(); } }, l)));
  return el('div', { class: 'set-row' },
    el('div', { class: 'l' }, el('b', {}, 'الترجمة: المساعد الأكاديمي أولًا، ثم DeepL، ثم Google'),
      el('span', {}, 'يترجم المساعد الأكاديمي بمصطلحات العلوم السياسية والعلاقات الدولية والدراسات الأمنية والقانون الدولي، داخل نافذة مصغّرة فوق الصفحة. يحتاج مفتاح Claude API (من console.anthropic.com)؛ وإن لم يتوفر أو تعذّر انتقلت الترجمة إلى DeepL إن أضفت مفتاحه، ثم إلى Google. ومن نافذة الترجمة تحفظ الترجمة ملاحظةً باللون الذي تختاره.'),
      el('div', { class: 'row', style: 'margin-top:10px' }, key, test), status,
      el('div', { class: 'row', style: 'margin-top:10px' }, dkey, dtest), dstatus,
      el('div', { style: 'margin-top:12px;font-size:14px' }, 'الترجمة الآلية للنص المحدد (أو من زر الترجمة في شريط القارئ):'), auto));
}
async function exportBackup() {
  const dump = { app: 'raff', version: 1, at: new Date().toISOString(), settings: { ...S.settings, claudeKey: '', deeplKey: '', zoteroKey: '' }, books: S.books, shelves: S.shelves, notes: S.notes, marks: S.marks, daily: Object.values(S.daily), ink: {}, ocr: {} };
  for (const s of ['ink', 'ocr']) for (const k of await Store.keys(s)) dump[s][k] = await Store.get(s, k);
  const data = JSON.stringify(dump);
  const dl = await cap('downloads');
  if (!dl) {
    const file = new File([data], `raff-backup-${dayKey()}.json`, { type: 'application/json' });
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'نسخة رفّ الاحتياطية' }); toast('اختر «حفظ في الملفات» لحفظ النسخة.'); return; }
    } catch (e) { if (e?.name === 'AbortError') return; }
    const a = el('a', { href: URL.createObjectURL(file), download: file.name }); document.body.append(a); a.click(); a.remove();
    toast('صُدّرت النسخة الاحتياطية.');
    return;
  }
  try { await dl.save({ filename: `raff-backup-${dayKey()}.json`, data: new Blob([data], { type: 'application/json' }) }); toast('صُدّرت النسخة الاحتياطية.'); }
  catch (e) { if (e?.code !== 'declined') toast('لم يكتمل التصدير.'); }
}
$('#backupIn').addEventListener('change', async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const d = JSON.parse(await f.text()); if (d.app !== 'raff') throw 0;
    for (const b of d.books || []) { const cur = S.books.find((x) => x.id === b.id); if (cur) { Object.assign(cur, b); await Store.put('books', b.id, cur); } }
    for (const n of d.notes || []) {
      n.pages.forEach((p) => { p.id ||= uid(); p.strokes ||= []; });
      S.notes = S.notes.filter((x) => x.id !== n.id).concat(n);
      await Store.put('notes', n.id, noteForSave(n));
      for (const p of n.pages) if (p.strokes.length) await Store.put('ink', 'np:' + p.id, p.strokes, true);
    }
    for (const m of d.marks || []) { S.marks = S.marks.filter((x) => x.id !== m.id).concat(m); await Store.put('marks', m.id, m); }
    for (const r of d.daily || []) { S.daily[r.date] = r; await Store.put('daily', r.date, r); }
    for (const s of ['ink', 'ocr']) for (const [k, v] of Object.entries(d[s] || {})) await Store.put(s, k, s === 'ink' ? unpackInk(v) : v, true);
    for (const sh of d.shelves || []) { S.shelves = S.shelves.filter((x) => x.id !== sh.id).concat(sh); await Store.put('shelves', sh.id, sh, true); }
    changed('import'); toast('استُعيدت النسخة الاحتياطية.'); showView(S.view);
  } catch { toast('الملف ليس نسخة احتياطية من رفّ.'); }
});

// ---------- Boot ----------
addEventListener('visibilitychange', () => { if (document.hidden) flushLater(); });
addEventListener('pagehide', flushLater);

/** أول تشغيل داخل Claude: ينقل ما كان محفوظًا في هذا المتصفح إلى حسابك. */
async function migrateLocalToCloud() {
  const [books, notes] = await Promise.all([Local.all('books'), Local.all('notes')]);
  if (!books.length && !notes.length) return false;
  for (const s of ['shelves', 'notes', 'marks', 'ocr', 'daily', 'ink']) {
    for (const k of await Local.keys(s)) {
      const v = await Local.get(s, k);
      if (v != null) await Cloud.put(s, k, s === 'ink' ? packInk(v) : v).catch(() => {});
    }
  }
  const settings = await Local.get('meta', 'settings');
  if (settings) await Cloud.put('meta', 'settings', settings).catch(() => {});
  for (const b of books) {
    const buf = await Local.get('files', b.id);
    if (buf && !b.assetId) await storeBookFile(b, buf);
    await Cloud.put('books', b.id, b).catch(() => {});
  }
  return true;
}

// ---------- Book details and Zotero ----------
// بيانات الكتاب (المؤلف، الناشر، التاريخ، الملخص…) تُحفظ مع الكتاب (b.meta)، وتُستخرج تلقائيًا
// من بيانات ملف PDF ومن رقم ISBN أو DOI في صفحاته، ثم تُرسل إلى Zotero عبر واجهته البرمجية، أو تُصدَّر بصيغة RIS.
const CREATOR_TYPES = [['author', 'مؤلف'], ['editor', 'محرّر'], ['translator', 'مترجم'], ['contributor', 'مساهم']];
const META_FIELDS = [
  ['publisher', 'دار النشر'], ['place', 'مكان النشر'], ['date', 'تاريخ النشر'], ['edition', 'الطبعة'],
  ['isbn', 'ISBN', 'ltr'], ['doi', 'DOI', 'ltr'], ['numPages', 'عدد الصفحات', 'ltr'], ['language', 'اللغة', 'ltr'],
  ['series', 'السلسلة'], ['url', 'الرابط', 'ltr'],
];
const bookMeta = (b) => (b.meta ||= { title: b.title, creators: [], language: b.dir === 'ltr' ? 'en' : 'ar' });
const ISBN_RE = /(?:ISBN(?:-1[03])?[:\s]*)?((?:97[89][-\s]?)?(?:\d[-\s]?){9}[\dXx])/g;
function findIsbn(text) {
  for (const m of text.matchAll(ISBN_RE)) {
    const d = m[1].replace(/[-\s]/g, '').toUpperCase();
    if (d.length === 13 && /^97[89]\d{10}$/.test(d)) { let t = 0; for (let i = 0; i < 12; i++) t += +d[i] * (i % 2 ? 3 : 1); if ((10 - (t % 10)) % 10 === +d[12]) return d; }
    if (d.length === 10 && /^\d{9}[\dX]$/.test(d)) { let t = 0; for (let i = 0; i < 10; i++) t += (d[i] === 'X' ? 10 : +d[i]) * (10 - i); if (t % 11 === 0) return d; }
  }
  return '';
}
const findDoi = (text) => (text.match(/\b10\.\d{4,9}\/[^\s"<>]+[^\s"<>.,;)]/) || [''])[0];
const toArabicDigits = (t) => t.replace(/[٠-٩]/g, (c) => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[۰-۹]/g, (c) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c));
/** نص الصفحات الأولى والأخيرة (حيث تكون صفحة الحقوق ورقم ISBN)، من طبقة النص أو من النص المستخرج بالتعرّف الضوئي. */
async function bookFrontText(b, pdf) {
  const pages = [...new Set([...Array(Math.min(8, b.pages)).keys()].map((i) => i + 1).concat([b.pages - 1, b.pages].filter((n) => n > 0)))];
  let out = '';
  for (const n of pages) {
    const tc = await pdf.getPage(n).then((p) => p.getTextContent()).catch(() => null);
    let t = tc ? tc.items.map((i) => i.str).join(' ') : '';
    if (t.trim().length < 20) { const rec = await Store.get('ocr', `${b.id}:${n}`); if (rec?.paras) t = rec.paras.join(' '); }
    out += '\n' + t;
  }
  return toArabicDigits(out);
}
async function lookupIsbn(isbn) {
  try {
    const j = await (await fetch(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}`)).json();
    const v = j.items?.[0]?.volumeInfo;
    if (v) return { title: [v.title, v.subtitle].filter(Boolean).join(': '), authors: v.authors || [], publisher: v.publisher, date: v.publishedDate, abstract: v.description, numPages: v.pageCount ? String(v.pageCount) : '', language: v.language, source: 'Google Books' };
  } catch {}
  try {
    const j = await (await fetch(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`)).json();
    const v = j[`ISBN:${isbn}`];
    if (v) return { title: [v.title, v.subtitle].filter(Boolean).join(': '), authors: (v.authors || []).map((a) => a.name), publisher: v.publishers?.[0]?.name, place: v.publish_places?.[0]?.name, date: v.publish_date, numPages: v.number_of_pages ? String(v.number_of_pages) : '', source: 'Open Library' };
  } catch {}
  return null;
}
async function lookupDoi(doi) {
  try {
    const m = (await (await fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`)).json()).message;
    return { title: m.title?.[0], authors: (m.author || []).map((a) => [a.given, a.family].filter(Boolean).join(' ')), publisher: m.publisher, date: (m.issued?.['date-parts']?.[0] || []).join('-'), abstract: (m.abstract || '').replace(/<[^>]+>/g, ''), source: 'Crossref' };
  } catch { return null; }
}
/** يملأ الحقول الفارغة فقط، فلا يُمحى ما كتبه القارئ. */
async function autofillMeta(b) {
  const meta = bookMeta(b), found = [];
  const pdf = R.book === b && R.pdf ? R.pdf : await pdfjsLib.getDocument({ data: await loadBookFile(b) }).promise;
  // الحقول الفارغة وحدها تُملأ، والعنوان ما لم يعدّله القارئ؛ وبيانات الفهارس (Google Books…) أدق من بيانات الملف
  const put = (k, v) => { if (v && !String(meta[k] || '').trim()) { meta[k] = String(v).trim(); return true; } return false; };
  const putAuthors = (list) => { if (list?.length && !meta.creators.some((c) => c.name?.trim())) meta.creators = list.map((name) => ({ type: 'author', name })); };
  const putTitle = (t) => { if (t && t.length > 3 && !meta.titleEdited) { meta.title = t; return true; } return false; };
  const text = await bookFrontText(b, pdf);
  const isbn = findIsbn(text), doi = findDoi(text);
  if (isbn) put('isbn', isbn);
  if (doi) put('doi', doi);
  const r = (meta.isbn && await lookupIsbn(meta.isbn.replace(/[-\s]/g, ''))) || (meta.doi && await lookupDoi(meta.doi));
  if (r) {
    putTitle(r.title); putAuthors(r.authors);
    ['publisher', 'place', 'date', 'numPages', 'language', 'abstract'].forEach((k) => put(k, r[k]));
    found.push(r.source);
  }
  try {
    const { info } = await pdf.getMetadata();
    let used = false;
    if (info?.Author) { const before = meta.creators.length; putAuthors(info.Author.split(/\s*[;،,&]\s*|\s+and\s+/).filter(Boolean)); used = used || meta.creators.length !== before; }
    if (!r && info?.Title && !/untitled|microsoft|\.(pdf|docx?)$/i.test(info.Title)) used = putTitle(info.Title) || used;
    if (info?.Subject) used = put('abstract', info.Subject) || used;
    if (used) found.unshift('بيانات ملف PDF');
  } catch {}
  put('numPages', String(b.pages || ''));
  saveBook(b);
  return { isbn, doi, found };
}
// تقسيم الاسم كما يتوقعه Zotero: الأسماء اللاتينية إلى اسم أول واسم عائلة، والعربية حقلًا واحدًا
function zoteroCreator(c) {
  const name = c.name.trim();
  if (name.includes(',')) { const [last, first] = name.split(',').map((x) => x.trim()); return { creatorType: c.type, lastName: last, firstName: first || '' }; }
  if (!isArabic(name) && name.includes(' ')) { const parts = name.split(/\s+/); return { creatorType: c.type, lastName: parts.pop(), firstName: parts.join(' ') }; }
  return { creatorType: c.type, name };
}
function zoteroItem(b) {
  const m = bookMeta(b);
  return {
    itemType: 'book', title: m.title || b.title, creators: m.creators.filter((c) => c.name?.trim()).map(zoteroCreator),
    abstractNote: m.abstract || '', series: m.series || '', edition: m.edition || '', place: m.place || '', publisher: m.publisher || '',
    date: m.date || '', numPages: m.numPages || '', language: m.language || '', ISBN: m.isbn || '', url: m.url || '',
    extra: m.doi ? `DOI: ${m.doi}` : '', tags: bookTags(b).map((tag) => ({ tag })),
    collections: S.settings.zoteroCollection ? [S.settings.zoteroCollection] : [],
  };
}
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** ملاحظة Zotero مرفقة بالكتاب: التظليلات مع صفحاتها، وترجماتها وملاحظات القارئ. */
function zoteroNoteHtml(b) {
  const gs = groupMarks().filter((g) => g.bookId === b.id).sort((x, y) => x.page - y.page);
  if (!gs.length) return '';
  const rows = gs.map((g) => `<blockquote dir="${isArabic(g.text) ? 'rtl' : 'ltr'}">${esc(g.text)}</blockquote>`
    + (g.trans ? `<p dir="${g.trans.to === 'ar' ? 'rtl' : 'ltr'}"><i>${esc(g.trans.text)}</i></p>` : '')
    + (g.note ? `<p>✎ ${esc(g.note)}</p>` : '') + `<p><small>(ص ${esc(pgText(b, g.page))})</small></p>`);
  return `<h1>تظليلات وملاحظات «${esc(bookMeta(b).title || b.title)}» من رفّ</h1>` + rows.join('<hr/>');
}
async function zoteroFetch(path, opts = {}) {
  const res = await fetch(`https://api.zotero.org${path}`, { ...opts, headers: { 'Zotero-API-Key': S.settings.zoteroKey, 'Zotero-API-Version': '3', 'Content-Type': 'application/json', ...(opts.headers || {}) } });
  return res;
}
/** يتحقق من المفتاح ويعرف رقم مكتبة المستخدم منه، ويجلب مجموعاته. */
async function zoteroConnect() {
  let res;
  try { res = await zoteroFetch(`/keys/${encodeURIComponent(S.settings.zoteroKey)}`); } catch { throw Object.assign(new Error('net'), { reason: 'تعذّر الاتصال بـ Zotero' }); }
  if (!res.ok) throw Object.assign(new Error('key'), { reason: res.status === 403 || res.status === 404 ? 'مفتاح Zotero غير صالح' : `خطأ ${res.status}` });
  const k = await res.json();
  if (!k.access?.user?.write) throw Object.assign(new Error('perm'), { reason: 'المفتاح لا يسمح بالكتابة؛ فعّل «Allow write access» عند إنشائه' });
  S.settings.zoteroUser = String(k.userID); saveSettings();
  const cols = await (await zoteroFetch(`/users/${k.userID}/collections?limit=100`)).json().catch(() => []);
  return { user: k.username, collections: (Array.isArray(cols) ? cols : []).map((c) => ({ key: c.key, name: c.data.name })) };
}
/** ينشئ العنصر أو يحدّثه إن أُرسل من قبل، ثم الملاحظة المرفقة. */
async function zoteroSend(b, withNotes) {
  if (!S.settings.zoteroUser) await zoteroConnect();
  const base = `/users/${S.settings.zoteroUser}/items`, z = b.zotero || {};
  const upsert = async (key, version, data) => {
    if (key) {
      let res = await zoteroFetch(`${base}/${key}`, { method: 'PATCH', headers: { 'If-Unmodified-Since-Version': String(version || 0) }, body: JSON.stringify(data) });
      if (res.status === 412) { // تغيّر في Zotero منذ آخر إرسال: يُؤخذ رقم النسخة الحالي ويُعاد
        const cur = await (await zoteroFetch(`${base}/${key}`)).json();
        res = await zoteroFetch(`${base}/${key}`, { method: 'PATCH', headers: { 'If-Unmodified-Since-Version': String(cur.version) }, body: JSON.stringify(data) });
      }
      if (res.ok || res.status === 204) return { key, version: +(res.headers.get('Last-Modified-Version') || version) };
      if (res.status !== 404) throw Object.assign(new Error('patch'), { reason: `خطأ ${res.status} من Zotero` });
    }
    const res = await zoteroFetch(base, { method: 'POST', headers: { 'Zotero-Write-Token': [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('') }, body: JSON.stringify([data]) });
    const j = await res.json().catch(() => ({}));
    const ok = j.successful?.['0'];
    if (!res.ok || !ok) throw Object.assign(new Error('post'), { reason: j.failed?.['0']?.message || `خطأ ${res.status} من Zotero` });
    return { key: ok.key, version: ok.version };
  };
  const item = await upsert(z.key, z.version, zoteroItem(b));
  b.zotero = { ...z, ...item, at: Date.now() };
  const html = withNotes ? zoteroNoteHtml(b) : '';
  if (html) { const n = await upsert(z.noteKey, z.noteVersion, { itemType: 'note', parentItem: item.key, note: html }); b.zotero.noteKey = n.key; b.zotero.noteVersion = n.version; }
  saveBook(b);
  return { updated: !!z.key, notes: !!html };
}
/** بديل بلا مفتاح: ملف RIS يستورده Zotero (ومعظم برامج المراجع). */
function risOf(b) {
  const m = bookMeta(b), L = ['TY  - BOOK', `TI  - ${m.title || b.title}`];
  for (const c of m.creators.filter((c) => c.name?.trim())) L.push(`${c.type === 'editor' ? 'ED' : c.type === 'translator' ? 'A4' : 'AU'}  - ${c.name.trim()}`);
  const f = { PB: m.publisher, CY: m.place, PY: m.date, ET: m.edition, SN: m.isbn, DO: m.doi, LA: m.language, T2: m.series, UR: m.url, AB: m.abstract, SP: m.numPages };
  for (const [k, v] of Object.entries(f)) if (v) L.push(`${k}  - ${String(v).replace(/\s*\n\s*/g, ' ')}`);
  for (const t of bookTags(b)) L.push(`KW  - ${t}`);
  L.push('ER  - ');
  return L.join('\r\n') + '\r\n';
}
async function exportRis(b) {
  const name = `${(bookMeta(b).title || b.title).replace(/[\\/:*?"<>|]/g, '').slice(0, 60)}.ris`;
  const file = new File([risOf(b)], name, { type: 'application/x-research-info-systems' });
  try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
  const a = el('a', { href: URL.createObjectURL(file), download: name }); document.body.append(a); a.click(); a.remove();
  toast('صُدّر ملف RIS.');
}
/** نافذة بيانات الكتاب: تحرير الحقول، والاستخراج التلقائي، والإرسال إلى Zotero أو تصدير RIS. */
function openMetaSheet(b) {
  closeMenu();
  const meta = bookMeta(b);
  const status = el('div', { class: 'ms-status', role: 'status' });
  const say = (t, kind = '') => { status.textContent = t; status.dataset.kind = kind; };
  const field = (k, label, dir) => el('label', { class: 'ms-field' }, el('span', {}, label),
    el('input', { class: 'input', value: meta[k] || '', dir: dir || 'auto', oninput: (e) => { meta[k] = e.target.value; if (k === 'title') meta.titleEdited = true; saveBook(b); } }));
  const creatorsBox = el('div', { class: 'ms-creators' });
  const renderCreators = () => creatorsBox.replaceChildren(...meta.creators.map((c, i) => el('div', { class: 'ms-creator' },
    el('select', { class: 'sort-sel', 'aria-label': 'الصفة', onchange: (e) => { c.type = e.target.value; saveBook(b); } }, ...CREATOR_TYPES.map(([k, l]) => el('option', { value: k, selected: c.type === k }, l))),
    el('input', { class: 'input', value: c.name, dir: 'auto', placeholder: 'الاسم الكامل، أو: العائلة، الاسم', oninput: (e) => { c.name = e.target.value; saveBook(b); } }),
    el('button', { class: 'icon-btn', 'aria-label': 'حذف الاسم', onclick: () => { meta.creators.splice(i, 1); saveBook(b); renderCreators(); } }, icon('close')))),
    el('button', { class: 'btn ghost', onclick: () => { meta.creators.push({ type: 'author', name: '' }); renderCreators(); creatorsBox.querySelector('.ms-creator:last-of-type input')?.focus(); } }, icon('plus'), 'إضافة اسم'));
  renderCreators();
  const withNotes = el('input', { type: 'checkbox', checked: S.settings.zoteroNotes !== false, onchange: (e) => { S.settings.zoteroNotes = e.target.checked; saveSettings(); } });
  const zKey = el('input', { class: 'input', type: 'password', dir: 'ltr', placeholder: 'مفتاح Zotero API', value: S.settings.zoteroKey || '', autocomplete: 'off', spellcheck: 'false' });
  const colSel = el('select', { class: 'sort-sel', 'aria-label': 'المجموعة في Zotero', onchange: (e) => { S.settings.zoteroCollection = e.target.value; saveSettings(); } },
    el('option', { value: '' }, 'المكتبة الرئيسية'));
  const fillCols = (cols) => { colSel.replaceChildren(el('option', { value: '' }, 'المكتبة الرئيسية'), ...cols.map((c) => el('option', { value: c.key, selected: S.settings.zoteroCollection === c.key }, c.name))); };
  const connect = async () => {
    S.settings.zoteroKey = zKey.value.trim(); S.settings.zoteroUser = ''; saveSettings();
    if (!S.settings.zoteroKey) return say('أضف مفتاح Zotero أولًا.', 'err');
    say('جارٍ الاتصال بـ Zotero…');
    try { const r = await zoteroConnect(); fillCols(r.collections); say(`متصل بمكتبة ${r.user} في Zotero.`, 'ok'); }
    catch (e) { say(`لم ينجح الاتصال: ${e.reason || 'خطأ غير متوقع'}.`, 'err'); }
  };
  const floating = (S.settings.metaMode || 'docked') === 'float';
  const head = el('div', { class: 'sheet-head' }, el('h2', {}, 'بيانات الكتاب'),
    el('button', { class: 'icon-btn', 'aria-label': floating ? 'تثبيت على يمين الشاشة' : 'فصل في نافذة مستقلة', title: floating ? 'تثبيت على يمين الشاشة' : 'فصل في نافذة مستقلة',
      onclick: () => { S.settings.metaMode = floating ? 'docked' : 'float'; saveSettings(); close(true); openMetaSheet(b); } }, icon(floating ? 'pin' : 'float')),
    el('button', { class: 'icon-btn', 'aria-label': 'إغلاق', onclick: () => close() }, icon('close')));
  const sheet = el('aside', { class: 'sheet meta-win', role: 'dialog', 'aria-label': 'بيانات الكتاب' },
      head,
      el('div', { class: 'sheet-body' },
        el('div', { class: 'ms-auto' }, el('span', {}, 'يستخرج التطبيق البيانات من ملف PDF ومن رقم ISBN أو DOI في صفحاته الأولى، ويملأ الحقول الفارغة فقط.'),
          el('button', { class: 'btn', onclick: async (e) => {
            const btn = e.currentTarget; btn.disabled = true; say('جارٍ البحث في الكتاب…');
            try {
              const r = await autofillMeta(b); close(true); openMetaSheet(b);
              toast(r.found.length ? `مُلئت البيانات من: ${r.found.join('، ')}.` : r.isbn || r.doi ? `وُجد ${r.isbn ? 'ISBN ' + r.isbn : 'DOI'} لكن لم تُعثر على بياناته؛ أكملها يدويًا.` : 'لم يُعثر على ISBN أو DOI في الكتاب؛ أكمل البيانات يدويًا.');
            } catch { say('تعذّر الاستخراج الآن.', 'err'); btn.disabled = false; }
          } }, icon('zoom'), 'استخراج تلقائي')),
        field('title', 'العنوان'),
        el('div', { class: 'ms-field' }, el('span', {}, 'المؤلفون والمحررون والمترجمون'), creatorsBox),
        el('div', { class: 'ms-grid' }, ...META_FIELDS.map(([k, l, d]) => field(k, l, d))),
        el('label', { class: 'ms-field' }, el('span', {}, 'الملخص'),
          el('textarea', { class: 'input', rows: 5, dir: 'auto', value: meta.abstract || '', oninput: (e) => { meta.abstract = e.target.value; saveBook(b); } })),
        el('section', { class: 'ms-zotero' },
          el('h3', {}, 'Zotero'),
          el('p', { class: 'muted' }, 'أنشئ مفتاحًا من zotero.org/settings/keys مع تفعيل «Allow write access»، والصقه هنا مرة واحدة. يصل الكتاب إلى مكتبتك في Zotero على كل أجهزتك.'),
          el('div', { class: 'row' }, zKey, el('button', { class: 'btn', onclick: connect }, 'اتصال')),
          el('label', { class: 'ms-row' }, el('span', {}, 'المجموعة:'), colSel),
          el('label', { class: 'ms-row' }, withNotes, el('span', {}, 'إرسال تظليلاتي وترجماتها وملاحظاتي معه (ملاحظة مرفقة بالكتاب)')),
          b.zotero?.key ? el('p', { class: 'muted' }, `أُرسل من قبل في ${new Date(b.zotero.at).toLocaleDateString('ar-u-nu-latn')}؛ الإرسال مجددًا يحدّث العنصر نفسه.`) : null)),
      el('div', { class: 'sheet-foot' }, status,
        el('button', { class: 'btn', onclick: () => exportRis(b) }, 'تصدير RIS'),
        el('button', { class: 'btn primary', onclick: async (e) => {
          S.settings.zoteroKey = zKey.value.trim(); saveSettings();
          if (!S.settings.zoteroKey) return say('أضف مفتاح Zotero، أو استعمل «تصدير RIS».', 'err');
          const btn = e.currentTarget; btn.disabled = true; say('جارٍ الإرسال إلى Zotero…');
          try { const r = await zoteroSend(b, withNotes.checked); say(`${r.updated ? 'حُدّث' : 'أُضيف'} الكتاب في Zotero${r.notes ? ' مع تظليلاته وملاحظاته' : ''}.`, 'ok'); }
          catch (err) { say(`لم يُرسل: ${err.reason || 'تعذّر الاتصال بـ Zotero'}.`, 'err'); }
          btn.disabled = false;
        } }, 'إرسال إلى Zotero')));
  // مثبّتة على يمين الشاشة (تُفسح لها صفحات الكتاب مكانًا)، أو نافذة مستقلة تُسحب ويتغيّر حجمها
  const inReader = !readerEl.hidden && R.els;
  const close = (switching) => {
    sheet.remove(); document.removeEventListener('keydown', onKey); metaWin = null;
    R.els?.stage.classList.remove('meta-docked');
    if (!switching && S.view === 'library' && readerEl.hidden) renderLibrary();
  };
  const onKey = (e) => { if (e.key === 'Escape' && !e.target.closest?.('input, textarea')) close(); };
  document.addEventListener('keydown', onKey);
  metaWin?.close(true);
  metaWin = { close, book: b };
  if (floating) {
    sheet.classList.add('is-float');
    const f = S.settings.metaRect || { x: 24, y: 80, w: 420, h: Math.min(680, innerHeight - 120) };
    const w = Math.max(320, Math.min(innerWidth - 16, f.w)), h = Math.max(320, Math.min(innerHeight - 16, f.h));
    sheet.style.cssText = `left:${Math.max(8, Math.min(innerWidth - w - 8, f.x))}px;top:${Math.max(8, Math.min(innerHeight - h - 8, f.y))}px;width:${w}px;height:${h}px`;
    const saveRect = () => { const r = sheet.getBoundingClientRect(); if (r.width) { S.settings.metaRect = { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; saveSettings(); } };
    head.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button') || e.button > 0) return;
      e.preventDefault();
      const r = sheet.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY;
      try { head.setPointerCapture(e.pointerId); } catch {}
      const mv = (ev) => {
        sheet.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, r.left + ev.clientX - x0)) + 'px';
        sheet.style.top = Math.max(8, Math.min(innerHeight - r.height - 8, r.top + ev.clientY - y0)) + 'px';
      };
      const up = () => { head.removeEventListener('pointermove', mv); head.removeEventListener('pointerup', up); head.removeEventListener('pointercancel', up); saveRect(); };
      head.addEventListener('pointermove', mv); head.addEventListener('pointerup', up); head.addEventListener('pointercancel', up);
    });
    new ResizeObserver(debounce(() => { if (sheet.isConnected) saveRect(); }, 300)).observe(sheet);
    document.body.append(sheet);
  } else if (inReader) {
    sheet.classList.add('is-docked');
    R.els.body.append(sheet); R.els.stage.classList.add('meta-docked');
  } else {
    sheet.classList.add('is-docked', 'in-app');
    document.body.append(sheet);
  }
  if (S.settings.zoteroKey && S.settings.zoteroUser) zoteroConnect().then((r) => fillCols(r.collections)).catch(() => {});
}

if ('serviceWorker' in navigator && location.protocol !== 'file:' && !window.claude) {
  const hadController = !!navigator.serviceWorker.controller;
  const reg = navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch((e) => console.warn('sw', e));
  // يُبحث عن تحديث كلما عاد التطبيق إلى الواجهة (التطبيق المثبّت على iPad لا يُعاد فتحه من الصفر غالبًا)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.then((r) => r?.update()).catch(() => {}); });
  // عند نزول تحديث جديد يُعاد تحميل التطبيق ليعمل بالنسخة الجديدة؛ وداخل كتاب يُعرض زر للتحديث
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return;
    if (R.book == null) location.reload();
    else toast('نزل تحديث جديد للتطبيق.', { label: 'تحديث الآن', fn: () => { flushLater(); location.reload(); } });
  });
}
(async function boot() {
  navigator.storage?.persist?.().catch(() => {});
  main.replaceChildren(el('div', { class: 'empty' }, 'جارٍ تحميل مكتبتك…'));
  await Local.open();
  if (await Cloud.init()) {
    const [cb, cn] = await Promise.all([Cloud.keys('books').catch(() => []), Cloud.keys('notes').catch(() => [])]);
    if (!cb.length && !cn.length && await migrateLocalToCloud()) toast('نُقلت مكتبتك إلى حسابك في Claude.');
  }
  const [books, shelves, notes, marks, daily, settings] = await Promise.all(
    [Store.all('books'), Store.all('shelves'), Store.all('notes'), Store.all('marks'), Store.all('daily'), Store.get('meta', 'settings')]);
  S.books = books; S.notes = notes; S.marks = marks;
  // الكتب المقروءة كاملة قبل هذه الميزة تأخذ شريطها دون احتفال
  for (const b of S.books) if (!b.finishedAt && b.pages > 1 && (b.seen || []).length >= b.pages) { b.finishedAt = b.lastOpened || b.added || Date.now(); Store.put('books', b.id, b); }
  // ترجمات حُفظت قبل تنظيف علامات التنسيق
  for (const m of S.marks) if (m.trans?.text && /\*\*|__|^#|`/m.test(m.trans.text)) { m.trans.text = plainText(m.trans.text).trim(); Store.put('marks', m.id, m); }
  // ترتيب الرفوف يختاره القارئ بالسحب؛ الرفوف القديمة بلا ترتيب تأخذ ترتيب إنشائها
  S.shelves = shelves.sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || (a.created || 0) - (b.created || 0));
  S.shelves.forEach((x, i) => { if (x.order !== i) { x.order = i; Store.put('shelves', x.id, x); } });
  for (const d of daily) S.daily[d.date] = d;
  for (const n of S.notes) for (const pg of n.pages) pg.id ||= uid();
  await Promise.all(S.notes.flatMap((n) => n.pages.map(async (pg) => {
    const ink = await Store.get('ink', 'np:' + pg.id);
    pg.strokes = ink || pg.strokes || [];
  })));
  if (settings) S.settings = { ...structuredClone(DEFAULTS), ...settings, pen: { ...DEFAULTS.pen, ...(settings.pen || {}) } };
  // الواجهة الجديدة تُعتمد مرة واحدة، ثم يبقى اختيار الثيم للقارئ
  if (!S.settings.royalAdopted) { S.settings.royalAdopted = true; S.settings.skin = 'royal'; if (!S.settings.allTheme || S.settings.allTheme === 'walnut') S.settings.allTheme = 'royal'; saveSettings(); }
  // رف «كل الكتب» صار يتبع خامة الثيم (كان خشب الجوز أو الخشب المصقول افتراضيًا)
  if (!S.settings.shelfAutoAdopted) { S.settings.shelfAutoAdopted = true; if (['walnut', 'royal', undefined].includes(S.settings.allTheme)) S.settings.allTheme = 'auto'; saveSettings(); }
  applySkin();
  woodTexture();
  inkDiag.on = !!S.settings.inkDiag;
  setSaveState('saved');
  showView('library');
  if (!S.settings.seeded) {
    S.settings.seeded = true; saveSettings();
    try {
      const res = await fetch('samples/sample.pdf');
      if (res.ok && !S.books.length) await addBook(new File([await res.blob()], 'sample.pdf'), 'كتاب تجريبي: فن القراءة');
    } catch {}
    if (!S.notes.length) {
      newNote({ title: 'مثال: كيف أستخدم رفّ', pages: [{ strokes: [], text:
        'هذه ملاحظة تجريبية يمكنك حذفها.\n\n• افتح «كتاب تجريبي» من المكتبة، ثم اضغط زر النص (T) واختر «استخراج نص هذه الصفحة».\n• حدّد جملة لتظهر أدوات التلوين والتسطير والترجمة والملاحظة.\n• اضغط زر القلم لتكتب على الصفحة بـ Apple Pencil.\n• في الدفتر اختر «رسم بالقلم» لتكتب بخط يدك.\n• أنشئ رفوفًا من أعلى المكتبة، واختر شكل كل رف من زر «تخصيص».' }] });
    }
    showView(S.view);
  }
})();
