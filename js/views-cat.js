/* Página de categoria + ferramentas próprias de cada área. */
(function (BH) {
  'use strict';
  var App = BH.App, M = BH.model, F = BH.frag, u = BH.u, esc = u.esc, A = BH.actions, V = BH.views;
  var S = function () { return App.state; };
  var MOD = {};

  V.category = function () {
    var c = M.cat(App.param);
    var items = M.activeItems().filter(function (i) { return i.categoryId === c.id; });
    var modKinds = { university: 'course', career: 'opportunity', projects: 'project', home: 'room', finance: 'saving' };
    var mk = modKinds[c.module];
    var general = items.filter(function (i) { return i.kind !== mk; });
    var loose = M.activeTasks().filter(function (t) { return !t.itemId && t.categoryId === c.id; });
    var events = S().events.filter(function (e) { return e.categoryId === c.id && e.date >= u.today(); }).sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); });
    var pct = Math.round(M.overall(c.id) * 100);
    var area = BH.DEFAULTS.areas.filter(function (a) { return a.category === c.id; })[0];

    var h = ['<div class="page page--cat c-' + c.color + '">'];
    h.push('<header class="cat-head">' +
      '<div class="cat-head__text"><p class="eyebrow">' + (area ? esc(area.kicker) + ' · ' : '') + 'área da vida</p>' +
      '<h1 class="display display--md">' + esc(c.name) + '</h1>' +
      (c.desc ? '<p class="lede">' + esc(c.desc) + '</p>' : '') +
      '<p class="cat-head__stats"><span><strong>' + items.length + '</strong> itens ativos</span><span><strong>' + pct + '%</strong> do caminho</span>' +
        (events.length ? '<span><strong>' + events.length + '</strong> compromissos à frente</span>' : '') + '</p>' +
      '<div class="row-wrap"><button class="btn btn--wine" data-act="newItem" data-cat="' + c.id + '">' + BH.icon('plus') + ' novo item</button>' +
      '<button class="btn btn--line" data-act="newEvent" data-cat="' + c.id + '">+ compromisso</button>' +
      '<button class="btn btn--ghost" data-act="manageCats">editar categoria</button></div></div>' +
      (area && BH.slotSrc(area.slots[0]) ? '<figure class="cat-head__img">' + F.img(BH.slotSrc(area.slots[0]), esc(c.name), 'frame--wide', (BH.DEFAULTS.slots[area.slots[0]] || {}).sketch) + '<span class="tape tape--tr"></span>' +
        '<figcaption class="hand">' + esc(area.quote) + '</figcaption></figure>' : '') +
      '</header>');

    if (c.module && MOD[c.module]) h.push(MOD[c.module](c, items));

    h.push('<section class="life-group"><header class="life-group__head"><h2 class="h2">' + (c.module ? 'Objetivos & metas' : 'Itens desta área') + '</h2><span class="grow"></span>' +
      '<button class="link-quiet" data-act="newItem" data-cat="' + c.id + '">+ item</button></header>' +
      (general.length ? '<ul class="irows">' + general.map(function (i) { return F.itemRow(i); }).join('') + '</ul>' :
        F.empty('Nada por aqui ainda.', 'Crie um objetivo e quebre em etapas pequenas, cada uma com o seu prazo.', '<button class="btn btn--line" data-act="newItem" data-cat="' + c.id + '">+ primeiro item</button>')) + '</section>');

    h.push('<div class="two-col"><section class="panel panel--notebook"><div class="panel__head"><h2 class="h3">Tarefas avulsas</h2></div>' +
      '<form class="add-inline add-inline--quiet" data-form="quickTask"><input name="title" id="cat-task" placeholder="Nova tarefa…" aria-label="nova tarefa" autocomplete="off"><input type="date" name="due" id="cat-task-due" aria-label="prazo"><input type="hidden" name="cat" value="' + c.id + '"><button class="btn btn--wine" type="submit">adicionar</button></form>' +
      (loose.length ? '<ul class="tasks">' + loose.map(function (t) { return F.task(t, { showCat: false }); }).join('') + '</ul>' : '<p class="muted small">Tarefas soltas desta área aparecem aqui.</p>') + '</section>' +
      '<section class="panel panel--agenda"><div class="panel__head"><h2 class="h3">Próximos compromissos</h2><button class="link-quiet" data-act="newEvent" data-cat="' + c.id + '">+ novo</button></div>' +
      (events.length ? '<ul class="drows">' + events.map(function (e) { return F.datedRow({ type: 'event', date: e.date, time: e.time, title: e.title, ref: e, cat: e.categoryId }); }).join('') + '</ul>' : '<p class="muted small">Nada marcado.</p>') + '</section></div>');
    h.push('</div>');
    return h.join('');
  };

  /* ---------------- UNIVERSIDADE ---------------- */
  MOD.university = function (c, items) {
    var courses = items.filter(function (i) { return i.kind === 'course'; });
    var periods = {};
    courses.forEach(function (i) { var p = (i.extra.period || 'sem período'); (periods[p] = periods[p] || []).push(i); });
    var upcoming = [];
    courses.forEach(function (i) { (i.extra.evaluations || []).forEach(function (e) { if (e.date && e.date >= u.today()) upcoming.push({ e: e, i: i }); }); });
    upcoming.sort(function (a, b) { return a.e.date.localeCompare(b.e.date); });

    var h = '<section class="module"><header class="module__head"><div><p class="eyebrow">cadeiras do período</p><h2 class="h2">Disciplinas</h2></div><span class="grow"></span>' +
      '<button class="btn btn--line" data-act="newItem" data-cat="' + c.id + '" data-kind="course">+ disciplina</button></header>';
    if (!courses.length) h += F.empty('Cadastre as cadeiras de 2027.1.', 'Cada disciplina guarda professor, horários, avaliações, notas, atividades pendentes e observações.', '<button class="btn btn--wine" data-act="newItem" data-cat="' + c.id + '" data-kind="course">+ primeira disciplina</button>');
    Object.keys(periods).sort().forEach(function (p) {
      h += '<h3 class="day-label">' + esc(p) + '</h3><div class="course-cards">' + periods[p].map(function (i, n) {
        var x = i.extra, evs = x.evaluations || [];
        var graded = evs.filter(function (e) { return e.grade !== '' && e.grade != null; });
        var ws = graded.reduce(function (s, e) { return s + (u.num(e.weight) || 1); }, 0);
        var avg = ws ? graded.reduce(function (s, e) { return s + u.num(e.grade) * (u.num(e.weight) || 1); }, 0) / ws : null;
        var next = evs.filter(function (e) { return e.date && e.date >= u.today(); }).sort(function (a, b) { return a.date.localeCompare(b.date); })[0];
        var pend = M.itemTasks(i.id).filter(function (t) { return !t.done; }).length;
        return '<button class="course" data-act="openItem" data-id="' + i.id + '" style="--r:' + ([-0.6, 0.5, -0.3, 0.7][n % 4]) + 'deg">' +
          '<span class="course__name">' + esc(i.title || 'disciplina sem nome') + '</span>' +
          '<span class="course__prof">' + (x.professor ? 'prof. ' + esc(x.professor) : '<em>professor(a) a definir</em>') + '</span>' +
          (x.schedule ? '<span class="course__sched">' + esc(x.schedule) + (x.room ? ' · ' + esc(x.room) : '') + '</span>' : '') +
          '<span class="course__foot">' +
            '<span>' + (avg != null ? 'média <strong>' + avg.toFixed(1).replace('.', ',') + '</strong>' : evs.length + ' avaliações') + '</span>' +
            (next ? '<span class="due">' + esc(next.name || 'avaliação') + ' · ' + u.relDay(next.date) + '</span>' : '') +
            (pend ? '<span>' + pend + ' pendente' + (pend > 1 ? 's' : '') + '</span>' : '') +
          '</span></button>';
      }).join('') + '</div>';
    });
    if (upcoming.length) h += '<h3 class="day-label">próximas avaliações</h3><ul class="drows">' + upcoming.slice(0, 8).map(function (r) {
      return F.datedRow({ type: 'exam', date: r.e.date, title: (r.e.name || 'avaliação') + ' · ' + r.i.title, ref: r.i, cat: c.id });
    }).join('') + '</ul>';
    return h + '</section>';
  };

  /* ---------------- CARREIRA ---------------- */
  MOD.career = function (c, items) {
    var ops = items.filter(function (i) { return i.kind === 'opportunity'; });
    var counts = {};
    ops.forEach(function (o) { counts[o.extra.stage] = (counts[o.extra.stage] || 0) + 1; });
    var h = '<section class="module"><header class="module__head"><div><p class="eyebrow">processos seletivos</p><h2 class="h2">Oportunidades de estágio</h2></div><span class="grow"></span>' +
      '<button class="btn btn--line" data-act="newItem" data-cat="' + c.id + '" data-kind="opportunity">+ oportunidade</button></header>';
    if (!ops.length) return h + F.empty('Nenhuma vaga mapeada ainda.', 'Registre empresa, vaga, link, data de inscrição e em que etapa você está.', '<button class="btn btn--wine" data-act="newItem" data-cat="' + c.id + '" data-kind="opportunity">+ primeira vaga</button>') + '</section>';
    h += '<p class="hand">' + Object.keys(BH.STAGES).filter(function (k) { return counts[k]; }).map(function (k) { return counts[k] + ' ' + BH.STAGES[k]; }).join(' · ') + '</p>';
    h += '<div class="ledger" role="table" aria-label="oportunidades"><div class="ledger__row ledger__row--head" role="row"><span role="columnheader">empresa · vaga</span><span role="columnheader">inscrição</span><span role="columnheader">etapa</span><span role="columnheader">link</span></div>' +
      ops.map(function (o) {
        var x = o.extra;
        return '<div class="ledger__row' + (x.stage === 'encerrada' ? ' is-done' : '') + (x.stage === 'aprovada' ? ' is-win' : '') + '" role="row">' +
          '<button class="ledger__main" role="cell" data-act="openItem" data-id="' + o.id + '"><strong>' + esc(x.company || o.title || 'empresa') + '</strong><span>' + esc(x.role || 'vaga a definir') + '</span></button>' +
          '<span role="cell" class="ledger__date">' + (x.appliedAt ? u.fmtShort(x.appliedAt) : '—') + '</span>' +
          '<span role="cell"><label class="sel sel--sm"><span class="sr">etapa</span><select id="stage-' + o.id + '" data-bind="items/' + o.id + '/extra/stage">' + F.opts(BH.STAGES, x.stage) + '</select></label></span>' +
          '<span role="cell">' + (x.link ? '<a class="link-quiet" href="' + esc(x.link) + '" target="_blank" rel="noopener">candidatura ↗</a>' : '<span class="muted">—</span>') + '</span></div>';
      }).join('') + '</div>';
    return h + '</section>';
  };

  /* ---------------- SALA DE AÇÕES ---------------- */
  MOD.projects = function (c, items) {
    var ps = items.filter(function (i) { return i.kind === 'project'; });
    var h = '<section class="module"><header class="module__head"><div><p class="eyebrow">projetos, pesquisas e entregas</p><h2 class="h2">Projetos</h2></div><span class="grow"></span>' +
      '<button class="btn btn--line" data-act="newEvent" data-cat="' + c.id + '" data-kind="reuniao">+ reunião</button>' +
      '<button class="btn btn--line" data-act="newItem" data-cat="' + c.id + '" data-kind="project">+ projeto</button></header>';
    if (!ps.length) return h + F.empty('Nenhum projeto cadastrado.', 'Projetos em andamento, ideias futuras, pesquisas, responsabilidades, entregas e metas. Cada um tem etapas, tarefas, documentos, reuniões e anotações.', '<button class="btn btn--wine" data-act="newItem" data-cat="' + c.id + '" data-kind="project">+ primeiro projeto</button>') + '</section>';
    Object.keys(BH.PTYPES).forEach(function (k) {
      var list = ps.filter(function (p) { return (p.extra.type || 'em andamento') === k; });
      if (!list.length) return;
      h += '<h3 class="day-label">' + BH.PTYPES[k] + '</h3><div class="index-cards">' + list.map(function (p, n) {
        var ts = M.itemTasks(p.id), next = ts.filter(function (t) { return !t.done; }).sort(function (a, b) { return (a.due || '9').localeCompare(b.due || '9'); })[0];
        var meet = S().events.filter(function (e) { return e.itemId === p.id && e.date >= u.today(); }).sort(function (a, b) { return a.date.localeCompare(b.date); })[0];
        return '<button class="icard icard--' + (n % 3) + '" data-act="openItem" data-id="' + p.id + '">' +
          '<span class="icard__cat">' + F.status(p.status) + '</span><span class="icard__title">' + esc(p.title || 'projeto sem nome') + '</span>' +
          (next ? '<span class="icard__next"><span class="hand">próximo</span> ' + esc(next.title) + (next.due ? ' · ' + u.relDay(next.due) : '') + '</span>' : '') +
          (meet ? '<span class="icard__next"><span class="hand">reunião</span> ' + u.fmtShort(meet.date) + (meet.time ? ' · ' + esc(meet.time) : '') + '</span>' : '') +
          '<span class="icard__foot">' + ts.length + ' tarefas · ' + (p.extra.docs || []).length + ' docs' + (p.due ? ' · prazo ' + u.fmtShort(p.due) : '') + '</span>' +
          F.bar(M.progress(p)) + '</button>';
      }).join('') + '</div>';
    });
    return h + '</section>';
  };

  /* ---------------- SAÚDE & ACADEMIA ---------------- */
  App.gymMonth = null;
  MOD.health = function (c) {
    var H = S().health, t = u.today();
    if (!App.gymMonth) App.gymMonth = t.slice(0, 7);
    var ym = App.gymMonth.split('-'), y = +ym[0], m = +ym[1] - 1;
    var first = new Date(y, m, 1), lead = (first.getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
    var logs = H.workouts;
    var monthN = logs.filter(function (w) { return w.date.slice(0, 7) === App.gymMonth; }).length;
    var ws = u.weekStart(t), weekN = logs.filter(function (w) { return w.date >= ws && w.date <= u.addDays(ws, 6); }).length;
    var streak = 0, wk = ws;
    if (!weekN) wk = u.addDays(ws, -7);
    while (logs.some(function (w) { return w.date >= wk && w.date <= u.addDays(wk, 6); })) { streak++; wk = u.addDays(wk, -7); }
    App.gymSplit = App.gymSplit || (H.split[0] ? H.split[0].name : '');

    var h = '<section class="module module--health"><header class="module__head"><div><p class="eyebrow">constância &gt; intensidade</p><h2 class="h2">Academia</h2></div></header>';
    h += '<div class="health-grid">';
    // calendário de treinos
    h += '<div class="panel panel--paper gym-cal"><div class="panel__head"><h3 class="h3">' + u.MONTHS[m] + ' ' + y + '</h3><span class="row-wrap">' +
      '<button class="icon-btn" data-act="gymMove" data-n="-1" aria-label="mês anterior">' + BH.icon('left') + '</button>' +
      '<button class="icon-btn" data-act="gymMove" data-n="1" aria-label="próximo mês">' + BH.icon('right') + '</button></span></div>' +
      '<p class="muted small">Toque em um dia para marcar (ou desmarcar) o treino.</p>' +
      (H.split.length ? '<label class="sel sel--sm">registrar como <select id="gym-split" data-act="setGymSplit">' + H.split.map(function (s) { return '<option' + (s.name === App.gymSplit ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '<option value=""' + (!App.gymSplit ? ' selected' : '') + '>sem divisão</option></select></label>' : '') +
      '<div class="mini-cal">' + ['s', 't', 'q', 'q', 's', 's', 'd'].map(function (w) { return '<span class="mini-cal__wd">' + w + '</span>'; }).join('');
    for (var i = 0; i < lead; i++) h += '<span></span>';
    for (var d = 1; d <= days; d++) {
      var iso = u.iso(new Date(y, m, d)), w = logs.filter(function (x) { return x.date === iso; })[0];
      h += '<button class="mini-cal__d' + (w ? ' is-on' : '') + (iso === t ? ' is-today' : '') + '" data-act="toggleWorkout" data-date="' + iso + '" aria-pressed="' + !!w + '" aria-label="' + u.fmtLong(iso) + (w ? ', treino ' + esc(w.split || '') : '') + '">' + d + (w && w.split ? '<small>' + esc(w.split.slice(0, 2)) + '</small>' : '') + '</button>';
    }
    h += '</div><p class="gym-stats"><span><strong>' + weekN + '</strong> esta semana</span><span><strong>' + monthN + '</strong> no mês</span><span><strong>' + streak + '</strong> semana' + (streak === 1 ? '' : 's') + ' seguidas</span></p></div>';

    // divisão de treinos
    h += '<div class="panel panel--notebook"><div class="panel__head"><h3 class="h3">Divisão de treinos</h3></div>' +
      (H.split.length ? '<ul class="rows">' + H.split.map(function (s) {
        return '<li class="rows__item rows__item--split"><input aria-label="nome" id="sn-' + s.id + '" data-bind="health/split/' + s.id + '/name" value="' + esc(s.name) + '" placeholder="A">' +
          '<input aria-label="descrição" id="sd-' + s.id + '" data-bind="health/split/' + s.id + '/desc" value="' + esc(s.desc) + '" placeholder="ex.: superiores">' +
          '<button class="icon-btn" data-act="delSub" data-path="health/split" data-id="' + s.id + '" aria-label="remover divisão">' + BH.icon('trash') + '</button></li>';
      }).join('') + '</ul>' : '<p class="muted small">Ex.: A — superiores, B — inferiores, C — corpo todo.</p>') +
      '<form class="add-inline" data-form="addSplit"><input name="name" id="f-split" placeholder="Treino (ex.: A)" aria-label="nome do treino" autocomplete="off"><input name="desc" id="f-split-desc" placeholder="foco" aria-label="foco do treino"><button class="btn btn--wine" type="submit">+</button></form></div>';

    // evolução de cargas
    h += '<div class="panel panel--paper lifts"><div class="panel__head"><h3 class="h3">Evolução de cargas</h3></div>' +
      (H.lifts.length ? H.lifts.map(function (l) {
        var es = (l.entries || []).slice().sort(function (a, b) { return a.date.localeCompare(b.date); });
        var last = es[es.length - 1], best = es.reduce(function (b, e) { return u.num(e.load) > b ? u.num(e.load) : b; }, 0);
        return '<details class="lift"><summary><span class="lift__name">' + esc(l.name) + '</span>' + spark(es) +
          '<span class="lift__last">' + (last ? u.num(last.load) + ' kg' : '—') + '</span><span class="muted small">máx. ' + best + ' kg</span></summary>' +
          '<ul class="rows">' + es.slice().reverse().map(function (e) {
            return '<li class="rows__item rows__item--lift"><span class="date-chip">' + u.fmtShort(e.date) + '</span><span>' + u.num(e.load) + ' kg' + (e.reps ? ' × ' + esc(e.reps) : '') + '</span>' +
              '<button class="icon-btn" data-act="delSub" data-path="health/lifts/' + l.id + '/entries" data-id="' + e.id + '" aria-label="remover registro">' + BH.icon('trash') + '</button></li>';
          }).join('') + '</ul>' +
          '<form class="add-inline" data-form="addLift" data-id="' + l.id + '"><input type="date" name="date" value="' + t + '" aria-label="data" id="ld-' + l.id + '"><input name="load" inputmode="decimal" placeholder="kg" aria-label="carga em kg" id="ll-' + l.id + '"><input name="reps" placeholder="séries × reps" aria-label="repetições" id="lr-' + l.id + '"><button class="btn btn--wine" type="submit">registrar</button></form>' +
          '<button class="link-quiet danger" data-act="delSub" data-path="health/lifts" data-id="' + l.id + '">remover exercício</button></details>';
      }).join('') : '<p class="muted small">Adicione um exercício para acompanhar a carga ao longo do ano.</p>') +
      '<form class="add-inline" data-form="addExercise"><input name="name" id="f-ex" placeholder="Exercício (ex.: agachamento)" aria-label="novo exercício" autocomplete="off"><button class="btn btn--line" type="submit">+ exercício</button></form></div>';

    // hábitos
    h += '<div class="panel panel--tag"><span class="tape tape--top"></span><div class="panel__head"><h3 class="h3">Hábitos de autocuidado</h3><button class="link-quiet" data-act="manageHabits">editar</button></div>' + F.habits(true) + '</div>';
    h += '</div></section>';
    return h;
  };
  function spark(es) {
    if (es.length < 2) return '<span class="spark"></span>';
    var vals = es.map(function (e) { return u.num(e.load); }), mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), rng = mx - mn || 1;
    var pts = vals.map(function (v, i) { return (i / (vals.length - 1) * 76 + 2).toFixed(1) + ',' + (20 - (v - mn) / rng * 16).toFixed(1); });
    return '<svg class="spark" viewBox="0 0 80 22" aria-hidden="true"><polyline points="' + pts.join(' ') + '" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<circle cx="' + pts[pts.length - 1].split(',')[0] + '" cy="' + pts[pts.length - 1].split(',')[1] + '" r="2.2" fill="currentColor"/></svg>';
  }
  A.gymMove = function (el) {
    var p = App.gymMonth.split('-'), d = new Date(+p[0], +p[1] - 1 + +el.getAttribute('data-n'), 1);
    App.gymMonth = u.iso(d).slice(0, 7); App.render();
  };
  A.setGymSplit = function (el) { App.gymSplit = el.value; };
  A.toggleWorkout = function (el) {
    var d = el.getAttribute('data-date'), H = S().health;
    var has = H.workouts.filter(function (w) { return w.date === d; })[0];
    if (has) H.workouts = H.workouts.filter(function (w) { return w !== has; });
    else {
      H.workouts.push({ id: BH.store.uid(), date: d, split: App.gymSplit || '', notes: '' });
      // marca o hábito "Treinar", se existir
      var hab = S().habits.filter(function (x) { return /trein/i.test(x.name) && !x.archived; })[0];
      if (hab) hab.log[d] = true;
    }
    App.commit();
  };
  A.addSplit = function (f, d) {
    if (!d.name.trim()) return;
    S().health.split.push({ id: BH.store.uid(), name: d.name.trim(), desc: d.desc.trim() });
    if (!App.gymSplit) App.gymSplit = d.name.trim();
    App.commit(); var n = document.getElementById('f-split'); if (n) n.focus();
  };
  A.addExercise = function (f, d) {
    if (!d.name.trim()) return;
    S().health.lifts.push({ id: BH.store.uid(), name: d.name.trim(), entries: [] });
    App.commit();
  };
  A.addLift = function (f, d) {
    if (!d.load) { f.querySelector('[name=load]').focus(); return; }
    var l = S().health.lifts.filter(function (x) { return x.id === f.getAttribute('data-id'); })[0];
    l.entries.push({ id: BH.store.uid(), date: d.date || u.today(), load: u.num(d.load), reps: d.reps });
    App.commit();
    var det = document.querySelectorAll('.lift');
    Array.prototype.forEach.call(det, function (x) { if (x.querySelector('[data-id="' + l.id + '"]')) x.open = true; });
  };

  /* ---------------- CASA ---------------- */
  MOD.home = function (c, items) {
    var rooms = items.filter(function (i) { return i.kind === 'room'; });
    var total = 0;
    rooms.forEach(function (r) { (r.extra.shopping || []).forEach(function (s) { if (!s.bought) total += u.num(s.price); }); });
    var h = '<section class="module"><header class="module__head"><div><p class="eyebrow">um ambiente de cada vez</p><h2 class="h2">Ambientes</h2></div><span class="grow"></span>' +
      (total ? '<span class="pill">compras previstas ' + u.money(total) + '</span>' : '') +
      '<button class="btn btn--line" data-act="newItem" data-cat="' + c.id + '" data-kind="room">+ ambiente</button></header>';
    if (!rooms.length) return h + F.empty('Nenhum ambiente ainda.', 'Crie um para cada canto: quarto, cozinha, documentos…') + '</section>';
    h += '<div class="rooms">' + rooms.map(function (r, n) {
      var ts = M.itemTasks(r.id), shop = r.extra.shopping || [];
      var left = shop.filter(function (s) { return !s.bought; });
      return '<article class="room room--' + (n % 3) + '"><header class="room__head"><button class="link-quiet room__name" data-act="openItem" data-id="' + r.id + '">' + esc(r.title || 'ambiente') + '</button>' + F.bar(M.progress(r)) + '</header>' +
        (ts.length ? '<ul class="tasks tasks--tight">' + ts.map(function (t) { return F.task(t, { showCat: false, showItem: false }); }).join('') + '</ul>' : '') +
        '<form class="add-inline add-inline--quiet" data-form="addStep" data-id="' + r.id + '"><input name="title" id="rt-' + r.id + '" placeholder="+ tarefa" aria-label="nova tarefa em ' + esc(r.title) + '" autocomplete="off"><input type="hidden" name="due" value=""></form>' +
        (shop.length ? '<p class="room__shop"><span class="hand">comprar</span> ' + left.slice(0, 4).map(function (s) { return esc(s.name) + (s.price ? ' <small>' + u.money(s.price) + '</small>' : ''); }).join(' · ') + (left.length > 4 ? ' · +' + (left.length - 4) : '') + (left.length ? '' : 'tudo comprado ✓') + '</p>' : '') +
        '<form class="add-inline add-inline--quiet" data-form="addShop" data-id="' + r.id + '"><input name="name" id="rs-' + r.id + '" placeholder="+ item para comprar" aria-label="item para comprar" autocomplete="off"><input name="price" inputmode="decimal" placeholder="R$" aria-label="valor estimado" id="rsp-' + r.id + '"><button class="btn btn--line" type="submit">ok</button></form>' +
        '</article>';
    }).join('') + '</div>';
    return h + '</section>';
  };
  A.addShop = function (f, d) {
    if (!d.name.trim()) return;
    var r = M.item(f.getAttribute('data-id'));
    r.extra.shopping = r.extra.shopping || [];
    r.extra.shopping.push({ id: BH.store.uid(), name: d.name.trim(), price: d.price ? u.num(d.price) : '', bought: false });
    App.commit(); var n = document.getElementById('rs-' + r.id); if (n) n.focus();
  };

  /* ---------------- FINANÇAS ---------------- */
  App.finMonth = null;
  BH.FIN_CATS = ['moradia', 'alimentação', 'transporte', 'faculdade', 'saúde', 'lazer', 'compras', 'assinaturas', 'presentes', 'renda fixa', 'renda variável', 'reserva', 'salário / bolsa', 'outros'];
  BH.FIN_KINDS = { gasto: 'gasto', receita: 'entrada', investimento: 'investimento' };
  MOD.finance = function (c, items) {
    var F2 = S().finance; F2.fixed = F2.fixed || [];
    if (!App.finMonth) App.finMonth = u.today().slice(0, 7);
    var ym = App.finMonth.split('-'), y = +ym[0], m = +ym[1] - 1;
    var month = F2.entries.filter(function (e) { return e.date && e.date.slice(0, 7) === App.finMonth; }).sort(function (a, b) { return b.date.localeCompare(a.date); });
    function sum(list, k) { return list.filter(function (e) { return e.kind === k; }).reduce(function (s, e) { return s + u.num(e.amount); }, 0); }
    var inc = sum(month, 'receita'), exp = sum(month, 'gasto'), inv = sum(month, 'investimento');
    var invAll = sum(F2.entries, 'investimento');
    var byCat = {};
    month.filter(function (e) { return e.kind === 'gasto'; }).forEach(function (e) { byCat[e.category || 'outros'] = (byCat[e.category || 'outros'] || 0) + u.num(e.amount); });
    var catKeys = Object.keys(byCat).sort(function (a, b) { return byCat[b] - byCat[a]; });
    var maxCat = catKeys.length ? byCat[catKeys[0]] : 1;
    var fixedTotal = F2.fixed.reduce(function (s, f) { return s + u.num(f.amount); }, 0);
    var savings = items.filter(function (i) { return i.kind === 'saving'; });

    var h = '<section class="module module--fin"><header class="module__head"><div><p class="eyebrow">o mês em números</p><h2 class="h2">' + u.MONTHS[m] + ' ' + y + '</h2></div><span class="grow"></span>' +
      '<button class="icon-btn icon-btn--line" data-act="finMove" data-n="-1" aria-label="mês anterior">' + BH.icon('left') + '</button>' +
      '<button class="icon-btn icon-btn--line" data-act="finMove" data-n="1" aria-label="próximo mês">' + BH.icon('right') + '</button></header>';
    h += '<dl class="fin-sum"><div><dt>entradas</dt><dd>' + u.money(inc) + '</dd></div><div><dt>gastos</dt><dd>' + u.money(exp) + '</dd></div>' +
      '<div><dt>investido no mês</dt><dd>' + u.money(inv) + '</dd></div><div class="fin-sum__bal"><dt>sobrou</dt><dd class="' + (inc - exp - inv < 0 ? 'neg' : '') + '">' + u.money(inc - exp - inv) + '</dd></div>' +
      '<div class="fin-sum__all"><dt>total já investido</dt><dd>' + u.money(invAll) + '</dd></div></dl>';

    h += '<div class="fin-grid"><div class="panel panel--paper"><h3 class="h3">Registrar</h3>' +
      '<form class="fin-form" data-form="addEntry"><div class="grid-fields">' +
      '<label class="field"><span class="field__label">Tipo</span><select name="kind" id="fe-kind">' + F.opts(BH.FIN_KINDS, App.lastFinKind || 'gasto') + '</select></label>' +
      '<label class="field"><span class="field__label">Valor</span><input name="amount" id="fe-amount" inputmode="decimal" placeholder="R$ 0,00" required></label>' +
      '<label class="field"><span class="field__label">Data</span><input type="date" name="date" id="fe-date" value="' + (App.finMonth === u.today().slice(0, 7) ? u.today() : App.finMonth + '-01') + '"></label>' +
      '<label class="field"><span class="field__label">Categoria</span><input name="category" id="fe-cat" list="fin-cats" placeholder="alimentação"></label>' +
      '</div><label class="field field--full"><span class="field__label">Descrição</span><input name="desc" id="fe-desc" placeholder="opcional"></label>' +
      '<datalist id="fin-cats">' + BH.FIN_CATS.map(function (x) { return '<option value="' + x + '">'; }).join('') + '</datalist>' +
      '<button class="btn btn--wine" type="submit">registrar</button></form></div>';

    h += '<div class="panel panel--notebook"><h3 class="h3">Lançamentos do mês</h3>' +
      (month.length ? '<ul class="ledger-list">' + month.map(function (e) {
        return '<li class="kind-' + e.kind + '"><span class="date-chip">' + u.fmtShort(e.date) + '</span><span class="ledger-list__d">' + esc(e.desc || e.category || BH.FIN_KINDS[e.kind]) +
          '<small>' + esc(BH.FIN_KINDS[e.kind]) + (e.category ? ' · ' + esc(e.category) : '') + '</small></span>' +
          '<span class="ledger-list__v">' + (e.kind === 'receita' ? '+' : e.kind === 'gasto' ? '−' : '') + u.money(e.amount) + '</span>' +
          '<button class="icon-btn" data-act="delSub" data-path="finance/entries" data-id="' + e.id + '" aria-label="remover lançamento">' + BH.icon('trash') + '</button></li>';
      }).join('') + '</ul>' : '<p class="muted small">Nenhum lançamento neste mês.</p>') + '</div>';

    h += '<div class="panel"><h3 class="h3">Para onde foi o dinheiro</h3>' +
      (catKeys.length ? '<ul class="area-bars">' + catKeys.map(function (k) {
        return '<li><span class="area-bars__name">' + esc(k) + '</span><span class="area-bars__n">' + u.money(byCat[k]) + '</span>' + F.bar(byCat[k] / maxCat) + '</li>';
      }).join('') + '</ul>' : '<p class="muted small">Registre gastos para ver a divisão por categoria.</p>') + '</div>';

    h += '<div class="panel panel--tag"><span class="tape tape--top"></span><div class="panel__head"><h3 class="h3">Despesas fixas</h3>' + (fixedTotal ? '<span class="pill">' + u.money(fixedTotal) + '/mês</span>' : '') + '</div>' +
      (F2.fixed.length ? '<ul class="rows">' + F2.fixed.map(function (f) {
        return '<li class="rows__item rows__item--fixed"><input aria-label="despesa" id="fx-n-' + f.id + '" data-bind="finance/fixed/' + f.id + '/name" value="' + esc(f.name) + '">' +
          '<input aria-label="valor" inputmode="decimal" data-type="number" id="fx-a-' + f.id + '" data-bind="finance/fixed/' + f.id + '/amount" value="' + esc(f.amount) + '">' +
          '<button class="icon-btn" data-act="delSub" data-path="finance/fixed" data-id="' + f.id + '" aria-label="remover despesa fixa">' + BH.icon('trash') + '</button></li>';
      }).join('') + '</ul><button class="btn btn--line" data-act="launchFixed">lançar fixas em ' + u.MONTHS[m] + '</button>' : '<p class="muted small">Aluguel, internet, transporte, assinaturas…</p>') +
      '<form class="add-inline" data-form="addFixed"><input name="name" id="f-fixed" placeholder="Nova despesa fixa" aria-label="nova despesa fixa" autocomplete="off"><input name="amount" inputmode="decimal" placeholder="R$" aria-label="valor" id="f-fixed-v"><button class="btn btn--wine" type="submit">+</button></form></div>';
    h += '</div>';

    h += '<header class="module__head"><div><p class="eyebrow">reserva, viagens, compras planejadas</p><h2 class="h2">Metas de economia</h2></div><span class="grow"></span>' +
      '<button class="btn btn--line" data-act="newItem" data-cat="' + c.id + '" data-kind="saving">+ meta</button></header>' +
      (savings.length ? '<div class="savings">' + savings.map(function (s) {
        var tgt = u.num(s.extra.target), sv = M.saved(s);
        return '<button class="saving" data-act="openItem" data-id="' + s.id + '"><span class="saving__t">' + esc(s.title) + '</span>' +
          '<span class="saving__v">' + u.money(sv) + (tgt ? ' <small>de ' + u.money(tgt) + '</small>' : ' <small>defina a meta</small>') + '</span>' + F.bar(M.progress(s)) +
          (s.due ? '<span class="muted small">até ' + u.fmtShort(s.due) + '</span>' : '') + '</button>';
      }).join('') + '</div>' : F.empty('Nenhuma meta de economia.', 'Crie uma para a reserva, uma viagem ou uma compra planejada.'));
    return h + '</section>';
  };
  A.finMove = function (el) {
    var p = App.finMonth.split('-'), d = new Date(+p[0], +p[1] - 1 + +el.getAttribute('data-n'), 1);
    App.finMonth = u.iso(d).slice(0, 7); App.render();
  };
  A.addEntry = function (f, d) {
    var v = u.num(d.amount);
    if (!v) { f.querySelector('[name=amount]').focus(); return; }
    App.lastFinKind = d.kind;
    S().finance.entries.push({ id: BH.store.uid(), date: d.date || u.today(), kind: d.kind, amount: v, category: d.category.trim(), desc: d.desc.trim() });
    App.commit(); App.toast(BH.FIN_KINDS[d.kind] + ' de ' + u.money(v) + ' registrado');
    var n = document.getElementById('fe-amount'); if (n) n.focus();
  };
  A.addFixed = function (f, d) {
    if (!d.name.trim()) return;
    S().finance.fixed.push({ id: BH.store.uid(), name: d.name.trim(), amount: u.num(d.amount) });
    App.commit(); var n = document.getElementById('f-fixed'); if (n) n.focus();
  };
  A.launchFixed = function () {
    var F2 = S().finance, mon = App.finMonth;
    var already = F2.entries.filter(function (e) { return e.fixedId && e.date.slice(0, 7) === mon; }).map(function (e) { return e.fixedId; });
    var n = 0;
    F2.fixed.forEach(function (f) {
      if (already.indexOf(f.id) > -1 || !u.num(f.amount)) return;
      F2.entries.push({ id: BH.store.uid(), date: mon + '-01', kind: 'gasto', amount: u.num(f.amount), category: 'fixas', desc: f.name, fixedId: f.id }); n++;
    });
    App.commit(); App.toast(n ? n + ' despesas fixas lançadas' : 'As despesas fixas deste mês já foram lançadas');
  };

  /* ---------------- VIDA PESSOAL ---------------- */
  MOD.personal = function () {
    var lists = S().personal;
    var h = '<section class="module"><header class="module__head"><div><p class="eyebrow">viver, não só planejar</p><h2 class="h2">Coisas que quero viver</h2></div></header><div class="scrap-lists">';
    h += lists.map(function (l, n) {
      var done = l.entries.filter(function (e) { return e.done; }).length;
      return '<article class="scrap scrap--' + (n % 4) + '"><header class="scrap__head"><input class="scrap__title" aria-label="nome da lista" id="pl-' + l.id + '" data-bind="personal/' + l.id + '/name" value="' + esc(l.name) + '">' +
        (l.entries.length ? '<span class="hand">' + done + '/' + l.entries.length + '</span>' : '') + '</header>' +
        '<ul class="tasks tasks--tight">' + l.entries.map(function (e) {
          return '<li class="task' + (e.done ? ' is-done' : '') + '"><label class="check"><input type="checkbox" data-bind="personal/' + l.id + '/entries/' + e.id + '/done"' + (e.done ? ' checked' : '') + '><span class="box" aria-hidden="true"></span><span class="sr">feito</span></label>' +
            '<input class="task__input" aria-label="item" id="pe-' + e.id + '" data-bind="personal/' + l.id + '/entries/' + e.id + '/text" value="' + esc(e.text) + '">' +
            '<button class="icon-btn icon-btn--sm" data-act="delSub" data-path="personal/' + l.id + '/entries" data-id="' + e.id + '" aria-label="remover">' + BH.icon('x') + '</button></li>';
        }).join('') + '</ul>' +
        '<form class="add-inline add-inline--quiet" data-form="addPersonal" data-id="' + l.id + '"><input name="text" id="pn-' + l.id + '" placeholder="+ adicionar" aria-label="adicionar em ' + esc(l.name) + '" autocomplete="off"></form>' +
        '<button class="link-quiet danger small" data-act="delPersonalList" data-id="' + l.id + '">excluir lista</button></article>';
    }).join('');
    h += '<form class="scrap scrap--new" data-form="addPersonalList"><label class="field"><span class="field__label">Nova lista</span><input name="name" id="f-plist" placeholder="ex.: Restaurantes, Filmes…" autocomplete="off"></label><button class="btn btn--line" type="submit">criar lista</button></form>';
    h += '</div></section>';
    h += BH.frag.journal();
    return h;
  };
  A.addPersonal = function (f, d) {
    if (!d.text.trim()) return;
    var l = S().personal.filter(function (x) { return x.id === f.getAttribute('data-id'); })[0];
    l.entries.push({ id: BH.store.uid(), text: d.text.trim(), done: false, date: '' });
    App.commit(); var n = document.getElementById('pn-' + l.id); if (n) n.focus();
  };
  A.addPersonalList = function (f, d) {
    if (!d.name.trim()) return;
    S().personal.push({ id: BH.store.uid(), name: d.name.trim(), entries: [] }); App.commit();
  };
  A.delPersonalList = function (el) {
    var id = el.getAttribute('data-id'), l = S().personal.filter(function (x) { return x.id === id; })[0];
    App.confirm('Excluir a lista <strong>' + esc(l.name) + '</strong> e os ' + l.entries.length + ' itens dela?', 'excluir', function () {
      S().personal = S().personal.filter(function (x) { return x.id !== id; }); App.commit();
    });
  };
})(window.BH = window.BH || {});
