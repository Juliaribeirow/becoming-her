/* Inicialização + backup, menu e arrastar-e-soltar. */
(function (BH) {
  'use strict';
  var App = BH.App, A = BH.actions, u = BH.u;

  A.toggleNav = function () { document.body.classList.toggle('nav-open'); };

  A.navSearch = function (el) {
    App.query = el.value;
    if (App.route !== 'busca') location.hash = 'busca'; else App.render();
  };

  /* -------- backup -------- */
  A.openBackup = function () {
    var embedded = u.isEmbedded();
    App.openModal(function () {
      return '<header class="sheet__head"><div><p class="eyebrow">seus dados</p><h2 class="sheet__title">Backup & restauração</h2></div>' +
        '<button class="icon-btn" data-act="closeModal" aria-label="fechar">' + BH.icon('x') + '</button></header><div class="sheet__body stack">' +
        '<p>Tudo é salvo automaticamente neste navegador, inclusive as fotos. Para levar para outro computador ou se proteger de uma limpeza do navegador, guarde um backup.</p>' +
        (embedded ? '<p class="notice">Nesta visualização incorporada o download de arquivos é bloqueado. Abra o arquivo <code>index.html</code> do projeto no navegador para baixar backups.</p>' :
          '<button class="btn btn--wine" data-act="exportBackup">baixar backup (.json)</button>') +
        '<label class="field"><span class="field__label">Restaurar a partir de um backup</span><input type="file" id="backup-file" accept="application/json,.json" data-act="importBackup"></label>' +
        '<hr class="rule"><p class="muted small">Recomeçar apaga tudo o que você cadastrou e volta ao conteúdo inicial.</p>' +
        '<button class="btn btn--ghost danger" data-act="resetAll">apagar tudo e recomeçar</button></div>';
    });
  };
  A.exportBackup = function () {
    BH.store.exportBackup(App.state).then(function (json) {
      var blob = new Blob([json], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'becoming-her-backup-' + u.today() + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      App.toast('Backup baixado');
    });
  };
  A.importBackup = function (el) {
    var f = el.files && el.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      App.confirm('Substituir tudo o que está salvo agora pelo conteúdo deste backup?', 'restaurar', function () {
        try {
          BH.store.importBackup(r.result).then(function () { location.reload(); }).catch(function () { App.toast('Não consegui restaurar este arquivo.'); });
        } catch (e) { App.toast('Esse arquivo não parece um backup deste painel.'); }
      });
    };
    r.readAsText(f);
  };
  A.resetAll = function () {
    App.confirm('Apagar <strong>tudo</strong> (itens, tarefas, fotos, carta) e voltar ao conteúdo inicial? Não dá para desfazer.', 'apagar tudo', function () {
      window.onbeforeunload = null;
      BH.store.clearAll().then(function () {
        App.state = BH.store.buildDefaultState();
        BH.store.saveNow(App.state);
        location.hash = 'inicio';
        location.reload();
      });
    });
  };

  /* -------- arrastar fotos para o mural -------- */
  document.addEventListener('dragover', function (ev) {
    var z = ev.target.closest && ev.target.closest('[data-drop]');
    if (!z) return;
    ev.preventDefault(); z.classList.add('is-over');
  });
  document.addEventListener('dragleave', function (ev) {
    var z = ev.target.closest && ev.target.closest('[data-drop]');
    if (z && !z.contains(ev.relatedTarget)) z.classList.remove('is-over');
  });
  document.addEventListener('drop', function (ev) {
    var z = ev.target.closest && ev.target.closest('[data-drop]');
    if (!z) return;
    ev.preventDefault(); z.classList.remove('is-over');
    if (ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files.length) App.dropFiles(ev.dataTransfer.files);
  });

  function boot() {
    App.init();
    if (BH.google) BH.google.start();
    var d = document.getElementById('today-label');
    if (d) d.textContent = u.fmtLong(u.today());
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window.BH = window.BH || {});
