/* GridForge — debounced live preview inside Photoshop */
(function () {
  var GF = (window.GF = window.GF || {});
  var DEBOUNCE = 170;
  var RETRY = 120;

  var timer = null;
  var inFlight = false;
  var pending = null;
  var started = false;
  var desired = false;
  var statusFn = null;
  var lastStatus = 'off';

  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  function hasPhotoshop() {
    try { return typeof require === 'function'; } catch (e) { return false; }
  }

  function emit(status, detail) {
    lastStatus = status;
    if (!statusFn) return;
    try { statusFn(status, detail || ''); } catch (e) { console.error(e); }
  }

  function schedule(ms) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(pump, ms);
  }

  function pump() {
    timer = null;
    if (inFlight || !pending) return;
    if (!started || !desired) { pending = null; emit('off'); return; }
    if (!hasPhotoshop()) { pending = null; emit('off', 'Live preview runs inside Photoshop.'); return; }

    var state = pending;
    pending = null;
    inFlight = true;
    emit('syncing');

    GF.Render.live(state).then(function (res) {
      inFlight = false;
      if (!desired) { emit('off'); return; }
      if (res && res.ok) {
        emit('on');
      } else {
        emit('error', (res && res.reason) || 'Live preview failed.');
      }
      if (pending) schedule(30);
    }).catch(function (e) {
      inFlight = false;
      if (!desired) { emit('off'); return; }
      emit('error', e && e.message ? e.message : String(e));
      if (pending) schedule(RETRY);
    });
  }

  function start(state) {
    started = true;
    desired = !!(state && state.output && state.output.live);
    if (!desired) { emit('off'); return; }
    if (!hasPhotoshop()) { emit('off', 'Live preview runs inside Photoshop.'); return; }
    emit('on');
  }

  function request(state) {
    started = true;
    desired = !!(state && state.output && state.output.live);
    if (!desired) {
      pending = null;
      if (timer) { clearTimeout(timer); timer = null; }
      emit('off');
      return;
    }
    if (!hasPhotoshop()) { emit('off', 'Live preview runs inside Photoshop.'); return; }
    pending = clone(state);
    schedule(DEBOUNCE);
  }

  function flush(state) {
    if (!started) started = true;
    desired = !!(state && state.output && state.output.live);
    if (!desired) { emit('off'); return; }
    if (!hasPhotoshop()) { emit('off', 'Live preview runs inside Photoshop.'); return; }
    pending = clone(state);
    if (timer) clearTimeout(timer);
    pump();
  }

  function stop() {
    started = false;
    desired = false;
    pending = null;
    if (timer) { clearTimeout(timer); timer = null; }
    emit('off');
  }

  GF.Live = {
    start: start,
    request: request,
    flush: flush,
    stop: stop,
    setStatusHandler: function (fn) { statusFn = fn; },
    status: function () { return lastStatus; },
    hasPhotoshop: hasPhotoshop
  };
})();
