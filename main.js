/* GridForge — panel bootstrap */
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
      c1: '#8B5CF6',
      c2: '#22D3EE',
      opacity: 100
    },
    connect: {
      mode: 'none',
      width: 2,
      colorMode: 'auto',
      color: '#FFFFFF',
      opacity: 60
    },
    output: {
      target: 'new',
      preset: '1080',
      width: 1080,
      height: 1080,
      res: 72,
      bg: 'white',
      bgColor: '#0E1014',
      group: 'GridForge',
      area: 'canvas',
      rect: { x: 0, y: 0, w: 1080, h: 1080 },
      live: true
    }
  };

  var store = GF.UI.createStore(DEFAULT_STATE);
  var busy = false;
  var toastTimer = null;
  var booted = false;
  var prevTarget = 'new';
  var prevArea = 'canvas';
  var prevLive = false;

  var els = {};

  function $(id) { return document.getElementById(id); }

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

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

  function dims() {
    return {
      w: Math.max(16, Math.round(Number(store.get('output.width')) || 1080)),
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

  function setProgress(v) {
    if (!els.progressBar) return;
    els.progressBar.style.width = Math.round(Math.max(0, Math.min(1, v)) * 100) + '%';
  }

  function setBusy(on) {
    busy = on;
    els.btnGenerate.classList.toggle('busy', on);
    els.btnGenerate.classList.toggle('disabled', on);
    els.btnGenerate.setAttribute('aria-disabled', on ? 'true' : 'false');
    els.label.textContent = on ? 'Generating…' : 'Generate grid';
    els.progress.classList.toggle('on', on);
    if (!on) setTimeout(function () { setProgress(0); }, 350);
  }

  function updatePreview() {
    try {
      var d = dims();
      var region = currentRegion();
      var plan = GF.Plan.build(store.state(), d.w, d.h, region);
      GF.Preview.render(els.previewSvg, plan);
      var areaNote = (store.get('output.area') || 'canvas') === 'canvas'
        ? ''
        : ' · area ' + region.w + '×' + region.h + ' at ' + region.x + ',' + region.y;
      els.meta.textContent = d.w + ' × ' + d.h + areaNote + ' · ' + plan.shapes.length + ' items';
      els.chipDoc.textContent = d.w + ' × ' + d.h + ' px';
      els.chipSeed.textContent = 'Seed ' + store.get('seed');
      els.chipShapes.textContent = plan.shapes.length + ' shapes' + (plan.truncated ? ' (capped)' : '');
    } catch (e) {
      console.error(e);
      els.previewSvg.innerHTML = '<div class="preview-empty">Preview error</div>';
    }
  }

  var previewTimer = null;
  function schedulePreview() {
    if (previewTimer) clearTimeout(previewTimer);
    previewTimer = setTimeout(function () {
      previewTimer = null;
      updatePreview();
    }, 45);
  }

  function syncCurrentDoc() {
    try {
      var app = require('photoshop').app;
      if (!app.documents.length) return false;
      var doc = app.activeDocument;
      var w = Math.round(doc.width);
      var h = Math.round(doc.height);
      var res = Math.round(doc.resolution || 72);
      if (w > 0 && h > 0) store.patch('output', { width: w, height: h, res: res });
      return true;
    } catch (e) {
      return false;
    }
  }

  function syncSelectionRect(silent) {
    if (!GF.Live.hasPhotoshop()) {
      if (!silent) toast('Selection needs Photoshop.', 'error');
      return false;
    }
    var r = null;
    try { r = GF.Render.readSelectionRect(); } catch (e) { r = null; }
    if (!r) {
      if (!silent) toast('No active selection found.', 'error');
      return false;
    }
    store.patch('output', {
      area: 'selection',
      rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) }
    });
    if (!silent) toast('Area set from selection', 'ok');
    return true;
  }

  function updateLivePill(status, detail) {
    var pill = els.livePill;
    if (!pill) return;
    var live = !!store.get('output.live');
    var label = status === 'syncing' ? 'Syncing'
      : status === 'on' ? 'Live'
      : status === 'error' ? 'Live error'
      : 'Live off';
    pill.className = 'live-pill ' + status;
    pill.setAttribute('aria-pressed', live ? 'true' : 'false');
    if (els.liveText) els.liveText.textContent = label;
    pill.setAttribute('title', detail || (live ? 'Live preview is drawing in Photoshop' : 'Live preview is off'));
  }

  function toggleLive() {
    var on = !store.get('output.live');
    store.set('output.live', on);
    if (on) {
      if (!GF.Live.hasPhotoshop()) toast('Live preview runs inside Photoshop.', 'error');
      else toast('Live preview on', 'ok');
    } else {
      toast('Live preview off', 'info');
    }
  }

  async function generate() {
    if (busy) return;
    if (!GF.Live.hasPhotoshop()) {
      toast('Generation runs inside Photoshop.', 'error');
      return;
    }
    setBusy(true);
    setProgress(0.01);
    var wasLive = !!store.get('output.live');

    try {
      if ((store.get('output.area') || 'canvas') === 'selection') syncSelectionRect(true);
      if (store.get('output.target') === 'current') syncCurrentDoc();
      /* Baking a grid replaces the live preview; stop it so the result is clean. */
      if (wasLive) store.set('output.live', false);
      var d = dims();
      var region = currentRegion();
      var plan = GF.Plan.build(store.state(), d.w, d.h, region);
      if (!plan.shapes.length) throw new Error('Nothing to draw — add some items first.');
      if (plan.truncated) toast('Grid capped at ' + GF.Plan.MAX_POINTS + ' items for performance.', 'info');

      var res = await GF.Render.run(plan, store.state(), function (v) { setProgress(v); });
      toast('Created ' + res.shapes + ' shapes in ' + res.layers + ' layers.' + (wasLive ? ' Live paused.' : ''), 'ok');
    } catch (e) {
      console.error(e);
      var msg = e && e.message ? e.message : String(e);
      if (msg === 'Cancelled') msg = 'Generation cancelled.';
      toast(msg, 'error');
    } finally {
      setBusy(false);
    }
  }

  function shuffle() {
    store.set('seed', Math.floor(Math.random() * 899999) + 100000);
    var pals = [
      ['#8B5CF6', '#22D3EE'],
      ['#F472B6', '#F59E0B'],
      ['#34D399', '#60A5FA'],
      ['#FB7185', '#8B5CF6'],
      ['#FBBF24', '#F472B6'],
      ['#22D3EE', '#A3E635'],
      ['#A78BFA', '#F0ABFC'],
      ['#38BDF8', '#818CF8']
    ];
    var p = pals[Math.floor(Math.random() * pals.length)];
    store.patch('color', { c1: p[0], c2: p[1] });
  }

  function boot() {
    els = {
      previewSvg: $('preview-svg'),
      frame: $('preview-frame'),
      meta: $('preview-meta'),
      chipDoc: $('chip-doc'),
      chipSeed: $('chip-seed'),
      chipShapes: $('chip-shapes'),
      toast: $('toast'),
      progress: $('progress'),
      progressBar: $('progress-bar'),
      btnGenerate: $('btn-generate'),
      label: $('btn-generate-label'),
      livePill: $('btn-live'),
      liveText: $('btn-live-text')
    };

    $('logo').innerHTML = GF.Icons.svg('logo', 22);
    $('btn-shuffle').innerHTML = GF.Icons.svg('dice', 16);
    $('btn-reset').innerHTML = GF.Icons.svg('reset', 15);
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

    GF.UI.bindButton($('btn-shuffle'));
    GF.UI.bindButton($('btn-reset'));
    GF.UI.bindButton(els.btnGenerate);
    GF.UI.bindButton(els.livePill);

    $('btn-shuffle').addEventListener('click', shuffle);
    $('btn-reset').addEventListener('click', function () {
      store.replace(DEFAULT_STATE);
      toast('Settings reset', 'ok');
    });
    els.btnGenerate.addEventListener('click', generate);
    els.livePill.addEventListener('click', toggleLive);

    document.addEventListener('gf:read-selection', function () {
      syncSelectionRect(false);
    });

    GF.Live.setStatusHandler(updateLivePill);
    GF.Live.start(store.state());
    updateLivePill(GF.Live.status());

    prevTarget = store.get('output.target');
    prevArea = store.get('output.area') || 'canvas';
    prevLive = !!store.get('output.live');
    store.subscribe(function () {
      var t = store.get('output.target');
      if (t !== prevTarget) {
        prevTarget = t;
        if (t === 'current') syncCurrentDoc();
      }
      var area = store.get('output.area') || 'canvas';
      if (area !== prevArea) {
        prevArea = area;
        if (area === 'selection') syncSelectionRect(true);
      }
      var live = !!store.get('output.live');
      if (live !== prevLive) {
        prevLive = live;
        if (live) {
          GF.Live.start(store.state());
          GF.Live.request(store.state());
        } else {
          GF.Live.stop();
          if (GF.Live.hasPhotoshop()) {
            try { GF.Render.clearLive().catch(function () { /* ignore */ }); } catch (e) { /* ignore */ }
          }
        }
      }
      schedulePreview();
      if (booted) GF.Live.request(store.state());
    });

    updatePreview();
    window.addEventListener('resize', schedulePreview);
    setTimeout(updatePreview, 150);
    booted = true;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  GF.App = {
    store: store,
    generate: generate,
    shuffle: shuffle,
    readSelection: function (silent) { return syncSelectionRect(!!silent); }
  };
})();
