/* GridForge AE — SVG live preview with entrance choreography */
(function () {
  var GF = (window.GF = window.GF || {});

  function n(v) {
    return Math.round(v * 100) / 100;
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  var ENTRANCE_CLASS = {
    fade: 'gf-anim-fade',
    scale: 'gf-anim-scale',
    pop: 'gf-anim-pop',
    slide: 'gf-anim-slide',
    rotate: 'gf-anim-rotate',
    bounce: 'gf-anim-bounce'
  };

  function animAttrs(s, plan) {
    var m = plan.motion || {};
    if (!ENTRANCE_CLASS[m.entrance]) return '';
    var dur = Math.max(0.05, m.duration || 0.6);
    var delay = Math.max(0, s.delay || 0);
    return ' class="' + ENTRANCE_CLASS[m.entrance] + '" style="animation-duration:' + n(dur) +
      's;animation-delay:' + n(delay) + 's"';
  }

  function shapeMarkup(s, plan) {
    var fill = GF.Color.css(s.color);
    var op = Math.max(0, Math.min(100, s.opacity)) / 100;
    var style = s.style || 'fill';
    var strokeW = s.strokeWidth || 1;
    var common = '';
    var anim = animAttrs(s, plan);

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
          '" fill="none" stroke="' + fill + '" stroke-width="' + n(strokeW) + '" stroke-opacity="' + op + '"' + anim + '/>';
      }
      return '<circle cx="' + n(s.cx) + '" cy="' + n(s.cy) + '" r="' + n(r) + '" ' + common + anim + '/>';
    }

    if (s.kind === 'rect') {
      var w = s.w, h = s.h;
      var rx = s.radius > 0 ? Math.min(s.radius, Math.min(w, h) / 2) : 0;
      var rot = s.rotation ? ' transform="rotate(' + n(s.rotation * 180 / Math.PI) + ' ' + n(s.cx) + ' ' + n(s.cy) + ')"' : '';
      return '<rect x="' + n(s.cx - w / 2) + '" y="' + n(s.cy - h / 2) + '" width="' + n(w) + '" height="' + n(h) +
        '" rx="' + n(rx) + '" ' + common + rot + anim + '/>';
    }

    /* polygon / custom */
    var pts = s.points.map(function (p) { return n(p.x) + ',' + n(p.y); }).join(' ');
    return '<polygon points="' + pts + '" ' + common + ' stroke-linejoin="round"' + anim + '/>';
  }

  function render(container, plan, doAnimate) {
    if (!plan || !plan.shapes || !plan.shapes.length) {
      container.innerHTML = '<div class="preview-empty">No shapes yet</div>';
      return;
    }
    var cw = container.clientWidth || 300;
    var ch = container.clientHeight || 200;
    var fit = Math.min(cw / plan.W, ch / plan.H);
    var dw = Math.max(1, Math.round(plan.W * fit));
    var dh = Math.max(1, Math.round(plan.H * fit));

    /* The entrance choreography plays once, and again when the motion settings
       change. Re-animating on every slider tick would make the panel feel
       unstable and would leave the preview mid-flight. Dense compositions stay
       static for performance; Photoshop/AE output is unaffected. */
    var animate = doAnimate !== false && plan.shapes.length <= 400 &&
      plan.motion && plan.motion.entrance !== 'none';
    var effectivePlan = animate ? plan : { motion: { entrance: 'none' }, shapes: plan.shapes, connectors: plan.connectors, connectorsOpacity: plan.connectorsOpacity };

    var parts = [];
    parts.push('<svg class="gf-svg" width="' + dw + '" height="' + dh + '" viewBox="0 0 ' + plan.W + ' ' + plan.H + '" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">');

    if (plan.bg === 'transparent') {
      /* Transparent comps read as a dark work surface with a faint diagonal
         hatch rather than a checkerboard. */
      parts.push('<rect x="0" y="0" width="' + plan.W + '" height="' + plan.H + '" fill="#0b0b0d"/>');
      var gap = Math.max(10, Math.round(Math.min(plan.W, plan.H) / 70));
      var span = plan.W + plan.H;
      for (var hx = -plan.H; hx < span; hx += gap) {
        parts.push('<line x1="' + hx + '" y1="0" x2="' + (hx + plan.H) + '" y2="' + plan.H +
          '" stroke="#ffffff" stroke-opacity="0.035" stroke-width="1"/>');
      }
    } else {
      parts.push('<rect x="0" y="0" width="' + plan.W + '" height="' + plan.H + '" fill="' + esc(plan.bgColor) + '"/>');
    }

    var edge = Math.max(1, plan.W / 360);
    var i;

    if (plan.region) {
      var rg = plan.region;
      var full = Math.abs(rg.x) < 0.5 && Math.abs(rg.y) < 0.5 &&
        Math.abs(rg.w - plan.W) < 0.5 && Math.abs(rg.h - plan.H) < 0.5;
      if (!full) {
        parts.push('<rect x="' + n(rg.x) + '" y="' + n(rg.y) + '" width="' + n(rg.w) + '" height="' + n(rg.h) +
          '" fill="none" stroke="#e6a15c" stroke-opacity="0.65" stroke-width="' + n(Math.max(1, edge * 1.4)) +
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
      parts.push(shapeMarkup(plan.shapes[i], effectivePlan));
    }

    parts.push('<rect x="' + n(edge / 2) + '" y="' + n(edge / 2) + '" width="' + n(plan.W - edge) +
      '" height="' + n(plan.H - edge) + '" fill="none" stroke="#ffffff" stroke-opacity="0.16" stroke-width="' + n(edge) + '"/>');

    parts.push('</svg>');
    container.innerHTML = parts.join('');
  }

  GF.Preview = { render: render };
})();
