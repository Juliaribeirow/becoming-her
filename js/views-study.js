/* ==========================================================================
   Estudos: CPA (a partir de 28/12) + faculdade (aulas a partir de 1º/3)
   Um lugar só para os dois, porque disputam o mesmo tempo.
   ========================================================================== */
(function (BH) {
  'use strict';
  var App = BH.App, M = BH.model, F = BH.frag, u = BH.u, esc = u.esc, A = BH.actions, V = BH.views;
  var S = function () { return App.state; };
  var DAYS = { 1: 'segunda', 2: 'terça', 3: 'quarta', 4: 'quinta', 5: 'sexta', 6: 'sábado' };
  var DAYS_SHORT = { 1: 'seg', 2: 'ter', 3: 'qua', 4: 'qui', 5: 'sex', 6: 'sáb' };

  function study() {
    var s = S().study || (S().study = BH.store.defaultStudy());
    return s;
  }
  function cpaItem() {
    return S().items.filter(function (i) { return !i.archived && /\bCPA\b/i.test(i.title); })[0] || null;
  }
  function courses() {
    return M.activeItems().filter(function (i) { return i.kind === 'course'; });
  }
  function classesOf(c) { return (c.extra && c.extra.classes) || []; }
  function mins(t) { var p = (t || '0:0').split(':'); return (+p[0]) * 60 + (+p[1] || 0); }
  function hours(m) { var h = Math.floor(m / 60), r = m % 60; return h ? h + 'h' + (r ? ('0' + r).slice(-2) : '') : r + ' min'; }

  /* Aulas como ocorrências no calendário, entre o início e o fim do período */
  M.classOccurrences = function () {
    var sem = study().semester, out = [];
    if (!sem.start) return out;
    var end = sem.end || u.addDays(sem.start, 7 * 18);
    courses().forEach(function (c) {
      classesOf(c).forEach(function (k) {
        if (!k.day) return;
        var d = sem.start, guard = 0;
        while (u.parse(d).getDay() !== +k.day && guard++ < 7) d = u.addDays(d, 1);
        for (; d <= end; d = u.addDays(d, 7)) {
          out.push({ type: 'class', date: d, time: k.start, title: c.title, ref: c, cat: c.categoryId, slot: k });
        }
      });
    });
    return out;
  };

  /* ---------------- CPA ---------------- */
  function cpaWeek() {
    var ws = u.weekStart(u.today()), we = u.addDays(ws, 6);
    return study().cpa.sessions.filter(function (x) { return x.date >= ws && x.date <= we; })
      .reduce(function (s, x) { return s + u.num(x.minutes); }, 0);
  }
  M.cpaSummary = function () {
    var c = study().cpa, t = u.today();
    var mods = c.modules, done = mods.filter(function (m) { return m.done; }).length;
    return {
      started: !c.start || t >= c.start,
      daysToStart: c.start ? u.diffDays(t, c.start) : null,
      daysToExam: c.exam ? u.diffDays(t, c.exam) : null,
      weekMin: cpaWeek(), goalMin: u.num(c.weeklyHours) * 60,
      modDone: done, modTotal: mods.length
    };
  };

  function cpaSection() {
    var c = study().cpa, sum = M.cpaSummary(), it = cpaItem(), t = u.today();
    var mocks = c.mocks.slice().sort(function (a, b) { return a.date.localeCompare(b.date); });
    var target = u.num(c.target) || 70;
    var gen = S().tasks.filter(function (x) { return x.gen === 'cpa' && !x.archived; });
    var nextTasks = gen.filter(function (x) { return !x.done; }).sort(function (a, b) { return (a.due || '9').localeCompare(b.due || '9'); }).slice(0, 4);
    var h = '<section class="study-block study-cpa" id="cpa"><header class="module__head"><div><p class="eyebrow">certificação ANBIMA</p><h2 class="h2">CPA</h2></div><span class="grow"></span>' +
      (it ? '<button class="link-quiet" data-act="openItem" data-id="' + it.id + '">abrir objetivo</button>' : '') + '</header>';

    // faixa de datas
    h += '<div class="cpa-dates">' +
      '<label class="field"><span class="field__label">Começo dos estudos</span><input type="date" id="cpa-start" data-bind="study/cpa/start" data-rerender value="' + esc(c.start) + '"></label>' +
      '<label class="field"><span class="field__label">Data da prova</span><input type="date" id="cpa-exam" data-bind="study/cpa/exam" data-rerender value="' + esc(c.exam) + '"></label>' +
      '<label class="field"><span class="field__label">Horas por semana</span><input id="cpa-hours" inputmode="decimal" data-type="number" data-bind="study/cpa/weeklyHours" value="' + esc(c.weeklyHours) + '"></label>' +
      '<div class="cpa-count">' +
        (sum.daysToExam != null && sum.daysToExam >= 0 ? '<span class="cpa-count__n">' + sum.daysToExam + '</span><span class="cpa-count__l">dias para a prova</span>' :
         sum.daysToStart > 0 ? '<span class="cpa-count__n">' + sum.daysToStart + '</span><span class="cpa-count__l">dias para começar</span>' :
         '<span class="cpa-count__l">defina a data da prova para montar o cronograma</span>') +
      '</div></div>';
    if (!c.exam) {
      h += '<p class="quick-dates"><span class="muted small">Ainda sem data? Escolha uma meta:</span>' + [8, 10, 12].map(function (w) {
        return '<button class="chip" data-act="cpaExamIn" data-weeks="' + w + '">' + w + ' semanas de estudo</button>';
      }).join('') + '</p>';
    }

    h += '<div class="study-grid">';
    // módulos
    h += '<div class="panel panel--notebook"><div class="panel__head"><h3 class="h3">Conteúdo</h3><span class="hand">' + sum.modDone + '/' + sum.modTotal + ' revisados</span></div>' +
      '<ul class="rows">' + c.modules.map(function (m) {
        var P = 'study/cpa/modules/' + m.id + '/';
        return '<li class="rows__item rows__item--mod' + (m.done ? ' is-done' : '') + '"><label class="check"><input type="checkbox" data-bind="' + P + 'done"' + (m.done ? ' checked' : '') + '><span class="box" aria-hidden="true"></span><span class="sr">revisado</span></label>' +
          '<input aria-label="tema" id="cm-' + m.id + '" data-bind="' + P + 'name" value="' + esc(m.name) + '">' +
          '<button class="icon-btn icon-btn--sm" data-act="delSub" data-path="study/cpa/modules" data-id="' + m.id + '" aria-label="remover tema">' + BH.icon('x') + '</button></li>';
      }).join('') + '</ul>' +
      '<form class="add-inline add-inline--quiet" data-form="cpaAddModule"><input name="name" id="cpa-newmod" placeholder="+ tema (ex.: Fundos de investimento)" aria-label="novo tema" autocomplete="off"></form>' +
      '<p class="muted small">Temas da nova CPA segundo materiais de preparação. Confira o programa oficial da ANBIMA e ajuste.</p></div>';

    // cronograma
    h += '<div class="panel panel--paper"><div class="panel__head"><h3 class="h3">Cronograma</h3>' +
      (gen.length ? '<span class="pill">' + gen.filter(function (x) { return x.done; }).length + ' de ' + gen.length + '</span>' : '') + '</div>' +
      (gen.length ? '<ul class="tasks tasks--tight">' + nextTasks.map(function (x) { return F.task(x, { showCat: false, showItem: false }); }).join('') + '</ul>' +
        '<p class="muted small">As tarefas do cronograma aparecem também em "Esta semana" e na agenda.</p>' : '<p class="muted small">Divide os temas pelas semanas entre o começo e a prova, deixando as duas últimas semanas para simulados e revisão. Cada semana vira uma tarefa com prazo.</p>') +
      '<button class="btn ' + (gen.length ? 'btn--line' : 'btn--wine') + '" data-act="cpaPlan"' + (c.exam ? '' : ' disabled title="defina a data da prova"') + '>' + (gen.length ? 'refazer cronograma' : 'montar cronograma') + '</button></div>';

    // horas de estudo
    var ws = u.weekStart(t), bars = [];
    for (var i = 0; i < 7; i++) {
      var d = u.addDays(ws, i), m = c.sessions.filter(function (x) { return x.date === d; }).reduce(function (s, x) { return s + u.num(x.minutes); }, 0);
      bars.push({ d: d, m: m });
    }
    var maxBar = Math.max(60, Math.max.apply(null, bars.map(function (b) { return b.m; })));
    h += '<div class="panel panel--paper"><div class="panel__head"><h3 class="h3">Horas de estudo</h3><span class="hand">' + hours(sum.weekMin) + (sum.goalMin ? ' de ' + hours(sum.goalMin) : '') + ' esta semana</span></div>' +
      '<div class="week-bars" role="img" aria-label="minutos estudados por dia nesta semana">' + bars.map(function (b) {
        return '<span class="week-bars__d' + (b.d === t ? ' is-today' : '') + '"><span class="week-bars__b" style="height:' + Math.round(b.m / maxBar * 100) + '%"></span><small>' + u.WD_SHORT[u.parse(b.d).getDay()].slice(0, 1) + '</small></span>';
      }).join('') + '</div>' +
      (sum.goalMin ? F.bar(Math.min(1, sum.weekMin / sum.goalMin)) : '') +
      '<form class="add-inline" data-form="cpaLog"><input type="date" name="date" value="' + t + '" aria-label="data" id="cpa-log-date">' +
      '<input name="minutes" inputmode="numeric" placeholder="min" aria-label="minutos" id="cpa-log-min">' +
      '<select name="module" aria-label="tema" id="cpa-log-mod"><option value="">tema</option>' + c.modules.map(function (m) { return '<option value="' + m.id + '">' + esc(m.name) + '</option>'; }).join('') + '</select>' +
      '<button class="btn btn--wine" type="submit">registrar</button></form>' +
      (c.sessions.length ? '<details class="undated"><summary>registros <span class="pill">' + c.sessions.length + '</span></summary><ul class="ledger-list">' +
        c.sessions.slice().sort(function (a, b) { return b.date.localeCompare(a.date); }).slice(0, 20).map(function (x) {
          var mod = c.modules.filter(function (m) { return m.id === x.module; })[0];
          return '<li><span class="date-chip">' + u.fmtShort(x.date) + '</span><span class="ledger-list__d">' + (mod ? esc(mod.name) : 'estudo') + '</span><span class="ledger-list__v">' + hours(u.num(x.minutes)) + '</span>' +
            '<button class="icon-btn" data-act="delSub" data-path="study/cpa/sessions" data-id="' + x.id + '" aria-label="remover registro">' + BH.icon('trash') + '</button></li>';
        }).join('') + '</ul></details>' : '') + '</div>';

    // simulados
    h += '<div class="panel panel--tag"><span class="tape tape--top"></span><div class="panel__head"><h3 class="h3">Simulados</h3><span class="muted small">minha meta: ' + target + '%</span></div>' +
      (mocks.length ? mockChart(mocks, target) + '<ul class="ledger-list">' + mocks.slice().reverse().map(function (x) {
        var pct = scorePct(x);
        return '<li><span class="date-chip">' + u.fmtShort(x.date) + '</span><span class="ledger-list__d">' + esc(x.right) + ' de ' + esc(x.total) + (x.notes ? '<small>' + esc(x.notes) + '</small>' : '') + '</span>' +
          '<span class="ledger-list__v ' + (pct >= target ? 'is-ok' : 'is-low') + '">' + pct + '%</span>' +
          '<button class="icon-btn" data-act="delSub" data-path="study/cpa/mocks" data-id="' + x.id + '" aria-label="remover simulado">' + BH.icon('trash') + '</button></li>';
      }).join('') + '</ul>' : '<p class="muted small">Registre cada simulado para ver sua evolução até a prova.</p>') +
      '<form class="add-inline" data-form="cpaMock"><input type="date" name="date" value="' + t + '" aria-label="data" id="cpa-mock-date">' +
      '<input name="right" inputmode="numeric" placeholder="acertos" aria-label="acertos" id="cpa-mock-right">' +
      '<input name="total" inputmode="numeric" placeholder="de" aria-label="total de questões" id="cpa-mock-total">' +
      '<button class="btn btn--wine" type="submit">salvar</button></form>' +
      '<label class="field"><span class="field__label">Minha meta (%)</span><input id="cpa-target" inputmode="numeric" data-type="number" data-bind="study/cpa/target" value="' + esc(c.target) + '"></label></div>';
    h += '</div></section>';
    return h;
  }
  function scorePct(x) { var tot = u.num(x.total); return tot ? Math.round(u.num(x.right) / tot * 100) : 0; }
  function mockChart(mocks, target) {
    var W = 280, H = 90, pad = 8;
    var pts = mocks.map(function (x, i) {
      var px = mocks.length === 1 ? W / 2 : pad + i * (W - 2 * pad) / (mocks.length - 1);
      return [px, H - pad - scorePct(x) / 100 * (H - 2 * pad)];
    });
    var ty = H - pad - target / 100 * (H - 2 * pad);
    return '<svg class="mock-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="evolução dos simulados">' +
      '<line x1="0" x2="' + W + '" y1="' + ty + '" y2="' + ty + '" class="mock-chart__target"/>' +
      (pts.length > 1 ? '<polyline points="' + pts.map(function (p) { return p.join(','); }).join(' ') + '" class="mock-chart__line"/>' : '') +
      pts.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.5" class="mock-chart__dot"/>'; }).join('') + '</svg>';
  }

  A.cpaExamIn = function (el) {
    var c = study().cpa, base = c.start && c.start > u.today() ? c.start : u.today();
    c.exam = u.addDays(base, 7 * +el.getAttribute('data-weeks'));
    App.commit(); App.toast('Prova marcada para ' + u.fmtFull(c.exam) + '. Você pode mudar a data quando se inscrever.');
  };
  A.cpaAddModule = function (f, d) {
    if (!d.name.trim()) return;
    study().cpa.modules.push({ id: BH.store.uid(), name: d.name.trim(), done: false });
    App.commit(); var n = document.getElementById('cpa-newmod'); if (n) n.focus();
  };
  A.cpaLog = function (f, d) {
    var m = u.num(d.minutes);
    if (!m) { f.querySelector('[name=minutes]').focus(); return; }
    study().cpa.sessions.push({ id: BH.store.uid(), date: d.date || u.today(), minutes: m, module: d.module || '' });
    App.commit(); App.toast(hours(m) + ' de estudo registrados');
  };
  A.cpaMock = function (f, d) {
    var r = u.num(d.right), tot = u.num(d.total);
    if (!tot || r > tot) { App.toast('Informe acertos e o total de questões'); return; }
    study().cpa.mocks.push({ id: BH.store.uid(), date: d.date || u.today(), right: r, total: tot, notes: '' });
    App.commit(); App.toast('Simulado salvo: ' + Math.round(r / tot * 100) + '%');
  };

  // Divide os temas pelas semanas; as 2 últimas ficam para simulados e revisão
  A.cpaPlan = function () {
    var c = study().cpa, old = S().tasks.filter(function (x) { return x.gen === 'cpa' && !x.done; });
    var run = function () {
      var start = c.start && c.start > u.today() ? c.start : u.today();
      var weeks = Math.max(1, Math.floor(u.diffDays(start, c.exam) / 7));
      var review = weeks >= 4 ? 2 : weeks >= 2 ? 1 : 0;
      var studyWeeks = weeks - review;
      var mods = c.modules.filter(function (m) { return !m.done; });
      if (!mods.length) mods = c.modules;
      var it = cpaItem();
      if (!it) { it = App.createItem({ title: 'Fazer a CPA', categoryId: 'c-car', priority: 'high' }); it.pinned = true; }
      it.due = c.exam;
      if (it.status === 'todo') it.status = 'doing';
      S().tasks = S().tasks.filter(function (x) { return !(x.gen === 'cpa' && !x.done); });
      var add = function (title, due) {
        var tk = BH.store.newTask({ title: title, due: due, itemId: it.id, categoryId: it.categoryId, priority: 'high' });
        tk.gen = 'cpa'; S().tasks.push(tk);
      };
      for (var w = 0; w < studyWeeks; w++) {
        var due = u.addDays(start, w * 7 + 6);
        if (due > c.exam) due = c.exam;
        if (studyWeeks >= mods.length) {
          // um tema por semana; temas com mais de uma semana mostram "semana x de y"
          var idx = Math.floor(w * mods.length / studyWeeks);
          var span = [], i2;
          for (i2 = 0; i2 < studyWeeks; i2++) if (Math.floor(i2 * mods.length / studyWeeks) === idx) span.push(i2);
          add('CPA · ' + mods[idx].name + (span.length > 1 ? ' (semana ' + (span.indexOf(w) + 1) + ' de ' + span.length + ')' : ''), due);
        } else {
          // menos semanas que temas: cada semana junta alguns
          var from = Math.floor(w * mods.length / studyWeeks), to = Math.floor((w + 1) * mods.length / studyWeeks);
          add('CPA · ' + mods.slice(from, to).map(function (m) { return m.name; }).join(' + '), due);
        }
      }
      for (var r = 0; r < review; r++) {
        var d2 = u.addDays(start, (studyWeeks + r) * 7 + 6);
        add('CPA · simulado completo + revisar erros', d2 > c.exam ? c.exam : d2);
      }
      add('CPA · prova', c.exam);
      App.commit();
      App.toast('Cronograma pronto: ' + (studyWeeks + review + 1) + ' tarefas até a prova');
    };
    if (old.length) App.confirm('Refazer o cronograma? As ' + old.length + ' tarefas da CPA ainda não feitas serão recriadas. As concluídas ficam.', 'refazer', run);
    else run();
  };

  function timetable(cs) {
    var h = '';
    var slots = [];
    cs.forEach(function (c) { classesOf(c).forEach(function (k) { if (k.day && k.start && k.end) slots.push({ c: c, k: k }); }); });
    var useSat = slots.some(function (s) { return +s.k.day === 6; });
    var dayList = useSat ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5];
    var lo = 7 * 60, hi = 23 * 60;
    if (slots.length) {
      lo = Math.min.apply(null, slots.map(function (s) { return mins(s.k.start); })); lo = Math.floor(lo / 60) * 60;
      hi = Math.max.apply(null, slots.map(function (s) { return mins(s.k.end); })); hi = Math.ceil(hi / 60) * 60;
    }
    h += '<div class="timetable-wrap"><div class="timetable" style="--rows:' + ((hi - lo) / 60) + ';--cols:' + dayList.length + '">' +
      '<span class="timetable__corner"></span>' + dayList.map(function (d) { return '<span class="timetable__day">' + DAYS_SHORT[d] + '</span>'; }).join('');
    for (var hh = lo; hh < hi; hh += 60) h += '<span class="timetable__hour" style="grid-row:' + ((hh - lo) / 60 + 2) + '">' + (hh / 60) + 'h</span>';
    slots.forEach(function (s) {
      var col = dayList.indexOf(+s.k.day) + 2;
      var r1 = (mins(s.k.start) - lo) / 60, r2 = (mins(s.k.end) - lo) / 60;
      var c = M.cat(s.c.categoryId);
      h += '<button class="tt-class c-' + (c ? c.color : 'wine') + '" style="grid-column:' + col + ';grid-row:' + (2 + Math.floor(r1)) + ' / ' + (2 + Math.ceil(r2)) + ';--off:' + (r1 % 1) + ';--endoff:' + (Math.ceil(r2) - r2) + '" data-act="openItem" data-id="' + s.c.id + '">' +
        '<strong>' + esc(s.c.title) + '</strong><span>' + esc(s.k.start) + '–' + esc(s.k.end) + (s.k.room ? ' · ' + esc(s.k.room) : '') + '</span>' + (s.k.check ? '<em>confirmar no SIGAA</em>' : '') + '</button>';
    });
    h += '</div>' + (slots.length ? '' : '<p class="muted small timetable__empty">Coloque os horários das disciplinas abaixo e a grade se monta sozinha.</p>') + '</div>';

    return h;
  }

  /* ---------------- FACULDADE ---------------- */
  function semesterSection() {
    var sem = study().semester, t = u.today(), cs = courses();
    var days = sem.start ? u.diffDays(t, sem.start) : null;
    var h = '<section class="study-block study-uni" id="faculdade"><header class="module__head"><div><p class="eyebrow">UFPB · Ciências Econômicas</p><h2 class="h2">Faculdade · 2027.1</h2></div><span class="grow"></span>' +
      '<button class="btn btn--line" data-act="newItem" data-cat="c-uni" data-kind="course">+ disciplina</button></header>';
    h += '<div class="cpa-dates">' +
      '<label class="field"><span class="field__label">Início das aulas</span><input type="date" id="sem-start" data-bind="study/semester/start" data-rerender value="' + esc(sem.start) + '"></label>' +
      '<label class="field"><span class="field__label">Fim do período</span><input type="date" id="sem-end" data-bind="study/semester/end" data-rerender value="' + esc(sem.end) + '" placeholder="opcional"></label>' +
      '<div class="cpa-count">' + (days != null && days > 0 ? '<span class="cpa-count__n">' + days + '</span><span class="cpa-count__l">dias para as aulas</span>' : days != null && days <= 0 ? '<span class="cpa-count__l">período em andamento</span>' : '') + '</div></div>';

    h += timetable(cs);

    // disciplinas com horários
    h += '<div class="course-rows">' + cs.map(function (c) {
      var x = c.extra, P = 'items/' + c.id + '/extra/';
      var ks = classesOf(c);
      return '<article class="course-row c-' + ((M.cat(c.categoryId) || {}).color || 'wine') + '">' +
        '<div class="course-row__head"><button class="course-row__name" data-act="openItem" data-id="' + c.id + '">' + esc(c.title) + '</button>' +
          '<input class="course-row__prof" aria-label="professor(a) de ' + esc(c.title) + '" id="prof-' + c.id + '" data-bind="' + P + 'professor" value="' + esc(x.professor) + '" placeholder="professor(a)"></div>' +
        '<ul class="rows">' + ks.map(function (k) {
          var KP = P + 'classes/' + k.id + '/';
          return '<li class="rows__item rows__item--class">' +
            '<select aria-label="dia" id="kd-' + k.id + '" data-bind="' + KP + 'day">' + Object.keys(DAYS).map(function (d) { return '<option value="' + d + '"' + (+k.day === +d ? ' selected' : '') + '>' + DAYS[d] + '</option>'; }).join('') + '</select>' +
            '<input type="time" aria-label="início" id="ks-' + k.id + '" data-bind="' + KP + 'start" data-after="clearCheck" data-k="' + KP + '" value="' + esc(k.start) + '">' +
            '<input type="time" aria-label="fim" id="ke-' + k.id + '" data-bind="' + KP + 'end" data-after="clearCheck" data-k="' + KP + '" value="' + esc(k.end) + '">' +
            '<input aria-label="sala" id="kr-' + k.id + '" data-bind="' + KP + 'room" value="' + esc(k.room) + '" placeholder="sala">' +
            '<button class="icon-btn" data-act="delSub" data-path="' + P + 'classes" data-id="' + k.id + '" aria-label="remover horário">' + BH.icon('trash') + '</button>' +
            (k.check ? '<span class="rows__note">horário estimado: confirme no SIGAA</span>' : '') + '</li>';
        }).join('') + '</ul>' +
        '<button class="link-quiet" data-act="addClass" data-id="' + c.id + '">+ horário</button></article>';
    }).join('') + '</div>';
    h += '<p class="muted small">Os horários entram no calendário toda semana, do início ao fim do período (sem data de fim, considero 18 semanas).</p>';
    return h + '</section>';
  }
  A.addClass = function (el) {
    var c = M.item(el.getAttribute('data-id'));
    c.extra.classes = c.extra.classes || [];
    var k = { id: BH.store.uid(), day: 1, start: '', end: '', room: '' };
    c.extra.classes.push(k);
    App.commit(); var n = document.getElementById('ks-' + k.id); if (n) n.focus();
  };
  // ao editar o horário, ele deixa de ser "estimado"
  A.clearCheck = function (el) {
    var k = u.getPath(S(), el.getAttribute('data-k').replace(/\/$/, ''));
    if (k && k.check) {
      k.check = false;
      var note = el.closest('.rows__item').querySelector('.rows__note');
      if (note) note.remove();
    }
    // atualiza só a grade, sem redesenhar a página (não engole o próximo clique)
    var wrap = document.querySelector('.timetable-wrap');
    if (wrap) wrap.outerHTML = timetable(courses());
  };

  /* ---------------- VIEW ---------------- */
  V.study = function () {
    var sum = M.cpaSummary();
    return '<div class="page page--study">' +
      '<header class="page-head"><p class="eyebrow">foco · um lugar para tudo que é estudo</p><h1 class="display display--md">Estudos</h1>' +
      '<p class="lede">A CPA começa agora, a faculdade em março. Os dois disputam o mesmo tempo, então ficam juntos aqui.</p>' +
      '<nav class="chips" aria-label="seções"><a class="chip" href="#estudos" data-act="scrollTo" data-target="cpa">CPA' + (sum.daysToExam != null && sum.daysToExam >= 0 ? ' <small>' + sum.daysToExam + 'd</small>' : '') + '</a>' +
      '<a class="chip" href="#estudos" data-act="scrollTo" data-target="faculdade">Faculdade</a></nav></header>' +
      cpaSection() + semesterSection() + '</div>';
  };

  /* faixa compacta no dashboard */
  F.studyStrip = function () {
    var c = study().cpa, sum = M.cpaSummary(), sem = study().semester;
    var dSem = sem.start ? u.diffDays(u.today(), sem.start) : null;
    var parts = [];
    if (!sum.started) parts.push('<strong>CPA</strong> começa ' + u.relDay(c.start));
    else if (sum.daysToExam != null && sum.daysToExam >= 0) parts.push('<strong>CPA</strong> em ' + sum.daysToExam + ' dias · ' + hours(sum.weekMin) + (sum.goalMin ? ' de ' + hours(sum.goalMin) : '') + ' esta semana');
    else parts.push('<strong>CPA</strong> · ' + hours(sum.weekMin) + ' estudadas esta semana');
    if (dSem != null && dSem > 0) parts.push('<strong>aulas</strong> em ' + dSem + ' dias');
    var todayCls = M.classOccurrences().filter(function (o) { return o.date === u.today(); });
    if (todayCls.length) parts.push('<strong>hoje</strong> ' + todayCls.map(function (o) { return esc(o.title) + ' ' + esc(o.time); }).join(', '));
    return '<a class="study-strip" href="#estudos"><span class="eyebrow">estudos</span><span>' + parts.join('<span class="dot-sep">·</span>') + '</span><span class="study-strip__go">abrir →</span></a>';
  };
})(window.BH = window.BH || {});
