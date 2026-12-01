/* GridForge — SVG live preview */
(function () {
  var GF = (window.GF = window.GF || {});

  function n(v) {
    return Math.round(v * 100) / 100;
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  function shapeMarkup(s) {
    var fill = GF.Color.css(s.color);
    var op = Math.max(0, Math.min(100, s.opacity)) / 100;
    var style = s.style || 'fill';
    var strokeW = s.strokeWidth || 1;
    var common = '';

    if (style === 'outline') {
      common = 'fill="none" stroke="' + fill + '" stroke-width="' + n(strokeW) + '" stroke-opacity="' + op + '"';
    } else if (style === 'both') {
      common = 'fill="' + fill + '" fill-opacity="' + op + '" stroke="' + fill + '" stroke-width="' + n(strokeW) + '" stroke-opacity="' + op + '"';
    } else {
      common = 'fill="' + fill + '" fill-opacity="' + op + '"';
    }

    if (s.kind === 'ellipse' || s.kind === 'ring') {
      var r = s.size / 2;
      if (s.kind === 'ring') {
        return '<circle cx="' + n(s.cx) + '" cy="' + n(s.cy) + '" r="' + n(Math.max(0.5, r - strokeW / 2)) +
          '" fill="none" stroke="' + fill + '" stroke-width="' + n(strokeW) + '" stroke-opacity="' + op + '"/>';
      }
      return '<circle cx="' + n(s.cx) + '" cy="' + n(s.cy) + '" r="' + n(r) + '" ' + common + '/>';
    }

    if (s.kind === 'rect') {
      var w = s.w, h = s.h;
      var rx = s.radius > 0 ? Math.min(s.radius, Math.min(w, h) / 2) : 0;
      var rot = s.rotation ? ' transform="rotate(' + n(s.rotation * 180 / Math.PI) + ' ' + n(s.cx) + ' ' + n(s.cy) + ')"' : '';
      return '<rect x="' + n(s.cx - w / 2) + '" y="' + n(s.cy - h / 2) + '" width="' + n(w) + '" height="' + n(h) +
        '" rx="' + n(rx) + '" ' + common + rot + '/>';
    }

    /* polygon / custom */
    var pts = s.points.map(function (p) { return n(p.x) + ',' + n(p.y); }).join(' ');
    return '<polygon points="' + pts + '" ' + common + ' stroke-linejoin="round"/>';
  }

  function render(container, plan) {
    if (!plan || !plan.shapes || !plan.shapes.length) {
      container.innerHTML = '<div class="preview-empty">No shapes yet</div>';
      return;
    }
    var cw = container.clientWidth || 300;
    var ch = container.clientHeight || 200;
    var fit = Math.min(cw / plan.W, ch / plan.H);
    var dw = Math.max(1, Math.round(plan.W * fit));
    var dh = Math.max(1, Math.round(plan.H * fit));

    var parts = [];
    parts.push('<svg class="gf-svg" width="' + dw + '" height="' + dh + '" viewBox="0 0 ' + plan.W + ' ' + plan.H + '" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">');

    if (plan.bg === 'transparent') {
      /* Explicit checkerboard cells: UXP's SVG renderer has no reliable <pattern>. */
      var cell = Math.max(8, Math.round(Math.min(plan.W, plan.H) / 16));
      var cols = Math.ceil(plan.W / cell);
      var rows = Math.ceil(plan.H / cell);
      var x, y;
      parts.push('<g>');
      for (y = 0; y < rows; y++) {
        for (x = 0; x < cols; x++) {
          var shade = (x + y) % 2 === 0 ? '#1c1c24' : '#141419';
          parts.push('<rect x="' + (x * cell) + '" y="' + (y * cell) + '" width="' + Math.min(cell, plan.W - x * cell) +
            '" height="' + Math.min(cell, plan.H - y * cell) + '" fill="' + shade + '"/>');
        }
      }
      parts.push('</g>');
    } else {
      parts.push('<rect x="0" y="0" width="' + plan.W + '" height="' + plan.H + '" fill="' + esc(plan.bgColor) + '"/>');
    }

    var edge = Math.max(1, plan.W / 360);
    var i;

    /* Target region (selection / custom rectangle) */
    if (plan.region) {
      var rg = plan.region;
      var full = Math.abs(rg.x) < 0.5 && Math.abs(rg.y) < 0.5 &&
        Math.abs(rg.w - plan.W) < 0.5 && Math.abs(rg.h - plan.H) < 0.5;
      if (!full) {
        parts.push('<rect x="' + n(rg.x) + '" y="' + n(rg.y) + '" width="' + n(rg.w) + '" height="' + n(rg.h) +
          '" fill="none" stroke="#22d3ee" stroke-opacity="0.55" stroke-width="' + n(Math.max(1, edge * 1.4)) +
          '" stroke-dasharray="' + n(Math.max(4, plan.W / 90)) + ' ' + n(Math.max(3, plan.W / 140)) + '"/>');
      }
    }

    for (i = 0; i < plan.connectors.length; i++) {
      var c = plan.connectors[i];
      parts.push('<line x1="' + n(c.x1) + '" y1="' + n(c.y1) + '" x2="' + n(c.x2) + '" y2="' + n(c.y2) +
        '" stroke="' + GF.Color.css(c.color) + '" stroke-width="' + n(c.width) +
        '" stroke-opacity="' + (Math.max(0, Math.min(100, plan.connectorsOpacity || 100)) / 100) + '" stroke-linecap="butt"/>');
    }

    for (i = 0; i < plan.shapes.length; i++) {
      parts.push(shapeMarkup(plan.shapes[i]));
    }

    /* Canvas edge drawn last so items cannot cover the page boundary. */
    parts.push('<rect x="' + n(edge / 2) + '" y="' + n(edge / 2) + '" width="' + n(plan.W - edge) +
      '" height="' + n(plan.H - edge) + '" fill="none" stroke="#ffffff" stroke-opacity="0.16" stroke-width="' + n(edge) + '"/>');

    parts.push('</svg>');
    container.innerHTML = parts.join('');
  }

  GF.Preview = { render: render };
})();
