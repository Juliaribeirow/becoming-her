/* Utilidades: escape de HTML, datas, dinheiro, caminhos no estado. */
(function (BH) {
  'use strict';

  var MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var MON = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var WD = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  var WD_SHORT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function today() { return iso(new Date()); }
  function parse(s) {
    if (!s) return null;
    var p = String(s).slice(0, 10).split('-');
    if (p.length < 3) return null;
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return isNaN(d) ? null : d;
  }
  function addDays(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return iso(d); }
  function diffDays(a, b) { // b - a em dias
    var da = parse(a), db = parse(b);
    if (!da || !db) return null;
    return Math.round((db - da) / 86400000);
  }
  function weekStart(s) { // semana começa na segunda
    var d = parse(s); var wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return iso(d);
  }
  function fmtShort(s) { var d = parse(s); return d ? d.getDate() + ' ' + MON[d.getMonth()] : ''; }
  function fmtLong(s) { var d = parse(s); return d ? WD[d.getDay()] + ', ' + d.getDate() + ' de ' + MONTHS[d.getMonth()] : ''; }
  function fmtFull(s) { var d = parse(s); return d ? d.getDate() + ' de ' + MONTHS[d.getMonth()] + ' de ' + d.getFullYear() : ''; }
  function relDay(s) {
    var n = diffDays(today(), s);
    if (n == null) return '';
    if (n === 0) return 'hoje';
    if (n === 1) return 'amanhã';
    if (n === -1) return 'ontem';
    if (n < 0) return 'há ' + (-n) + ' dias';
    if (n < 7) return 'em ' + n + ' dias';
    return fmtShort(s);
  }

  var money = (function () {
    try {
      var f = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
      return function (v) { return f.format(+v || 0); };
    } catch (e) { return function (v) { return 'R$ ' + (+v || 0).toFixed(2).replace('.', ','); }; }
  })();
  function num(v) {
    if (typeof v === 'number') return v;
    if (!v) return 0;
    var s = String(v).trim().replace(/[R$\s]/g, '');
    if (s.indexOf(',') > -1) s = s.replace(/\./g, '').replace(',', '.');
    var n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  }

  /* Caminhos do tipo "items/ID/extra/professor": segmentos que caem em
     arrays procuram o elemento pelo id. */
  function walk(obj, segs, create) {
    var cur = obj;
    for (var i = 0; i < segs.length; i++) {
      if (cur == null) return undefined;
      var s = segs[i];
      if (Array.isArray(cur)) {
        cur = cur.filter(function (x) { return x && x.id === s; })[0];
      } else {
        if (cur[s] == null && create && i < segs.length) cur[s] = {};
        cur = cur[s];
      }
    }
    return cur;
  }
  function getPath(obj, path) { return walk(obj, path.split('/'), false); }
  function setPath(obj, path, value) {
    var segs = path.split('/'), last = segs.pop();
    var parent = walk(obj, segs, true);
    if (parent == null) return false;
    parent[last] = value;
    return true;
  }

  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }

  function isEmbedded() { try { return window.self !== window.top; } catch (e) { return true; } }

  BH.u = {
    esc: esc, iso: iso, today: today, parse: parse, addDays: addDays, diffDays: diffDays,
    weekStart: weekStart, fmtShort: fmtShort, fmtLong: fmtLong, fmtFull: fmtFull, relDay: relDay,
    money: money, num: num, getPath: getPath, setPath: setPath, norm: norm, isEmbedded: isEmbedded,
    MONTHS: MONTHS, MON: MON, WD: WD, WD_SHORT: WD_SHORT
  };
})(window.BH = window.BH || {});
