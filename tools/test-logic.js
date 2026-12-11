/* Node sanity tests for GridForge pure-logic modules */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ctx = { window: {}, console, Math, JSON, Date };
vm.createContext(ctx);
['icons', 'rng', 'color', 'shapes', 'layout', 'plan'].forEach(function (f) {
  const code = fs.readFileSync(path.join(__dirname, '..', 'js', f + '.js'), 'utf8');
  vm.runInContext(code, ctx, { filename: f + '.js' });
});

const GF = ctx.window.GF;

function baseState() {
  return {
    seed: 4242,
    layout: { pattern: 'grid', rows: 6, cols: 6, count: 12, gapX: 24, gapY: 24, margin: 80, fit: true, stagger: 50, jitter: 0, rotation: 0 },
    shape: { type: 'circle', size: 56, sizeVar: 0, sizeRamp: 0, radius: 30, style: 'fill', stroke: 3 },
    color: { mode: 'gradient', c1: '#8B5CF6', c2: '#22D3EE', opacity: 100 },
    connect: { mode: 'none', width: 2, colorMode: 'auto', color: '#FFFFFF', opacity: 60 },
    output: { target: 'new', preset: '1080', width: 1080, height: 1080, res: 72, bg: 'white', bgColor: '#0E1014', group: 'GridForge' }
  };
}

let failures = 0;
function check(cond, msg) {
  if (!cond) { failures++; console.log('  FAIL: ' + msg); }
}

function finite(n) { return typeof n === 'number' && isFinite(n); }

const patterns = ['grid', 'stagger', 'hex', 'row', 'column', 'radial', 'spiral', 'scatter'];
const types = ['square', 'rounded', 'circle', 'triangle', 'diamond', 'pentagon', 'hexagon', 'star', 'cross', 'ring', 'bar', 'line', 'plus', 'slash', 'asterisk', 'mixed'];
const conns = ['none', 'chain', 'rows', 'cols', 'mesh', 'nearest'];

console.log('Patterns:');
patterns.forEach(function (p) {
  const st = baseState();
  st.layout.pattern = p;
  const plan = GF.Plan.build(st, 1080, 1080);
  const bad = plan.shapes.filter(function (s) {
    return !finite(s.cx) || !finite(s.cy) || !finite(s.size) || !s.points.every(function (q) { return finite(q.x) && finite(q.y); });
  });
  check(plan.shapes.length > 0, p + ': produced shapes');
  check(bad.length === 0, p + ': all coordinates finite');
  const xs = plan.points.map(function (q) { return q.x; });
  const ys = plan.points.map(function (q) { return q.y; });
  const minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs);
  const minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
  check(minX > -200 && maxX < 1280 && minY > -200 && maxY < 1280, p + ': points inside canvas');
  console.log('  ' + p.padEnd(8) + ' shapes=' + String(plan.shapes.length).padEnd(4) +
    ' x=[' + Math.round(minX) + ',' + Math.round(maxX) + '] y=[' + Math.round(minY) + ',' + Math.round(maxY) + ']');
});

console.log('\nShape types:');
types.forEach(function (t) {
  const st = baseState();
  st.shape.type = t;
  st.layout.rows = 2; st.layout.cols = 3;
  const plan = GF.Plan.build(st, 1080, 1080);
  const s = plan.shapes[0];
  check(!!s, t + ': shape exists');
  check(s.points.length >= 3, t + ': polygon has points');
  check(finite(s.size) && s.size > 0, t + ': positive size');
  check(s.bbox && finite(s.bbox.minX) && finite(s.bbox.maxX), t + ': bbox present');
  const w = s.bbox.maxX - s.bbox.minX;
  const h = s.bbox.maxY - s.bbox.minY;
  check(w > 0 && h > 0, t + ': bbox non-empty');
  check(Math.abs(w - s.size) < s.size * 0.6 || t === 'star' || t === 'cross', t + ': bbox width near size (' + w.toFixed(1) + ')');
  console.log('  ' + t.padEnd(9) + ' kind=' + s.kind.padEnd(8) + ' bbox=' + w.toFixed(1) + 'x' + h.toFixed(1) +
    ' pts=' + s.points.length + ' color=' + GF.Color.rgbToHex(s.color));
});

console.log('\nConnectors:');
conns.forEach(function (c) {
  const st = baseState();
  st.layout.rows = 5; st.layout.cols = 5;
  st.connect.mode = c;
  const plan = GF.Plan.build(st, 1080, 1080);
  check(plan.connectors.every(function (l) { return finite(l.x1) && finite(l.y1) && finite(l.x2) && finite(l.y2) && finite(l.width); }), c + ': finite lines');
  console.log('  ' + c.padEnd(8) + ' lines=' + plan.connectors.length);
});

console.log('\nDeterminism:');
(function () {
  const a = JSON.stringify(GF.Plan.build(baseState(), 1080, 1080));
  const b = JSON.stringify(GF.Plan.build(baseState(), 1080, 1080));
  check(a === b, 'same seed produces identical plan');
})();

