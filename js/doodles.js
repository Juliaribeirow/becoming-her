/* ==========================================================================
   Rabiscos de caneta neon sobre as fotos (contornos, espirais, estrelas),
   no estilo "picture doodle" das referências. Desenhados com um gerador
   determinístico: o mesmo rabisco volta igual a cada vez que a página abre.
   ========================================================================== */
(function (BH) {
  'use strict';
  function rng(seed) {
    var s = 0; for (var i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  var COLORS = ['pink', 'yellow', 'blue'];

  // contorno tremido em volta da foto (duas voltas, como caneta)
  function outline(color, seed, sq) {
    var r = rng(seed), d = '', ex = sq || .35;
    for (var loop = 0; loop < 2; loop++) {
      var pts = [], n = 26, off = loop ? 2.2 : 0;
      for (var i = 0; i < n; i++) {
        var a = i / n * Math.PI * 2;
        // retângulo arredondado "superelipse"
        var c = Math.cos(a), s = Math.sin(a);
        var x = 50 + 50 * Math.sign(c) * Math.pow(Math.abs(c), ex);
        var y = 50 + 50 * Math.sign(s) * Math.pow(Math.abs(s), ex);
        x += (r() - .5) * 4 + off * c; y += (r() - .5) * 4 + off * s;
        pts.push([x, y]);
      }
      pts.push(pts[0], pts[1]);
      d += 'M' + mid(pts[0], pts[1]);
      for (var j = 1; j < pts.length - 1; j++) d += ' Q' + fmt(pts[j]) + ' ' + mid(pts[j], pts[j + 1]);
    }
    return '<svg class="doodle doodle--outline dz-' + color + '" viewBox="-4 -4 108 108" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="' + d + '" vector-effect="non-scaling-stroke"/></svg>';
  }
  function spiral(color, seed) {
    var r = rng(seed), d = 'M20 20', turns = 2.6 + r();
    for (var t = 0; t <= turns * Math.PI * 2; t += .35) d += ' L' + (20 + Math.cos(t) * t * 1.05).toFixed(1) + ' ' + (20 + Math.sin(t) * t * 1.05).toFixed(1);
    return '<svg class="doodle doodle--spiral dz-' + color + '" viewBox="0 0 40 40" aria-hidden="true"><path d="' + d + '"/></svg>';
  }
  function star(color) {
    var d = '', p = [];
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 7 : 17; p.push((20 + Math.cos(a) * rr).toFixed(1) + ' ' + (20 + Math.sin(a) * rr).toFixed(1)); }
    d = 'M' + p.join(' L') + 'Z';
    return '<svg class="doodle doodle--star dz-' + color + '" viewBox="0 0 40 40" aria-hidden="true"><path d="' + d + '"/></svg>';
  }
  function burst(color) { // tracinhos de "brilho"
    return '<svg class="doodle doodle--burst dz-' + color + '" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3v8M20 29v8M3 20h8M29 20h8M8 8l5 5M27 27l5 5M32 8l-5 5M13 27l-5 5"/></svg>';
  }
  // adesivo de estrela com frase
  function sticker(text, seed) {
    var p = [];
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 26 : 48; p.push((50 + Math.cos(a) * rr).toFixed(1) + ',' + (52 + Math.sin(a) * rr).toFixed(1)); }
    var words = String(text).split(' '), lines = [], cur = '';
    words.forEach(function (w) { if ((cur + ' ' + w).trim().length > 9 && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); });
    if (cur) lines.push(cur);
    var y0 = 54 - (lines.length - 1) * 4.5;
    return '<svg class="sticker-star" viewBox="0 0 100 100" aria-hidden="true"><polygon points="' + p.join(' ') + '"/>' +
      lines.map(function (l, i) { return '<text x="50" y="' + (y0 + i * 9) + '">' + BH.u.esc(l) + '</text>'; }).join('') + '</svg>';
  }
  function mid(a, b) { return ((a[0] + b[0]) / 2).toFixed(1) + ' ' + ((a[1] + b[1]) / 2).toFixed(1); }
  function fmt(p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }

  BH.doodle = { outline: outline, spiral: spiral, star: star, burst: burst, sticker: sticker, color: function (i) { return COLORS[i % COLORS.length]; } };
})(window.BH = window.BH || {});
