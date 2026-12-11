/* GridForge AE — CEP panel bootstrap */
(function () {
  var GF = window.GF;

  var DEFAULT_STATE = {
    seed: 1284,
    layout: {
      pattern: 'grid',
      rows: 6, cols: 6, count: 12,
      gapX: 24, gapY: 24,
      margin: 80,
      fit: true,
      stagger: 50,
      jitter: 0,
      rotation: 0
    },
    shape: {
      type: 'circle',
      size: 56,
      sizeVar: 0,
      sizeRamp: 0,
      radius: 30,
      style: 'fill',
      stroke: 3
    },
    color: {
      mode: 'gradient',
      c1: '#8B7CF0',
      c2: '#D9D4FF',
      opacity: 100
    },
    motion: {
      entrance: 'pop',
      duration: 0.6,
      delay: 0,
      staggerBy: 'index',
      stagger: 1.2,
      easing: 'easeout',
      loop: 'pulse',
      loopSpeed: 0.8,
      loopAmount: 12
    },
    connect: {
      mode: 'rows',
      width: 1.5,
      colorMode: 'auto',
      color: '#FFFFFF',
      opacity: 40,
      drawOn: true
    },
    output: {
      target: 'new',
      compName: 'GridForge',
      preset: 'hd',
      width: 1920,
      height: 1080,
      fps: 30,
      duration: 6,
      bg: 'transparent',
      bgColor: '#0E1014',
      group: 'GridForge',
      area: 'canvas',
      rect: { x: 0, y: 0, w: 1920, h: 1080 },
      live: false
    }
  };

  var STORAGE_KEY = 'gridforge-ae-state-v1';

  function loadSaved() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object') return null;
      var merged = JSON.parse(JSON.stringify(DEFAULT_STATE));
      ['layout', 'shape', 'color', 'motion', 'connect', 'output'].forEach(function (k) {
        if (saved[k] && typeof saved[k] === 'object') {
          for (var f in saved[k]) if (saved[k].hasOwnProperty(f)) merged[k][f] = saved[k][f];
        }
      });
      if (typeof saved.seed === 'number') merged.seed = saved.seed;
      return merged;
    } catch (e) { return null; }
  }

  var savedState = loadSaved();
  var store = GF.UI.createStore(savedState || DEFAULT_STATE);
  var busy = false;
  var liveBusy = false;
  var liveQueued = false;
  var toastTimer = null;
  var previewTimer = null;
  var liveTimer = null;
  var saveTimer = null;
  var booted = false;
  var prevTarget = null;
  var aeInfo = { width: 0, height: 0, comp: '' };
  var els = {};

  function $(id) { return document.getElementById(id); }

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  /* ------------------------------------------------------------- CEP bridge */
  var cs = (typeof CSInterface !== 'undefined') ? new CSInterface() : null;
  var hasCEP = typeof window.__adobe_cep__ !== 'undefined' && !!cs;

  function callHost(script, cb) {
    if (!hasCEP) {
      if (cb) cb('{"ok":false,"error":"Open this panel inside After Effects: Window > Extensions > GridForge."}');
      return;
    }
    cs.evalScript(script, function (res) { if (cb) cb(res); });
  }

  function parseResult(raw) {
    try { return JSON.parse(raw); } catch (e) { return { ok: false, error: 'Unexpected response from After Effects.' }; }
  }

  /* ------------------------------------------------------------------ toast */
  function toast(message, kind) {
    var t = els.toast;
    if (!t) return;
    t.innerHTML = '';
    t.appendChild(GF.UI.el('span', 'toast-ico'));
    t.lastChild.innerHTML = GF.Icons.svg(kind === 'error' ? 'warning' : 'check', 14);
    t.appendChild(GF.UI.el('span', 'toast-text', message));
    t.className = 'toast show' + (kind === 'error' ? ' error' : '');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = 'toast'; }, 3800);
  }

  /* ------------------------------------------------------------------- dims */
  function dims() {
    if (store.get('output.target') === 'active' && aeInfo.width > 0) {
      return { w: Math.max(16, Math.round(aeInfo.width)), h: Math.max(16, Math.round(aeInfo.height)) };
    }
    return {
      w: Math.max(16, Math.round(Number(store.get('output.width')) || 1920)),
      h: Math.max(16, Math.round(Number(store.get('output.height')) || 1080))
    };
  }

  function currentRegion() {
    var d = dims();
    var area = store.get('output.area') || 'canvas';
    if (area === 'canvas') return { x: 0, y: 0, w: d.w, h: d.h };
    var r = store.get('output.rect') || { x: 0, y: 0, w: d.w, h: d.h };
    var x = clamp(Math.round(Number(r.x) || 0), 0, d.w - 1);
    var y = clamp(Math.round(Number(r.y) || 0), 0, d.h - 1);
    var w = clamp(Math.round(Number(r.w) || d.w), 1, d.w - x);
    var h = clamp(Math.round(Number(r.h) || d.h), 1, d.h - y);
    return { x: x, y: y, w: w, h: h };
  }

  function buildCurrentPlan() {
    var d = dims();
    return GF.Plan.build(store.state(), d.w, d.h, currentRegion());
  }

  /* ---------------------------------------------------------------- preview */
  function ratioLabel(w, h) {
    var a = Math.max(1, Math.round(w)), b = Math.max(1, Math.round(h));
    var x = a, y = b;
    while (y) { var t = y; y = x % y; x = t; }
    var gw = Math.round(a / x), gh = Math.round(b / x);
    if (gw > 21 || gh > 21) return (a / b).toFixed(2) + ':1';
    return gw + ':' + gh;
  }

  var prevMotionSig = null;

  function updatePreview() {
    try {
      var d = dims();
      var plan = buildCurrentPlan();
      var motionSig = JSON.stringify(store.state().motion);
      var animate = prevMotionSig === null || motionSig !== prevMotionSig;
      prevMotionSig = motionSig;
      GF.Preview.render(els.previewSvg, plan, animate);
      var area = store.get('output.area') || 'canvas';
      var region = plan.region;
      var offCanvas = area !== 'canvas' && !(region.x === 0 && region.y === 0 && region.w === d.w && region.h === d.h);
      els.meta.textContent = d.w + ' × ' + d.h + ' · ' + plan.shapes.length + ' items' +
        (plan.truncated ? ' (capped)' : '') + (offCanvas ? ' · area ' + region.w + '×' + region.h + ' at ' + region.x + ',' + region.y : '');
      els.chipDoc.textContent = d.w + ' × ' + d.h + ' px · ' + ratioLabel(d.w, d.h);
      els.chipSeed.textContent = 'Seed ' + store.get('seed');
      els.chipShapes.textContent = plan.shapes.length + (plan.shapes.length === 1 ? ' shape' : ' shapes');
      if (plan.truncated) els.chipShapes.textContent += ' (max ' + GF.Plan.MAX_POINTS + ')';
      if (els.stageBadge) els.stageBadge.textContent = ratioLabel(plan.W, plan.H);
    } catch (e) { /* preview is best-effort */ }
  }

  function schedulePreview() {
    if (previewTimer) cancelAnimationFrame(previewTimer);
    previewTimer = requestAnimationFrame(function () {
      previewTimer = null;
      updatePreview();
    });
  }

  /* -------------------------------------------------------------- live sync */
  function setLiveStatus(state, msg) {
    var pill = els.livePill;
    if (!pill) return;
    pill.className = 'live-pill ' + state;
    els.liveText.textContent = msg || (state === 'on' ? 'Live' : state === 'syncing' ? 'Syncing…' : state === 'error' ? 'Live error' : 'Live off');
    pill.setAttribute('aria-pressed', state === 'on' || state === 'syncing' ? 'true' : 'false');
  }

  function toggleLive() {
    store.set('output.live', !store.get('output.live'));
  }

  function hostPayload(plan) {
    var out = store.state().output;
    var shapes = plan.shapes.map(function (s) {
      return {
        name: s.name, type: s.type, kind: s.kind,
        cx: s.cx, cy: s.cy, size: s.size, w: s.w, h: s.h,
        radius: s.radius, rotationDeg: s.rotationDeg,
        strokeWidth: s.strokeWidth, localPoints: s.localPoints,
        color: s.color, opacity: s.opacity, style: s.style,
        delay: s.delay
      };
    });
    return {
      W: plan.W, H: plan.H, region: plan.region,
      shapes: shapes, connectors: plan.connectors,
      bg: plan.bg, bgColor: plan.bgColor,
      connectorsOpacity: plan.connectorsOpacity,
      motion: plan.motion, drawOn: plan.drawOn, animEnd: plan.animEnd,
      output: {
        target: out.target, compName: out.compName,
        width: out.width, height: out.height,
        fps: out.fps, duration: out.duration, group: out.group
      }
    };
  }

  function hostGenerate(manual) {
    if (busy) return;
    var plan;
    try { plan = buildCurrentPlan(); } catch (e) { plan = null; }
    if (!plan || !plan.shapes.length) {
      if (manual) toast('Nothing to generate — add some items first.', 'error');
      return;
    }
    if (plan.truncated && manual) toast('Capped at ' + GF.Plan.MAX_POINTS + ' shapes for performance.', 'info');
    busy = true;
    els.btnGenerate.classList.add('disabled');
    els.label.textContent = 'Building…';
    setLiveStatus('syncing');
    var script = 'GF_AE.generate(' + JSON.stringify(JSON.stringify(hostPayload(plan))) + ')';
    callHost(script, function (raw) {
      busy = false;
      els.btnGenerate.classList.remove('disabled');
      els.label.textContent = 'Generate';
      var res = parseResult(raw);
      if (res.ok) {
        setLiveStatus(store.get('output.live') ? 'on' : 'off');
        if (manual) {
          toast((res.created ? 'Created comp “' + res.comp + '” — ' : '') + res.shapes + ' shapes' +
            (res.connectors ? ', ' + res.connectors + ' connectors' : '') + '. Ctrl+Z undoes this step.', 'ok');
        }
        refreshInfo(true);
      } else {
        setLiveStatus('error', 'Live error');
        if (manual || store.get('output.live')) toast(res.error || 'After Effects rejected the update.', 'error');
      }
      if (liveQueued) { liveQueued = false; scheduleLiveSync(true); }
    });
  }

  function scheduleLiveSync(immediate) {
    if (!store.get('output.live')) return;
    if (liveTimer) clearTimeout(liveTimer);
    liveTimer = setTimeout(function () {
      liveTimer = null;
      if (busy) { liveQueued = true; return; }
      hostGenerate(false);
    }, immediate ? 60 : 900);
  }

  function hostClear() {
    if (busy) return;
    var out = store.state().output;
    var payload = { output: { target: out.target, compName: out.compName } };
    var script = 'GF_AE.clear(' + JSON.stringify(JSON.stringify(payload)) + ')';
    callHost(script, function (raw) {
      var res = parseResult(raw);
      if (res.ok) toast(res.removed ? 'Removed ' + res.removed + ' GridForge layers.' : 'No GridForge layers found.', 'ok');
      else toast(res.error || 'Could not clear layers.', 'error');
      refreshInfo(true);
    });
  }

  function refreshInfo(silent) {
    callHost('GF_AE.getInfo()', function (raw) {
      var res = parseResult(raw);
      if (res.ok && res.comp) {
        aeInfo = { width: res.width || 0, height: res.height || 0, comp: res.comp };
        if (store.get('output.target') === 'active') schedulePreview();
      }
    });
  }

  /* ---------------------------------------------------------------- presets */
  var PRESETS = {
    poster: {
      layout: { pattern: 'grid', rows: 8, cols: 8, fit: true, margin: 90, jitter: 0, rotation: 0 },
      shape: { type: 'circle', style: 'outline', size: 44, sizeVar: 0, sizeRamp: 20, stroke: 3 },
      color: { mode: 'gradient', c1: '#8B7CF0', c2: '#D9D4FF', opacity: 100 },
      connect: { mode: 'rows', width: 1, opacity: 35, drawOn: true },
      motion: { entrance: 'fade', duration: 0.7, delay: 0, staggerBy: 'index', stagger: 1.2, easing: 'easeout', loop: 'none', loopSpeed: 0.8, loopAmount: 0 },
      output: { target: 'new', preset: 'hd', width: 1920, height: 1080, bg: 'white', duration: 6, fps: 30 }
    },
    ripple: {
      layout: { pattern: 'radial', rows: 4, cols: 16, margin: 70, jitter: 0, rotation: 0 },
      shape: { type: 'asterisk', style: 'fill', size: 34, sizeVar: 15, sizeRamp: 0 },
      color: { mode: 'solid', c1: '#8B7CF0', c2: '#D9D4FF', opacity: 100 },
      connect: { mode: 'none' },
      motion: { entrance: 'pop', duration: 0.55, delay: 0, staggerBy: 'distance', stagger: 1.6, easing: 'back', loop: 'pulse', loopSpeed: 0.9, loopAmount: 14 },
      output: { target: 'new', preset: '1080', width: 1080, height: 1080, bg: 'transparent', duration: 5, fps: 30 }
    },
    float: {
      layout: { pattern: 'scatter', count: 140, margin: 60, jitter: 35, rotation: 0 },
      shape: { type: 'mixed', style: 'fill', size: 20, sizeVar: 60, sizeRamp: 0 },
      color: { mode: 'random', c1: '#8B7CF0', c2: '#D9D4FF', opacity: 75 },
      connect: { mode: 'nearest', width: 0.75, opacity: 20, drawOn: false },
      motion: { entrance: 'slide', duration: 0.8, delay: 0, staggerBy: 'random', stagger: 1.4, easing: 'smooth', loop: 'float', loopSpeed: 0.7, loopAmount: 26 },
      output: { target: 'new', preset: '1080', width: 1080, height: 1080, bg: 'dark', duration: 6, fps: 30 }
    },
    network: {
      layout: { pattern: 'hex', rows: 9, cols: 12, fit: true, margin: 80, jitter: 0, rotation: 0 },
      shape: { type: 'hexagon', style: 'outline', size: 40, sizeVar: 0, sizeRamp: 0, stroke: 2 },
      color: { mode: 'gradient', c1: '#8B7CF0', c2: '#D9D4FF', opacity: 100 },
      connect: { mode: 'mesh', width: 1.5, opacity: 50, drawOn: true },
      motion: { entrance: 'fade', duration: 0.6, delay: 0, staggerBy: 'row', stagger: 1.0, easing: 'easeout', loop: 'breathe', loopSpeed: 0.5, loopAmount: 25 },
      output: { target: 'new', preset: 'hd', width: 1920, height: 1080, bg: 'transparent', duration: 6, fps: 30 }
    }
  };

  function applyPreset(name) {
    var pr = PRESETS[name];
    if (!pr) return;
    ['layout', 'shape', 'color', 'connect', 'motion', 'output'].forEach(function (k) {
      if (pr[k]) store.patch(k, pr[k]);
    });
    toast('Preset applied. Press Generate (or enable Live sync).', 'ok');
  }

  /* ------------------------------------------------------------------- boot */
  function boot() {
    els = {
      previewSvg: $('preview-svg'),
      frame: $('preview-frame'),
      meta: $('preview-meta'),
      chipDoc: $('chip-doc'),
      chipSeed: $('chip-seed'),
      chipShapes: $('chip-shapes'),
      stageBadge: $('stage-badge'),
      toast: $('toast'),
      btnGenerate: $('btn-generate'),
      label: $('btn-generate-label'),
      livePill: $('btn-live'),
      liveText: $('btn-live-text')
    };

    $('logo').innerHTML = GF.Icons.svg('logo', 22);
    $('btn-reset').innerHTML = GF.Icons.svg('reset', 15);
    $('btn-clear').innerHTML = GF.Icons.svg('close', 15);
    $('btn-generate-ico').innerHTML = GF.Icons.svg('spark', 15);
    $('preview-chev').innerHTML = GF.Icons.svg('chevron', 14);

    var previewHead = $('preview-head');
    GF.UI.bindButton(previewHead);
    previewHead.addEventListener('click', function () {
      var card = previewHead.parentNode;
      var collapsed = card.classList.toggle('collapsed');
      previewHead.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    });

    GF.UI.buildTabs($('tabs'), $('sections'), store);

    GF.UI.bindButton($('btn-reset'));
    GF.UI.bindButton($('btn-clear'));
    GF.UI.bindButton(els.btnGenerate);
    GF.UI.bindButton(els.livePill);

    $('btn-reset').addEventListener('click', function () {
      store.replace(JSON.parse(JSON.stringify(DEFAULT_STATE)));
      aeInfo = { width: 0, height: 0, comp: '' };
      toast('Settings reset', 'ok');
    });
    $('btn-clear').addEventListener('click', hostClear);
    els.btnGenerate.addEventListener('click', function () { hostGenerate(true); });
    els.livePill.addEventListener('click', toggleLive);

    var presetBtns = document.querySelectorAll('.preset-chip');
    for (var pi = 0; pi < presetBtns.length; pi++) {
      (function (btn) {
        GF.UI.bindButton(btn);
        btn.addEventListener('click', function () { applyPreset(btn.getAttribute('data-preset')); });
      })(presetBtns[pi]);
    }

    prevTarget = store.get('output.target');
    setLiveStatus(store.get('output.live') ? 'on' : 'off');
    if (!hasCEP) setLiveStatus('error', 'Not in AE');

    store.subscribe(function () {
      var t = store.get('output.target');
      if (t !== prevTarget) {
        prevTarget = t;
        if (t === 'active') refreshInfo(false);
      }
      schedulePreview();
      if (booted) scheduleLiveSync(false);
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(function () {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(store.state())); } catch (e) {}
      }, 350);
    });

    updatePreview();
    window.addEventListener('resize', schedulePreview);
    setTimeout(updatePreview, 150);
    refreshInfo(true);
    booted = true;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  GF.App = {
    store: store,
    generate: function () { hostGenerate(true); },
    clear: hostClear
  };
})();
