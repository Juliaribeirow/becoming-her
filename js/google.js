/* ==========================================================================
   Google Agenda + Gmail (e-mails com estrela)
   Um script do Google Apps Script, na conta da própria dona do painel,
   entrega os dados em JSON. O endereço e a chave ficam só neste navegador
   (localStorage), nunca no repositório nem no backup.
   ========================================================================== */
(function (BH) {
  'use strict';
  var App = BH.App, M = BH.model, F = BH.frag, u = BH.u, esc = u.esc, A = BH.actions;
  var CFG_KEY = 'becoming-her-google';
  var CACHE_KEY = 'becoming-her-google-cache';
  var EVERY_MS = 10 * 60 * 1000;   // atualiza a cada 10 min com a página aberta
  var STALE_MS = 5 * 60 * 1000;    // ao voltar para a aba, atualiza se passou disso

  function read(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function write(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem armazenamento */ } }

  var G = BH.google = {
    cfg: read(CFG_KEY),          // { url, key }
    data: read(CACHE_KEY),       // { updatedAt, events, mails }
    loading: false,
    error: null,
    lastTry: 0
  };
  G.connected = function () { return !!(G.cfg && G.cfg.url && G.cfg.key); };

  /* ---------------- script que roda no Google ---------------- */
  G.script = function (key) {
    return [
      '// 2027.1 · ponte com Google Agenda e Gmail',
      '// Cole no script.google.com e implante como "App da Web".',
      "const KEY = '" + key + "';      // chave secreta: não compartilhe",
      'const DAYS_BACK = 7;            // eventos dos últimos dias',
      'const DAYS_AHEAD = 90;          // eventos dos próximos dias',
      'const MAX_MAILS = 25;           // e-mails com estrela',
      '',
      'function doGet(e) {',
      "  if (!e || !e.parameter || e.parameter.key !== KEY) return out({ error: 'unauthorized' });",
      '  const now = new Date();',
      '  const from = new Date(now.getTime() - DAYS_BACK * 864e5);',
      '  const to = new Date(now.getTime() + DAYS_AHEAD * 864e5);',
      '  const events = [];',
      '  CalendarApp.getAllCalendars().forEach(function (cal) {',
      '    if (cal.isHidden() || !cal.isSelected()) return;',
      '    const tz = cal.getTimeZone();',
      '    cal.getEvents(from, to).forEach(function (ev) {',
      '      const allDay = ev.isAllDayEvent();',
      '      const start = allDay ? ev.getAllDayStartDate() : ev.getStartTime();',
      '      events.push({',
      '        id: ev.getId() + "@" + start.getTime(),',
      '        title: ev.getTitle() || "(sem título)",',
      "        date: Utilities.formatDate(start, tz, 'yyyy-MM-dd'),",
      "        time: allDay ? '' : Utilities.formatDate(start, tz, 'HH:mm'),",
      "        end: allDay ? '' : Utilities.formatDate(ev.getEndTime(), tz, 'HH:mm'),",
      '        location: ev.getLocation() || "",',
      '        calendar: cal.getName()',
      '      });',
      '    });',
      '  });',
      "  const mails = GmailApp.search('is:starred', 0, MAX_MAILS).map(function (t) {",
      '    const msgs = t.getMessages();',
      '    const m = msgs.filter(function (x) { return x.isStarred(); }).pop() || msgs[msgs.length - 1];',
      '    return {',
      '      id: t.getId(),',
      '      from: m.getFrom(),',
      '      subject: t.getFirstMessageSubject() || "(sem assunto)",',
      '      date: m.getDate().toISOString(),',
      "      snippet: m.getPlainBody().replace(/\\s+/g, ' ').slice(0, 140),",
      '      unread: t.isUnread(),',
      "      link: 'https://mail.google.com/mail/u/0/#all/' + t.getId()",
      '    };',
      '  });',
      '  return out({ updatedAt: now.toISOString(), events: events, mails: mails });',
      '}',
      '',
      'function out(o) {',
      '  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);',
      '}'
    ].join('\n');
  };

  function newKey() {
    var a = new Uint8Array(18);
    try { crypto.getRandomValues(a); } catch (e) { for (var i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256); }
    return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }

  /* ---------------- busca ---------------- */
  function endpoint(cfg) {
    return cfg.url + (cfg.url.indexOf('?') > -1 ? '&' : '?') + 'key=' + encodeURIComponent(cfg.key) + '&t=' + Date.now();
  }

  G.fetch = function (cfg) {
    return fetch(endpoint(cfg), { redirect: 'follow', cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (d) {
        if (d && d.error === 'unauthorized') throw new Error('unauthorized');
        if (!d || !Array.isArray(d.events) || !Array.isArray(d.mails)) throw new Error('format');
        return d;
      });
  };

  G.refresh = function (opts) {
    if (!G.connected() || G.loading) return Promise.resolve();
    G.loading = true; G.lastTry = Date.now();
    if (opts && opts.manual) safeRender();
    return G.fetch(G.cfg).then(function (d) {
      G.data = d; G.error = null; write(CACHE_KEY, d);
      if (opts && opts.manual) App.toast('Agenda e e-mails atualizados');
    }).catch(function (e) {
      G.error = errorText(e);
      if (opts && opts.manual) App.toast(G.error);
    }).then(function () { G.loading = false; safeRender(); });
  };

  function errorText(e) {
    var m = String(e && e.message || e);
    if (m === 'unauthorized') return 'A chave não confere com a do script. Copie o script de novo e reimplante.';
    if (m === 'format') return 'O endereço respondeu, mas não parece ser o script do 2027.1.';
    return 'Não consegui falar com o Google agora. Confira a internet ou o endereço do app da Web.';
  }

  // Redesenha sem atrapalhar quem está digitando
  function safeRender() {
    var a = document.activeElement;
    var typing = a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || (a && a.isContentEditable);
    if (typing || App.modal) {
      if (!G.pendingRender) {
        G.pendingRender = true;
        document.addEventListener('focusout', function once() {
          document.removeEventListener('focusout', once);
          setTimeout(function () { G.pendingRender = false; if (!App.modal) App.render(); }, 50);
        });
      }
      return;
    }
    App.render();
  }

  G.start = function () {
    if (G.connected()) G.refresh();
    setInterval(function () { if (!document.hidden) G.refresh(); }, EVERY_MS);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && Date.now() - G.lastTry > STALE_MS) G.refresh();
    });
  };

  /* ---------------- dados para as views ---------------- */
  G.events = function () { return (G.connected() && G.data && G.data.events) || []; };
  G.mails = function () { return (G.connected() && G.data && G.data.mails) || []; };
  G.calLink = function (date) { var p = date.split('-'); return 'https://calendar.google.com/calendar/r/day/' + p[0] + '/' + (+p[1]) + '/' + (+p[2]); };

  function senderName(from) {
    var m = /^\s*"?([^"<]+?)"?\s*<.+>\s*$/.exec(from || '');
    return (m ? m[1] : (from || '')).trim();
  }
  function ago(iso) {
    if (!iso) return '';
    var min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (min < 1) return 'agora';
    if (min < 60) return 'há ' + min + ' min';
    var h = Math.round(min / 60);
    if (h < 24) return 'há ' + h + ' h';
    return u.fmtShort(iso.slice(0, 10));
  }

  F.gStatus = function () {
    if (!G.connected()) return '';
    return '<span class="gstatus' + (G.error ? ' is-error' : '') + '">' +
      (G.loading ? 'atualizando…' : G.error ? 'falhou ao atualizar' : G.data ? 'atualizado ' + ago(G.data.updatedAt) : '') +
      ' <button class="link-quiet" data-act="gRefresh"' + (G.loading ? ' disabled' : '') + '>atualizar</button></span>';
  };

  F.mailsPanel = function () {
    var h = '<section class="panel panel--mail" aria-labelledby="h-mail"><div class="panel__head"><h2 id="h-mail" class="h3">E-mails com estrela</h2>' + F.gStatus() + '</div>';
    if (!G.connected()) {
      return h + '<p class="muted small">Conecte o Gmail e a Google Agenda para ver aqui os e-mails que você marca com estrela e seus eventos no calendário.</p>' +
        '<button class="btn btn--line" data-act="openGoogle">conectar Google</button></section>';
    }
    if (G.error && !G.data) return h + '<p class="notice">' + esc(G.error) + '</p><button class="btn btn--line" data-act="openGoogle">revisar conexão</button></section>';
    var ms = G.mails();
    if (!ms.length) return h + '<p class="muted small">' + (G.data ? 'Nenhum e-mail com estrela. Marque ☆ no Gmail e ele aparece aqui.' : 'Buscando…') + '</p></section>';
    return h + '<ul class="mails">' + ms.slice(0, 8).map(function (m) {
      return '<li class="mail' + (m.unread ? ' is-unread' : '') + '"><a href="' + esc(m.link) + '" target="_blank" rel="noopener">' +
        '<span class="mail__from">' + esc(senderName(m.from)) + '</span><span class="mail__date">' + esc(u.relDay(m.date.slice(0, 10))) + '</span>' +
        '<span class="mail__subj">' + esc(m.subject) + '</span>' +
        (m.snippet ? '<span class="mail__snip">' + esc(m.snippet) + '</span>' : '') + '</a></li>';
    }).join('') + '</ul>' +
      (ms.length > 8 ? '<a class="link-quiet" href="https://mail.google.com/mail/u/0/#starred" target="_blank" rel="noopener">ver todos no Gmail ↗</a>' : '') + '</section>';
  };

  /* ---------------- tela de conexão ---------------- */
  var draftKey = null;
  function renderGoogle() {
    var on = G.connected();
    var key = on ? G.cfg.key : (draftKey = draftKey || newKey());
    return '<header class="sheet__head"><div><p class="eyebrow">integração</p><h2 class="sheet__title">Google Agenda & Gmail</h2></div>' +
      '<button class="icon-btn" data-act="closeModal" aria-label="fechar">' + BH.icon('x') + '</button></header>' +
      '<div class="sheet__body">' +
      (on ? '<p class="notice notice--ok">Conectado. ' + (G.data ? G.events().length + ' eventos e ' + G.mails().length + ' e-mails com estrela · atualizado ' + ago(G.data.updatedAt) + '.' : '') + '</p>' : '') +
      '<p>Os dados vêm de um pequeno script que roda <strong>na sua própria conta Google</strong>. O painel busca as novidades ao abrir e a cada 10 minutos. O endereço e a chave ficam só neste navegador.</p>' +
      '<ol class="steps">' +
        '<li><span>Abra <a href="https://script.google.com/home/projects/create" target="_blank" rel="noopener">script.google.com</a> (novo projeto). Apague o que estiver no editor.</span></li>' +
        '<li><span>Copie o script abaixo e cole no editor. Salve (ícone de disquete).</span>' +
          '<textarea id="g-script" class="code" rows="8" readonly>' + esc(G.script(key)) + '</textarea>' +
          '<button class="btn btn--line" data-act="gCopy">copiar script</button></li>' +
        '<li><span>Clique em <strong>Implantar → Nova implantação</strong>. Em tipo, escolha <strong>App da Web</strong>. Em "Executar como", <strong>Eu</strong>; em "Quem pode acessar", <strong>Qualquer pessoa</strong>. Clique em Implantar e autorize o acesso (se aparecer "app não verificado", clique em <em>Avançado → Acessar</em>: o app é seu).</span></li>' +
        '<li><span>Copie o <strong>URL do app da Web</strong> (termina em <code>/exec</code>) e cole aqui:</span>' +
          '<form class="stack" data-form="gConnect"><input id="g-url" name="url" type="url" placeholder="https://script.google.com/macros/s/…/exec" value="' + esc(on ? G.cfg.url : '') + '" required>' +
          '<input type="hidden" name="key" value="' + esc(key) + '">' +
          '<button class="btn btn--wine" type="submit">' + (on ? 'salvar e testar' : 'conectar e testar') + '</button></form></li>' +
      '</ol>' +
      '<p class="muted small">Privacidade: quem tiver o endereço completo com a chave consegue ler seus eventos e e-mails com estrela. Não compartilhe o script nem o endereço. Se quiser trocar a chave, desconecte e conecte de novo com um script novo.</p>' +
      (on ? '<hr class="rule"><button class="btn btn--ghost danger" data-act="gDisconnect">desconectar deste navegador</button>' : '') +
      '</div>';
  }
  A.openGoogle = function () { App.openModal(renderGoogle, { wide: true }); };
  A.gCopy = function () {
    var t = document.getElementById('g-script');
    var done = function () { App.toast('Script copiado'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t.value).then(done, function () { t.select(); App.toast('Selecionei o script: use Ctrl+C (ou Cmd+C)'); });
    } else { t.select(); try { document.execCommand('copy'); done(); } catch (e) { App.toast('Selecionei o script: use Ctrl+C'); } }
  };
  A.gConnect = function (f, d) {
    var url = (d.url || '').trim();
    if (!/^https:\/\/script\.google(usercontent)?\.com\//.test(url)) { App.toast('Cole o endereço do app da Web, que começa com https://script.google.com/'); return; }
    var cfg = { url: url, key: d.key };
    var btn = f.querySelector('button'); btn.disabled = true; btn.textContent = 'testando…';
    G.fetch(cfg).then(function (data) {
      G.cfg = cfg; write(CFG_KEY, cfg); G.data = data; G.error = null; write(CACHE_KEY, data); draftKey = null;
      App.closeModal();
      App.toast('Conectado: ' + data.events.length + ' eventos e ' + data.mails.length + ' e-mails com estrela');
    }).catch(function (e) {
      btn.disabled = false; btn.textContent = 'conectar e testar';
      App.toast(errorText(e));
    });
  };
  A.gDisconnect = function () {
    App.confirm('Desconectar o Google deste navegador? O script continua na sua conta; você pode apagá-lo em script.google.com.', 'desconectar', function () {
      G.cfg = null; G.data = null; G.error = null; write(CFG_KEY, null); write(CACHE_KEY, null);
      App.closeModal(); App.toast('Google desconectado');
    });
  };
  A.gRefresh = function () { G.refresh({ manual: true }); };
})(window.BH = window.BH || {});
