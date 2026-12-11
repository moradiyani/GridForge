/* GridForge — procedural shape geometry */
(function () {
  var GF = (window.GF = window.GF || {});
  var TAU = Math.PI * 2;

  var DEFS = {
    square:   { label: 'Square',   kind: 'rect',    icon: 'square' },
    rounded:  { label: 'Rounded',  kind: 'rect',    icon: 'rounded', rounded: true },
    circle:   { label: 'Circle',   kind: 'ellipse', icon: 'circle' },
    triangle: { label: 'Triangle', kind: 'polygon', icon: 'triangle', sides: 3 },
    diamond:  { label: 'Diamond',  kind: 'polygon', icon: 'diamond',  sides: 4 },
    pentagon: { label: 'Pentagon', kind: 'polygon', icon: 'pentagon', sides: 5 },
    hexagon:  { label: 'Hexagon',  kind: 'polygon', icon: 'hexagon',  sides: 6 },
    star:     { label: 'Star',     kind: 'custom',  icon: 'star',     star: true },
    cross:    { label: 'Cross',    kind: 'custom',  icon: 'cross',    cross: true },
    ring:     { label: 'Ring',     kind: 'ring',    icon: 'ring' },
    bar:      { label: 'Bar',      kind: 'rect',    icon: 'bar',      bar: true },
    line:     { label: 'Line',     kind: 'rect',    icon: 'line',     line: true },
    plus:     { label: 'Plus',     kind: 'custom',  icon: 'plus',     plus: true },
    slash:    { label: 'Slash',    kind: 'custom',  icon: 'slash',    slash: true },
    asterisk: { label: 'Asterisk', kind: 'custom',  icon: 'asterisk', asterisk: true },
    mixed:    { label: 'Mixed',    kind: 'mixed',   icon: 'mixed' }
  };

  var MIX_POOL = ['circle', 'square', 'triangle', 'star', 'hexagon', 'rounded', 'plus', 'line'];

  var ORDER = ['square', 'rounded', 'circle', 'triangle', 'diamond', 'pentagon', 'hexagon', 'star', 'cross', 'ring', 'bar', 'line', 'plus', 'slash', 'asterisk', 'mixed'];

  function def(type) {
    return DEFS[type] || DEFS.circle;
  }

  function regular(n, r, startDeg) {
    var pts = [];
    var start = (startDeg === undefined ? -90 : startDeg) * Math.PI / 180;
    for (var i = 0; i < n; i++) {
      var a = start + (i / n) * TAU;
      pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }
    return pts;
  }

  function starPoints(r, spikes, inner) {
    var pts = [];
    var n = spikes * 2;
    for (var i = 0; i < n; i++) {
      var rr = (i % 2 === 0) ? r : r * inner;
      var a = -Math.PI / 2 + (i / n) * TAU;
      pts.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr });
    }
    return pts;
  }

  function crossPoints(r, arm) {
    var h = r, a = r * (arm === undefined ? 0.34 : arm);
    return [
      { x: -a, y: -h }, { x: a, y: -h }, { x: a, y: -a }, { x: h, y: -a },
      { x: h, y: a }, { x: a, y: a }, { x: a, y: h }, { x: -a, y: h },
      { x: -a, y: a }, { x: -h, y: a }, { x: -h, y: -a }, { x: -a, y: -a }
    ];
  }

  function slashPoints(r) {
    var a = r * 0.92, t = r * 0.11;
    var len = Math.sqrt(2) * a;
    var nx = (a / len) * t, ny = (a / len) * t;
    return [
      { x: -a + nx, y: a + ny }, { x: a + nx, y: -a + ny },
      { x: a - nx, y: -a - ny }, { x: -a - nx, y: a - ny }
    ];
  }

  function circlePoints(r, seg) {
    var n = seg || 64, pts = [];
    for (var i = 0; i < n; i++) {
      var a = (i / n) * TAU;
      pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }
    return pts;
  }

  /* Local outline for a concrete shape type (centered on 0,0). */
  function localOutline(type, radius, cfg) {
    var d = def(type);
    cfg = cfg || {};
    switch (type) {
      case 'square':
      case 'rounded':
        return [{ x: -radius, y: -radius }, { x: radius, y: -radius }, { x: radius, y: radius }, { x: -radius, y: radius }];
      case 'bar':
        return [{ x: -radius, y: -radius * 0.3 }, { x: radius, y: -radius * 0.3 },
                { x: radius, y: radius * 0.3 }, { x: -radius, y: radius * 0.3 }];
      case 'line':
        return [{ x: -radius, y: -radius * 0.11 }, { x: radius, y: -radius * 0.11 },
                { x: radius, y: radius * 0.11 }, { x: -radius, y: radius * 0.11 }];
      case 'triangle': return regular(3, radius, -90);
      case 'diamond':  return regular(4, radius, -90);
      case 'pentagon': return regular(5, radius, -90);
      case 'hexagon':  return regular(6, radius, -90);
      case 'star':     return starPoints(radius, cfg.spikes || 5, 0.44);
      case 'cross':    return crossPoints(radius, 0.34);
      case 'plus':     return crossPoints(radius, 0.17);
      case 'slash':    return slashPoints(radius);
      case 'asterisk': return starPoints(radius, 6, 0.19);
      case 'ring':
      case 'circle':
      default:         return circlePoints(radius, 64);
    }
  }

  function resolveType(cfg, rng) {
    var t = cfg.type;
    if (t === 'mixed') {
      return MIX_POOL[Math.floor(rng() * MIX_POOL.length) % MIX_POOL.length];
    }
    return DEFS[t] ? t : 'circle';
  }

  /* Build geometry in document coordinates (rotation baked in for previews/raster). */
  function build(cfg, cx, cy, size, rotationRad, rng, typeOverride) {
    var type = typeOverride || resolveType(cfg, rng);
    var d = def(type);
    var r = Math.max(0.5, size / 2);
    var h = size;
    var w = size;

    if (type === 'bar') h = Math.max(0.5, size * 0.3);
    if (type === 'line') h = Math.max(0.5, size * 0.22);

    var radius = 0;
    if (type === 'rounded') radius = Math.max(0, Math.min(0.5, cfg.radius)) * Math.min(w, h) * 0.5 * 2;
    if (type === 'bar' || type === 'line') radius = h / 2;

    var cos = Math.cos(rotationRad), sin = Math.sin(rotationRad);
    var local = localOutline(type, Math.max(w, h) / 2, cfg);

    /* normalize the outline so its larger dimension equals `size` */
    var lminX = Infinity, lmaxX = -Infinity, lminY = Infinity, lmaxY = -Infinity;
    for (var k = 0; k < local.length; k++) {
      if (local[k].x < lminX) lminX = local[k].x;
      if (local[k].x > lmaxX) lmaxX = local[k].x;
      if (local[k].y < lminY) lminY = local[k].y;
      if (local[k].y > lmaxY) lmaxY = local[k].y;
    }
    var lw = Math.max(1e-6, lmaxX - lminX);
    var lh = Math.max(1e-6, lmaxY - lminY);
    var kScale = size / Math.max(lw, lh);

    var pts = [];
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (var i = 0; i < local.length; i++) {
      var lx = local[i].x * kScale, ly = local[i].y * kScale;
      pts.push({ x: cx + lx * cos - ly * sin, y: cy + lx * sin + ly * cos });
      if (lx < minX) minX = lx;
      if (lx > maxX) maxX = lx;
      if (ly < minY) minY = ly;
      if (ly > maxY) maxY = ly;
    }

    return {
      type: type,
      label: d.label,
      kind: d.kind,
      cx: cx,
      cy: cy,
      size: size,
      w: w,
      h: h,
      radius: radius,
      rotation: rotationRad,
      strokeWidth: Math.max(0.25, Math.min(cfg.stroke || 2, size / 2)),
      bbox: { minX: minX, maxX: maxX, minY: minY, maxY: maxY },
      points: pts
    };
  }

  function isVectorKind(kind) {
    return kind === 'rect' || kind === 'ellipse' || kind === 'polygon' || kind === 'ring';
  }

  GF.Shapes = {
    DEFS: DEFS,
    ORDER: ORDER,
    MIX_POOL: MIX_POOL,
    def: def,
    build: build,
    localOutline: localOutline,
    isVectorKind: isVectorKind
  };
})();
