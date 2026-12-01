/* Node tests for GridForge's Photoshop descriptor builder (no Photoshop needed) */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ctx = { window: {}, console, Math, JSON, Date };
vm.createContext(ctx);
['rng', 'color', 'shapes', 'layout', 'plan', 'render'].forEach(function (f) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f + '.js'), 'utf8'), ctx, { filename: f + '.js' });
});
const GF = ctx.window.GF;

let failures = 0;
function check(cond, msg) {
  if (!cond) { failures++; console.log('  FAIL: ' + msg); }
}
function finite(n) { return typeof n === 'number' && isFinite(n); }

function state(type, opts) {
  opts = opts || {};
  return {
    seed: 99,
    layout: { pattern: 'grid', rows: 3, cols: 3, count: 9, gapX: 10, gapY: 10, margin: 40, fit: true, stagger: 50, jitter: 0, rotation: opts.rotation || 0 },
    shape: { type: type, size: 48, sizeVar: 0, sizeRamp: 0, radius: 30, style: opts.style || 'fill', stroke: 3 },
    color: { mode: 'solid', c1: '#8B5CF6', c2: '#22D3EE', opacity: opts.opacity === undefined ? 100 : opts.opacity },
    connect: { mode: 'none', width: 2, colorMode: 'auto', color: '#FFFFFF', opacity: 60 },
    output: { target: 'new', preset: '1080', width: 1080, height: 1080, res: 72, bg: 'white', bgColor: '#0E1014', group: 'GridForge' }
  };
}

function walkNumbers(obj, path, fn) {
  if (obj === null || obj === undefined) { fn(obj, path); return; }
  if (typeof obj === 'number') { fn(obj, path); return; }
  if (typeof obj === 'object') {
    Object.keys(obj).forEach(function (k) { walkNumbers(obj[k], path + '.' + k, fn); });
  }
}

function assertNoUndefined(obj, label) {
  walkNumbers(obj, label, function (v, p) {
    check(v !== undefined, label + ': undefined at ' + p);
    if (typeof v === 'number') check(finite(v), label + ': non-finite at ' + p);
  });
}

console.log('Vector shapes:');
['square', 'rounded', 'circle', 'triangle', 'diamond', 'pentagon', 'hexagon', 'ring', 'bar', 'line'].forEach(function (type) {
  const plan = GF.Plan.build(state(type), 1080, 1080);
  const s = plan.shapes[0];
  let cmd;
  try { cmd = GF.Render._vectorMake(s); } catch (e) { check(false, type + ': threw ' + e.message); return; }
  assertNoUndefined(cmd, type);
  check(cmd._obj === 'make', type + ': make command');
  check(cmd.using && cmd.using._obj === 'contentLayer', type + ': contentLayer');
  check(cmd.using.type && cmd.using.type._obj === 'solidColorLayer', type + ': solid color');
  check(cmd.using.shape && cmd.using.shape._obj, type + ': has shape');
  check(cmd.using.name === s.name, type + ': name matches');
  check(cmd.using.opacity && cmd.using.opacity._value === s.opacity, type + ': opacity');

  const shape = cmd.using.shape;
  if (type === 'circle' || type === 'ring') {
    check(shape._obj === 'ellipse', type + ': ellipse descriptor');
    check(shape.top._value < shape.bottom._value, type + ': top < bottom');
    check(shape.left._value < shape.right._value, type + ': left < right');
  } else if (type === 'square' || type === 'rounded' || type === 'bar' || type === 'line') {
    check(shape._obj === 'rectangle', type + ': rectangle descriptor');
    if (type === 'rounded') check(shape.radius && shape.radius._value > 0, 'rounded: radius set');
    if (type === 'bar') check(Math.abs((shape.bottom._value - shape.top._value) - s.h) < 0.01, 'bar: height');
    if (type === 'line') check(Math.abs((shape.bottom._value - shape.top._value) - s.h) < 0.01 && s.h < s.w, 'line: thin height');
  } else {
    check(shape._obj === 'polygon' || shape._obj === 'triangle', type + ': polygon descriptor');
    check(shape.sides >= 3 && shape.sides <= 6, type + ': sides ' + shape.sides);
    ['rectangleCornerA', 'rectangleCornerB', 'rectangleCornerC', 'rectangleCornerD'].forEach(function (c) {
      check(shape.keyOriginBoxCorners[c] && finite(shape.keyOriginBoxCorners[c].horizontal), type + ': corner ' + c);
    });
  }

  if (type === 'ring') {
    check(cmd.using.strokeStyle && cmd.using.strokeStyle.fillEnabled === false, 'ring: stroke-only');
    check(cmd.using.strokeStyle.strokeStyleLineWidth._value > 0, 'ring: stroke width');
  } else if (s.style === 'fill') {
    check(!cmd.using.strokeStyle, type + ': no strokeStyle for fill');
  }
  console.log('  ' + type.padEnd(9) + ' ' + shape._obj.padEnd(10) + ' ok');
});

