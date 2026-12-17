/* Views: Hoje · Minha vida em 2027 · Agenda · Arquivo · Busca */
(function (BH) {
  'use strict';
  var App = BH.App, M = BH.model, F = BH.frag, u = BH.u, esc = u.esc, A = BH.actions, V = BH.views;
  var S = function () { return App.state; };

  /* ---------- filtros compartilhados ---------- */
  function passCat(catId) { return !App.filters.cat || catId === App.filters.cat; }
  function passItem(i) {
    return passCat(i.categoryId) && (!App.filters.prio || i.priority === App.filters.prio) && (!App.filters.status || i.status === App.filters.status);
  }
  function passTask(t) {
    if (!passCat(M.taskCat(t))) return false;
    if (App.filters.prio && t.priority !== App.filters.prio) return false;
    var f = App.filters.status;
    if (f) {
      if (f === 'done') return t.done;
      if (t.done) return false;
      var it = t.itemId && M.item(t.itemId);
      return it ? it.status === f : f === 'todo';
    }
    return true;
  }
  function filterBar(showStatus) {
    var f = App.filters, any = f.cat || f.prio || f.status;
    return '<div class="filters" role="group" aria-label="filtros">' +
      '<span class="filters__label">filtrar</span>' +
      '<label class="sel"><span class="sr">categoria</span><select id="flt-cat" data-act="setFilter" data-key="cat"><option value="">todas as áreas</option>' + F.catOpts(f.cat) + '</select></label>' +
      '<label class="sel"><span class="sr">prioridade</span><select id="flt-prio" data-act="setFilter" data-key="prio"><option value="">qualquer prioridade</option>' + F.opts(M.PRIO, f.prio) + '</select></label>' +
      (showStatus !== false ? '<label class="sel"><span class="sr">status</span><select id="flt-status" data-act="setFilter" data-key="status"><option value="">qualquer status</option>' + F.opts(M.STATUS, f.status) + '</select></label>' : '') +
      (any ? '<button class="link-quiet" data-act="clearFilters">limpar</button>' : '') + '</div>';
  }
  A.setFilter = function (el) { App.filters[el.getAttribute('data-key')] = el.value; App.render(); };
  A.clearFilters = function () { App.filters = { cat: '', prio: '', status: '' }; App.render(); };

  function ring(v, label) {
    var r = 46, c = 2 * Math.PI * r, pct = Math.round(v * 100);
    return '<figure class="ring" aria-label="' + pct + '% ' + label + '">' +
      '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="' + r + '" class="ring__track"/>' +
      '<circle cx="60" cy="60" r="' + r + '" class="ring__fill" stroke-dasharray="' + (c * v).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 60 60)"/></svg>' +
      '<figcaption><span class="ring__num">' + pct + '<small>%</small></span><span class="ring__lbl">' + label + '</span></figcaption></figure>';
  }
  BH.frag.ring = ring;

  /* ---------- hábitos (dashboard, mood board, saúde) ---------- */
  function habitsBlock(compact) {
    var ws = u.weekStart(u.today()), days = [];
    for (var i = 0; i < 7; i++) days.push(u.addDays(ws, i));
    var hs = S().habits.filter(function (h) { return !h.archived; });
    if (!hs.length) return F.empty('Nenhum hábito ainda.', 'Hábitos pequenos e repetidos constroem o semestre.', '<button class="btn btn--line" data-act="manageHabits">+ hábito</button>');
    return '<table class="habits' + (compact ? ' habits--compact' : '') + '"><thead><tr><th scope="col"><span class="sr">hábito</span></th>' + days.map(function (d) {
      var p = u.parse(d);
      return '<th scope="col"' + (d === u.today() ? ' class="is-today"' : '') + '><span>' + u.WD_SHORT[p.getDay()].slice(0, 1) + '</span><small>' + p.getDate() + '</small></th>';
    }).join('') + '<th scope="col"><span class="sr">total</span></th></tr></thead><tbody>' + hs.map(function (h) {
      var n = days.filter(function (d) { return h.log[d]; }).length;
      return '<tr><th scope="row">' + esc(h.name) + '</th>' + days.map(function (d) {
        var on = !!h.log[d], future = d > u.today();
        return '<td><button class="hdot' + (on ? ' is-on' : '') + (future ? ' is-future' : '') + '" data-act="toggleHabit" data-id="' + h.id + '" data-date="' + d + '" aria-pressed="' + on + '" aria-label="' + esc(h.name) + ', ' + u.fmtLong(d) + '"></button></td>';
      }).join('') + '<td class="habits__n">' + n + '/7</td></tr>';
    }).join('') + '</tbody></table>';
  }
  BH.frag.habits = habitsBlock;
  A.toggleHabit = function (el) {
    var h = S().habits.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0], d = el.getAttribute('data-date');
    if (h.log[d]) delete h.log[d]; else h.log[d] = true;
    App.commit();
  };
  A.manageHabits = function () {
    App.openModal(function () {
      return '<header class="sheet__head"><div><p class="eyebrow">habits I\'m building</p><h2 class="sheet__title">Meus hábitos</h2></div><button class="icon-btn" data-act="closeModal" aria-label="fechar">' + BH.icon('x') + '</button></header>' +
        '<div class="sheet__body"><ul class="rows">' + S().habits.map(function (h) {
          return '<li class="rows__item rows__item--habit' + (h.archived ? ' is-done' : '') + '"><input aria-label="nome do hábito" id="hn-' + h.id + '" data-bind="habits/' + h.id + '/name" value="' + esc(h.name) + '">' +
            '<button class="btn btn--ghost" data-act="archiveHabit" data-id="' + h.id + '">' + (h.archived ? 'reativar' : 'pausar') + '</button>' +
            '<button class="icon-btn" data-act="delHabit" data-id="' + h.id + '" aria-label="excluir hábito">' + BH.icon('trash') + '</button></li>';
        }).join('') + '</ul><form class="add-inline" data-form="addHabit"><input name="name" id="f-newhabit" placeholder="Novo hábito…" aria-label="novo hábito" autocomplete="off"><button class="btn btn--wine" type="submit">adicionar</button></form>' +
        '<p class="muted small">Pausar guarda o histórico sem mostrar o hábito na semana.</p></div>' +
        '<footer class="sheet__foot"><span class="grow"></span><button class="btn btn--wine" data-act="closeModal">pronto</button></footer>';
    });
  };
  A.addHabit = function (f, d) {
    if (!d.name.trim()) return;
    S().habits.push({ id: BH.store.uid(), name: d.name.trim(), log: {}, archived: false });
    App.commit(); var n = document.getElementById('f-newhabit'); if (n) n.focus();
  };
  A.archiveHabit = function (el) { var h = S().habits.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; h.archived = !h.archived; App.commit(); };
  A.delHabit = function (el) {
    var id = el.getAttribute('data-id');
    App.confirm('Excluir este hábito e todo o histórico dele?', 'excluir', function () {
      S().habits = S().habits.filter(function (x) { return x.id !== id; }); App.commit();
    });
  };

  /* ---------- linhas reutilizáveis ---------- */
  function itemRow(i, opts) {
    opts = opts || {};
    var ts = M.itemTasks(i.id), d = ts.filter(function (t) { return t.done; }).length;
    var late = i.due && i.status !== 'done' && i.due < u.today();
    return '<li class="irow' + (i.status === 'done' ? ' is-done' : '') + '">' +
      '<button class="irow__main" data-act="openItem" data-id="' + i.id + '">' +
        '<span class="irow__title">' + (i.pinned ? '<span class="star-mark" title="objetivo do semestre">✦</span> ' : '') + esc(i.title || 'sem nome') + '</span>' +
        '<span class="irow__meta">' + (opts.showCat ? F.dot(i.categoryId) + '<span>' + F.catName(i.categoryId) + '</span>' : '') +
          '<span class="kind">' + (M.KIND[i.kind] || '') + '</span>' +
          (ts.length ? '<span>' + d + '/' + ts.length + ' etapas</span>' : '') +
          (i.due ? '<span class="due' + (late ? ' is-late' : '') + '">prazo ' + u.fmtShort(i.due) + '</span>' : '') +
        '</span>' +
        F.bar(M.progress(i)) +
      '</button>' +
      '<span class="irow__side">' + F.status(i.status) + F.prio(i.priority) + '</span></li>';
  }
  BH.frag.itemRow = itemRow;

  function datedRow(d) {
    if (d.type === 'gcal') {
      return '<li class="drow drow--g"><span class="date-chip">' + u.fmtShort(d.date) + '</span>' +
        '<a class="link-quiet drow__t" href="' + BH.google.calLink(d.date) + '" target="_blank" rel="noopener">' + esc(d.title) + '</a>' +
        '<span class="drow__m"><span class="cdot c-gcal"></span>Google Agenda' + (d.time ? ' · ' + esc(d.time) + (d.ref.end ? '–' + esc(d.ref.end) : '') : ' · dia todo') + ' · ' + u.relDay(d.date) + '</span></li>';
    }
    if (d.type === 'class') {
      return '<li class="drow"><span class="date-chip">' + u.fmtShort(d.date) + '</span><button class="link-quiet drow__t" data-act="openItem" data-id="' + d.ref.id + '">' + esc(d.title) + '</button>' +
        '<span class="drow__m">' + F.dot(d.cat) + 'aula · ' + esc(d.slot.start) + '–' + esc(d.slot.end) + (d.slot.room ? ' · ' + esc(d.slot.room) : '') + '</span></li>';
    }
    var icon = { task: 'tarefa', deadline: 'prazo', exam: 'avaliação', event: d.ref.kind ? BH.EVKINDS[d.ref.kind] || 'compromisso' : 'compromisso' }[d.type];
    var act = d.type === 'task' ? 'openTask' : d.type === 'event' ? 'openEvent' : 'openItem';
    return '<li class="drow' + (d.done ? ' is-done' : '') + '"><span class="date-chip">' + u.fmtShort(d.date) + '</span>' +
      '<button class="link-quiet drow__t" data-act="' + act + '" data-id="' + d.ref.id + '">' + esc(d.title) + '</button>' +
      '<span class="drow__m">' + F.dot(d.cat) + icon + (d.time ? ' · ' + esc(d.time) : '') + ' · ' + u.relDay(d.date) + '</span></li>';
  }
  BH.frag.datedRow = datedRow;

  /* fase da lua (aproximação pelo mês sinódico; boa para o dia) */
  function moonPhase(date) {
    var syn = 29.530588853, ref = Date.UTC(2000, 0, 6, 18, 14);
    var f = (((date.getTime() - ref) / 864e5) / syn) % 1; if (f < 0) f += 1;
    var names = [[.03, 'lua nova'], [.22, 'lua crescente'], [.28, 'quarto crescente'], [.47, 'crescente gibosa'], [.53, 'lua cheia'], [.72, 'minguante gibosa'], [.78, 'quarto minguante'], [.97, 'lua minguante'], [1.01, 'lua nova']];
    for (var i = 0; i < names.length; i++) if (f < names[i][0]) return { f: f, name: names[i][1] };
    return { f: f, name: 'lua nova' };
  }
  function moonIcon(f) {
    // disco iluminado desenhado com duas elipses
    var r = 7, k = Math.cos(2 * Math.PI * f) * r, waxing = f < .5;
    var lit = 'M8 1 A7 7 0 0 ' + (waxing ? 1 : 0) + ' 8 15 A' + Math.abs(k).toFixed(2) + ' 7 0 0 ' + ((k > 0) === waxing ? 0 : 1) + ' 8 1 Z';
    return '<svg class="moon__ico" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" class="moon__dark"/><path d="' + lit + '" class="moon__lit"/></svg>';
  }
  BH.moonPhase = moonPhase;

  /* ---------- frase que vai trocando ---------- */
  var qIndex = null, qTimer = null;
  function quoteList() { return (S().quotes || []).filter(function (q) { return q.text && q.text.trim(); }); }
  function quoteInner(q) {
    return '<p class="qrot__text">' + esc(q.text) + '</p>' + (q.author ? '<p class="qrot__by">' + esc(q.author) + '</p>' : '');
  }
  function quoteBlock() {
    var qs = quoteList();
    if (!qs.length) return '<section class="qrot qrot--empty"><button class="link-quiet" data-act="manageQuotes">+ adicionar frases que vão trocando aqui</button></section>';
    if (qIndex == null) qIndex = new Date().getDate() % qs.length;
    qIndex = qIndex % qs.length;
    return '<section class="qrot" aria-label="frase do momento" aria-live="polite">' +
      '<span class="qrot__mark" aria-hidden="true">“</span>' +
      '<div class="qrot__body" id="qrot-body">' + quoteInner(qs[qIndex]) + '</div>' +
      '<div class="qrot__ctrl">' + (qs.length > 1 ? '<button class="icon-btn icon-btn--sm" data-act="quoteStep" data-n="-1" aria-label="frase anterior">' + BH.icon('left') + '</button>' +
        '<span class="qrot__n">' + (qIndex + 1) + '/' + qs.length + '</span>' +
        '<button class="icon-btn icon-btn--sm" data-act="quoteStep" data-n="1" aria-label="próxima frase">' + BH.icon('right') + '</button>' : '') +
        '<button class="link-quiet" data-act="manageQuotes">editar frases</button></div></section>';
  }
  // troca só o texto da frase, sem redesenhar a página
  function showQuote(step) {
    var qs = quoteList(), body = document.getElementById('qrot-body');
    if (!qs.length || !body) return;
    qIndex = ((qIndex || 0) + step + qs.length) % qs.length;
    body.classList.add('is-out');
    setTimeout(function () {
      body.innerHTML = quoteInner(qs[qIndex]); body.classList.remove('is-out');
      var n = document.querySelector('.qrot__n'); if (n) n.textContent = (qIndex + 1) + '/' + qs.length;
    }, 350);
  }
  A.quoteStep = function (el) { showQuote(+el.getAttribute('data-n')); restartQuotes(); };
  function restartQuotes() {
    clearInterval(qTimer);
    qTimer = setInterval(function () {
      var q = document.querySelector('.qrot');
      if (!q || document.hidden || q.matches(':hover')) return;
      showQuote(1);
    }, 12000);
  }
  restartQuotes();
  A.manageQuotes = function () {
    App.openModal(function () {
      return '<header class="sheet__head"><div><p class="eyebrow">frases que vão trocando</p><h2 class="sheet__title">Minhas frases</h2></div><button class="icon-btn" data-act="closeModal" aria-label="fechar">' + BH.icon('x') + '</button></header>' +
        '<div class="sheet__body"><p class="muted small">Elas se revezam na tela Hoje a cada 12 segundos. Coloque trechos de músicas, livros, coisas que você ouviu ou pensou.</p>' +
        '<ul class="rows">' + (S().quotes || []).map(function (q) {
          return '<li class="rows__item rows__item--quote"><textarea rows="2" aria-label="frase" id="qt-' + q.id + '" data-bind="quotes/' + q.id + '/text">' + esc(q.text) + '</textarea>' +
            '<input aria-label="de quem é" placeholder="de quem é (opcional)" id="qa-' + q.id + '" data-bind="quotes/' + q.id + '/author" value="' + esc(q.author) + '">' +
            '<button class="icon-btn" data-act="delSub" data-path="quotes" data-id="' + q.id + '" aria-label="apagar frase">' + BH.icon('trash') + '</button></li>';
        }).join('') + '</ul>' +
        '<form class="stack" data-form="addQuote"><label class="field"><span class="field__label">Nova frase</span><textarea name="text" id="f-newquote" rows="2" placeholder="Escreva a frase…"></textarea></label>' +
        '<label class="field"><span class="field__label">De quem é</span><input name="author" id="f-newquote-a" placeholder="ex.: nome da música e artista"></label>' +
        '<button class="btn btn--wine" type="submit">adicionar frase</button></form></div>' +
        '<footer class="sheet__foot"><span class="grow"></span><button class="btn btn--wine" data-act="closeModal">pronto</button></footer>';
    });
  };
  A.addQuote = function (f, d) {
    if (!d.text.trim()) { f.querySelector('textarea').focus(); return; }
    S().quotes = S().quotes || [];
    S().quotes.push({ id: BH.store.uid(), text: d.text.trim(), author: (d.author || '').trim() });
    qIndex = S().quotes.length - 1;
    App.commit(); App.toast('Frase adicionada');
    var n = document.getElementById('f-newquote'); if (n) n.focus();
  };

  /* =================== DASHBOARD =================== */
  V.dashboard = function () {
    var t = u.today(), ws = u.weekStart(t), we = u.addDays(ws, 6);
    var tasks = M.activeTasks().filter(passTask);
    var overdue = tasks.filter(function (x) { return !x.done && x.due && x.due < t; });
    var week = tasks.filter(function (x) { return x.due && x.due >= ws && x.due <= we && !(x.due < t && !x.done); });
    var undated = tasks.filter(function (x) { return !x.due && !x.done; });
    var items = M.activeItems().filter(passItem);
    var pinned = items.filter(function (i) { return i.pinned; });
    var doing = items.filter(function (i) { return i.status === 'doing'; });
    var doneItems = items.filter(function (i) { return i.status === 'done'; });
    var dated = M.dated();
    var deadlines = dated.filter(function (d) { return (d.type === 'deadline' || d.type === 'exam') && !d.done && d.date >= t && u.diffDays(t, d.date) <= 45 && passCat(d.cat); })
      .sort(function (a, b) { return a.date.localeCompare(b.date); }).slice(0, 7);
    var events = dated.filter(function (d) { return (d.type === 'event' && passCat(d.cat) || d.type === 'gcal' && !App.filters.cat || d.type === 'class' && d.date === t && passCat(d.cat)) && d.date >= t; })
      .sort(function (a, b) { return (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')); }).slice(0, 7);
    var doneWeek = M.activeTasks().filter(function (x) { return x.done && x.doneAt && x.doneAt.slice(0, 10) >= ws; }).length;

    var h = [];
    h.push('<div class="page page--dash">');
    // ----- cabeçalho: o dia de hoje -----
    var moon = moonPhase(new Date());
    var parts = u.fmtLong(t).split(', ');
    var D = BH.doodle;
    h.push('<section class="today-head">' +
      '<span class="th-spiral">' + D.spiral('blue', 'hoje') + '</span>' +
      '<div class="today-head__text"><p class="eyebrow">2027.1 · ' + esc(M.text('cover.sub')) + '</p>' +
      '<h1 class="today-head__date">' + esc(parts[0]) + ', <em>' + esc(parts[1] || '') + '</em></h1>' +
      '<p class="today-head__meta"><span class="moon" title="fase da lua hoje">' + moonIcon(moon.f) + esc(moon.name) + '</span>' +
      '<span class="hand hand--wine">' + esc(M.text('dash.note')) + '</span>' +
      '<span class="th-marker marker-word marker-word--pink">' + esc(M.text('dash.marker')) + '</span></p></div>' +
      '<div class="today-head__ring"><span class="th-sticker">' + D.sticker(M.text('dash.sticker'), 'dash') + '</span>' + ring(M.overall(App.filters.cat), 'do caminho') + '<p class="hand">' + (doneWeek ? doneWeek + (doneWeek > 1 ? ' tarefas feitas' : ' tarefa feita') + ' esta semana' : 'um passo de cada vez') + '</p></div>' +
      '</section>');

    h.push(quoteBlock());
    h.push(F.studyStrip());

    // ----- HOJE: agenda + o que fazer + rituais -----
    var agendaToday = dated.filter(function (d) {
      return d.date === t && (d.type === 'class' || d.type === 'event' || d.type === 'gcal' || d.type === 'exam' || d.type === 'deadline') && !d.done;
    }).sort(function (a, b) { return (a.time || '99').localeCompare(b.time || '99'); });
    var todo = tasks.filter(function (x) { return !x.done && x.due && x.due <= t; })
      .sort(function (a, b) { return a.due.localeCompare(b.due); });
    var doneToday = tasks.filter(function (x) { return x.done && x.doneAt && x.doneAt.slice(0, 10) === t; });
    var habitsNow = S().habits.filter(function (x) { return !x.archived; });
    h.push('<section class="panel today" aria-labelledby="h-today"><span class="tape tape--top"></span>' + D.outline('yellow', 'today-' + t, .16) +
      '<span class="today__burst">' + D.burst('pink') + '</span><span class="today__star">' + D.star('blue') + '</span>' +
      '<div class="today__grid">' +
      '<div class="today__col"><h2 id="h-today" class="h3">Agenda de hoje</h2>' +
        (agendaToday.length ? '<ul class="drows">' + agendaToday.map(datedRow).join('') + '</ul>' : '<p class="muted small">Nenhuma aula ou compromisso hoje. Um dia aberto também é um presente.</p>') +
        '<button class="link-quiet" data-act="quickAdd" data-tab="event">+ compromisso</button></div>' +
      '<div class="today__col"><h2 class="h3"><span class="hl">Para fazer hoje</span></h2>' +
        '<form class="add-inline add-inline--quiet" data-form="quickTask"><input name="title" id="today-q" placeholder="O que precisa acontecer hoje?" aria-label="nova tarefa para hoje" autocomplete="off">' +
        '<input type="hidden" name="due" value="' + t + '"><input type="hidden" name="cat" value="' + esc(App.filters.cat) + '"><button class="btn btn--wine" type="submit">+</button></form>' +
        (todo.length ? '<ul class="tasks">' + todo.map(function (x) { return F.task(x); }).join('') + '</ul>' : '<p class="muted small">Nada pendente para hoje.</p>') +
        (doneToday.length ? '<ul class="tasks tasks--tight">' + doneToday.map(function (x) { return F.task(x); }).join('') + '</ul>' : '') + '</div>' +
      '</div>' +
      (habitsNow.length ? '<div class="rituals"><span class="eyebrow">rituais de hoje</span>' + habitsNow.map(function (x) {
        var on = !!x.log[t];
        return '<button class="ritual' + (on ? ' is-on' : '') + '" data-act="toggleHabit" data-id="' + x.id + '" data-date="' + t + '" aria-pressed="' + on + '">' + (on ? '✦ ' : '') + esc(x.name) + '</button>';
      }).join('') + '<button class="link-quiet" data-act="manageHabits">editar</button></div>' : '') +
      '</section>');

    h.push(filterBar());

    h.push('<div class="dash-grid">');
    // ----- próximos dias -----
    var nextDays = tasks.filter(function (x) { return x.due && x.due > t && x.due <= u.addDays(t, 7); });
    h.push('<section class="panel panel--notebook dash-week" aria-labelledby="h-week"><div class="panel__head"><h2 id="h-week" class="h2">Próximos dias</h2>' +
      '<span class="hand">' + u.fmtShort(u.addDays(t, 1)) + ' → ' + u.fmtShort(u.addDays(t, 7)) + '</span></div>' +
      '<form class="add-inline add-inline--quiet" data-form="quickTask"><input name="title" id="dash-q" placeholder="Nova tarefa…" aria-label="nova tarefa" autocomplete="off">' +
      '<input type="date" name="due" id="dash-q-due" value="' + u.addDays(t, 1) + '" aria-label="prazo"><input type="hidden" name="cat" value="' + esc(App.filters.cat) + '"><button class="btn btn--wine" type="submit">adicionar</button></form>');
    var anyWeek = false;
    for (var i = 1; i <= 7; i++) {
      var d = u.addDays(t, i), list = nextDays.filter(function (x) { return x.due === d; });
      if (!list.length) continue;
      anyWeek = true;
      h.push('<h3 class="day-label">' + (i === 1 ? 'amanhã · ' : '') + u.fmtLong(d) + '</h3><ul class="tasks">' + list.map(function (x) { return F.task(x); }).join('') + '</ul>');
    }
    if (!anyWeek) h.push('<p class="muted small pad-l">Nada marcado para os próximos dias.</p>');
    if (undated.length) h.push('<details class="undated"><summary>pendentes sem data <span class="pill">' + undated.length + '</span></summary><ul class="tasks">' + undated.slice(0, 30).map(function (x) { return F.task(x); }).join('') + '</ul></details>');
    h.push('</section>');

    // ----- coluna lateral -----
    h.push('<div class="dash-side">');
    h.push('<section class="panel panel--agenda" aria-labelledby="h-ev"><div class="panel__head"><h2 id="h-ev" class="h3">Próximos compromissos</h2><span class="row-wrap">' + (BH.google.connected() ? '' : '<button class="link-quiet" data-act="openGoogle">conectar Google Agenda</button>') + '<button class="link-quiet" data-act="quickAdd" data-tab="event">+ novo</button></span></div>' +
      (events.length ? '<ul class="drows">' + events.map(datedRow).join('') + '</ul>' : '<p class="muted small">Nenhum compromisso marcado. Reuniões, aulas e entrevistas aparecem aqui.</p>') +
      '<a class="link-quiet" href="#agenda">ver calendário →</a></section>');
    h.push(F.mailsPanel());
    h.push('<section class="panel panel--tag" aria-labelledby="h-dl"><span class="tape tape--top"></span><h2 id="h-dl" class="h3">Próximos prazos</h2>' +
      (deadlines.length ? '<ul class="drows">' + deadlines.map(datedRow).join('') + '</ul>' : '<p class="muted small">Sem prazos nos próximos 45 dias. Datas de prova, inscrição e entregas aparecem aqui.</p>') + '</section>');
    h.push('</div>');

    // ----- objetivos do semestre -----
    h.push('<section class="panel panel--strip dash-goals" aria-labelledby="h-goals"><div class="panel__head"><div><p class="eyebrow">' + esc(M.text('goals.kicker')) + '</p><h2 id="h-goals" class="h2">Objetivos principais do semestre</h2></div>' +
      '<p class="hand">' + esc(M.text('goals.note')) + '</p></div>' +
      (pinned.length ? '<ol class="goal-list">' + pinned.map(function (i) {
        var p = M.progress(i);
        return '<li class="goal' + (i.status === 'done' ? ' is-done' : '') + '"><button data-act="openItem" data-id="' + i.id + '">' +
          '<span class="goal__cat">' + F.dot(i.categoryId) + F.catName(i.categoryId) + '</span>' +
          '<span class="goal__title">' + esc(i.title) + '</span>' + F.bar(p) +
          '<span class="goal__pct">' + Math.round(p * 100) + '%</span></button></li>';
      }).join('') + '</ol>' : F.empty('Nenhum objetivo principal marcado.', 'Abra qualquer item e toque na estrela.')) + '</section>');

    // ----- projetos em andamento -----
    h.push('<section class="dash-projects" aria-labelledby="h-proj"><div class="panel__head"><h2 id="h-proj" class="h2">Em andamento</h2><a class="link-quiet" href="#vida">todos os planos →</a></div>' +
      (doing.length ? '<div class="index-cards">' + doing.slice(0, 8).map(function (i, n) {
        var next = M.itemTasks(i.id).filter(function (x) { return !x.done; }).sort(function (a, b) { return (a.due || '9').localeCompare(b.due || '9'); })[0];
        return '<button class="icard icard--' + (n % 3) + '" data-act="openItem" data-id="' + i.id + '">' +
          '<span class="icard__cat">' + F.dot(i.categoryId) + F.catName(i.categoryId) + '</span>' +
          '<span class="icard__title">' + esc(i.title) + '</span>' +
          (next ? '<span class="icard__next"><span class="hand">próximo passo</span> ' + esc(next.title) + (next.due ? ' · ' + u.relDay(next.due) : '') + '</span>' : '') +
          F.bar(M.progress(i)) + '</button>';
      }).join('') + '</div>' : F.empty('Nada em andamento ainda.', 'Quando você começar um objetivo, mude o status para "em andamento" ou marque a primeira etapa.')) + '</section>');

    // ----- hábitos -----
    h.push('<section class="panel panel--paper dash-habits" aria-labelledby="h-hab"><div class="panel__head"><div><p class="eyebrow">' + esc(M.text('habits.kicker')) + '</p><h2 id="h-hab" class="h3">Hábitos da semana</h2></div>' +
      '<button class="link-quiet" data-act="manageHabits">editar</button></div>' + habitsBlock() + '</section>');

    // ----- progresso por área -----
    h.push('<section class="panel dash-areas" aria-labelledby="h-areas"><h2 id="h-areas" class="h3">Progresso por área</h2><ul class="area-bars">' +
      S().categories.map(function (c) {
        var n = M.activeItems().filter(function (i) { return i.categoryId === c.id; }).length;
        return '<li><a href="#cat-' + c.id + '"><span class="area-bars__name">' + F.dot(c.id) + esc(c.name) + '</span>' +
          '<span class="area-bars__n">' + (n ? Math.round(M.overall(c.id) * 100) + '%' : '—') + '</span>' + F.bar(M.overall(c.id)) + '</a></li>';
      }).join('') + '</ul></section>');

    // ----- concluídos -----
    h.push('<section class="panel panel--done dash-done" aria-labelledby="h-done"><h2 id="h-done" class="h3">Metas concluídas</h2>' +
      (doneItems.length ? '<ul class="done-list">' + doneItems.map(function (i) {
        return '<li><button class="link-quiet" data-act="openItem" data-id="' + i.id + '">' + esc(i.title) + '</button>' + F.dot(i.categoryId) + '</li>';
      }).join('') + '</ul>' : '<p class="hand">a primeira está chegando.</p>') + '</section>');

    h.push('</div></div>');
    return h.join('');
  };

  function slotSrc(id) {
    var s = S().slots[id]; return s && s.src ? s.src : (BH.DEFAULTS.slots[id] || {}).src;
  }
  BH.slotSrc = slotSrc;

  /* =================== MY LIFE IN 2027 =================== */
  App.lifeArchived = false;
  V.life = function () {
    var q = App.lifeQ || '';
    var items = S().items.filter(function (i) {
      if (!!i.archived !== App.lifeArchived) return false;
      if (!passItem(i)) return false;
      if (q) { var n = u.norm(q); return u.norm(i.title + ' ' + i.description + ' ' + i.notes).indexOf(n) > -1; }
      return true;
    });
    var cats = S().categories.filter(function (c) { return passCat(c.id); });
    var groups = cats.map(function (c) { return { c: c, items: items.filter(function (i) { return i.categoryId === c.id; }) }; });
    var orphans = items.filter(function (i) { return !M.cat(i.categoryId); });
    var loose = M.activeTasks().filter(function (t) { return !t.itemId && passTask(t) && (!q || u.norm(t.title).indexOf(u.norm(q)) > -1); });

    var h = ['<div class="page page--life">'];
    h.push('<header class="page-head"><p class="eyebrow">' + esc(M.text('life.kicker')) + '</p><h1 class="display display--md">Minha vida <em>em 2027</em></h1>' +
      '<p class="lede">' + esc(M.text('life.title')) + '</p><p class="hand hand--olive">' + esc(M.text('life.note')) + '</p>' +
      '<div class="row-wrap"><button class="btn btn--wine" data-act="quickAdd" data-tab="item">' + BH.icon('plus') + ' novo objetivo ou projeto</button>' +
      '<button class="btn btn--line" data-act="manageCats">categorias</button></div></header>');

    h.push('<nav class="chips" aria-label="categorias"><button class="chip' + (!App.filters.cat ? ' is-on' : '') + '" data-act="chipCat" data-id="">todas</button>' +
      S().categories.map(function (c) {
        var n = S().items.filter(function (i) { return i.categoryId === c.id && !i.archived; }).length;
        return '<button class="chip' + (App.filters.cat === c.id ? ' is-on' : '') + '" data-act="chipCat" data-id="' + c.id + '">' + F.dot(c.id) + esc(c.name) + ' <small>' + n + '</small></button>';
      }).join('') + '<button class="chip chip--add" data-act="manageCats">+ categoria</button></nav>');

    h.push('<div class="toolbar"><label class="search"><span class="sr">pesquisar</span>' + BH.icon('search') + '<input id="life-q" type="search" placeholder="Pesquisar objetivos e projetos…" value="' + esc(q) + '" data-input="lifeSearch" autocomplete="off"></label>' +
      filterBar().replace('<label class="sel"><span class="sr">categoria</span>', '<label class="sel" hidden><span class="sr">categoria</span>') +
      '<label class="check check--line"><input type="checkbox" id="life-arch" data-act="toggleLifeArchived"' + (App.lifeArchived ? ' checked' : '') + '><span class="box" aria-hidden="true"></span> arquivados</label></div>');

    var any = false;
    groups.forEach(function (g) {
      if (!g.items.length && (q || App.lifeArchived || App.filters.prio || App.filters.status)) return;
      any = any || g.items.length > 0;
      h.push('<section class="life-group c-' + g.c.color + '"><header class="life-group__head"><h2 class="h2"><a href="#cat-' + g.c.id + '">' + esc(g.c.name) + '</a></h2>' +
        '<p class="muted">' + esc(g.c.desc || '') + '</p><span class="grow"></span>' +
        '<button class="link-quiet" data-act="newItem" data-cat="' + g.c.id + '">+ item</button><a class="link-quiet" href="#cat-' + g.c.id + '">abrir área →</a></header>' +
        (g.items.length ? '<ul class="irows">' + g.items.map(function (i) { return itemRow(i); }).join('') + '</ul>' : '<p class="muted small">Nada aqui ainda.</p>') + '</section>');
    });
    if (orphans.length) { any = true; h.push('<section class="life-group c-none"><header class="life-group__head"><h2 class="h2">Sem categoria</h2></header><ul class="irows">' + orphans.map(function (i) { return itemRow(i); }).join('') + '</ul></section>'); }
    if (!App.lifeArchived) h.push('<section class="life-group c-none"><header class="life-group__head"><h2 class="h2">Tarefas avulsas</h2><p class="muted">coisas soltas, sem projeto</p><span class="grow"></span><button class="link-quiet" data-act="archiveDone">arquivar concluídas</button></header>' +
      '<form class="add-inline add-inline--quiet" data-form="quickTask"><input name="title" id="life-task" placeholder="Nova tarefa avulsa…" aria-label="nova tarefa avulsa" autocomplete="off"><input type="date" name="due" id="life-task-due" aria-label="prazo"><input type="hidden" name="cat" value="' + esc(App.filters.cat) + '"><button class="btn btn--wine" type="submit">adicionar</button></form>' +
      (loose.length ? '<ul class="tasks">' + loose.map(function (t) { return F.task(t); }).join('') + '</ul>' : '') + '</section>');
    if (!any && (q || App.lifeArchived)) h.push(F.empty(App.lifeArchived ? 'Nenhum item arquivado com esses filtros.' : 'Nada encontrado para "' + esc(q) + '".'));
    h.push('</div>');
    return h.join('');
  };
  A.chipCat = function (el) { App.filters.cat = el.getAttribute('data-id'); App.render(); };
  A.lifeSearch = function (el) { App.lifeQ = el.value; App.render(); };
  A.toggleLifeArchived = function (el) { App.lifeArchived = el.checked; App.render(); };

  /* =================== AGENDA =================== */
  V.calendar = function () {
    var t = u.today();
    if (!App.cal.month) App.cal.month = t.slice(0, 7);
    if (!App.cal.selected) App.cal.selected = t;
    var ym = App.cal.month.split('-'), y = +ym[0], m = +ym[1] - 1;
    var first = new Date(y, m, 1), lead = (first.getDay() + 6) % 7;
    var start = u.addDays(u.iso(first), -lead);
    var dated = M.dated().filter(function (d) { return d.type === 'gcal' ? !App.filters.cat : passCat(d.cat); });
    var workouts = (S().health.workouts || []);
    var byDay = {};
    dated.forEach(function (d) { (byDay[d.date] = byDay[d.date] || []).push(d); });

    var h = ['<div class="page page--cal">'];
    h.push('<header class="page-head page-head--row"><div><p class="eyebrow">agenda · compromissos e prazos</p><h1 class="display display--md">' + u.MONTHS[m] + ' <em>' + y + '</em></h1></div>' +
      '<div class="row-wrap"><button class="icon-btn icon-btn--line" data-act="calMove" data-n="-1" aria-label="mês anterior">' + BH.icon('left') + '</button>' +
      '<button class="btn btn--line" data-act="calToday">hoje</button>' +
      '<button class="icon-btn icon-btn--line" data-act="calMove" data-n="1" aria-label="próximo mês">' + BH.icon('right') + '</button>' +
      '<button class="btn btn--wine" data-act="newEvent" data-date="' + App.cal.selected + '">' + BH.icon('plus') + ' compromisso</button></div></header>' +
      '<p class="gline">' + (BH.google.connected() ? '<span class="cdot c-gcal"></span>eventos da Google Agenda ' + F.gStatus() : '<button class="link-quiet" data-act="openGoogle">conectar Google Agenda</button>') + '</p>');
    h.push(filterBar(false));
    h.push('<div class="cal-layout"><div class="cal" role="grid" aria-label="calendário de ' + u.MONTHS[m] + '">');
    h.push('<div class="cal__wd" role="row">' + ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map(function (w) { return '<span role="columnheader">' + w + '</span>'; }).join('') + '</div><div class="cal__grid">');
    for (var i = 0; i < 42; i++) {
      var d = u.addDays(start, i), p = u.parse(d), inMonth = p.getMonth() === m;
      if (i === 35 && !inMonth) break;
      var list = (byDay[d] || []).sort(function (a, b) { return (a.time || '').localeCompare(b.time || ''); });
      var gym = workouts.some(function (w) { return w.date === d; });
      h.push('<button class="cal__day' + (inMonth ? '' : ' is-out') + (d === t ? ' is-today' : '') + (d === App.cal.selected ? ' is-sel' : '') + '" data-act="calSelect" data-date="' + d + '" aria-label="' + u.fmtLong(d) + ', ' + list.length + ' itens">' +
        '<span class="cal__n">' + p.getDate() + (gym ? '<i class="gym-dot" title="treino"></i>' : '') + '</span>' +
        list.slice(0, 3).map(function (e) {
          var c = M.cat(e.cat);
          return '<span class="cal__ev t-' + e.type + ' c-' + (e.type === 'gcal' ? 'gcal' : c ? c.color : 'none') + (e.done ? ' is-done' : '') + '">' + esc(e.title) + '</span>';
        }).join('') + (list.length > 3 ? '<span class="cal__more">+' + (list.length - 3) + '</span>' : '') + '</button>');
    }
    h.push('</div></div>');

    // painel do dia
    var sel = App.cal.selected, dayList = (byDay[sel] || []);
    h.push('<aside class="panel panel--notebook cal-day"><p class="eyebrow">dia selecionado</p><h2 class="h2">' + u.fmtLong(sel) + '</h2>' +
      (dayList.length ? '<ul class="drows">' + dayList.map(datedRow).join('') + '</ul>' : '<p class="muted small">Nada neste dia.</p>') +
      '<form class="add-inline add-inline--stack" data-form="quickTask"><input name="title" id="cal-task" placeholder="Tarefa para este dia…" aria-label="tarefa para este dia" autocomplete="off"><input type="hidden" name="due" value="' + sel + '"><button class="btn btn--line" type="submit">+ tarefa</button></form>' +
      '<button class="btn btn--line" data-act="newEvent" data-date="' + sel + '">+ compromisso neste dia</button></aside></div>');

    // tarefas da semana selecionada
    var ws = u.weekStart(sel), wt = M.activeTasks().filter(function (x) { return x.due && x.due >= ws && x.due <= u.addDays(ws, 6) && passTask(x); });
    h.push('<section class="panel panel--paper cal-week"><div class="panel__head"><h2 class="h2">Tarefas da semana</h2><span class="hand">' + u.fmtShort(ws) + ' → ' + u.fmtShort(u.addDays(ws, 6)) + '</span></div><div class="week-cols">');
    for (var k = 0; k < 7; k++) {
      var dd = u.addDays(ws, k), l = wt.filter(function (x) { return x.due === dd; });
      h.push('<div class="week-col' + (dd === t ? ' is-today' : '') + '"><h3 class="day-label">' + u.WD_SHORT[u.parse(dd).getDay()] + ' <small>' + u.parse(dd).getDate() + '</small></h3>' +
        (l.length ? '<ul class="tasks tasks--tight">' + l.map(function (x) { return F.task(x, { showItem: false }); }).join('') + '</ul>' : '<p class="muted small">—</p>') + '</div>');
    }
    h.push('</div></section></div>');
    return h.join('');
  };
  A.calMove = function (el) {
    var p = App.cal.month.split('-'), d = new Date(+p[0], +p[1] - 1 + +el.getAttribute('data-n'), 1);
    App.cal.month = u.iso(d).slice(0, 7); App.render();
  };
  A.calToday = function () { App.cal.month = u.today().slice(0, 7); App.cal.selected = u.today(); App.render(); };
  A.calSelect = function (el) {
    App.cal.selected = el.getAttribute('data-date');
    App.cal.month = App.cal.selected.slice(0, 7);
    App.render();
    var p = document.querySelector('.cal-day'); if (p && window.innerWidth < 900) p.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  /* =================== ARQUIVO =================== */
  V.archive = function () {
    var items = S().items.filter(function (i) { return i.archived; });
    var tasks = S().tasks.filter(function (t) { return t.archived; });
    var h = ['<div class="page page--archive"><header class="page-head"><p class="eyebrow">arquivo</p><h1 class="display display--md">O que já <em>passou</em></h1>' +
      '<p class="lede">Itens arquivados saem do dia a dia, mas o histórico fica guardado aqui.</p></header>'];
    h.push('<section class="life-group c-none"><header class="life-group__head"><h2 class="h2">Objetivos e projetos</h2></header>' +
      (items.length ? '<ul class="irows">' + items.map(function (i) {
        return itemRow(i, { showCat: true }).replace('</li>', '<span class="irow__actions"><button class="btn btn--line" data-act="archiveItem" data-id="' + i.id + '">desarquivar</button></span></li>');
      }).join('') + '</ul>' : '<p class="muted small">Nenhum item arquivado.</p>') + '</section>');
    h.push('<section class="life-group c-none"><header class="life-group__head"><h2 class="h2">Tarefas</h2></header>' +
      (tasks.length ? '<ul class="tasks">' + tasks.map(function (t) { return F.task(t).replace('</li>', '<button class="btn btn--line" data-act="archiveTask" data-id="' + t.id + '">restaurar</button></li>'); }).join('') + '</ul>' : '<p class="muted small">Nenhuma tarefa arquivada.</p>') + '</section></div>');
    return h.join('');
  };

  /* =================== BUSCA =================== */
  V.search = function () {
    var r = M.search(App.query);
    var h = ['<div class="page page--search"><header class="page-head"><p class="eyebrow">pesquisa</p>' +
      '<label class="search search--big"><span class="sr">pesquisar</span>' + BH.icon('search') + '<input id="search-big" type="search" value="' + esc(App.query) + '" placeholder="Tarefas, projetos, disciplinas, empresas…" data-input="globalSearch" autocomplete="off"></label></header>'];
    if (!App.query.trim()) { h.push(F.empty('O que você procura?', 'A pesquisa olha títulos, descrições, anotações, professores e empresas.')); return h.join('') + '</div>'; }
    var total = r.items.length + r.tasks.length + r.events.length;
    if (!total) h.push(F.empty('Nada encontrado para "' + esc(App.query) + '".'));
    if (r.items.length) h.push('<section class="life-group c-none"><h2 class="h3">Objetivos e projetos</h2><ul class="irows">' + r.items.map(function (i) { return itemRow(i, { showCat: true }); }).join('') + '</ul></section>');
    if (r.tasks.length) h.push('<section class="life-group c-none"><h2 class="h3">Tarefas</h2><ul class="tasks">' + r.tasks.map(function (t) { return F.task(t); }).join('') + '</ul></section>');
    if (r.events.length) h.push('<section class="life-group c-none"><h2 class="h3">Compromissos</h2><ul class="drows">' + r.events.map(function (e) { return datedRow({ type: 'event', date: e.date, time: e.time, title: e.title, ref: e, cat: e.categoryId }); }).join('') + '</ul></section>');
    return h.join('') + '</div>';
  };
  A.globalSearch = function (el) {
    App.query = el.value;
    if (App.route !== 'busca') { location.hash = 'busca'; return; }
    App.render();
  };
})(window.BH = window.BH || {});
