/* ==========================================================================
   Armazenamento: estado em localStorage (salvamento automático) e fotos
   enviadas em IndexedDB (cabem muito mais imagens do que no localStorage).
   ========================================================================== */
(function (BH) {
  'use strict';

  var KEY = 'becoming-her-2027-1';
  var DB_NAME = 'becoming-her-images';
  var STORE = 'images';

  function uid() {
    return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  // Converte o conteúdo padrão no formato de estado salvo
  function buildDefaultState() {
    var d = BH.DEFAULTS, now = new Date().toISOString();
    var lists = {};
    Object.keys(d.lists).forEach(function (k) {
      lists[k] = d.lists[k].map(function (text) { return { id: uid(), text: text, done: false }; });
    });
    var items = [], tasks = [];
    d.items.forEach(function (it) { seedItem(it, items, tasks, now); });
    return {
      version: 7,
      texts: {},          // só guarda o que foi alterado; o resto vem do padrão
      slots: {},          // { slotId: { src, caption } } apenas quando alterado
      lists: lists,
      wall: d.wall.map(function (w, i) {
        return { id: uid(), src: w.src, caption: w.caption, tilt: [-2.2, 1.6, -0.8, 2.4, -1.4, 1][i % 6] };
      }),
      journal: [],
      letter: clone(d.letter),
      categories: clone(d.categories),
      items: items,
      tasks: tasks,
      events: [],
      habits: d.habits.map(function (n) { return { id: uid(), name: n, log: {}, archived: false }; }),
      health: { split: [], workouts: [], lifts: [] },
      study: defaultStudy(),
      finance: { entries: [] },
      quotes: d.quotes.map(function (q) { return { id: uid(), text: q.text, author: q.author }; }),
      personal: d.personalLists.map(function (l) {
        return { id: uid(), name: l.name, entries: l.entries.map(function (t) { return { id: uid(), text: t, done: false, date: '' }; }) };
      }),
      updatedAt: null
    };
  }

  function seedItem(it, items, tasks, now) {
    var id = uid(), extra = defaultExtra(it.kind);
    if (it.extra) Object.keys(it.extra).forEach(function (k) { extra[k] = clone(it.extra[k]); });
    items.push({
      id: id, categoryId: it.categoryId, kind: it.kind || 'item', title: it.title,
      description: it.description || '', start: '', due: '', status: it.status || 'todo',
      priority: it.priority || 'med', notes: it.notes || '', images: [], archived: false,
      pinned: !!it.pinned, createdAt: now, extra: extra
    });
    (it.steps || []).forEach(function (t) { tasks.push(newTask({ title: t, itemId: id, categoryId: it.categoryId })); });
  }

  function defaultStudy() {
    return {
      cpa: {
        start: '2026-12-28', exam: '', weeklyHours: 6, target: 70,
        modules: ['Sistema Financeiro Nacional: estrutura e dinâmica', 'Produtos do mercado financeiro', 'Relacionamento com o cliente', 'Inovação e desenvolvimento do mercado']
          .map(function (n) { return { id: uid(), name: n, done: false }; }),
        sessions: [], mocks: []
      },
      semester: { start: '2027-03-01', end: '' }
    };
  }

  // Dados salvos em versões anteriores: acrescenta as novidades sem apagar nada.
  function migrate(st) {
    var d = BH.DEFAULTS, now = new Date().toISOString(), v = st.version || 2;
    if (v < 3) {
      d.categories.forEach(function (c) {
        if (c.id === 'c-mente' && !st.categories.some(function (x) { return x.id === c.id; })) st.categories.push(clone(c));
      });
    }
    var titles = st.items.map(function (i) { return i.title.toLowerCase(); });
    d.items.forEach(function (it) {
      if (it.since > v && titles.indexOf(it.title.toLowerCase()) < 0) seedItem(it, st.items, st.tasks, now);
    });
    if (v < 4) {
      // professores informados depois: preenche só onde ainda está vazio
      d.items.forEach(function (it) {
        if (it.kind !== 'course' || !it.extra) return;
        st.items.forEach(function (i) {
          if (i.kind !== 'course' || i.title.toLowerCase() !== it.title.toLowerCase()) return;
          i.extra = i.extra || {};
          if (!i.extra.professor && it.extra.professor) i.extra.professor = it.extra.professor;
          if (!i.notes && it.notes) i.notes = it.notes;
          if (!i.extra.classes) i.extra.classes = clone(it.extra.classes || []);
        });
      });
    }
    if (v < 5) {
      // fotos padrão antigas do mural viram as novas (estilo filme); as dela ficam
      var OLD = ['1524995997946-a1c2e315a42f', '1456513080510-7bf3a84b82f8', '1497366216548-37526070297c', '1506126613408-eca07ce68773', '1532012197267-da84d127e765', '1519681393784-d120267933ba'];
      var fresh = d.wall.slice(), k = 0;
      (st.wall || []).forEach(function (w) {
        if (w.src && OLD.some(function (o) { return w.src.indexOf(o) > -1; }) && fresh[k]) {
          w.src = fresh[k].src; w.caption = fresh[k].caption; k++;
        }
      });
      for (; k < fresh.length; k++) st.wall.push({ id: uid(), src: fresh[k].src, caption: fresh[k].caption, tilt: [-2.2, 1.6, -0.8, 2.4, -1.4, 1][k % 6] });
    }
    if (v < 6) {
      // sem fotos padrão: sai do mural o que veio do banco de imagens; as dela ficam
      st.wall = (st.wall || []).filter(function (w) { return !(w.src && w.src.indexOf('images.unsplash.com/photo-') > -1); });
    }
    if (!st.quotes) st.quotes = d.quotes.map(function (q) { return { id: uid(), text: q.text, author: q.author }; });
    if (!st.study) st.study = defaultStudy();
    st.version = 7;
    return st;
  }

  function defaultExtra(kind) {
    switch (kind) {
      case 'course': return { professor: '', schedule: '', period: '2027.1', room: '', evaluations: [], classes: [] };
      case 'opportunity': return { company: '', role: '', link: '', appliedAt: '', stage: 'mapeada' };
      case 'project': return { type: 'em andamento', docs: [] };
      case 'room': return { shopping: [] };
      case 'saving': return { target: 0, contributions: [] };
      default: return {};
    }
  }

  function newTask(o) {
    return {
      id: uid(), title: o.title || '', due: o.due || '', done: false, doneAt: null,
      itemId: o.itemId || null, categoryId: o.categoryId || null, priority: o.priority || 'med',
      archived: false, createdAt: new Date().toISOString()
    };
  }

  function load() {
    var base = buildDefaultState();
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { /* armazenamento indisponível */ }
    if (!raw) return { state: base, fresh: true };
    try {
      var saved = JSON.parse(raw);
      // Mescla tolerante: o que existe salvo prevalece; o que faltar vem do padrão.
      Object.keys(base).forEach(function (k) {
        if (saved[k] === undefined) saved[k] = base[k];
      });
      if (base.lists) Object.keys(base.lists).forEach(function (k) {
        if (!saved.lists[k]) saved.lists[k] = base.lists[k];
      });
      return { state: migrate(saved), fresh: false };
    } catch (e) {
      return { state: base, fresh: true, corrupted: true };
    }
  }

  var timer = null;
  var listeners = [];

  function saveNow(state) {
    state.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      listeners.forEach(function (fn) { fn({ ok: true, at: state.updatedAt }); });
    } catch (e) {
      listeners.forEach(function (fn) { fn({ ok: false, error: e }); });
    }
  }

  function save(state) {
    listeners.forEach(function (fn) { fn({ pending: true }); });
    clearTimeout(timer);
    timer = setTimeout(function () { saveNow(state); }, 350);
  }

  function onSave(fn) { listeners.push(fn); }

  function clearAll() {
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    return idb().then(function (db) {
      return new Promise(function (res) {
        var tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).clear();
        tx.oncomplete = res; tx.onerror = res;
      });
    }).catch(function () {});
  }

  /* ---------------- IndexedDB para imagens ---------------- */
  var dbPromise = null;
  function idb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      try {
        var req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = function () { req.result.createObjectStore(STORE); };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error); };
      } catch (e) { reject(e); }
    });
    return dbPromise;
  }

  function putImage(blob) {
    var key = 'img-' + uid();
    return idb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(blob, key);
        tx.oncomplete = function () { resolve('idb:' + key); };
        tx.onerror = function () { reject(tx.error); };
      });
    }).catch(function () {
      // Sem IndexedDB: guarda como data URL dentro do próprio estado
      return blobToDataURL(blob);
    });
  }

  function getImageBlob(key) {
    return idb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var req = db.transaction(STORE, 'readonly').objectStore(STORE).get(key);
        req.onsuccess = function () { resolve(req.result || null); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  function deleteImage(src) {
    if (!src || src.indexOf('idb:') !== 0) return Promise.resolve();
    var key = src.slice(4);
    if (urlCache[key]) { URL.revokeObjectURL(urlCache[key]); delete urlCache[key]; }
    return idb().then(function (db) {
      return new Promise(function (resolve) {
        var tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).delete(key);
        tx.oncomplete = resolve; tx.onerror = resolve;
      });
    }).catch(function () {});
  }

  var urlCache = {};
  // Resolve qualquer "src" do estado para algo que o <img> entende
  function resolveSrc(src) {
    if (!src) return Promise.resolve(null);
    if (src.indexOf('idb:') !== 0) return Promise.resolve(src);
    var key = src.slice(4);
    if (urlCache[key]) return Promise.resolve(urlCache[key]);
    return getImageBlob(key).then(function (blob) {
      if (!blob) return null;
      urlCache[key] = URL.createObjectURL(blob);
      return urlCache[key];
    }).catch(function () { return null; });
  }

  function blobToDataURL(blob) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(r.result); };
      r.onerror = function () { reject(r.error); };
      r.readAsDataURL(blob);
    });
  }

  // Reduz a foto (máx. 1600px) e comprime para JPEG antes de guardar
  function prepareImage(file, max) {
    max = max || 1600;
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) { reject(new Error('not-image')); return; }
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        var w = Math.round(img.naturalWidth * scale), h = Math.round(img.naturalHeight * scale);
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        var ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        c.toBlob(function (blob) { blob ? resolve(blob) : reject(new Error('encode')); }, 'image/jpeg', 0.86);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('decode')); };
      img.src = url;
    });
  }

  function storeFile(file) {
    return prepareImage(file).then(putImage);
  }

  // Backup completo (inclui as fotos enviadas, como data URLs)
  function exportBackup(state) {
    var copy = clone(state);
    var jobs = [];
    function inline(holder, prop) {
      var s = holder[prop];
      if (s && s.indexOf('idb:') === 0) {
        jobs.push(getImageBlob(s.slice(4)).then(function (b) {
          return b ? blobToDataURL(b).then(function (d) { holder[prop] = d; }) : null;
        }).catch(function () {}));
      }
    }
    Object.keys(copy.slots).forEach(function (k) { inline(copy.slots[k], 'src'); });
    copy.wall.forEach(function (w) { inline(w, 'src'); });
    (copy.items || []).forEach(function (it) { (it.images || []).forEach(function (_, i) { inline(it.images, i); }); });
    return Promise.all(jobs).then(function () {
      return JSON.stringify({ app: 'becoming-her', exportedAt: new Date().toISOString(), state: copy });
    });
  }

  function dataURLToBlob(d) {
    var parts = d.split(','), mime = (parts[0].match(/:(.*?);/) || [])[1] || 'image/jpeg';
    var bin = atob(parts[1]), arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  function importBackup(json) {
    var parsed = JSON.parse(json);
    if (!parsed || parsed.app !== 'becoming-her' || !parsed.state) throw new Error('invalid');
    var st = parsed.state, jobs = [];
    function restore(holder) {
      if (holder.src && holder.src.indexOf('data:') === 0) {
        jobs.push(putImage(dataURLToBlob(holder.src)).then(function (s) { holder.src = s; }));
      }
    }
    Object.keys(st.slots || {}).forEach(function (k) { restore(st.slots[k]); });
    (st.wall || []).forEach(restore);
    (st.items || []).forEach(function (it) {
      (it.images || []).forEach(function (src, i) {
        if (src && src.indexOf('data:') === 0) jobs.push(putImage(dataURLToBlob(src)).then(function (s2) { it.images[i] = s2; }));
      });
    });
    return Promise.all(jobs).then(function () {
      try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { throw e; }
    });
  }

  BH.store = {
    uid: uid, load: load, newTask: newTask, defaultExtra: defaultExtra, defaultStudy: defaultStudy, buildDefaultState: buildDefaultState, save: save, saveNow: saveNow, onSave: onSave, clearAll: clearAll,
    storeFile: storeFile, resolveSrc: resolveSrc, deleteImage: deleteImage,
    exportBackup: exportBackup, importBackup: importBackup
  };
})(window.BH = window.BH || {});
