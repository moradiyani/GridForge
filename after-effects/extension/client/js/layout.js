/* GridForge — point layouts (grid, rows, columns, radial, spiral, scatter...) */
(function () {
  var GF = (window.GF = window.GF || {});
  var TAU = Math.PI * 2;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function buildPoints(cfg, W, H, rng) {
    var margin = clamp(cfg.margin, 0, Math.max(0, Math.min(W, H) / 2 - 1));
    var innerW = Math.max(1, W - margin * 2);
    var innerH = Math.max(1, H - margin * 2);
    var size = Math.max(1, cfg.size);
    var pattern = cfg.pattern || 'grid';
    var rows = Math.max(1, Math.round(cfg.rows || 1));
    var cols = Math.max(1, Math.round(cfg.cols || 1));
    var count = Math.max(1, Math.round(cfg.count || 1));
    var fit = !!cfg.fit;
    var gapX = Math.max(0, cfg.gapX || 0);
    var gapY = Math.max(0, cfg.gapY || 0);
    var stagger = clamp(cfg.stagger === undefined ? 0 : cfg.stagger, 0, 1);
    var pts = [];

    function step(n, inner, gap) {
      if (n <= 1) return 0;
      if (fit) return Math.max(size * 0.2, (inner - size) / (n - 1));
      return size + gap;
    }

    function push(x, y, meta) {
      pts.push({
        x: x,
        y: y,
        index: pts.length,
        row: meta && meta.row !== undefined ? meta.row : 0,
        col: meta && meta.col !== undefined ? meta.col : 0,
        ring: meta && meta.ring !== undefined ? meta.ring : 0
      });
    }

    if (pattern === 'grid' || pattern === 'stagger' || pattern === 'hex') {
      var staggerAmt = pattern === 'stagger' ? stagger : (pattern === 'hex' ? 0.5 : 0);
      var stepX = step(cols, innerW, gapX);
      /* keep the staggered rows inside the margins too */
      var shift = stepX * staggerAmt;
      if (fit && cols > 1) {
        stepX = Math.max(size * 0.2, (innerW - size - shift) / (cols - 1));
        shift = stepX * staggerAmt;
      }
      var stepY = pattern === 'hex'
        ? (fit ? stepX * 0.866 : size * 0.866 + gapY)
        : step(rows, innerH, gapY);
      var totalW = (cols - 1) * stepX + shift;
      var totalH = (rows - 1) * stepY;
      var x0 = W / 2 - totalW / 2;
      var y0 = H / 2 - totalH / 2;
      for (var r = 0; r < rows; r++) {
        var rowShift = (r % 2 === 1) ? shift : 0;
        for (var c = 0; c < cols; c++) {
          push(x0 + c * stepX + rowShift, y0 + r * stepY, { row: r, col: c });
        }
      }
    } else if (pattern === 'row') {
      var sX = step(count, innerW, gapX);
      var startX = W / 2 - (count - 1) * sX / 2;
      for (var i = 0; i < count; i++) push(startX + i * sX, H / 2, { row: 0, col: i });
    } else if (pattern === 'column') {
      var sY = step(count, innerH, gapY);
      var startY = H / 2 - (count - 1) * sY / 2;
      for (var j = 0; j < count; j++) push(W / 2, startY + j * sY, { row: j, col: 0 });
    } else if (pattern === 'radial') {
      var rings = Math.max(1, Math.round(cfg.rows || 1));
      var per = Math.max(3, Math.round(cfg.cols || 6));
      var R = Math.max(size * 0.5, Math.min(innerW, innerH) / 2 - size / 2);
      push(W / 2, H / 2, { ring: 0, row: 0, col: 0 });
      for (var ri = 1; ri <= rings; ri++) {
        var rad = R * (ri / rings);
        var off = (ri % 2 === 1) ? 0 : Math.PI / per;
        for (var k = 0; k < per; k++) {
          var a = -Math.PI / 2 + off + (k / per) * TAU;
          push(W / 2 + Math.cos(a) * rad, H / 2 + Math.sin(a) * rad, { ring: ri, row: ri - 1, col: k });
        }
      }
    } else if (pattern === 'spiral') {
      var R2 = Math.max(size * 0.5, Math.min(innerW, innerH) / 2 - size / 2);
      var turns = 3.2;
      for (var n = 0; n < count; n++) {
        var t = count > 1 ? n / (count - 1) : 0;
        var rr = R2 * (0.07 + 0.93 * t);
        var ang = -Math.PI / 2 + t * turns * TAU;
        push(W / 2 + Math.cos(ang) * rr, H / 2 + Math.sin(ang) * rr, { row: 0, col: n });
      }
    } else if (pattern === 'scatter') {
      var minD = Math.max(size * 1.05, 6);
      var tries = 40;
      var sx0 = margin + size / 2, sy0 = margin + size / 2;
      var sxw = Math.max(1, innerW - size), syh = Math.max(1, innerH - size);
      for (var s = 0; s < count; s++) {
        var best = null, bestD = -1;
        for (var a2 = 0; a2 < tries; a2++) {
          var x = sx0 + rng() * sxw;
          var y = sy0 + rng() * syh;
          var d = Infinity;
          for (var q = 0; q < pts.length; q++) {
            var ddx = pts[q].x - x, ddy = pts[q].y - y;
            var dd = Math.sqrt(ddx * ddx + ddy * ddy);
            if (dd < d) d = dd;
            if (d <= minD) break;
          }
          if (d > bestD) { bestD = d; best = { x: x, y: y }; }
          if (d > minD) break;
        }
        push(best.x, best.y, { row: 0, col: s });
      }
    } else {
      /* fallback: plain grid */
      var fsX = step(cols, innerW, gapX), fsY = step(rows, innerH, gapY);
      for (var fr = 0; fr < rows; fr++) {
        for (var fc = 0; fc < cols; fc++) {
          push(W / 2 - (cols - 1) * fsX / 2 + fc * fsX, H / 2 - (rows - 1) * fsY / 2 + fr * fsY, { row: fr, col: fc });
        }
      }
    }

    /* random displacement */
    if (cfg.jitter > 0 && pattern !== 'scatter') {
      var ampX = (step(cols, innerW, gapX) || size * 2) * cfg.jitter * 0.5;
      var ampY = (step(rows, innerH, gapY) || size * 2) * cfg.jitter * 0.5;
      if (pattern === 'row') ampY = size * cfg.jitter;
      if (pattern === 'column') ampX = size * cfg.jitter;
      for (var p = 0; p < pts.length; p++) {
        pts[p].x += (rng() * 2 - 1) * ampX;
        pts[p].y += (rng() * 2 - 1) * ampY;
      }
    }

    assignT(pts, pattern);
    return pts;
  }

  function assignT(pts, pattern) {
    var i;
    if (pattern === 'radial') {
      var cx = 0, cy = 0;
      for (i = 0; i < pts.length; i++) { cx += pts[i].x; cy += pts[i].y; }
      cx /= pts.length; cy /= pts.length;
      var maxR = 1;
      for (i = 0; i < pts.length; i++) {
        var d = Math.sqrt((pts[i].x - cx) * (pts[i].x - cx) + (pts[i].y - cy) * (pts[i].y - cy));
        if (d > maxR) maxR = d;
      }
      for (i = 0; i < pts.length; i++) {
        var dd = Math.sqrt((pts[i].x - cx) * (pts[i].x - cx) + (pts[i].y - cy) * (pts[i].y - cy));
        pts[i].t = dd / maxR;
      }
      return;
    }
    if (pattern === 'spiral' || pattern === 'row' || pattern === 'column' || pattern === 'scatter') {
      for (i = 0; i < pts.length; i++) pts[i].t = pts.length > 1 ? i / (pts.length - 1) : 0;
      return;
    }
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (i = 0; i < pts.length; i++) {
      if (pts[i].x < minX) minX = pts[i].x;
      if (pts[i].x > maxX) maxX = pts[i].x;
      if (pts[i].y < minY) minY = pts[i].y;
      if (pts[i].y > maxY) maxY = pts[i].y;
    }
    var dx = Math.max(1e-6, maxX - minX), dy = Math.max(1e-6, maxY - minY);
    for (i = 0; i < pts.length; i++) {
      pts[i].t = (((pts[i].x - minX) / dx) + ((pts[i].y - minY) / dy)) / 2;
    }
  }

  GF.Layout = {
    buildPoints: buildPoints
  };
})();
