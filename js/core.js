/* ==========================================================================
   Núcleo: estado, salvamento, roteamento, ações e consultas do domínio.
   As views são funções que devolvem HTML; a interação usa delegação:
     data-act="nome"      → BH.actions.nome(el, ev)
     data-bind="caminho"  → grava o valor do campo em state/caminho
     data-edit="chave"    → texto editável do mood board (modo edição)
   ========================================================================== */
(function (BH) {
  'use strict';
  var u = BH.u, esc = u.esc;

  var App = BH.App = {
    state: null,
    route: 'inicio',
    param: null,
    query: '',
    editing: false,
    filters: { cat: '', prio: '', status: '' },
    cal: { month: null, selected: null },
    modal: null // { render: fn, onClose: fn }
  };
  var actions = BH.actions = {};
  var views = BH.views = {};

  /* ---------------- estado ---------------- */
  App.save = function () { BH.store.save(App.state); };
  App.commit = function (opts) {
    App.save();
    if (!opts || opts.render !== false) App.render();
    if (App.modal && (!opts || opts.modal !== false)) App.renderModal();
  };

  /* ---------------- consultas ---------------- */
  var M = BH.model = {};
  M.cat = function (id) { return App.state.categories.filter(function (c) { return c.id === id; })[0] || null; };
  M.item = function (id) { return App.state.items.filter(function (i) { return i.id === id; })[0] || null; };
  M.task = function (id) { return App.state.tasks.filter(function (t) { return t.id === id; })[0] || null; };
  M.itemTasks = function (id) { return App.state.tasks.filter(function (t) { return t.itemId === id && !t.archived; }); };
  M.activeItems = function () { return App.state.items.filter(function (i) { return !i.archived; }); };
  M.activeTasks = function () {
    return App.state.tasks.filter(function (t) {
      if (t.archived) return false;
      var it = t.itemId ? M.item(t.itemId) : null;
      return !(it && it.archived);
    });
  };
  M.taskCat = function (t) {
    if (t.itemId) { var it = M.item(t.itemId); if (it) return it.categoryId; }
    return t.categoryId;
  };
  M.progress = function (it) {
    if (it.status === 'done') return 1;
    if (it.kind === 'saving') {
      var tgt = u.num(it.extra && it.extra.target);
      return tgt > 0 ? Math.min(1, M.saved(it) / tgt) : 0;
    }
    var ts = M.itemTasks(it.id);
    if (ts.length) return ts.filter(function (t) { return t.done; }).length / ts.length;
    return 0;
  };
  M.saved = function (it) {
    return ((it.extra && it.extra.contributions) || []).reduce(function (s, c) { return s + u.num(c.amount); }, 0);
  };
  M.overall = function (catId) {
    var list = M.activeItems().filter(function (i) { return !catId || i.categoryId === catId; });
    if (!list.length) return 0;
    return list.reduce(function (s, i) { return s + M.progress(i); }, 0) / list.length;
  };
  M.STATUS = { todo: 'não iniciado', doing: 'em andamento', done: 'concluído', paused: 'pausado' };
  M.PRIO = { high: 'alta', med: 'média', low: 'baixa' };
  M.KIND = { item: 'objetivo', project: 'projeto', course: 'disciplina', opportunity: 'oportunidade', room: 'ambiente', saving: 'meta de economia' };
  M.COLORS = ['wine', 'olive', 'brown', 'rose', 'gold', 'sage', 'slate', 'plum'];

  // Tudo o que tem data: tarefas, prazos de itens, avaliações, compromissos, treinos
  M.dated = function () {
    var out = [];
    M.activeTasks().forEach(function (t) {
      if (t.due) out.push({ type: 'task', date: t.due, title: t.title, done: t.done, ref: t, cat: M.taskCat(t) });
    });
    M.activeItems().forEach(function (i) {
      if (i.due) out.push({ type: 'deadline', date: i.due, title: i.title, done: i.status === 'done', ref: i, cat: i.categoryId });
      if (i.kind === 'course') (i.extra.evaluations || []).forEach(function (ev) {
        if (ev.date) out.push({ type: 'exam', date: ev.date, title: ev.name + ' · ' + i.title, done: ev.grade !== '' && ev.grade != null, ref: i, cat: i.categoryId });
      });
      if (i.kind === 'opportunity' && i.extra.appliedAt) {
        out.push({ type: 'deadline', date: i.extra.appliedAt, title: 'Inscrição · ' + (i.extra.company || i.title), done: false, ref: i, cat: i.categoryId });
      }
    });
    App.state.events.forEach(function (e) {
      if (e.date) out.push({ type: 'event', date: e.date, time: e.time, title: e.title, ref: e, cat: e.categoryId });
    });
    if (M.classOccurrences) M.classOccurrences().forEach(function (o) { out.push(o); });
    if (BH.google) BH.google.events().forEach(function (g) {
      out.push({ type: 'gcal', date: g.date, time: g.time, title: g.title, ref: g, cat: null });
    });
    return out;
  };

  M.search = function (q) {
    q = u.norm(q).trim();
    if (!q) return { items: [], tasks: [], events: [] };
    function hit() { return Array.prototype.some.call(arguments, function (s) { return u.norm(s).indexOf(q) > -1; }); }
    return {
      items: App.state.items.filter(function (i) {
        var x = i.extra || {};
        return hit(i.title, i.description, i.notes, x.professor, x.company, x.role);
      }),
      tasks: App.state.tasks.filter(function (t) { return hit(t.title); }),
      events: App.state.events.filter(function (e) { return hit(e.title, e.notes, e.place); })
    };
  };

  M.text = function (key) {
    var t = App.state.texts[key];
    return t != null ? t : (BH.DEFAULTS.texts[key] || '');
  };

  /* ---------------- fragmentos reutilizáveis ---------------- */
  var F = BH.frag = {};
  F.dot = function (catId) {
    var c = M.cat(catId);
    return '<span class="cdot c-' + (c ? c.color : 'none') + '" aria-hidden="true"></span>';
  };
  F.catName = function (catId) { var c = M.cat(catId); return c ? esc(c.name) : 'sem categoria'; };
  F.status = function (s) { return '<span class="stamp st-' + s + '">' + M.STATUS[s] + '</span>'; };
  F.prio = function (p) {
    var n = p === 'high' ? 3 : p === 'med' ? 2 : 1;
    return '<span class="prio prio-' + p + '" title="prioridade ' + M.PRIO[p] + '"><i></i><i></i><i></i><span class="sr">prioridade ' + M.PRIO[p] + '</span></span>';
  };
  F.bar = function (v) {
    var pct = Math.round(v * 100);
    return '<span class="bar" role="img" aria-label="' + pct + '% concluído"><span style="width:' + pct + '%"></span></span>';
  };
  F.edit = function (key, tag, cls) {
    tag = tag || 'span';
    return '<' + tag + ' class="' + (cls || '') + '" data-edit="' + key + '"' + (App.editing ? ' contenteditable="true" spellcheck="false"' : '') + '>' + esc(M.text(key)) + '</' + tag + '>';
  };
  F.task = function (t, opts) {
    opts = opts || {};
    var it = t.itemId ? M.item(t.itemId) : null;
    var overdue = !t.done && t.due && t.due < u.today();
    return '<li class="task' + (t.done ? ' is-done' : '') + '">' +
      '<label class="check"><input type="checkbox" data-act="toggleTask" data-id="' + t.id + '"' + (t.done ? ' checked' : '') + '><span class="box" aria-hidden="true"></span>' +
      '<span class="sr">concluir</span></label>' +
      '<button class="task__title" data-act="openTask" data-id="' + t.id + '">' + esc(t.title || 'tarefa sem nome') + '</button>' +
      '<span class="task__meta">' +
        (opts.showCat !== false ? F.dot(M.taskCat(t)) : '') +
        (it && opts.showItem !== false ? '<button class="link-quiet" data-act="openItem" data-id="' + it.id + '">' + esc(it.title) + '</button>' : '') +
        (t.due ? '<span class="due' + (overdue ? ' is-late' : '') + '">' + u.relDay(t.due) + '</span>' : '') +
      '</span></li>';
  };
  F.empty = function (title, hint, btn) {
    return '<div class="empty"><p class="empty__title">' + title + '</p>' + (hint ? '<p class="empty__hint">' + hint + '</p>' : '') + (btn || '') + '</div>';
  };
  F.img = function (src, alt, cls, sketch) {
    // a imagem real é resolvida depois do render (IndexedDB / URL)
    return '<span class="frame ' + (cls || '') + '"><img alt="' + esc(alt || '') + '" data-src="' + esc(src || '') + '" loading="lazy">' +
      '<span class="frame__ph">' + BH.sketch(sketch || 'journal') + '</span></span>';
  };
  F.opts = function (map, cur) {
    return Object.keys(map).map(function (k) { return '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + map[k] + '</option>'; }).join('');
  };
  F.catOpts = function (cur, allowNone) {
    return (allowNone ? '<option value="">sem categoria</option>' : '') + App.state.categories.map(function (c) {
      return '<option value="' + c.id + '"' + (c.id === cur ? ' selected' : '') + '>' + esc(c.name) + '</option>';
    }).join('');
  };

  /* ---------------- render ---------------- */
  var ROUTES = { inicio: 'dashboard', estudos: 'study', moodboard: 'moodboard', vida: 'life', agenda: 'calendar', arquivo: 'archive', busca: 'search' };

  App.go = function (route) {
    if (location.hash !== '#' + route) location.hash = route; else App.readRoute();
  };
  App.readRoute = function () {
    var h = (location.hash || '').replace('#', '') || 'inicio';
    var p = null;
    if (h.indexOf('cat-') === 0) { p = h.slice(4); h = 'cat'; if (!M.cat(p)) { h = 'vida'; p = null; } }
    else if (!ROUTES[h] && h !== 'cat') { h = 'inicio'; }
    var changed = App.route !== h || App.param !== p;
    App.route = h; App.param = p;
    App.render();
    if (changed) window.scrollTo(0, 0);
    document.body.classList.remove('nav-open');
  };

  App.render = function () {
    var root = document.getElementById('view');
    var name = App.route === 'cat' ? 'category' : ROUTES[App.route];
    var html = '';
    try { html = views[name](); }
    catch (e) { console.error(e); html = '<div class="page">' + F.empty('Algo deu errado ao montar esta página.', esc(e.message)) + '</div>'; }
    // preserva o foco em campos de busca ao re-renderizar
    var active = document.activeElement, keep = active && active.id && root.contains(active) ? active.id : null;
    var selStart = keep && active.selectionStart;
    root.innerHTML = html;
    root.setAttribute('data-view', name);
    if (keep) {
      var el = document.getElementById(keep);
      if (el) { el.focus(); try { el.setSelectionRange(selStart, selStart); } catch (e) { /* noop */ } }
    }
    renderNav();
    hydrate(root);
  };

  function renderNav() {
    var nav = document.getElementById('nav-cats');
    if (!nav) return;
    nav.innerHTML = App.state.categories.map(function (c) {
      var on = App.route === 'cat' && App.param === c.id;
      return '<li><a href="#cat-' + c.id + '"' + (on ? ' aria-current="page"' : '') + '>' + F.dot(c.id) + '<span>' + esc(c.name) + '</span></a></li>';
    }).join('');
    document.querySelectorAll('[data-route]').forEach(function (a) {
      if (a.getAttribute('data-route') === App.route) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  // Resolve as imagens (URLs, IndexedDB) e mostra o esboço quando falham
  function hydrate(root) {
    root.querySelectorAll('img[data-src]').forEach(function (img) {
      var frame = img.closest('.frame');
      var src = img.getAttribute('data-src');
      img.removeAttribute('data-src');
      if (!src) { if (frame) frame.classList.add('is-empty'); return; }
      img.onload = function () { if (frame) frame.classList.add('is-loaded'); };
      img.onerror = function () { if (frame) frame.classList.add('is-empty'); };
      BH.store.resolveSrc(src).then(function (url) {
        if (url) img.src = url; else if (frame) frame.classList.add('is-empty');
      });
    });
  }
  App.hydrate = hydrate;

  /* ---------------- modal / confirmação / toast ---------------- */
  App.openModal = function (render, opts) {
    App.modal = { render: render, wide: opts && opts.wide, onClose: opts && opts.onClose };
    App.renderModal(true);
    document.body.classList.add('modal-open');
  };
  App.renderModal = function (first) {
    var m = document.getElementById('modal');
    if (!App.modal) return;
    var scroll = m.querySelector('.sheet__body');
    var top = scroll ? scroll.scrollTop : 0;
    var active = document.activeElement, keep = active && active.id && m.contains(active) ? active.id : null;
    var html;
    try { html = App.modal.render(); } catch (e) { console.error(e); App.closeModal(); return; }
    if (html == null) { App.closeModal(); return; }
    m.innerHTML = '<div class="sheet' + (App.modal.wide ? ' sheet--wide' : '') + '" role="dialog" aria-modal="true">' + html + '</div>';
    m.hidden = false;
    var body = m.querySelector('.sheet__body');
    if (body && !first) body.scrollTop = top;
    hydrate(m);
    var af = m.querySelector('[data-autofocus]');
    if (keep && document.getElementById(keep)) document.getElementById(keep).focus();
    else if (af) af.focus();
    else if (first) { var f = m.querySelector('input,textarea,select,button'); if (f) f.focus({ preventScroll: true }); }
  };
  App.closeModal = function () {
    var m = document.getElementById('modal');
    var cb = App.modal && App.modal.onClose;
    App.modal = null;
    m.hidden = true; m.innerHTML = '';
    document.body.classList.remove('modal-open');
    if (cb) cb();
    App.render();
  };

  App.confirm = function (message, okLabel, onOk) {
    var c = document.getElementById('confirm');
    c.innerHTML = '<div class="confirm__card" role="alertdialog" aria-modal="true" aria-labelledby="confirm-msg">' +
      '<p id="confirm-msg">' + message + '</p><div class="row-end">' +
      '<button class="btn btn--ghost" data-confirm="no">cancelar</button>' +
      '<button class="btn btn--wine" data-confirm="yes">' + (okLabel || 'confirmar') + '</button></div></div>';
    c.hidden = false;
    c.querySelector('[data-confirm="no"]').focus();
    c.onclick = function (ev) {
      var b = ev.target.closest('[data-confirm]');
      if (!b && ev.target !== c) return;
      c.hidden = true; c.onclick = null;
      if (b && b.getAttribute('data-confirm') === 'yes') onOk();
    };
  };

  var toastTimer;
  App.toast = function (msg) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.hidden = false;
    t.classList.remove('is-in'); void t.offsetWidth; t.classList.add('is-in');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-in'); setTimeout(function () { t.hidden = true; }, 300); }, 2600);
  };

  /* ---------------- imagens ---------------- */
  // Abre o seletor de arquivo e devolve os "src" guardados
  App.pickImages = function (multiple, cb) {
    var input = document.getElementById('file-picker');
    input.multiple = !!multiple;
    input.value = '';
    input.onchange = function () {
      var files = Array.prototype.slice.call(input.files || []);
      if (!files.length) return;
      App.toast(files.length > 1 ? 'Guardando ' + files.length + ' fotos…' : 'Guardando foto…');
      Promise.all(files.map(function (f) { return BH.store.storeFile(f).catch(function () { return null; }); }))
        .then(function (srcs) {
          srcs = srcs.filter(Boolean);
          if (!srcs.length) { App.toast('Não consegui ler esse arquivo. Tente uma foto JPG ou PNG.'); return; }
          cb(srcs);
          App.toast(srcs.length > 1 ? srcs.length + ' fotos adicionadas' : 'Foto adicionada');
        });
    };
    input.click();
  };

  /* ---------------- eventos globais ---------------- */
  function onClick(ev) {
    var el = ev.target.closest('[data-act]');
    if (!el) return;
    var name = el.getAttribute('data-act');
    if (!actions[name]) { console.warn('ação desconhecida', name); return; }
    if (el.tagName === 'A' || el.tagName === 'BUTTON') ev.preventDefault();
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) return; // campos usam "change"
    actions[name](el, ev);
  }

  function coerce(el) {
    if (el.type === 'checkbox') return el.checked;
    var t = el.getAttribute('data-type');
    if (t === 'number') return el.value === '' ? '' : u.num(el.value);
    return el.value;
  }

  function onInput(ev) {
    var el = ev.target;
    if (el.hasAttribute('data-bind') && el.type !== 'checkbox' && el.tagName !== 'SELECT') {
      u.setPath(App.state, el.getAttribute('data-bind'), coerce(el));
      App.save();
    }
    if (el.hasAttribute('data-input')) actions[el.getAttribute('data-input')](el, ev);
  }

  function onChange(ev) {
    var el = ev.target;
    if (el.hasAttribute('data-bind')) {
      u.setPath(App.state, el.getAttribute('data-bind'), coerce(el));
      var after = el.getAttribute('data-after');
      if (after && actions[after]) actions[after](el, ev);
      // Campos de texto já salvaram no "input": redesenhar aqui engoliria o
      // clique seguinte (o botão seria substituído no meio do clique).
      var structural = el.type === 'checkbox' || el.tagName === 'SELECT';
      if (structural || el.hasAttribute('data-rerender')) App.commit({ modal: el.hasAttribute('data-rerender') });
      else App.save();
      return;
    }
    if (el.hasAttribute('data-act') && /^(INPUT|SELECT)$/.test(el.tagName)) {
      actions[el.getAttribute('data-act')](el, ev);
    }
  }

  function onSubmit(ev) {
    var f = ev.target;
    if (!f.hasAttribute('data-form')) return;
    ev.preventDefault();
    var data = {};
    Array.prototype.forEach.call(f.elements, function (x) { if (x.name) data[x.name] = x.type === 'checkbox' ? x.checked : x.value; });
    actions[f.getAttribute('data-form')](f, data, ev);
  }

  // Textos editáveis do mood board
  function onEditableInput(ev) {
    var el = ev.target.closest && ev.target.closest('[data-edit]');
    if (!el) return;
    var key = el.getAttribute('data-edit');
    var val = el.innerText.replace(/\s+\n/g, '\n').trim();
    if (key.indexOf('/') > -1) u.setPath(App.state, key, val);
    else App.state.texts[key] = val;
    App.save();
  }

  App.init = function () {
    var loaded = BH.store.load();
    App.state = loaded.state;
    if (loaded.fresh) BH.store.saveNow(App.state);

    document.addEventListener('click', onClick);
    document.addEventListener('change', onChange);
    document.addEventListener('input', function (ev) {
      if (ev.target.isContentEditable) onEditableInput(ev); else onInput(ev);
    });
    document.addEventListener('submit', onSubmit);
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        var c = document.getElementById('confirm');
        if (!c.hidden) { c.hidden = true; return; }
        if (App.modal) App.closeModal();
        else document.body.classList.remove('nav-open');
      }
      if (ev.key === 'Enter' && ev.target.isContentEditable && !ev.shiftKey && ev.target.tagName !== 'P') {
        ev.preventDefault(); ev.target.blur();
      }
    });
    document.addEventListener('paste', function (ev) {
      if (ev.target.isContentEditable) {
        ev.preventDefault();
        var text = (ev.clipboardData || window.clipboardData).getData('text');
        document.execCommand('insertText', false, text);
      }
    });
    document.getElementById('modal').addEventListener('mousedown', function (ev) {
      if (ev.target.id === 'modal') App.closeModal();
    });

    BH.store.onSave(function (s) {
      var el = document.getElementById('save-status');
      if (!el) return;
      if (s.pending) { el.textContent = 'salvando…'; el.className = 'save is-pending'; }
      else if (s.ok) {
        var d = new Date(s.at);
        el.textContent = 'salvo · ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
        el.className = 'save is-ok';
      } else { el.textContent = 'não foi possível salvar'; el.className = 'save is-error'; App.toast('O navegador recusou o salvamento. Libere o armazenamento do site ou exporte um backup.'); }
    });

    window.addEventListener('hashchange', App.readRoute);
    window.addEventListener('beforeunload', function () { BH.store.saveNow(App.state); });
    App.readRoute();
    if (loaded.corrupted) App.toast('Os dados salvos estavam ilegíveis; comecei do conteúdo inicial.');
  };
})(window.BH = window.BH || {});
