/* GridForge — pointer feedback.
   Adds a cursor-following spotlight to interactive surfaces and marks sliders
   while they are dragged. Pure CSS renders the light; this only tracks where
   the pointer is, so it stays cheap even with hundreds of controls. */
(function () {
  var GF = (window.GF = window.GF || {});

  /* Surfaces that get the spotlight plus the rainbow edge hairline. */
  var EDGE = [
    '.card-head', '.icon-cell-box', '.chip-btn', '.wide-btn', '.mini-btn',
    '.btn-ghost', '.preset-chip', '.chip', '.seg'
  ].join(',');

  /* Surfaces that already own their ::after (sheen, tab underline) or that are
     too small for a rim; they get the spotlight only. */
  var SOFT = ['.tab', '.btn-primary', '.live-pill', '.swatch-dot'].join(',');

  var coarse = false;
  try { coarse = window.matchMedia('(hover: none), (pointer: coarse)').matches; } catch (e) { coarse = false; }
  if (coarse) {
    GF.Fx = { refresh: function () {}, coarse: true };
    return;
  }

  function bind(el, edge) {
    if (!el || el.__gfSpot) return;
    el.__gfSpot = true;
    el.classList.add('spot');
    if (edge) el.classList.add('spot-edge');

    el.addEventListener('pointermove', function (ev) {
      var r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var x = ((ev.clientX - r.left) / r.width) * 100;
      var y = ((ev.clientY - r.top) / r.height) * 100;
      el.style.setProperty('--mx', Math.round(x) + '%');
      el.style.setProperty('--my', Math.round(y) + '%');
    });

    el.addEventListener('pointerleave', function () {
      el.style.removeProperty('--mx');
      el.style.removeProperty('--my');
    });

    /* Touch/pen taps still get one spotlight frame. */
    el.addEventListener('pointerdown', function (ev) {
      var r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      el.style.setProperty('--mx', Math.round(((ev.clientX - r.left) / r.width) * 100) + '%');
      el.style.setProperty('--my', Math.round(((ev.clientY - r.top) / r.height) * 100) + '%');
    });
  }

  function scan() {
    var edgeNodes = document.querySelectorAll(EDGE);
    var i;
    for (i = 0; i < edgeNodes.length; i++) bind(edgeNodes[i], true);
    var softNodes = document.querySelectorAll(SOFT);
    for (i = 0; i < softNodes.length; i++) bind(softNodes[i], false);
  }

  var sliders = [];
  function scanSliders() {
    var list = document.querySelectorAll('.slider');
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      if (s.__gfSlider) continue;
      s.__gfSlider = true;
      s.addEventListener('pointerdown', onDown);
      sliders.push(s);
    }
  }

  function onDown() {
    this.classList.add('dragging');
    document.addEventListener('pointerup', release, true);
    document.addEventListener('pointercancel', release, true);
  }

  function release() {
    for (var i = 0; i < sliders.length; i++) sliders[i].classList.remove('dragging');
    document.removeEventListener('pointerup', release, true);
    document.removeEventListener('pointercancel', release, true);
  }

  var frame = null;
  function refresh() {
    if (frame) return;
    frame = requestAnimationFrame(function () {
      frame = null;
      scan();
      scanSliders();
    });
  }

  function boot() {
    refresh();
    try {
      var root = document.getElementById('app') || document.body;
      var observer = new MutationObserver(refresh);
      observer.observe(root, { childList: true, subtree: true });
    } catch (e) { /* older UXP: no MutationObserver, static bindings still work */ }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  GF.Fx = { refresh: refresh, coarse: false };
})();