console.log('\nRaster shapes:');
['star', 'cross', 'plus', 'slash', 'asterisk', 'mixed'].forEach(function (type) {
  const plan = GF.Plan.build(state(type), 1080, 1080);
  const s = plan.shapes[0];
  let cmds;
  try { cmds = GF.Render._rasterCommands(s); } catch (e) { check(false, type + ': threw ' + e.message); return; }
  assertNoUndefined(cmds, type);
  check(cmds[0]._obj === 'make' && cmds[0].using._obj === 'layer', type + ': make layer');
  const sel = cmds.filter(function (c) { return c._obj === 'set' && c._target && c._target[0] && c._target[0]._property === 'selection'; });
  check(sel.length >= 1, type + ': polygon selection');
  check(sel[0].to._obj === 'polygon' && sel[0].to.points.length === s.points.length, type + ': selection points');
  check(sel[0].to.points[0]._obj === 'paint', type + ': paint points');
  check(cmds.some(function (c) { return c._obj === 'fill'; }), type + ': fill');
  check(cmds[cmds.length - 1].to && cmds[cmds.length - 1].to._value === 'none', type + ': deselect last');
  console.log('  ' + type.padEnd(9) + ' cmds=' + cmds.length);
});

console.log('\nStyles:');
['fill', 'outline', 'both'].forEach(function (style) {
  const plan = GF.Plan.build(state('square', { style: style }), 1080, 1080);
  const s = plan.shapes[0];
  const cmd = GF.Render._vectorMake(s);
  if (style === 'fill') check(!cmd.using.strokeStyle, 'fill: no stroke');
  if (style === 'outline') check(cmd.using.strokeStyle && cmd.using.strokeStyle.fillEnabled === false, 'outline: no fill');
  if (style === 'both') check(cmd.using.strokeStyle && cmd.using.strokeStyle.fillEnabled === true, 'both: fill+stroke');
  check(cmd.using.strokeStyle ? cmd.using.strokeStyle.strokeStyleOpacity._value === 100 : true, style + ': stroke opacity not doubled');
  console.log('  ' + style + ' ok');
});

console.log('\nRotation:');
(function () {
  const plan = GF.Plan.build(state('square', { rotation: 45 }), 1080, 1080);
  const s = plan.shapes[0];
  check(Math.abs(s.bbox.maxX - s.bbox.minX - s.size) < 0.01, 'bbox stays unrotated (used by descriptor)');
  const rotW = Math.max.apply(null, s.points.map(function (p) { return p.x; })) - Math.min.apply(null, s.points.map(function (p) { return p.x; }));
  check(rotW > s.size * 1.3, 'preview points are rotated (width ' + rotW.toFixed(1) + ')');
  const cmd = GF.Render._vectorMake(s);
  check(cmd.using.shape.right._value - cmd.using.shape.left._value <= s.size + 0.01, 'descriptor uses unrotated bbox');
  console.log('  rotation 45° ok');
})();

