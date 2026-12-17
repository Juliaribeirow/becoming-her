/* View: Inspiração (mood board) — 2027.1 */
(function (BH) {
  'use strict';
  var App = BH.App, M = BH.model, F = BH.frag, u = BH.u, esc = u.esc, A = BH.actions, V = BH.views;
  var S = function () { return App.state; };
  var E = function (k, tag, cls) { return F.edit(k, tag, cls); };

  function editAttr() { return App.editing ? ' contenteditable="true" spellcheck="false"' : ''; }

  // Moldura de foto com legenda e controles para trocar a imagem
  function slot(id, cls, opts) {
    opts = opts || {};
    var def = BH.DEFAULTS.slots[id] || {}, cur = S().slots[id] || {};
    var src = cur.src || def.src, cap = cur.caption != null ? cur.caption : def.caption;
    var custom = !!cur.src;
    return '<figure class="photo ' + (cls || '') + (src ? '' : ' is-blank') + '" data-slot="' + id + '">' +
      F.img(src, cap, '', def.sketch) +
      (src ? '' : '<button class="frame-add" data-act="slotPick" data-id="' + id + '">+ sua foto</button>') +
      (opts.tape ? '<span class="tape ' + opts.tape + '"></span>' : '') +
      (opts.doodle ? BH.doodle.outline(opts.doodle, id) : '') +
      (opts.marker ? '<span class="marker-word marker-word--' + (opts.markerColor || 'pink') + '">' + esc(opts.marker) + '</span>' : '') +
      '<figcaption class="photo__cap" data-edit="slots/' + id + '/caption"' + editAttr() + '>' + esc(cap || '') + '</figcaption>' +
      '<span class="photo__tools"><button class="tool" data-act="slotPick" data-id="' + id + '">' + BH.icon('image') + ' trocar</button>' +
      (custom ? '<button class="tool" data-act="slotReset" data-id="' + id + '" aria-label="tirar a foto">' + BH.icon('x') + '</button>' : '') + '</span>' +
      '</figure>';
  }
  A.slotPick = function (el) {
    var id = el.getAttribute('data-id');
    App.pickImages(false, function (srcs) {
      var cur = S().slots[id] = S().slots[id] || {};
      if (cur.src) BH.store.deleteImage(cur.src);
      cur.src = srcs[0]; App.commit();
    });
  };
  A.slotReset = function (el) {
    var id = el.getAttribute('data-id'), cur = S().slots[id];
    if (cur && cur.src) { BH.store.deleteImage(cur.src); delete cur.src; }
    App.commit(); App.toast('Foto retirada');
  };
  A.toggleEditing = function () {
    App.editing = !App.editing;
    document.body.classList.toggle('is-editing', App.editing);
    App.render();
    App.toast(App.editing ? 'Modo edição: toque em qualquer frase para reescrever' : 'Alterações salvas');
  };

  /* Lista simples (não negociáveis, mentalidade) */
  function simpleList(key, opts) {
    opts = opts || {};
    var list = S().lists[key] || [];
    return '<ul class="slist' + (opts.cls ? ' ' + opts.cls : '') + '">' + list.map(function (e) {
      return '<li class="slist__item' + (e.done ? ' is-done' : '') + '">' +
        (opts.check ? '<label class="check"><input type="checkbox" data-bind="lists/' + key + '/' + e.id + '/done"' + (e.done ? ' checked' : '') + '><span class="box" aria-hidden="true"></span><span class="sr">feito</span></label>' : '<span class="slist__mark" aria-hidden="true">' + (opts.mark || '—') + '</span>') +
        '<input class="slist__text" aria-label="texto" id="sl-' + e.id + '" data-bind="lists/' + key + '/' + e.id + '/text" value="' + esc(e.text) + '">' +
        '<button class="icon-btn icon-btn--sm" data-act="delSub" data-path="lists/' + key + '" data-id="' + e.id + '" aria-label="remover">' + BH.icon('x') + '</button></li>';
    }).join('') + '</ul>' +
      '<form class="add-inline add-inline--quiet" data-form="mbAdd" data-list="' + key + '"><input name="text" id="mba-' + key.replace(':', '-') + '" placeholder="+ adicionar" aria-label="adicionar" autocomplete="off"></form>';
  }
  A.mbAdd = function (f, d) {
    if (!d.text.trim()) return;
    var key = f.getAttribute('data-list');
    (S().lists[key] = S().lists[key] || []).push({ id: BH.store.uid(), text: d.text.trim(), done: false });
    App.commit(); var n = document.getElementById('mba-' + key.replace(':', '-')); if (n) n.focus();
  };

  /* Pequenas conquistas & pensamentos (também aparece em Vida Pessoal) */
  App.journalKind = 'win';
  F.journal = function () {
    var j = S().journal.slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
    return '<section class="journal" id="conquistas" aria-labelledby="h-journal"><header class="sec-head"><p class="eyebrow">' + esc(M.text('journal.kicker')) + '</p>' +
      '<h2 id="h-journal" class="h2 serif-xl">' + esc(M.text('journal.title')) + '</h2><p class="hand hand--olive">' + esc(M.text('journal.note')) + '</p></header>' +
      '<form class="journal__form" data-form="addJournal">' +
        '<div class="seg" role="radiogroup" aria-label="tipo de registro">' +
          '<label><input type="radio" name="kind" value="win"' + (App.journalKind === 'win' ? ' checked' : '') + ' data-act="journalKind"><span>conquista</span></label>' +
          '<label><input type="radio" name="kind" value="thought"' + (App.journalKind === 'thought' ? ' checked' : '') + ' data-act="journalKind"><span>pensamento</span></label></div>' +
        '<textarea name="text" id="journal-text" rows="2" placeholder="' + (App.journalKind === 'win' ? 'Hoje eu consegui…' : 'Tenho pensado que…') + '" aria-label="registro"></textarea>' +
        '<button class="btn btn--wine" type="submit">guardar</button></form>' +
      (j.length ? '<div class="notes">' + j.map(function (e, n) {
        return '<article class="note note--' + e.kind + ' note--r' + (n % 5) + '"><p class="note__meta"><span>' + (e.kind === 'win' ? 'conquista' : 'pensamento') + '</span><time datetime="' + e.date + '">' + u.fmtShort(e.date) + '</time></p>' +
          '<p class="note__text" data-edit="journal/' + e.id + '/text"' + editAttr() + '>' + esc(e.text) + '</p>' +
          '<button class="icon-btn icon-btn--sm note__del" data-act="delSub" data-path="journal" data-id="' + e.id + '" aria-label="apagar registro">' + BH.icon('x') + '</button></article>';
      }).join('') + '</div>' : '<p class="journal__empty hand">o primeiro registro mora aqui. pode ser pequeno.</p>') + '</section>';
  };
  A.journalKind = function (el) { App.journalKind = el.value; var t = document.getElementById('journal-text'); if (t) t.placeholder = el.value === 'win' ? 'Hoje eu consegui…' : 'Tenho pensado que…'; };
  A.addJournal = function (f, d) {
    var text = (d.text || '').trim();
    if (!text) { f.querySelector('textarea').focus(); return; }
    var kind = (f.querySelector('input[name=kind]:checked') || {}).value || 'win';
    S().journal.push({ id: BH.store.uid(), kind: kind, text: text, date: u.today() });
    App.commit(); App.toast(kind === 'win' ? 'Conquista guardada ✦' : 'Pensamento guardado');
  };

  /* Mural */
  A.wallAdd = function () {
    App.pickImages(true, function (srcs) {
      srcs.forEach(function (s) { S().wall.unshift({ id: BH.store.uid(), src: s, caption: '', tilt: +(Math.random() * 4 - 2).toFixed(1) }); });
      App.commit();
    });
  };
  A.wallUrl = function (f, d) {
    var url = (d.url || '').trim();
    if (!/^https?:\/\//i.test(url)) { App.toast('Cole um link que comece com https://'); return; }
    S().wall.unshift({ id: BH.store.uid(), src: url, caption: '', tilt: +(Math.random() * 4 - 2).toFixed(1) });
    App.commit();
  };
  A.wallMove = function (el) {
    var w = S().wall, i = w.map(function (x) { return x.id; }).indexOf(el.getAttribute('data-id')), j = i + +el.getAttribute('data-n');
    if (j < 0 || j >= w.length) return;
    var t = w[i]; w[i] = w[j]; w[j] = t; App.commit();
  };
  A.wallDel = function (el) {
    var id = el.getAttribute('data-id'), it = S().wall.filter(function (x) { return x.id === id; })[0];
    BH.store.deleteImage(it.src);
    S().wall = S().wall.filter(function (x) { return x.id !== id; }); App.commit();
  };
  App.dropFiles = function (files) {
    var imgs = Array.prototype.filter.call(files, function (f) { return /^image\//.test(f.type); });
    if (!imgs.length) return;
    App.toast('Guardando ' + imgs.length + (imgs.length > 1 ? ' fotos…' : ' foto…'));
    Promise.all(imgs.map(function (f) { return BH.store.storeFile(f).catch(function () { return null; }); })).then(function (srcs) {
      srcs.filter(Boolean).forEach(function (s) { S().wall.unshift({ id: BH.store.uid(), src: s, caption: '', tilt: +(Math.random() * 4 - 2).toFixed(1) }); });
      App.commit(); App.toast('Fotos no mural');
    });
  };

  /* Carta */
  A.sealLetter = function () {
    var L = S().letter;
    if (!L.text.trim()) { App.toast('Escreva a carta antes de selar'); return; }
    L.sealed = true; L.sealedAt = u.today(); App.commit(); App.toast('Carta selada. Até julho.');
  };
  A.openLetter = function () {
    App.confirm('Ela foi escrita para o fim do semestre. Abrir agora mesmo assim?', 'abrir a carta', function () {
      S().letter.sealed = false; App.commit();
    });
  };

  /* ====================== VIEW ====================== */
  V.moodboard = function () {
    var h = ['<div class="page page--mood' + (App.editing ? ' is-editing' : '') + '">'];

    h.push('<div class="mood-bar"><span class="eyebrow">inspiração · edição pessoal</span><span class="grow"></span>' +
      '<button class="btn ' + (App.editing ? 'btn--wine' : 'btn--line') + '" data-act="toggleEditing" aria-pressed="' + App.editing + '">' + BH.icon('pen') + (App.editing ? ' concluir edição' : ' editar frases') + '</button></div>');

    // ---------- CAPA ----------
    h.push('<section class="cover" aria-labelledby="cover-title">' +
      '<div class="cover__type">' + E('cover.eyebrow', 'p', 'eyebrow') +
        '<h1 id="cover-title" class="cover__title"><span class="cover__year">2027<em>.1</em></span></h1>' +
        E('cover.sub', 'p', 'cover__sub') + E('cover.note', 'p', 'hand hand--wine cover__note') + '</div>' +
      '<div class="cover__collage">' +
        slot('cover-1', 'photo--c1', { tape: 'tape--tl', doodle: 'pink', marker: M.text('cover.marker') }) + slot('cover-2', 'photo--c2', { tape: 'tape--tr' }) +
        slot('cover-3', 'photo--c3', { doodle: 'yellow' }) + slot('cover-4', 'photo--c4', { tape: 'tape--top', doodle: 'blue' }) + slot('cover-5', 'photo--c5') +
        '<span class="cover__spiral">' + BH.doodle.spiral('pink', 'cv') + '</span><span class="cover__burst">' + BH.doodle.burst('yellow') + '</span>' +
        '<span class="cover__sticker">' + BH.doodle.sticker(M.text('cover.sticker'), 'st') + '</span>' +
        '<span class="word word--1">' + E('cover.w1') + '</span><span class="word word--2">' + E('cover.w2') + '</span>' +
        '<span class="word word--3">' + E('cover.w3') + '</span><span class="word word--4">' + E('cover.w4') + '</span>' +
        '<span class="word word--5">' + E('cover.w5') + '</span><span class="word word--6">' + E('cover.w6') + '</span>' +
        '<span class="stamp-round" aria-hidden="true"><span>' + esc(M.text('cover.stamp')) + '</span><small>semestre</small></span>' +
      '</div></section>');

    // ---------- MANIFESTO ----------
    h.push('<section class="manifesto"><span class="quote-mark" aria-hidden="true">“</span>' + E('manifesto.quote', 'p', 'manifesto__q') +
      '<div class="manifesto__foot">' + E('manifesto.en', 'p', 'manifesto__en') + E('manifesto.note', 'p', 'hand hand--olive') + '</div></section>');
    h.push('<div class="marquee" aria-hidden="true"><div class="marquee__track"><span>' + esc(M.text('marquee')) + ' · </span><span>' + esc(M.text('marquee')) + ' · </span></div></div>');

    // ---------- OBJETIVOS ----------
    var pinned = M.activeItems().filter(function (i) { return i.pinned; });
    h.push('<section class="mgoals" id="objetivos" aria-labelledby="h-mgoals"><div class="mgoals__card"><span class="tape tape--top"></span>' +
      '<header class="sec-head">' + E('goals.kicker', 'p', 'eyebrow') + '<h2 id="h-mgoals" class="h2 serif-xl">' + esc(M.text('goals.title')) + '</h2></header>' +
      (pinned.length ? '<ol class="mgoals__list">' + pinned.map(function (i) {
        return '<li class="' + (i.status === 'done' ? 'is-done' : '') + '"><button data-act="openItem" data-id="' + i.id + '"><span class="mgoals__t">' + esc(i.title) + '</span>' +
          '<span class="mgoals__m">' + F.dot(i.categoryId) + F.catName(i.categoryId) + ' · ' + Math.round(M.progress(i) * 100) + '%</span></button></li>';
      }).join('') + '</ol>' : '<p class="muted">Marque ☆ em qualquer item de Minha vida em 2027 para ele aparecer aqui.</p>') +
      '<p class="hand">' + esc(M.text('goals.note')) + '</p></div>' +
      '<nav class="contents" aria-label="capítulos"><p class="eyebrow">nesta edição</p><ol>' + BH.DEFAULTS.areas.map(function (a) {
        return '<li><a href="#ch-' + a.id + '" data-act="scrollTo" data-target="ch-' + a.id + '"><span class="contents__n">' + a.numeral + '</span><span>' + esc(a.title) + ' <em>' + esc(a.titleItalic) + '</em></span></a></li>';
      }).join('') + '<li><a href="#mural" data-act="scrollTo" data-target="mural"><span class="contents__n">✦</span><span>Mural de referências</span></a></li>' +
      '<li><a href="#carta" data-act="scrollTo" data-target="carta"><span class="contents__n">✉</span><span>Carta para mim</span></a></li></ol></nav></section>');

    // ---------- CAPÍTULOS ----------
    BH.DEFAULTS.areas.forEach(function (a, ci) {
      var K = 'area.' + a.id + '.';
      var t = function (f) { var v = S().texts[K + f]; return v != null ? v : a[f]; };
      var ed = function (f, tag, cls) { return '<' + tag + ' class="' + cls + '" data-edit="' + K + f + '"' + editAttr() + '>' + esc(t(f)) + '</' + tag + '>'; };
      var cat = a.category && M.cat(a.category);
      var live = '';
      if (cat) {
        var its = M.activeItems().filter(function (i) { return i.categoryId === cat.id; })
          .sort(function (x, y) { return (y.pinned - x.pinned) || (x.status === 'done') - (y.status === 'done'); }).slice(0, 5);
        live = '<div class="chapter__live"><p class="eyebrow">no painel agora</p>' + (its.length ? '<ul>' + its.map(function (i) {
          return '<li class="' + (i.status === 'done' ? 'is-done' : '') + '"><button class="link-quiet" data-act="openItem" data-id="' + i.id + '">' + esc(i.title) + '</button>' + F.bar(M.progress(i)) + '</li>';
        }).join('') + '</ul>' : '<p class="muted small">Nada cadastrado ainda.</p>') +
          '<a class="link-quiet" href="#cat-' + cat.id + '">abrir ' + esc(cat.name) + ' →</a></div>';
      } else if (a.list) {
        live = '<div class="chapter__live"><p class="eyebrow">o que estou trabalhando</p>' + simpleList(a.list, { check: true }) + '</div>';
      }
      h.push('<section class="chapter chapter--' + a.layout + '" id="ch-' + a.id + '" aria-labelledby="h-ch-' + a.id + '">' +
        '<header class="chapter__head"><span class="chapter__num" aria-hidden="true">' + a.numeral + '</span>' + ed('kicker', 'p', 'eyebrow') +
          '<h2 id="h-ch-' + a.id + '" class="chapter__title">' + '<span data-edit="' + K + 'title"' + editAttr() + '>' + esc(t('title')) + '</span> <em data-edit="' + K + 'titleItalic"' + editAttr() + '>' + esc(t('titleItalic')) + '</em></h2>' +
          ed('intention', 'p', 'chapter__intention') + ed('tags', 'p', 'chapter__tags') + '</header>' +
        slot(a.slots[0], 'photo--lg', { tape: 'tape--tl', doodle: BH.doodle.color(ci), marker: a.marker, markerColor: BH.doodle.color(ci + 1) }) +
        '<span class="chapter__doodle">' + (ci % 2 ? BH.doodle.star(BH.doodle.color(ci + 2)) : BH.doodle.spiral(BH.doodle.color(ci + 2), a.id)) + '</span>' + slot(a.slots[1], 'photo--md photo--polaroid', { tape: 'tape--top' }) + slot(a.slots[2], 'photo--sm') +
        '<blockquote class="chapter__quote">' + ed('quote', 'p', '') + '</blockquote>' +
        ed('note', 'p', 'hand chapter__note') + live + '</section>');
    });

    // ---------- MURAL ----------
    h.push('<section class="wall" id="mural" aria-labelledby="h-wall"><header class="sec-head sec-head--row"><div>' + E('wall.kicker', 'p', 'eyebrow') +
      '<h2 id="h-wall" class="h2 serif-xl">' + esc(M.text('wall.title')) + '</h2>' + E('wall.note', 'p', 'hand hand--olive') + '</div>' +
      '<div class="wall__add"><button class="btn btn--wine" data-act="wallAdd">' + BH.icon('image') + ' adicionar fotos</button>' +
      '<form class="add-inline add-inline--quiet" data-form="wallUrl"><input name="url" id="wall-url" type="url" placeholder="ou cole o link de uma imagem" aria-label="link de imagem"><button class="btn btn--line" type="submit">pregar</button></form></div></header>' +
      '<div class="wall__board wall-drop" data-drop="wall">' + (S().wall.length ? S().wall.map(function (w, i) {
        return '<figure class="pin pin--' + (i % 4) + '" style="--tilt:' + (w.tilt || 0) + 'deg">' + F.img(w.src, w.caption || 'referência', '', 'journal') +
          (i % 3 === 0 ? BH.doodle.outline(BH.doodle.color(i / 3), w.id) : '') +
          '<figcaption class="pin__cap" data-edit="wall/' + w.id + '/caption"' + editAttr() + ' data-placeholder="legenda">' + esc(w.caption || '') + '</figcaption>' +
          '<span class="pin__tools"><button class="icon-btn icon-btn--sm" data-act="wallMove" data-id="' + w.id + '" data-n="-1" aria-label="mover para antes">' + BH.icon('left') + '</button>' +
          '<button class="icon-btn icon-btn--sm" data-act="wallMove" data-id="' + w.id + '" data-n="1" aria-label="mover para depois">' + BH.icon('right') + '</button>' +
          '<button class="icon-btn icon-btn--sm" data-act="wallDel" data-id="' + w.id + '" aria-label="tirar do mural">' + BH.icon('trash') + '</button></span></figure>';
      }).join('') : '<p class="hand wall__empty">arraste fotos para cá</p>') + '</div>' +
      '<p class="muted small wall__hint">Dica: arraste imagens do computador direto para o mural. Em “editar frases”, as legendas ficam editáveis.</p></section>');

    // ---------- TRIO ----------
    var expList = S().personal.filter(function (l) { return /experi/i.test(l.name); })[0];
    h.push('<section class="trio">' +
      '<article class="trio__exp"><header class="sec-head">' + E('exp.kicker', 'p', 'eyebrow') + '<h2 class="h2">' + esc(M.text('exp.title')) + '</h2></header>' +
        (expList ? '<ul class="tickets">' + expList.entries.map(function (e) {
          return '<li class="ticket' + (e.done ? ' is-done' : '') + '"><label class="check"><input type="checkbox" data-bind="personal/' + expList.id + '/entries/' + e.id + '/done"' + (e.done ? ' checked' : '') + '><span class="box" aria-hidden="true"></span><span class="sr">vivido</span></label>' +
            '<input class="ticket__text" aria-label="experiência" id="tk-' + e.id + '" data-bind="personal/' + expList.id + '/entries/' + e.id + '/text" value="' + esc(e.text) + '">' +
            '<button class="icon-btn icon-btn--sm" data-act="delSub" data-path="personal/' + expList.id + '/entries" data-id="' + e.id + '" aria-label="remover">' + BH.icon('x') + '</button></li>';
        }).join('') + '</ul><form class="add-inline add-inline--quiet" data-form="addPersonal" data-id="' + expList.id + '"><input name="text" id="pn-' + expList.id + '" placeholder="+ uma experiência" aria-label="nova experiência" autocomplete="off"></form>'
          : '<p class="muted small">A lista de experiências foi excluída em Vida Pessoal.</p>') + '</article>' +
      '<article class="trio__habits"><header class="sec-head">' + E('habits.kicker', 'p', 'eyebrow') + '<h2 class="h2">' + esc(M.text('habits.title')) + '</h2>' + E('habits.note', 'p', 'hand hand--wine') + '</header>' +
        F.habits(true) + '<button class="link-quiet" data-act="manageHabits">editar hábitos</button></article>' +
      '<article class="trio__nn"><header class="sec-head">' + E('nn.kicker', 'p', 'eyebrow') + '<h2 class="h2">' + esc(M.text('nn.title')) + '</h2></header>' +
        simpleList('nonneg', { mark: '✕', cls: 'slist--nn' }) + '</article></section>');

    // ---------- CONQUISTAS ----------
    h.push(F.journal());

    // ---------- CARTA ----------
    var L = S().letter;
    h.push('<section class="letter" id="carta" aria-labelledby="h-letter"><header class="sec-head">' + E('letter.kicker', 'p', 'eyebrow') +
      '<h2 id="h-letter" class="h2 serif-xl">' + esc(M.text('letter.title')) + '</h2></header>' +
      (L.sealed ?
        '<div class="envelope"><div class="envelope__flap" aria-hidden="true"></div><span class="seal" aria-hidden="true">27.1</span>' +
          '<p class="envelope__to">para: eu, no fim de 2027.1</p><p class="envelope__date">selada em ' + u.fmtFull(L.sealedAt) + '</p>' +
          '<button class="btn btn--line" data-act="openLetter">abrir a carta</button></div>' :
        '<div class="paper-letter">' + E('letter.greeting', 'p', 'paper-letter__greet') +
          '<label class="sr" for="letter-text">carta</label><textarea id="letter-text" class="paper-letter__text" data-bind="letter/text" rows="12" placeholder="O que eu espero que você tenha vivido, aprendido e sentido até aqui…">' + esc(L.text) + '</textarea>' +
          '<div class="paper-letter__foot"><p class="hand">com carinho, eu de ' + u.MONTHS[new Date().getMonth()] + ' de ' + new Date().getFullYear() + '</p>' +
          '<button class="btn btn--wine" data-act="sealLetter">selar até o fim do semestre</button></div></div>') + '</section>');

    h.push('<footer class="mood-foot"><p class="mood-foot__line">' + E('footer.line', 'span', '') + '</p><p class="eyebrow">2027.1</p></footer>');
    h.push('</div>');
    return h.join('');
  };

  A.scrollTo = function (el) {
    var t = document.getElementById(el.getAttribute('data-target'));
    if (t) t.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };
})(window.BH = window.BH || {});
