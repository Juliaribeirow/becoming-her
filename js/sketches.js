/* Esboços a traço, exibidos nas molduras enquanto não há foto. */
(function (BH) {
  'use strict';
  var P = {
    book: '<path d="M14 18c8-3 16-3 26 2v38c-10-5-18-5-26-2z"/><path d="M66 18c-8-3-16-3-26 2v38c10-5 18-5 26-2z"/><path d="M20 28c5-1 10 0 14 2M20 36c5-1 10 0 14 2M46 30c4-2 9-3 14-2M46 38c4-2 9-3 14-2"/>',
    columns: '<path d="M12 26 40 12l28 14z"/><path d="M14 26h52M18 30v24M30 30v24M50 30v24M62 30v24M12 58h56M10 64h60"/>',
    chart: '<path d="M12 62V14M12 62h56"/><path d="M18 50l10-10 8 6 12-16 8 6 10-14"/><path d="M22 34v10M22 30v2M40 22v14M58 14v12"/>',
    building: '<path d="M22 64V16h22v48M44 64V28h16v36"/><path d="M28 22h4M36 22h4M28 30h4M36 30h4M28 38h4M36 38h4M28 46h4M36 46h4M50 34h4M50 42h4M50 50h4M14 64h52"/>',
    laptop: '<path d="M20 20h40v28H20z"/><path d="M12 54h56l-4 6H16z"/><path d="M26 40l8-8 6 4 10-10"/>',
    coins: '<ellipse cx="32" cy="54" rx="14" ry="5"/><path d="M18 54v-6c0 3 6 5 14 5s14-2 14-5v6"/><path d="M18 48v-6c0 3 6 5 14 5s14-2 14-5v6"/><ellipse cx="32" cy="42" rx="14" ry="5"/><path d="M52 30c0-6 6-10 10-10M58 38c0-8 2-14 4-18"/>',
    sprout: '<path d="M40 64V34"/><path d="M40 40c-14 0-20-8-20-18 12 0 20 6 20 18zM40 34c0-12 8-18 20-18 0 10-6 18-20 18z"/><path d="M24 64h32"/>',
    dumbbell: '<path d="M20 30v20M14 34v12M60 30v20M66 34v12M20 40h40"/>',
    bowl: '<path d="M12 40h56c0 12-12 22-28 22S12 52 12 40z"/><path d="M26 38c0-8 4-14 10-16M42 38c2-8 8-12 14-12M34 38c-2-4 0-8 4-10"/>',
    moon: '<path d="M48 14a24 24 0 1 0 18 34A20 20 0 0 1 48 14z"/><path d="M22 20l2 4M58 62l2 2M16 50h3"/>',
    home: '<path d="M14 36 40 16l26 20"/><path d="M20 32v30h40V32"/><path d="M34 62V46h12v16"/><path d="M52 20v8"/>',
    plane: '<path d="M10 44l58-24-18 40-10-14z"/><path d="M40 46 68 20"/><path d="M12 62c10 0 14-6 22-6"/>',
    friends: '<circle cx="30" cy="28" r="8"/><circle cx="52" cy="30" r="7"/><path d="M14 62c0-12 7-20 16-20s16 8 16 20M44 62c0-6 0-12-2-16 8-4 22 0 22 16"/>',
    cup: '<path d="M16 32h38v10c0 12-8 20-19 20s-19-8-19-20z"/><path d="M54 36h4c5 0 6 10-4 12"/><path d="M28 24c0-4 4-4 4-8M38 24c0-4 4-4 4-8"/>',
    journal: '<path d="M20 12h36v56H20z"/><path d="M26 12v56M32 24h18M32 32h18M32 40h12"/><path d="M60 20l6 4-14 30-4 2v-4z"/>',
    mountain: '<path d="M8 62 30 26l12 18 8-10 22 28z"/><path d="M26 32l4 4 4-4M56 16a6 6 0 1 0 0 .1"/>',
    leaf: '<path d="M18 62C18 34 34 16 64 14c0 30-16 46-46 48z"/><path d="M18 62 48 30M30 52l-2-10M38 44l8 0"/>'
  };
  BH.sketch = function (name) {
    var p = P[name] || P.journal;
    return '<svg class="sketch" viewBox="0 0 80 80" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
  };
})(window.BH = window.BH || {});

/* Ícones de interface (24px, traço) */
(function (BH) {
  'use strict';
  var I = {
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
    trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>',
    arrow: '<path d="M7 17 17 7M9 7h8v8"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
    pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
    left: '<path d="M15 5l-7 7 7 7"/>',
    right: '<path d="M9 5l7 7-7 7"/>',
    image: '<rect x="4" y="5" width="16" height="14" rx="1"/><path d="m4 16 5-5 4 4 2-2 5 5"/><circle cx="15.5" cy="9" r="1.5"/>',
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    down: '<path d="M12 5v14M6 13l6 6 6-6"/>'
  };
  BH.icon = function (n) {
    return '<svg class="ico" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + (I[n] || '') + '</svg>';
  };
})(window.BH = window.BH || {});