console.log('\nConnectors:');
(function () {
  const quad = GF.Render._connectorQuad({ x1: 0, y1: 0, x2: 100, y2: 0, width: 4 });
  check(quad && quad.length === 4, 'quad has 4 points');
  const ys = quad.map(function (p) { return p.y; });
  check(Math.abs(Math.max.apply(null, ys) - Math.min.apply(null, ys) - 4) < 0.01, 'quad thickness = width');
  check(GF.Render._connectorQuad({ x1: 5, y1: 5, x2: 5, y2: 5, width: 2 }) === null, 'zero-length line skipped');
  console.log('  ok');
})();

console.log('\nOpacity propagation:');
(function () {
  const plan = GF.Plan.build(state('circle', { opacity: 40 }), 1080, 1080);
  const cmd = GF.Render._vectorMake(plan.shapes[0]);
  check(cmd.using.opacity._value === 40, 'layer opacity 40');
  console.log('  ok');
})();

console.log('\nLive geometry:');
['square', 'rounded', 'circle', 'triangle', 'diamond', 'pentagon', 'hexagon', 'star', 'cross', 'ring', 'bar', 'line', 'plus', 'slash', 'asterisk', 'mixed'].forEach(function (type) {
  const plan = GF.Plan.build(state(type), 1080, 1080);
  const s = plan.shapes[0];
  let outer;
  try { outer = GF.Render._liveOutlinePoints(s); } catch (e) { check(false, type + ': live outline threw ' + e.message); return; }
  check(outer && outer.length >= 3, type + ': live outline points');
  check(outer.every(function (p) { return finite(p.x) && finite(p.y); }), type + ': live outline finite');

  const outlined = state(type, { style: 'outline' });
  const p2 = GF.Plan.build(outlined, 1080, 1080);
  let inner;
  try { inner = GF.Render._liveInnerPoints(p2.shapes[0]); } catch (e) { check(false, type + ': live inner threw ' + e.message); return; }
  check(inner && inner.length >= 3, type + ': live inner points');
  check(inner.every(function (p) { return finite(p.x) && finite(p.y); }), type + ': live inner finite');
});
console.log('  ok');

console.log('\nRegion resolution:');
(function () {
  const st = state('circle');
  st.output.area = 'canvas';
  let r = GF.Render._resolveRegion(st, 1080, 720, null);
  check(r.x === 0 && r.y === 0 && r.w === 1080 && r.h === 720, 'canvas region = full doc');

  st.output.area = 'custom';
  st.output.rect = { x: 100, y: 50, w: 400, h: 300 };
  r = GF.Render._resolveRegion(st, 1080, 720, null);
  check(r.x === 100 && r.y === 50 && r.w === 400 && r.h === 300, 'custom region honoured');

  st.output.rect = { x: -40, y: 700, w: 5000, h: 5000 };
  r = GF.Render._resolveRegion(st, 1080, 720, null);
  check(r.x === 0 && r.y === 700 && r.w === 1080 && r.h === 20, 'custom region clamped');
  console.log('  ok');
})();

console.log('\nLayer grouping:');
(function () {
  const g = GF.Render._groupCommands([11, 22, 33], 'GridForge');
  check(g.length === 2, 'group: select + make');
  check(g[0]._obj === 'select' && g[0]._target.length === 3, 'group: selects every layer');
  check(g[0]._target[0]._ref === 'layer' && g[0]._target[0]._id === 11, 'group: layer refs by id');
  check(g[1]._obj === 'make' && g[1]._target[0]._ref === 'layerSection', 'group: layerSection make');
  check(g[1].using.name === 'GridForge', 'group: name applied');
  check(g[1].from && g[1].from._ref === 'layer' && g[1].from._value === 'targetEnum', 'group: from selected layers');
  console.log('  ok');
})();

console.log('\n' + (failures ? failures + ' FAILURE(S)' : 'ALL RENDER TESTS PASSED'));
process.exit(failures ? 1 : 0);