console.log('\nColor modes:');
['solid', 'gradient', 'random'].forEach(function (m) {
  const st = baseState();
  st.color.mode = m;
  const plan = GF.Plan.build(st, 1080, 1080);
  check(plan.shapes.every(function (s) { return [s.color.r, s.color.g, s.color.b].every(finite); }), m + ': valid colors');
  console.log('  ' + m.padEnd(9) + ' sample=' + GF.Color.rgbToHex(plan.shapes[Math.floor(plan.shapes.length / 2)].color));
});

console.log('\nSizes / opacity / stroke:');
(function () {
  const st = baseState();
  st.shape.sizeRamp = 100;
  st.shape.sizeVar = 40;
  st.shape.style = 'outline';
  st.shape.stroke = 4;
  const plan = GF.Plan.build(st, 1080, 1080);
  const sizes = plan.shapes.map(function (s) { return s.size; });
  check(Math.min.apply(null, sizes) < Math.max.apply(null, sizes), 'size ramp varies sizes');
  check(plan.shapes.every(function (s) { return s.opacity === 100 && s.style === 'outline'; }), 'style/opacity propagated');
})();

console.log('\nFit vs gap:');
(function () {
  const st = baseState();
  st.layout.fit = false;
  st.layout.gapX = 10; st.layout.gapY = 10;
  const plan = GF.Plan.build(st, 1080, 1080);
  const p0 = plan.points[0], p1 = plan.points[1], p6 = plan.points[6];
  const dx = p1.x - p0.x;
  const dy = p6.y - p0.y;
  check(Math.abs(dx - (56 + 10)) < 0.01, 'gap X honoured (' + dx + ')');
  check(Math.abs(dy - (56 + 10)) < 0.01, 'gap Y honoured (' + dy + ')');
})();

console.log('\nRegion targeting:');
(function () {
  const st = baseState();
  st.layout.rows = 3; st.layout.cols = 3;
  const region = { x: 120, y: 80, w: 400, h: 300 };
  const plan = GF.Plan.build(st, 1080, 1080, region);
  check(plan.region && plan.region.x === 120 && plan.region.w === 400, 'region echoed in plan');
  const bad = plan.points.filter(function (p) {
    return p.x < region.x - 1 || p.x > region.x + region.w + 1 ||
           p.y < region.y - 1 || p.y > region.y + region.h + 1;
  });
  check(bad.length === 0, 'all points inside the region');
  const xs = plan.points.map(function (p) { return p.x; });
  const ys = plan.points.map(function (p) { return p.y; });
  const cx = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
  const cy = (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
  check(Math.abs(cx - (region.x + region.w / 2)) < 2, 'region horizontally centred');
  check(Math.abs(cy - (region.y + region.h / 2)) < 2, 'region vertically centred');
  check(plan.shapes.every(function (s) { return s.cx >= region.x && s.cx <= region.x + region.w; }), 'shapes inside region');

  function fullyInside(p, r) {
    return p.shapes.every(function (s) {
      const bb = s.bbox || { minX: -s.size / 2, maxX: s.size / 2, minY: -s.size / 2, maxY: s.size / 2 };
      return s.cx + bb.minX >= r.x - 0.6 && s.cx + bb.maxX <= r.x + r.w + 0.6 &&
             s.cy + bb.minY >= r.y - 0.6 && s.cy + bb.maxY <= r.y + r.h + 0.6;
    });
  }
  check(fullyInside(plan, region), 'shape bounds inside the region');

  const tight = baseState();
  tight.layout.rows = 5; tight.layout.cols = 5; tight.layout.margin = 0; tight.layout.jitter = 90;
  tight.shape.size = 120;
  const tightPlan = GF.Plan.build(tight, 1080, 1080, region);
  check(fullyInside(tightPlan, region), 'jittered edge shapes stay inside the region');
  check(tightPlan.shapes.every(function (s) { return s.size <= Math.min(region.w, region.h) + 0.01; }), 'item size capped to region');
  console.log('  region 400x300 @ 120,80 -> ' + plan.shapes.length + ' shapes');
})();

console.log('\nBackground handling:');
(function () {
  const st = baseState();
  st.output.target = 'new';
  st.output.bg = 'dark';
  let plan = GF.Plan.build(st, 1080, 1080);
  check(plan.bg === 'dark' && plan.bgColor === '#0B0B0B', 'new doc keeps the brand dark background');

  st.output.target = 'current';
  plan = GF.Plan.build(st, 1080, 1080);
  check(plan.bg === 'transparent', 'current doc never gets a background fill');
})();

console.log('\nMax points cap:');
(function () {
  const st = baseState();
  st.layout.rows = 40; st.layout.cols = 40;
  const plan = GF.Plan.build(st, 1080, 1080);
  check(plan.shapes.length === GF.Plan.MAX_POINTS, 'capped at MAX_POINTS');
  check(plan.truncated === true, 'truncated flag');
})();

console.log('\n' + (failures ? failures + ' FAILURE(S)' : 'ALL TESTS PASSED'));
process.exit(failures ? 1 : 0);
