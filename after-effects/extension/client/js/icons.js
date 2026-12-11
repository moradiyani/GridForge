/* GridForge — icon set (inline SVG, 24x24 grid) */
(function () {
  var GF = (window.GF = window.GF || {});

  var STROKE = 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';
  var FILL = 'fill="currentColor" stroke="none"';

  var defs = {
    /* ---------- brand ---------- */
    logo: '<path d="M3 3h7.6v7.6H3zM13.4 3H21v7.6h-7.6zM3 13.4h7.6V21H3z" ' + FILL + '/>' +
          '<circle cx="17.2" cy="17.2" r="3.8" ' + FILL + '/>',

    /* ---------- ui ---------- */
    chevron: '<path d="M8 10l4 4 4-4" ' + STROKE + '/>',
    dice: '<rect x="3.5" y="3.5" width="17" height="17" rx="4" ' + STROKE + '/>' +
          '<circle cx="8.5" cy="8.5" r="1.5" ' + FILL + '/><circle cx="15.5" cy="15.5" r="1.5" ' + FILL + '/>' +
          '<circle cx="15.5" cy="8.5" r="1.5" ' + FILL + '/><circle cx="8.5" cy="15.5" r="1.5" ' + FILL + '/>',
    reset: '<path d="M4 9a8 8 0 1 1-.4 5" ' + STROKE + '/><path d="M4 4v5h5" ' + STROKE + '/>',
    spark: '<path d="M12 3l1.9 5.4L19.5 10l-5.6 1.6L12 17l-1.9-5.4L4.5 10l5.6-1.6z" ' + FILL + '/>' +
           '<path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" ' + FILL + '/>',
    check: '<path d="M5 12.5l4.2 4.2L19 6.8" ' + STROKE + '/>',
    warning: '<path d="M12 4.5l8.5 15h-17z" ' + STROKE + '/><path d="M12 9.5v4.2" ' + STROKE + '/>' +
             '<circle cx="12" cy="16.6" r="1" ' + FILL + '/>',
    close: '<path d="M6 6l12 12M18 6L6 18" ' + STROKE + '/>',
    eyedrop: '<path d="M14.5 4.5l5 5" ' + STROKE + '/><path d="M17 7l-9.5 9.5L4 20l3.5-3.5L17 7z" ' + STROKE + '/>',
    docNew: '<path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-8" ' + STROKE + '/>' +
            '<path d="M13 3v5h5" ' + STROKE + '/><path d="M18 3v6M15 6h6" ' + STROKE + '/>',
    docCurrent: '<path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-8" ' + STROKE + '/>' +
                '<path d="M13 3v5h5" ' + STROKE + '/><path d="M15 15l3-3 3 3M18 12v6" ' + STROKE + '/>',

    /* ---------- layout patterns ---------- */
    grid: '<rect x="4" y="4" width="16" height="16" rx="1.5" ' + STROKE + '/>' +
          '<path d="M9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16" ' + STROKE + '/>',
    stagger: '<rect x="3.5" y="4.5" width="5.4" height="5.4" rx="1.2" ' + FILL + '/>' +
             '<rect x="15.1" y="4.5" width="5.4" height="5.4" rx="1.2" ' + FILL + '/>' +
             '<rect x="9.3" y="9.3" width="5.4" height="5.4" rx="1.2" ' + FILL + '/>' +
             '<rect x="3.5" y="14.1" width="5.4" height="5.4" rx="1.2" ' + FILL + '/>' +
             '<rect x="15.1" y="14.1" width="5.4" height="5.4" rx="1.2" ' + FILL + '/>',
    hex: '<path d="M12 3.2l7.3 4.2v9.2L12 20.8 4.7 16.6V7.4z" ' + STROKE + '/>' +
         '<path d="M12 8.2l3.4 2v4l-3.4 2-3.4-2v-4z" ' + STROKE + '/>',
    row: '<rect x="3.4" y="8.6" width="4.2" height="6.8" rx="1.3" ' + FILL + '/>' +
         '<rect x="9.9" y="8.6" width="4.2" height="6.8" rx="1.3" ' + FILL + '/>' +
         '<rect x="16.4" y="8.6" width="4.2" height="6.8" rx="1.3" ' + FILL + '/>',
    column: '<rect x="8.6" y="3.4" width="6.8" height="4.2" rx="1.3" ' + FILL + '/>' +
            '<rect x="8.6" y="9.9" width="6.8" height="4.2" rx="1.3" ' + FILL + '/>' +
            '<rect x="8.6" y="16.4" width="6.8" height="4.2" rx="1.3" ' + FILL + '/>',
    radial: '<circle cx="12" cy="12" r="2.2" ' + FILL + '/>' +
            '<circle cx="12" cy="4.6" r="1.5" ' + FILL + '/><circle cx="12" cy="19.4" r="1.5" ' + FILL + '/>' +
            '<circle cx="4.6" cy="12" r="1.5" ' + FILL + '/><circle cx="19.4" cy="12" r="1.5" ' + FILL + '/>' +
            '<circle cx="6.8" cy="6.8" r="1.5" ' + FILL + '/><circle cx="17.2" cy="17.2" r="1.5" ' + FILL + '/>' +
            '<circle cx="6.8" cy="17.2" r="1.5" ' + FILL + '/><circle cx="17.2" cy="6.8" r="1.5" ' + FILL + '/>',
    spiral: '<path d="M12 12a2.2 2.2 0 1 1 2.2 2.2A4.4 4.4 0 0 1 9.8 9.8a6.6 6.6 0 0 1 6.6-6.6A8.8 8.8 0 0 1 20.8 12" ' + STROKE + '/>',
    scatter: '<circle cx="6" cy="7" r="2" ' + FILL + '/><circle cx="16.4" cy="5.6" r="1.5" ' + FILL + '/>' +
             '<circle cx="12" cy="12.4" r="2.4" ' + FILL + '/><circle cx="5" cy="17.4" r="1.6" ' + FILL + '/>' +
             '<circle cx="18" cy="16.2" r="2" ' + FILL + '/><circle cx="9.4" cy="20" r="1.2" ' + FILL + '/>',

    /* ---------- shapes ---------- */
    square: '<rect x="4.5" y="4.5" width="15" height="15" rx="1.6" ' + FILL + '/>',
    rounded: '<rect x="4.2" y="4.2" width="15.6" height="15.6" rx="5" ' + FILL + '/>',
    circle: '<circle cx="12" cy="12" r="7.6" ' + FILL + '/>',
    triangle: '<path d="M12 4.4l8 15.2H4z" ' + FILL + '/>',
    diamond: '<path d="M12 3.6l8.4 8.4-8.4 8.4L3.6 12z" ' + FILL + '/>',
    pentagon: '<path d="M12 3.6l8.2 6-3.1 9.6H6.9L3.8 9.6z" ' + FILL + '/>',
    hexagon: '<path d="M12 3.2l7.6 4.4v8.8L12 20.8 4.4 16.4V7.6z" ' + FILL + '/>',
    star: '<path d="M12 3.4l2.6 5.9 6.4.6-4.8 4.3 1.4 6.3-5.6-3.3-5.6 3.3 1.4-6.3L3 9.9l6.4-.6z" ' + FILL + '/>',
    cross: '<path d="M9.6 3.6h4.8v6h6v4.8h-6v6H9.6v-6h-6V9.6h6z" ' + FILL + '/>',
    ring: '<circle cx="12" cy="12" r="6.6" fill="none" stroke="currentColor" stroke-width="3.2"/>',
    bar: '<rect x="3.4" y="9.4" width="17.2" height="5.2" rx="2.6" ' + FILL + '/>',
    mixed: '<circle cx="7" cy="7" r="3.2" ' + FILL + '/><rect x="14" y="4" width="6.4" height="6.4" rx="1.2" ' + FILL + '/>' +
           '<path d="M7 13.6l3.4 6.2H3.6z" ' + FILL + '/><path d="M17.2 13.4l1.3 2.9 3.1.3-2.4 2.1.7 3.1-2.7-1.7-2.7 1.7.7-3.1-2.4-2.1 3.1-.3z" ' + FILL + '/>',
    line: '<rect x="3.2" y="10.8" width="17.6" height="2.4" rx="1.2" ' + FILL + '/>',
    plus: '<path d="M10.7 3.4h2.6v6.1h6.1v2.6h-6.1v6.1h-2.6v-6.1H4.6V9.5h6.1z" ' + FILL + '/>',
    slash: '<path d="M14.4 2.7l2.9 2.9L9.6 21.3l-2.9-2.9z" ' + FILL + '/>',
    asterisk: '<path d="M11 3.2h2v6.3l5.5-3.2 1 1.7-5.5 3.2 5.5 3.2-1 1.7L13 12.9v6.3h-2v-6.3l-5.5 3.2-1-1.7 5.5-3.2-5.5-3.2 1-1.7L11 9.5z" ' + FILL + '/>',

    /* ---------- live / area / style ---------- */
    live: '<circle cx="12" cy="12" r="3.1" ' + FILL + '/>' +
          '<path d="M6.4 6.4a8 8 0 0 0 0 11.2M17.6 6.4a8 8 0 0 1 0 11.2" ' + STROKE + '/>',
    areaCanvas: '<rect x="3.5" y="4.5" width="17" height="15" rx="2" ' + STROKE + '/>' +
                '<path d="M3.5 9.5h17M9.2 9.5V19.5M14.8 9.5V19.5M3.5 14.5h17" ' + STROKE + ' stroke-width="1.1"/>',
    areaSelection: '<rect x="3.8" y="3.8" width="16.4" height="16.4" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2.6 2.2"/>' +
                   '<path d="M9 12h6M12 9v6" ' + STROKE + ' stroke-width="1.4"/>',
    areaCustom: '<rect x="3.8" y="3.8" width="16.4" height="16.4" rx="2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 2.4"/>' +
                '<path d="M4 7h16M4 17h16" ' + STROKE + ' stroke-width="1.1"/>',
    styleFill: '<rect x="4.6" y="4.6" width="14.8" height="14.8" rx="2" ' + FILL + '/>',
    styleOutline: '<rect x="4.8" y="4.8" width="14.4" height="14.4" rx="2" fill="none" stroke="currentColor" stroke-width="2.2"/>',
    styleBoth: '<rect x="4.8" y="4.8" width="14.4" height="14.4" rx="2" fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="2.2"/>',

    /* ---------- canvas presets ---------- */
    presetSquare: '<rect x="5" y="5" width="14" height="14" rx="1.6" ' + STROKE + '/>',
    presetWide: '<rect x="2.6" y="6.6" width="18.8" height="10.8" rx="1.6" ' + STROKE + '/>',
    presetTall: '<rect x="6.6" y="2.6" width="10.8" height="18.8" rx="1.6" ' + STROKE + '/>',
    presetA4: '<rect x="6.2" y="2.8" width="11.6" height="18.4" rx="1.2" ' + STROKE + '/>' +
              '<path d="M9 7.5h6M9 11h6M9 14.5h4" ' + STROKE + ' stroke-width="1.2"/>',
    presetCustom: '<rect x="4" y="4" width="16" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 2.4"/>' +
                  '<path d="M9 12h6M12 9v6" ' + STROKE + ' stroke-width="1.4"/>',

    /* ---------- backgrounds ---------- */
    bgWhite: '<rect x="4" y="4" width="16" height="16" rx="2.4" fill="#FFFFFF" stroke="rgba(0,0,0,0.35)" stroke-width="1"/>',
    bgClear: '<rect x="4" y="4" width="16" height="16" rx="2.4" fill="#1c1c24" stroke="rgba(255,255,255,0.22)" stroke-width="1"/>' +
             '<path d="M4 4h8v8H4zM12 12h8v8h-8z" fill="#2c2c38"/>',
    bgDark: '<rect x="4" y="4" width="16" height="16" rx="2.4" fill="#14141a" stroke="rgba(255,255,255,0.28)" stroke-width="1"/>' +
            '<circle cx="9" cy="9" r="1.2" fill="#e6a15c"/><circle cx="15" cy="15" r="1.2" fill="#f4d6b0"/>',
    bgCustom: '<rect x="4" y="4" width="16" height="16" rx="2.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 2.4"/>' +
              '<circle cx="9.2" cy="9.2" r="2" fill="#e6a15c"/><circle cx="14.8" cy="14.8" r="2" fill="#f4d6b0"/>',

    /* ---------- connectors ---------- */
    connNone: '<circle cx="7" cy="7" r="2.2" ' + FILL + '/><circle cx="17" cy="17" r="2.2" ' + FILL + '/>' +
              '<path d="M5 19L19 5" ' + STROKE + ' stroke-width="1.4"/>',
    chain: '<circle cx="6.2" cy="17.8" r="2.1" ' + FILL + '/><circle cx="17.8" cy="6.2" r="2.1" ' + FILL + '/>' +
           '<path d="M7.6 16.4l8.8-8.8" ' + STROKE + '/>',
    connRows: '<circle cx="4.6" cy="7" r="1.8" ' + FILL + '/><circle cx="12" cy="7" r="1.8" ' + FILL + '/>' +
              '<circle cx="19.4" cy="7" r="1.8" ' + FILL + '/><path d="M4.6 7h14.8" ' + STROKE + '/>' +
              '<circle cx="4.6" cy="17" r="1.8" ' + FILL + '/><circle cx="12" cy="17" r="1.8" ' + FILL + '/>' +
              '<circle cx="19.4" cy="17" r="1.8" ' + FILL + '/><path d="M4.6 17h14.8" ' + STROKE + '/>',
    connCols: '<circle cx="7" cy="4.6" r="1.8" ' + FILL + '/><circle cx="7" cy="12" r="1.8" ' + FILL + '/>' +
              '<circle cx="7" cy="19.4" r="1.8" ' + FILL + '/><path d="M7 4.6v14.8" ' + STROKE + '/>' +
              '<circle cx="17" cy="4.6" r="1.8" ' + FILL + '/><circle cx="17" cy="12" r="1.8" ' + FILL + '/>' +
              '<circle cx="17" cy="19.4" r="1.8" ' + FILL + '/><path d="M17 4.6v14.8" ' + STROKE + '/>',
    mesh: '<path d="M4 8.5h16M4 15.5h16M8.5 4v16M15.5 4v16" ' + STROKE + '/>' +
          '<circle cx="8.5" cy="8.5" r="1.9" ' + FILL + '/><circle cx="15.5" cy="8.5" r="1.9" ' + FILL + '/>' +
          '<circle cx="8.5" cy="15.5" r="1.9" ' + FILL + '/><circle cx="15.5" cy="15.5" r="1.9" ' + FILL + '/>',
    nearest: '<circle cx="6.5" cy="7" r="2" ' + FILL + '/><circle cx="16" cy="10" r="2" ' + FILL + '/>' +
             '<circle cx="9" cy="17.5" r="2" ' + FILL + '/>' +
             '<path d="M8.4 8.2l5.6 1.4M7.4 8.8l1 6.7M14.8 11.4l-4 4.4" ' + STROKE + ' stroke-width="1.4"/>',

    /* ---------- color modes ---------- */
    colSolid: '<circle cx="12" cy="12" r="7.4" ' + FILL + '/>',
    colGradient: '<path d="M12 4.6a7.4 7.4 0 0 1 0 14.8z" ' + FILL + '/>' +
                 '<circle cx="12" cy="12" r="7.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.55"/>',
    colRandom: '<circle cx="8.4" cy="8.4" r="3.1" ' + FILL + '/>' +
               '<circle cx="16" cy="9.4" r="2.3" ' + FILL + ' opacity="0.75"/>' +
               '<circle cx="10" cy="16" r="2.5" ' + FILL + ' opacity="0.6"/>' +
               '<circle cx="16.6" cy="16.2" r="1.8" ' + FILL + ' opacity="0.9"/>',
    autoColor: '<path d="M5 12a7 7 0 0 1 14 0" ' + STROKE + '/>' +
               '<circle cx="12" cy="12" r="2" ' + FILL + '/>' +
               '<path d="M12 14v6M9.5 17.5h5" ' + STROKE + '/>',
    customColor: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9" ' + STROKE + '/>' +
                 '<circle cx="15" cy="7" r="2.2" ' + STROKE + '/><circle cx="9" cy="17" r="2.2" ' + STROKE + '/>',

    /* ---------- motion (After Effects) ---------- */
    motion: '<path d="M5 17.5c3-7 6-7 9 0" ' + STROKE + '/>' +
            '<circle cx="12" cy="12" r="3.2" ' + FILL + '/>' +
            '<path d="M18.5 4.5l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z" ' + FILL + '/>',
    motionFade: '<circle cx="12" cy="12" r="6.4" ' + FILL + ' opacity="0.95"/>' +
                '<circle cx="12" cy="12" r="9.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.35"/>',
    motionScale: '<rect x="7" y="7" width="10" height="10" rx="1.6" ' + FILL + '/>' +
                 '<path d="M3.5 9.5v-6h6M20.5 14.5v6h-6" ' + STROKE + '/>',
    motionPop: '<path d="M12 4l1.6 4.6L18 10l-4.4 1.4L12 16l-1.6-4.6L6 10l4.4-1.4z" ' + FILL + '/>' +
               '<path d="M18.8 16.8l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7z" ' + FILL + '/>',
    motionSlide: '<rect x="8.5" y="8.5" width="9" height="9" rx="1.6" ' + FILL + ' opacity="0.45"/>' +
                 '<rect x="4" y="12.5" width="9" height="9" rx="1.6" ' + FILL + '/>' +
                 '<path d="M17.5 6.5h3M18.8 5.2l1.4 1.3-1.4 1.3M17.5 17.5h3M18.8 16.2l1.4 1.3-1.4 1.3" ' + STROKE + ' stroke-width="1.3"/>',
    motionRotate: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" ' + STROKE + '/>' +
                  '<path d="M19.7 3.8v3.9h-3.9" ' + STROKE + '/>' +
                  '<circle cx="12" cy="12" r="2.4" ' + FILL + '/>',
    motionBounce: '<circle cx="9" cy="7.5" r="3.2" ' + FILL + '/>' +
                  '<path d="M3 20h18" ' + STROKE + '/>' +
                  '<path d="M6.5 16.5l2.5-2 2.5 2M12.5 16.5l2.5-2 2.5 2" ' + STROKE + ' stroke-width="1.3"/>',
    easeLinear: '<path d="M4 19L20 5" ' + STROKE + '/>',
    easeOut: '<path d="M4 19C10 19 12 7 20 5" ' + STROKE + '/>',
    easeIn: '<path d="M4 19C12 17 14 10 20 5" ' + STROKE + '/>',
    easeSmooth: '<path d="M4 19C9 19 10 5 15 5h5" ' + STROKE + '/>',
    easeBack: '<path d="M4 19C8 19 10 8 15 7c2.4-.5 3.6 1 5-1" ' + STROKE + '/>',
    loopPulse: '<circle cx="12" cy="12" r="3.4" ' + FILL + '/>' +
               '<circle cx="12" cy="12" r="6.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.6"/>',
    loopFloat: '<circle cx="12" cy="14.5" r="3.4" ' + FILL + '/>' +
               '<path d="M12 3.5v4M9.8 5.3L12 3.1l2.2 2.2" ' + STROKE + '/>',
    loopWave: '<path d="M3 14c2.5-6 5.5-6 8 0s5.5 6 8 0" ' + STROKE + '/>' +
              '<circle cx="12" cy="14" r="2" ' + FILL + '/>',
    loopBreathe: '<circle cx="12" cy="12" r="7.2" ' + FILL + ' opacity="0.45"/>' +
                 '<circle cx="12" cy="12" r="4" ' + FILL + '/>',
    preset4k: '<rect x="2.6" y="6.6" width="18.8" height="10.8" rx="1.6" ' + STROKE + '/>' +
              '<rect x="7" y="9.6" width="10" height="4.8" rx="1" ' + STROKE + ' stroke-width="1.2"/>',

    /* ---------- misc ---------- */
    layers: '<path d="M12 3.4l8.4 4.6-8.4 4.6L3.6 8z" ' + STROKE + '/>' +
            '<path d="M4.6 12.4L12 16.5l7.4-4.1M4.6 16.4L12 20.5l7.4-4.1" ' + STROKE + '/>',
    seed: '<path d="M12 3.8c3.6 0 6.4 3 6.4 6.8 0 4.4-3.4 7.4-6.4 9.6-3-2.2-6.4-5.2-6.4-9.6 0-3.8 2.8-6.8 6.4-6.8z" ' + STROKE + '/>' +
          '<path d="M12 8.4v4.4M9.9 10.5h4.2" ' + STROKE + '/>'
  };

  function svg(name, size, extraClass) {
    var inner = defs[name] || defs.circle;
    var s = size || 16;
    return '<svg class="ico-svg ' + (extraClass || '') + '" width="' + s + '" height="' + s +
      '" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + inner + '</svg>';
  }

  GF.Icons = {
    has: function (name) { return !!defs[name]; },
    svg: svg
  };
})();
