/* GridForge AE — turns settings into a concrete After Effects layer plan */
(function () {
  var GF = (window.GF = window.GF || {});
  var MAX_POINTS = 600;
  var MAX_CONNECTORS = 800;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function computeSize(cfg, t, rng, W, H) {
    var ramp = clamp(cfg.sizeRamp || 0, 0, 100) / 100;
    var variance = clamp(cfg.sizeVar || 0, 0, 100) / 100;
    var s = cfg.size * (1 + ramp * (t * 2 - 1) * 0.62);
    if (variance > 0) s *= 1 + (rng() * 2 - 1) * variance * 0.5;
    return clamp(s, 1, Math.max(W, H) * 1.5);
  }

  function computeColor(cfg, t, rng) {
    var c1 = GF.Color.hexToRgb(cfg.c1);
    var c2 = GF.Color.hexToRgb(cfg.c2);
    if (cfg.mode === 'gradient') return GF.Color.mix(c1, c2, t);
    if (cfg.mode === 'random') {
      var pal = GF.Color.palette(c1, c2);
      return pal[Math.floor(rng() * pal.length) % pal.length];
    }
    return c1;
  }

  /* Per-item start time (seconds) from the stagger order. */
  function computeDelays(motion, pts, reg, rng) {
    var m = motion || {};
    var base = Math.max(0, Number(m.delay) || 0);
    var spread = Math.max(0, Number(m.stagger) || 0);
    var by = m.staggerBy || 'index';
    var keys = [];
    var i, v, max = 0;
    var cx = reg.x + reg.w / 2, cy = reg.y + reg.h / 2;
    var maxD = 1e-6;

    for (i = 0; i < pts.length; i++) {
      var p = pts[i];
      if (by === 'row') v = p.row || 0;
      else if (by === 'col') v = p.col || 0;
      else if (by === 'distance') {
        v = Math.sqrt((p.x - cx) * (p.x - cx) + (p.y - cy) * (p.y - cy));
        if (v > maxD) maxD = v;
      } else if (by === 'random') v = rng();
      else v = i;
      keys.push(v);
      if (by !== 'distance' && by !== 'random' && v > max) max = v;
    }
    if (maxD < 1e-6) maxD = 1;

    var out = [];
    for (i = 0; i < keys.length; i++) {
      var nrm;
      if (by === 'distance') nrm = keys[i] / maxD;
      else if (by === 'random') nrm = keys[i];
      else nrm = max > 0 ? keys[i] / max : 0;
      out.push(base + nrm * spread);
    }
    return out;
  }

  function buildConnectors(cfg, pts, shapes) {
    if (!cfg || cfg.mode === 'none' || pts.length < 2) return [];
    var pairs = [];
    var seen = {};
    function add(a, b) {
      if (a === b) return;
      var key = a < b ? a + ':' + b : b + ':' + a;
      if (seen[key]) return;
      seen[key] = 1;
      pairs.push([a, b]);
    }

    var i, j;
    if (cfg.mode === 'chain') {
      var rowMap = {}, rowKeys = [];
      for (i = 0; i < pts.length; i++) {
        var rk0 = pts[i].row;
        if (!rowMap[rk0]) { rowMap[rk0] = []; rowKeys.push(rk0); }
        rowMap[rk0].push(i);
      }
      if (rowKeys.length > 1) {
        rowKeys.sort(function (a, b) { return a - b; });
        var seq = [];
        for (var s = 0; s < rowKeys.length; s++) {
          var list = rowMap[rowKeys[s]].slice().sort(function (a, b) { return pts[a].x - b.x; });
          if (s % 2 === 1) list.reverse();
          seq = seq.concat(list);
        }
        for (i = 0; i < seq.length - 1; i++) add(seq[i], seq[i + 1]);
      } else {
        for (i = 0; i < pts.length - 1; i++) add(i, i + 1);
      }
    } else if (cfg.mode === 'rows' || cfg.mode === 'mesh') {
      var byRow = {};
      for (i = 0; i < pts.length; i++) {
        var rk = String(pts[i].row);
        (byRow[rk] = byRow[rk] || []).push(i);
      }
      for (var rk2 in byRow) {
        var list = byRow[rk2].sort(function (a, b) { return pts[a].x - b.x; });
        for (j = 0; j < list.length - 1; j++) add(list[j], list[j + 1]);
      }
    }
    if (cfg.mode === 'cols' || cfg.mode === 'mesh') {
      var byCol = {};
      for (i = 0; i < pts.length; i++) {
        var ck = String(pts[i].col);
        (byCol[ck] = byCol[ck] || []).push(i);
      }
      for (var ck2 in byCol) {
        var list2 = byCol[ck2].sort(function (a, b) { return pts[a].y - b.y; });
        for (j = 0; j < list2.length - 1; j++) add(list2[j], list2[j + 1]);
      }
    }
    if (cfg.mode === 'nearest') {
      for (i = 0; i < pts.length; i++) {
        var best = -1, bestD = Infinity;
        for (j = 0; j < pts.length; j++) {
          if (i === j) continue;
          var dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y;
          var d = dx * dx + dy * dy;
          if (d < bestD) { bestD = d; best = j; }
        }
        if (best >= 0) add(i, best);
      }
    }

    var out = [];
    for (i = 0; i < pairs.length && out.length < MAX_CONNECTORS; i++) {
      var a = pairs[i][0], b = pairs[i][1];
      var col = cfg.colorMode === 'custom'
        ? GF.Color.hexToRgb(cfg.color)
        : GF.Color.mix(shapes[a].color, shapes[b].color, 0.5);
      out.push({
        x1: pts[a].x, y1: pts[a].y,
        x2: pts[b].x, y2: pts[b].y,
        color: col,
        width: Math.max(0.25, cfg.width || 1)
      });
    }
    return out;
  }

  function buildPlan(state, W, H, region) {
    var reg = region || { x: 0, y: 0, w: W, h: H };
    reg = {
      x: Number(reg.x) || 0,
      y: Number(reg.y) || 0,
      w: Math.max(1, Number(reg.w) || W),
      h: Math.max(1, Number(reg.h) || H)
    };
    var rng = GF.Rng.make(state.seed);
    var layoutCfg = {
      pattern: state.layout.pattern,
      rows: state.layout.rows,
      cols: state.layout.cols,
      count: state.layout.count,
      gapX: state.layout.gapX,
      gapY: state.layout.gapY,
      margin: state.layout.margin,
      fit: state.layout.fit,
      stagger: (state.layout.stagger || 0) / 100,
      jitter: (state.layout.jitter || 0) / 100,
      size: state.shape.size
    };

    var pts = GF.Layout.buildPoints(layoutCfg, reg.w, reg.h, rng);
    for (var pi = 0; pi < pts.length; pi++) {
      pts[pi].x += reg.x;
      pts[pi].y += reg.y;
    }
    var truncated = false;
    if (pts.length > MAX_POINTS) {
      pts = pts.slice(0, MAX_POINTS);
      truncated = true;
    }

    var delays = computeDelays(state.motion, pts, reg, rng);

    var rotationRad = (state.layout.rotation || 0) * Math.PI / 180;
    var rotationDeg = ((state.layout.rotation || 0) % 360 + 360) % 360;
    var cosI = Math.cos(-rotationRad), sinI = Math.sin(-rotationRad);
    var shapeCfg = {
      type: state.shape.type,
      size: state.shape.size,
      radius: (state.shape.radius || 0) / 100,
      stroke: state.shape.stroke
    };
    var shapes = [];
    var maxItemSize = Math.min(reg.w, reg.h);
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      var size = computeSize(state.shape, p.t, rng, reg.w, reg.h);
      if (size > maxItemSize) size = maxItemSize;
      var half = size / 2;
      p.x = clamp(p.x, reg.x + half, reg.x + reg.w - half);
      p.y = clamp(p.y, reg.y + half, reg.y + reg.h - half);
      var geo = GF.Shapes.build(shapeCfg, p.x, p.y, size, rotationRad, rng);
      var color = computeColor(state.color, p.t, rng);

      /* Local (unrotated) outline for After Effects shape paths: undo the
         baked layout rotation around the shape centre. */
      var local = [];
      for (var q = 0; q < geo.points.length; q++) {
        var dx = geo.points[q].x - geo.cx;
        var dy = geo.points[q].y - geo.cy;
        local.push({
          x: Math.round((dx * cosI - dy * sinI) * 100) / 100,
          y: Math.round((dx * sinI + dy * cosI) * 100) / 100
        });
      }

      shapes.push({
        index: i,
        name: pad2(i + 1) + ' ' + geo.label,
        type: geo.type,
        kind: geo.kind,
        cx: geo.cx,
        cy: geo.cy,
        size: geo.size,
        w: geo.w,
        h: geo.h,
        radius: geo.radius,
        rotationDeg: rotationDeg,
        strokeWidth: geo.strokeWidth,
        points: geo.points,
        localPoints: local,
        color: color,
        opacity: clamp(state.color.opacity, 0, 100),
        style: state.shape.style,
        t: p.t,
        row: p.row,
        col: p.col,
        delay: delays[i]
      });
    }

    var connectors = buildConnectors(state.connect, pts, shapes);
    /* Connectors draw on in sequence across the entrance span. */
    var m = state.motion || {};
    var cBase = Math.max(0, Number(m.delay) || 0);
    var cSpread = Math.max(0.2, Number(m.stagger) || 0);
    for (var ci = 0; ci < connectors.length; ci++) {
      connectors[ci].delay = connectors.length > 1
        ? cBase + (ci / (connectors.length - 1)) * cSpread
        : cBase;
    }

    /* A background solid only makes sense in a composition we create. */
    var outBg = state.output.target === 'new' ? state.output.bg : 'transparent';
    var maxDelay = 0;
    for (var di = 0; di < delays.length; di++) if (delays[di] > maxDelay) maxDelay = delays[di];

    return {
      W: W,
      H: H,
      region: reg,
      points: pts,
      shapes: shapes,
      connectors: connectors,
      truncated: truncated,
      bg: outBg,
      connectorsOpacity: clamp(state.connect.opacity, 0, 100),
      bgColor: outBg === 'custom' ? state.output.bgColor : (outBg === 'dark' ? '#0B0B0B' : '#FFFFFF'),
      motion: {
        entrance: m.entrance || 'none',
        duration: Math.max(0.05, Number(m.duration) || 0.6),
        delay: cBase,
        easing: m.easing || 'smooth',
        loop: m.loop || 'none',
        loopSpeed: Math.max(0.05, Number(m.loopSpeed) || 0.8),
        loopAmount: Math.max(0, Number(m.loopAmount) || 0)
      },
      drawOn: !!(state.connect && state.connect.drawOn),
      animEnd: maxDelay + Math.max(0.05, Number(m.duration) || 0.6)
    };
  }

  GF.Plan = {
    build: buildPlan,
    computeDelays: computeDelays,
    MAX_POINTS: MAX_POINTS
  };
})();
