/* Editores em painel lateral + ações de criação/edição/arquivo. */
(function (BH) {
  'use strict';
  var App = BH.App, M = BH.model, F = BH.frag, u = BH.u, esc = u.esc, A = BH.actions;
  var S = function () { return App.state; };

  function head(kicker, title, extra) {
    return '<header class="sheet__head"><div><p class="eyebrow">' + kicker + '</p>' + (title || '') + '</div>' +
      (extra || '') + '<button class="icon-btn" data-act="closeModal" aria-label="fechar">' + BH.icon('x') + '</button></header>';
  }
  function field(label, inner, cls) {
    return '<label class="field ' + (cls || '') + '"><span class="field__label">' + label + '</span>' + inner + '</label>';
  }
  function input(path, val, attrs) {
    return '<input ' + (attrs || '') + ' data-bind="' + path + '" value="' + esc(val == null ? '' : val) + '">';
  }

  /* ======================= ITEM ======================= */
  function stepsLabel(kind) {
    return { course: 'Atividades pendentes', project: 'Etapas & tarefas', room: 'Checklist do ambiente', opportunity: 'Próximos passos' }[kind] || 'Etapas';
  }

  function renderItem(id) {
    var it = M.item(id);
    if (!it) return null;
    var P = 'items/' + id + '/', x = it.extra || (it.extra = {});
    var tasks = M.itemTasks(id);
    var done = tasks.filter(function (t) { return t.done; }).length;
    var h = [];

    h.push(head(
      F.dot(it.categoryId) + ' ' + F.catName(it.categoryId) + ' · ' + (M.KIND[it.kind] || 'item'),
      '<input class="title-input" id="f-title" aria-label="nome" placeholder="Dê um nome" ' +
        'data-bind="' + P + 'title" value="' + esc(it.title) + '"' + (it.title ? '' : ' data-autofocus') + '>',
      '<button class="icon-btn star' + (it.pinned ? ' is-on' : '') + '" data-act="togglePin" data-id="' + id + '" aria-pressed="' + !!it.pinned + '" title="objetivo principal do semestre">' + BH.icon('star') + '<span class="sr">objetivo principal do semestre</span></button>'
    ));
    h.push('<div class="sheet__body">');
    if (it.archived) h.push('<p class="notice">Este item está arquivado. O histórico continua guardado.</p>');

    h.push('<div class="grid-fields">' +
      field('Categoria', '<select id="f-cat" data-bind="' + P + 'categoryId" data-rerender>' + F.catOpts(it.categoryId, true) + '</select>') +
      field('Tipo', '<select id="f-kind" data-bind="' + P + 'kind" data-after="kindChanged" data-id="' + id + '" data-rerender>' + F.opts(M.KIND, it.kind) + '</select>') +
      field('Status', '<select id="f-status" data-bind="' + P + 'status" data-rerender>' + F.opts(M.STATUS, it.status) + '</select>') +
      field('Prioridade', '<select id="f-prio" data-bind="' + P + 'priority">' + F.opts(M.PRIO, it.priority) + '</select>') +
      field('Início', input(P + 'start', it.start, 'type="date" id="f-start"')) +
      field('Prazo final', input(P + 'due', it.due, 'type="date" id="f-due"')) +
      '</div>');
    h.push(field('Descrição', '<textarea id="f-desc" rows="2" data-bind="' + P + 'description" placeholder="Por que isso importa?">' + esc(it.description) + '</textarea>', 'field--full'));

    // ---------- campos específicos ----------
    if (it.kind === 'course') {
      var evs = x.evaluations || (x.evaluations = []);
      var graded = evs.filter(function (e) { return e.grade !== '' && e.grade != null; });
      var wsum = graded.reduce(function (s, e) { return s + (u.num(e.weight) || 1); }, 0);
      var avg = wsum ? graded.reduce(function (s, e) { return s + u.num(e.grade) * (u.num(e.weight) || 1); }, 0) / wsum : null;
      h.push('<section class="sub"><h3 class="sub__title">Disciplina</h3><div class="grid-fields">' +
        field('Professor(a)', input(P + 'extra/professor', x.professor, 'id="f-prof"')) +
        field('Horários', input(P + 'extra/schedule', x.schedule, 'id="f-sched" placeholder="ex.: seg e qua, 8h–10h"')) +
        field('Sala / local', input(P + 'extra/room', x.room, 'id="f-room"')) +
        field('Período', input(P + 'extra/period', x.period, 'id="f-period"')) +
        '</div>' +
        '<div class="sub__row"><h4 class="sub__label">Avaliações e notas</h4>' + (avg != null ? '<span class="pill">média parcial ' + avg.toFixed(1).replace('.', ',') + '</span>' : '') + '</div>' +
        (evs.length ? '<ul class="rows">' + evs.map(function (e) {
          var EP = P + 'extra/evaluations/' + e.id + '/';
          return '<li class="rows__item rows__item--eval">' +
            input(EP + 'name', e.name, 'aria-label="avaliação" placeholder="Prova 1" id="ev-n-' + e.id + '"') +
            input(EP + 'date', e.date, 'type="date" aria-label="data" id="ev-d-' + e.id + '"') +
            input(EP + 'weight', e.weight, 'inputmode="decimal" data-type="number" aria-label="peso" placeholder="peso" id="ev-w-' + e.id + '"') +
            input(EP + 'grade', e.grade, 'inputmode="decimal" data-type="number" aria-label="nota" placeholder="nota" id="ev-g-' + e.id + '"') +
            '<button class="icon-btn" data-act="delSub" data-path="' + P + 'extra/evaluations" data-id="' + e.id + '" aria-label="remover avaliação">' + BH.icon('trash') + '</button></li>';
        }).join('') + '</ul>' : '<p class="muted small">Cadastre provas, trabalhos e seminários. As datas aparecem no calendário.</p>') +
        '<button class="btn btn--line" data-act="addSub" data-path="' + P + 'extra/evaluations" data-tpl="eval">+ avaliação</button></section>');
    }
    if (it.kind === 'opportunity') {
      var STAGES = BH.STAGES;
      h.push('<section class="sub"><h3 class="sub__title">Processo seletivo</h3><div class="grid-fields">' +
        field('Empresa', input(P + 'extra/company', x.company, 'id="f-company"')) +
        field('Vaga', input(P + 'extra/role', x.role, 'id="f-role"')) +
        field('Data de inscrição', input(P + 'extra/appliedAt', x.appliedAt, 'type="date" id="f-applied"')) +
        field('Etapa', '<select id="f-stage" data-bind="' + P + 'extra/stage">' + F.opts(STAGES, x.stage) + '</select>') +
        '</div>' +
        field('Link de candidatura', '<span class="input-with">' + input(P + 'extra/link', x.link, 'type="url" id="f-link" placeholder="https://"') +
          (x.link ? '<a class="btn btn--line" href="' + esc(x.link) + '" target="_blank" rel="noopener">abrir</a>' : '') + '</span>', 'field--full') +
        '</section>');
    }
    if (it.kind === 'project') {
      var docs = x.docs || (x.docs = []);
      h.push('<section class="sub"><h3 class="sub__title">Projeto</h3><div class="grid-fields">' +
        field('Natureza', '<select id="f-ptype" data-bind="' + P + 'extra/type">' + F.opts(BH.PTYPES, x.type) + '</select>') + '</div>' +
        '<h4 class="sub__label">Documentos & links</h4>' +
        (docs.length ? '<ul class="rows">' + docs.map(function (d) {
          var DP = P + 'extra/docs/' + d.id + '/';
          return '<li class="rows__item rows__item--doc">' +
            input(DP + 'name', d.name, 'aria-label="nome do documento" placeholder="Nome" id="dn-' + d.id + '"') +
            input(DP + 'url', d.url, 'type="url" aria-label="link" placeholder="https://" id="du-' + d.id + '"') +
            (d.url ? '<a class="icon-btn" href="' + esc(d.url) + '" target="_blank" rel="noopener" aria-label="abrir documento">' + BH.icon('arrow') + '</a>' : '<span></span>') +
            '<button class="icon-btn" data-act="delSub" data-path="' + P + 'extra/docs" data-id="' + d.id + '" aria-label="remover documento">' + BH.icon('trash') + '</button></li>';
        }).join('') + '</ul>' : '<p class="muted small">Guarde links de planilhas, relatórios, apresentações e pastas.</p>') +
        '<button class="btn btn--line" data-act="addSub" data-path="' + P + 'extra/docs" data-tpl="doc">+ documento</button></section>');
    }
    if (it.kind === 'room') {
      var shop = x.shopping || (x.shopping = []);
      var total = shop.reduce(function (s, i) { return s + (i.bought ? 0 : u.num(i.price)); }, 0);
      h.push('<section class="sub"><div class="sub__row"><h3 class="sub__title">Para comprar</h3>' +
        (shop.length ? '<span class="pill">falta ' + u.money(total) + '</span>' : '') + '</div>' +
        (shop.length ? '<ul class="rows">' + shop.map(function (s) {
          var SP = P + 'extra/shopping/' + s.id + '/';
          return '<li class="rows__item rows__item--shop' + (s.bought ? ' is-done' : '') + '">' +
            '<label class="check"><input type="checkbox" data-bind="' + SP + 'bought" data-rerender' + (s.bought ? ' checked' : '') + '><span class="box" aria-hidden="true"></span><span class="sr">comprado</span></label>' +
            input(SP + 'name', s.name, 'aria-label="item" placeholder="Item" id="sn-' + s.id + '"') +
            input(SP + 'price', s.price, 'inputmode="decimal" data-type="number" aria-label="valor estimado" placeholder="R$" id="sp-' + s.id + '"') +
            '<button class="icon-btn" data-act="delSub" data-path="' + P + 'extra/shopping" data-id="' + s.id + '" aria-label="remover">' + BH.icon('trash') + '</button></li>';
        }).join('') + '</ul>' : '') +
        '<button class="btn btn--line" data-act="addSub" data-path="' + P + 'extra/shopping" data-tpl="shop">+ item para comprar</button></section>');
    }
    if (it.kind === 'saving') {
      var cs = x.contributions || (x.contributions = []);
      var saved = M.saved(it), tgt = u.num(x.target);
      h.push('<section class="sub"><h3 class="sub__title">Meta de economia</h3><div class="grid-fields">' +
        field('Valor da meta (R$)', input(P + 'extra/target', x.target || '', 'inputmode="decimal" data-type="number" id="f-target" placeholder="0,00"')) +
        '<div class="field"><span class="field__label">Guardado</span><p class="big-num">' + u.money(saved) + (tgt ? ' <small>de ' + u.money(tgt) + '</small>' : '') + '</p>' + F.bar(M.progress(it)) + '</div></div>' +
        '<h4 class="sub__label">Aportes</h4>' +
        (cs.length ? '<ul class="rows">' + cs.map(function (c) {
          var CP = P + 'extra/contributions/' + c.id + '/';
          return '<li class="rows__item rows__item--contrib">' +
            input(CP + 'date', c.date, 'type="date" aria-label="data" id="cd-' + c.id + '"') +
            input(CP + 'amount', c.amount, 'inputmode="decimal" data-type="number" aria-label="valor" placeholder="R$" id="ca-' + c.id + '"') +
            '<button class="icon-btn" data-act="delSub" data-path="' + P + 'extra/contributions" data-id="' + c.id + '" aria-label="remover aporte">' + BH.icon('trash') + '</button></li>';
        }).join('') + '</ul>' : '') +
        '<button class="btn btn--line" data-act="addSub" data-path="' + P + 'extra/contributions" data-tpl="contrib">+ aporte</button></section>');
    }

    // ---------- checklist ----------
    h.push('<section class="sub"><div class="sub__row"><h3 class="sub__title">' + stepsLabel(it.kind) + '</h3>' +
      (tasks.length ? '<span class="pill">' + done + ' de ' + tasks.length + '</span>' : '') + '</div>' +
      (tasks.length ? '<ul class="rows">' + tasks.map(function (t) {
        var TP = 'tasks/' + t.id + '/';
        return '<li class="rows__item rows__item--task' + (t.done ? ' is-done' : '') + '">' +
          '<label class="check"><input type="checkbox" data-act="toggleTask" data-id="' + t.id + '"' + (t.done ? ' checked' : '') + '><span class="box" aria-hidden="true"></span><span class="sr">concluir</span></label>' +
          input(TP + 'title', t.title, 'aria-label="tarefa" id="tt-' + t.id + '"') +
          input(TP + 'due', t.due, 'type="date" aria-label="prazo" id="td-' + t.id + '"') +
          '<button class="icon-btn" data-act="delTask" data-id="' + t.id + '" aria-label="excluir tarefa">' + BH.icon('trash') + '</button></li>';
      }).join('') + '</ul>' : '<p class="muted small">Quebre este objetivo em passos pequenos. Cada um pode ter o seu prazo.</p>') +
      '<form class="add-inline" data-form="addStep" data-id="' + id + '">' +
      '<input name="title" id="f-newstep" placeholder="Nova etapa…" aria-label="nova etapa" autocomplete="off">' +
      '<input name="due" type="date" aria-label="prazo da nova etapa" id="f-newstep-due">' +
      '<button class="btn btn--wine" type="submit">adicionar</button></form></section>');

    // ---------- compromissos ----------
    var evts = S().events.filter(function (e) { return e.itemId === id; }).sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); });
    h.push('<section class="sub"><div class="sub__row"><h3 class="sub__title">' + (it.kind === 'project' ? 'Reuniões & compromissos' : 'Compromissos') + '</h3>' +
      '<button class="btn btn--line" data-act="newEvent" data-item="' + id + '" data-cat="' + (it.categoryId || '') + '">+ compromisso</button></div>' +
      (evts.length ? '<ul class="plain-list">' + evts.map(function (e) {
        return '<li><button class="link-quiet" data-act="openEvent" data-id="' + e.id + '"><span class="date-chip">' + u.fmtShort(e.date) + (e.time ? ' · ' + esc(e.time) : '') + '</span> ' + esc(e.title) + '</button></li>';
      }).join('') + '</ul>' : '') + '</section>');

    // ---------- notas e imagens ----------
    h.push(field(it.kind === 'course' ? 'Observações' : 'Anotações pessoais', '<textarea id="f-notes" rows="4" class="lined" data-bind="' + P + 'notes" placeholder="Pensamentos, aprendizados, ideias…">' + esc(it.notes) + '</textarea>', 'field--full'));
    h.push('<section class="sub"><div class="sub__row"><h3 class="sub__title">Imagens de referência</h3>' +
      '<button class="btn btn--line" data-act="addItemImages" data-id="' + id + '">+ imagens</button></div>' +
      ((it.images || []).length ? '<div class="ref-grid">' + it.images.map(function (src, i) {
        return '<figure class="ref">' + F.img(src, 'referência', 'frame--ref') +
          '<button class="icon-btn icon-btn--float" data-act="delItemImage" data-id="' + id + '" data-i="' + i + '" aria-label="remover imagem">' + BH.icon('x') + '</button></figure>';
      }).join('') + '</div>' : '') + '</section>');

    h.push('</div>'); // body
    h.push('<footer class="sheet__foot">' +
      '<button class="btn btn--ghost" data-act="archiveItem" data-id="' + id + '">' + (it.archived ? 'desarquivar' : 'arquivar') + '</button>' +
      '<button class="btn btn--ghost danger" data-act="deleteItem" data-id="' + id + '">excluir</button>' +
      '<span class="grow"></span><button class="btn btn--wine" data-act="closeModal">pronto</button></footer>');
    return h.join('');
  }

  BH.STAGES = { mapeada: 'vaga mapeada', inscrita: 'inscrição enviada', teste: 'teste / case', dinamica: 'dinâmica', entrevista: 'entrevista', final: 'etapa final', aprovada: 'aprovada', encerrada: 'não seguiu' };
  BH.PTYPES = { 'em andamento': 'projeto em andamento', ideia: 'ideia futura', pesquisa: 'pesquisa', responsabilidade: 'atividade / responsabilidade', entrega: 'entrega com prazo', meta: 'meta de desenvolvimento' };

  A.openItem = function (el) { var id = el.getAttribute('data-id'); App.openModal(function () { return renderItem(id); }, { wide: true }); };
  A.closeModal = function () { App.closeModal(); };

  App.createItem = function (o) {
    var it = {
      id: BH.store.uid(), categoryId: o.categoryId || null, kind: o.kind || 'item', title: o.title || '',
      description: '', start: '', due: o.due || '', status: 'todo', priority: o.priority || 'med', notes: '',
      images: [], archived: false, pinned: false, createdAt: new Date().toISOString(),
      extra: BH.store.defaultExtra(o.kind || 'item')
    };
    if (o.extra) Object.keys(o.extra).forEach(function (k) { it.extra[k] = o.extra[k]; });
    S().items.push(it);
    return it;
  };
  A.newItem = function (el) {
    var it = App.createItem({ categoryId: el.getAttribute('data-cat') || (App.route === 'cat' ? App.param : null), kind: el.getAttribute('data-kind') || 'item' });
    App.commit();
    A.openItem({ getAttribute: function () { return it.id; } });
  };
  A.kindChanged = function (el) {
    var it = M.item(el.getAttribute('data-id'));
    var def = BH.store.defaultExtra(it.kind);
    Object.keys(def).forEach(function (k) { if (it.extra[k] === undefined) it.extra[k] = def[k]; });
  };
  A.togglePin = function (el) {
    var it = M.item(el.getAttribute('data-id')); it.pinned = !it.pinned;
    App.commit(); App.toast(it.pinned ? 'Agora é um objetivo principal do semestre' : 'Removido dos objetivos principais');
  };
  A.archiveItem = function (el) {
    var it = M.item(el.getAttribute('data-id')); it.archived = !it.archived;
    App.toast(it.archived ? 'Arquivado. Você encontra em Arquivo.' : 'De volta aos ativos');
    if (App.modal) App.closeModal(); else App.commit();
    App.save();
  };
  A.deleteItem = function (el) {
    var id = el.getAttribute('data-id'), it = M.item(id);
    App.confirm('Excluir <strong>' + esc(it.title || 'este item') + '</strong> e as tarefas dele? Para guardar o histórico, prefira arquivar.', 'excluir', function () {
      (it.images || []).forEach(BH.store.deleteImage);
      S().items = S().items.filter(function (i) { return i.id !== id; });
      S().tasks = S().tasks.filter(function (t) { return t.itemId !== id; });
      S().events.forEach(function (e) { if (e.itemId === id) e.itemId = null; });
      App.save(); if (App.modal) App.closeModal(); else App.render();
      App.toast('Item excluído');
    });
  };

  var TPL = {
    eval: function () { return { id: BH.store.uid(), name: '', date: '', weight: '', grade: '' }; },
    doc: function () { return { id: BH.store.uid(), name: '', url: '' }; },
    shop: function () { return { id: BH.store.uid(), name: '', price: '', bought: false }; },
    contrib: function () { return { id: BH.store.uid(), date: u.today(), amount: '' }; }
  };
  A.addSub = function (el) {
    var arr = u.getPath(S(), el.getAttribute('data-path'));
    var row = TPL[el.getAttribute('data-tpl')]();
    arr.push(row);
    App.commit();
    var first = document.querySelector('#modal [id$="-' + row.id + '"]');
    if (first) first.focus();
  };
  A.delSub = function (el) {
    var path = el.getAttribute('data-path'), id = el.getAttribute('data-id');
    var segs = path.split('/'), last = segs.pop(), parent = u.getPath(S(), segs.join('/'));
    parent[last] = parent[last].filter(function (r) { return r.id !== id; });
    App.commit();
  };
  A.addItemImages = function (el) {
    var it = M.item(el.getAttribute('data-id'));
    App.pickImages(true, function (srcs) { it.images = (it.images || []).concat(srcs); App.commit(); });
  };
  A.delItemImage = function (el) {
    var it = M.item(el.getAttribute('data-id')), i = +el.getAttribute('data-i');
    BH.store.deleteImage(it.images[i]);
    it.images.splice(i, 1); App.commit();
  };

  /* ======================= TAREFAS ======================= */
  A.addStep = function (f, data) {
    if (!data.title.trim()) { f.querySelector('[name=title]').focus(); return; }
    var it = M.item(f.getAttribute('data-id'));
    S().tasks.push(BH.store.newTask({ title: data.title.trim(), due: data.due, itemId: it.id, categoryId: it.categoryId }));
    if (it.status === 'done') it.status = 'doing';
    var fid = f.querySelector('[name=title]').id;
    App.commit();
    var n = document.getElementById(fid); if (n) n.focus();
  };
  A.toggleTask = function (el) {
    var t = M.task(el.getAttribute('data-id'));
    t.done = el.checked; t.doneAt = t.done ? new Date().toISOString() : null;
    // primeira etapa marcada coloca o item "em andamento"
    var it = t.itemId && M.item(t.itemId);
    if (it && t.done && it.status === 'todo') it.status = 'doing';
    App.commit();
  };
  A.delTask = function (el) {
    var id = el.getAttribute('data-id');
    S().tasks = S().tasks.filter(function (t) { return t.id !== id; });
    if (App.modal && App.modal.taskId === id) { App.save(); App.closeModal(); return; }
    App.commit();
  };
  A.quickTask = function (f, data) {
    var title = (data.title || '').trim();
    if (!title) { f.querySelector('[name=title]').focus(); return; }
    S().tasks.push(BH.store.newTask({ title: title, due: data.due || '', categoryId: data.cat || null, priority: data.prio || 'med' }));
    App.commit();
    App.toast('Tarefa adicionada');
    var n = document.getElementById(f.querySelector('[name=title]').id); if (n) { n.value = ''; n.focus(); }
  };

  function renderTask(id) {
    var t = M.task(id); if (!t) return null;
    var P = 'tasks/' + id + '/';
    var items = M.activeItems().filter(function (i) { return !t.categoryId || !i.categoryId || i.categoryId === t.categoryId || i.id === t.itemId; });
    return head('tarefa', '<input class="title-input" id="t-title" data-bind="' + P + 'title" value="' + esc(t.title) + '" aria-label="tarefa">') +
      '<div class="sheet__body"><div class="grid-fields">' +
      field('Prazo', input(P + 'due', t.due, 'type="date" id="t-due"')) +
      field('Prioridade', '<select id="t-prio" data-bind="' + P + 'priority">' + F.opts(M.PRIO, t.priority) + '</select>') +
      field('Categoria', '<select id="t-cat" data-bind="' + P + 'categoryId" data-rerender>' + F.catOpts(t.categoryId, true) + '</select>') +
      field('Faz parte de', '<select id="t-item" data-bind="' + P + 'itemId" data-rerender><option value="">tarefa avulsa</option>' +
        items.map(function (i) { return '<option value="' + i.id + '"' + (i.id === t.itemId ? ' selected' : '') + '>' + esc(i.title) + '</option>'; }).join('') + '</select>') +
      '</div><label class="check check--line"><input type="checkbox" data-act="toggleTask" data-id="' + id + '"' + (t.done ? ' checked' : '') + '><span class="box" aria-hidden="true"></span> concluída</label>' +
      (t.archived ? '<p class="notice">Tarefa arquivada.</p>' : '') + '</div>' +
      '<footer class="sheet__foot"><button class="btn btn--ghost" data-act="archiveTask" data-id="' + id + '">' + (t.archived ? 'desarquivar' : 'arquivar') + '</button>' +
      '<button class="btn btn--ghost danger" data-act="delTask" data-id="' + id + '">excluir</button><span class="grow"></span>' +
      '<button class="btn btn--wine" data-act="closeModal">pronto</button></footer>';
  }
  A.openTask = function (el) {
    var id = el.getAttribute('data-id');
    App.openModal(function () { return renderTask(id); });
    App.modal.taskId = id;
  };
  A.archiveTask = function (el) {
    var t = M.task(el.getAttribute('data-id')); t.archived = !t.archived;
    App.save(); App.toast(t.archived ? 'Tarefa arquivada' : 'Tarefa restaurada');
    if (App.modal) App.closeModal(); else App.render();
  };
  A.archiveDone = function () {
    var n = 0;
    S().tasks.forEach(function (t) { if (t.done && !t.archived && !t.itemId) { t.archived = true; n++; } });
    App.commit(); App.toast(n ? n + ' tarefas concluídas foram para o arquivo' : 'Nenhuma tarefa avulsa concluída para arquivar');
  };

  /* ======================= COMPROMISSOS ======================= */
  function renderEvent(id) {
    var e = S().events.filter(function (x) { return x.id === id; })[0]; if (!e) return null;
    var P = 'events/' + id + '/';
    return head('compromisso', '<input class="title-input" id="e-title" data-bind="' + P + 'title" value="' + esc(e.title) + '" placeholder="Nome do compromisso" aria-label="compromisso"' + (e.title ? '' : ' data-autofocus') + '>') +
      '<div class="sheet__body"><div class="grid-fields">' +
      field('Data', input(P + 'date', e.date, 'type="date" id="e-date"')) +
      field('Horário', input(P + 'time', e.time, 'type="time" id="e-time"')) +
      field('Tipo', '<select id="e-kind" data-bind="' + P + 'kind">' + F.opts(BH.EVKINDS, e.kind) + '</select>') +
      field('Local', input(P + 'place', e.place, 'id="e-place"')) +
      field('Categoria', '<select id="e-cat" data-bind="' + P + 'categoryId">' + F.catOpts(e.categoryId, true) + '</select>') +
      field('Ligado a', '<select id="e-item" data-bind="' + P + 'itemId"><option value="">nenhum item</option>' +
        M.activeItems().map(function (i) { return '<option value="' + i.id + '"' + (i.id === e.itemId ? ' selected' : '') + '>' + esc(i.title) + '</option>'; }).join('') + '</select>') +
      '</div>' + field('Notas', '<textarea id="e-notes" rows="3" data-bind="' + P + 'notes">' + esc(e.notes) + '</textarea>', 'field--full') + '</div>' +
      '<footer class="sheet__foot"><button class="btn btn--ghost danger" data-act="delEvent" data-id="' + id + '">excluir</button><span class="grow"></span>' +
      '<button class="btn btn--wine" data-act="closeModal">pronto</button></footer>';
  }
  BH.EVKINDS = { compromisso: 'compromisso', aula: 'aula', prova: 'prova', reuniao: 'reunião', entrega: 'entrega', entrevista: 'entrevista', pessoal: 'pessoal' };
  App.createEvent = function (o) {
    var e = { id: BH.store.uid(), title: o.title || '', date: o.date || u.today(), time: o.time || '', kind: o.kind || 'compromisso', place: '', categoryId: o.categoryId || null, itemId: o.itemId || null, notes: '' };
    S().events.push(e); return e;
  };
  A.newEvent = function (el) {
    var e = App.createEvent({ date: el.getAttribute('data-date') || u.today(), itemId: el.getAttribute('data-item') || null, categoryId: el.getAttribute('data-cat') || null, kind: el.getAttribute('data-kind') || undefined });
    App.save();
    App.openModal(function () { return renderEvent(e.id); }, { onClose: function () { if (!e.title.trim()) { S().events = S().events.filter(function (x) { return x.id !== e.id; }); App.save(); } } });
  };
  A.openEvent = function (el) { var id = el.getAttribute('data-id'); App.openModal(function () { return renderEvent(id); }); };
  A.delEvent = function (el) {
    var id = el.getAttribute('data-id');
    S().events = S().events.filter(function (x) { return x.id !== id; });
    App.save(); App.closeModal(); App.toast('Compromisso excluído');
  };

  /* ======================= CATEGORIAS ======================= */
  function renderCats() {
    return head('categorias', '<h2 class="sheet__title">Áreas da minha vida</h2>') +
      '<div class="sheet__body"><p class="muted small">Renomeie, troque a cor ou exclua. Categorias novas são livres: use para qualquer coisa que entrar nos seus planos.</p>' +
      '<ul class="cat-edit">' + S().categories.map(function (c) {
        var P = 'categories/' + c.id + '/';
        return '<li class="cat-edit__row"><div class="swatches" role="radiogroup" aria-label="cor de ' + esc(c.name) + '">' + M.COLORS.map(function (col) {
          return '<button class="swatch c-' + col + (c.color === col ? ' is-on' : '') + '" data-act="setCatColor" data-id="' + c.id + '" data-color="' + col + '" role="radio" aria-checked="' + (c.color === col) + '" aria-label="' + col + '"></button>';
        }).join('') + '</div>' +
          input(P + 'name', c.name, 'aria-label="nome da categoria" id="cn-' + c.id + '"') +
          input(P + 'desc', c.desc, 'aria-label="descrição" placeholder="descrição curta" id="cd-' + c.id + '"') +
          (c.module ? '<span class="pill pill--quiet" title="Esta categoria tem uma ferramenta própria">' + BH.MODULES[c.module] + '</span>' : '<span></span>') +
          '<button class="icon-btn" data-act="deleteCat" data-id="' + c.id + '" aria-label="excluir categoria">' + BH.icon('trash') + '</button></li>';
      }).join('') + '</ul>' +
      '<form class="add-inline" data-form="addCat"><input name="name" id="f-newcat" placeholder="Nova categoria (ex.: Idiomas, Intercâmbio…)" aria-label="nova categoria" autocomplete="off">' +
      '<button class="btn btn--wine" type="submit">criar</button></form></div>' +
      '<footer class="sheet__foot"><span class="grow"></span><button class="btn btn--wine" data-act="closeModal">pronto</button></footer>';
  }
  BH.MODULES = { university: 'disciplinas', career: 'estágios', projects: 'projetos', health: 'treinos', home: 'ambientes', finance: 'finanças', personal: 'listas' };
  A.manageCats = function () { App.openModal(renderCats); };
  A.setCatColor = function (el) { M.cat(el.getAttribute('data-id')).color = el.getAttribute('data-color'); App.commit(); };
  A.addCat = function (f, data) {
    var name = data.name.trim(); if (!name) return;
    var used = S().categories.map(function (c) { return c.color; });
    var color = M.COLORS.filter(function (c) { return used.indexOf(c) < 0; })[0] || M.COLORS[S().categories.length % M.COLORS.length];
    S().categories.push({ id: 'c-' + BH.store.uid(), name: name, color: color, module: null, desc: '' });
    App.commit(); App.toast('Categoria "' + name + '" criada');
    var n = document.getElementById('f-newcat'); if (n) n.focus();
  };
  A.deleteCat = function (el) {
    var id = el.getAttribute('data-id'), c = M.cat(id);
    var n = S().items.filter(function (i) { return i.categoryId === id; }).length;
    App.confirm('Excluir a categoria <strong>' + esc(c.name) + '</strong>?' + (n ? ' Os ' + n + ' itens dela continuam guardados, como "sem categoria".' : ''), 'excluir', function () {
      S().categories = S().categories.filter(function (x) { return x.id !== id; });
      S().items.forEach(function (i) { if (i.categoryId === id) i.categoryId = null; });
      S().tasks.forEach(function (t) { if (t.categoryId === id) t.categoryId = null; });
      S().events.forEach(function (e) { if (e.categoryId === id) e.categoryId = null; });
      App.save();
      if (App.route === 'cat' && App.param === id) location.hash = 'vida';
      App.render(); App.renderModal();
    });
  };

  /* ======================= ADIÇÃO RÁPIDA ======================= */
  var quickTab = 'task';
  function renderQuick() {
    var cat = App.route === 'cat' ? App.param : '';
    var tabs = { task: 'tarefa', item: 'objetivo / projeto', event: 'compromisso' };
    var h = head('adicionar', '<h2 class="sheet__title">O que entrou nos planos?</h2>') + '<div class="sheet__body">' +
      '<div class="tabs" role="tablist">' + Object.keys(tabs).map(function (k) {
        return '<button role="tab" class="tab' + (quickTab === k ? ' is-on' : '') + '" aria-selected="' + (quickTab === k) + '" data-act="quickTab" data-tab="' + k + '">' + tabs[k] + '</button>';
      }).join('') + '</div>';
    if (quickTab === 'task') {
      h += '<form class="stack" data-form="quickTaskModal">' +
        field('Tarefa', '<input name="title" id="q-title" data-autofocus required placeholder="ex.: revisar lista de Estatística">') +
        '<div class="grid-fields">' + field('Prazo', '<input type="date" name="due" id="q-due">') +
        field('Categoria', '<select name="cat" id="q-cat">' + F.catOpts(cat, true) + '</select>') +
        field('Prioridade', '<select name="prio" id="q-prio">' + F.opts(M.PRIO, 'med') + '</select>') + '</div>' +
        '<button class="btn btn--wine" type="submit">adicionar tarefa</button></form>';
    } else if (quickTab === 'item') {
      h += '<form class="stack" data-form="quickItem">' +
        field('Nome', '<input name="title" id="q-ititle" data-autofocus required placeholder="ex.: conseguir um estágio">') +
        '<div class="grid-fields">' + field('Categoria', '<select name="cat" id="q-icat">' + F.catOpts(cat, true) + '</select>') +
        field('Tipo', '<select name="kind" id="q-ikind">' + F.opts(M.KIND, 'item') + '</select>') + '</div>' +
        '<button class="btn btn--wine" type="submit">criar e detalhar</button></form>';
    } else {
      h += '<form class="stack" data-form="quickEvent">' +
        field('Compromisso', '<input name="title" id="q-etitle" data-autofocus required placeholder="ex.: reunião da Sala de Ações">') +
        '<div class="grid-fields">' + field('Data', '<input type="date" name="date" id="q-edate" required value="' + u.today() + '">') +
        field('Horário', '<input type="time" name="time" id="q-etime">') +
        field('Categoria', '<select name="cat" id="q-ecat">' + F.catOpts(cat, true) + '</select>') +
        field('Tipo', '<select name="kind" id="q-ekind">' + F.opts(BH.EVKINDS, 'compromisso') + '</select>') + '</div>' +
        '<button class="btn btn--wine" type="submit">adicionar compromisso</button></form>';
    }
    return h + '</div>';
  }
  A.quickAdd = function (el) { if (el && el.getAttribute('data-tab')) quickTab = el.getAttribute('data-tab'); App.openModal(renderQuick); };
  A.quickTab = function (el) { quickTab = el.getAttribute('data-tab'); App.renderModal(true); };
  A.quickTaskModal = function (f, d) {
    if (!d.title.trim()) return;
    S().tasks.push(BH.store.newTask({ title: d.title.trim(), due: d.due, categoryId: d.cat || null, priority: d.prio }));
    App.save(); App.closeModal(); App.toast('Tarefa adicionada');
  };
  A.quickItem = function (f, d) {
    if (!d.title.trim()) return;
    var it = App.createItem({ title: d.title.trim(), categoryId: d.cat || null, kind: d.kind });
    App.save(); App.closeModal();
    A.openItem({ getAttribute: function () { return it.id; } });
  };
  A.quickEvent = function (f, d) {
    if (!d.title.trim()) return;
    App.createEvent({ title: d.title.trim(), date: d.date, time: d.time, categoryId: d.cat || null, kind: d.kind });
    App.save(); App.closeModal(); App.toast('Compromisso no calendário');
  };
})(window.BH = window.BH || {});
