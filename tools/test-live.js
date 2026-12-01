/* Node tests for GridForge's live preview engine (no Photoshop needed) */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ctx = {
  window: {},
  console,
  Math,
  JSON,
  Date,
  setTimeout,
  clearTimeout,
  require: function () { return {}; }
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'live.js'), 'utf8'), ctx, { filename: 'live.js' });
const GF = ctx.window.GF;

let failures = 0;
function check(cond, msg) {
  if (!cond) { failures++; console.log('  FAIL: ' + msg); }
}
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function liveState(seed, live) {
  return { seed: seed, output: { live: live === undefined ? true : live } };
}

(async function () {
  const calls = [];
  const statuses = [];
  GF.Live.setStatusHandler(function (status) { statuses.push(status); });
  GF.Render = {
    live: async function (state) {
      calls.push(state.seed);
      return { ok: true };
    }
  };

  console.log('Live start / stop:');
  GF.Live.start(liveState(1));
  check(statuses[statuses.length - 1] === 'on', 'start -> on');
  check(GF.Live.status() === 'on', 'status reports on');
  GF.Live.stop();
  check(statuses[statuses.length - 1] === 'off', 'stop -> off');
  check(GF.Live.status() === 'off', 'status reports off');

  console.log('\nDebounce:');
  GF.Live.request(liveState(2));
  GF.Live.request(liveState(3));
  await sleep(260);
  check(calls.length === 1, 'two rapid requests -> one draw');
  check(calls[0] === 3, 'latest state wins');

  console.log('\nSerialization:');
  let release = null;
  GF.Render.live = function (state) {
    calls.push(state.seed);
    return new Promise(function (res) { release = res; });
  };
  GF.Live.request(liveState(4));
  await sleep(230);
  check(calls.length === 2, 'draw starts after debounce');
  GF.Live.request(liveState(5));
  await sleep(230);
  check(calls.length === 2, 'no overlapping draw while one is in flight');
  release({ ok: true });
  await sleep(120);
  check(calls.length === 3 && calls[2] === 5, 'queued state draws after the in-flight one finishes');
  release({ ok: true });
  await sleep(120);

  console.log('\nRe-arm after stop:');
  GF.Live.stop();
  GF.Render.live = async function (state) {
    calls.push(state.seed);
    return { ok: true };
  };
  GF.Live.request(liveState(6));
  await sleep(240);
  check(calls.length === 4 && calls[3] === 6, 'request after stop starts the engine again');

  console.log('\nRe-arm while a draw is in flight:');
  let release2 = null;
  GF.Render.live = function (state) {
    calls.push(state.seed);
    return new Promise(function (res) { release2 = res; });
  };
  GF.Live.request(liveState(8));
  await sleep(230);
  check(calls.length === 5 && calls[4] === 8, 'draw 8 in flight');
  GF.Live.stop();
  GF.Live.request(liveState(9));
  await sleep(230);
  check(calls.length === 5, 're-armed state waits for the in-flight draw');
  release2({ ok: true });
  await sleep(140);
  check(calls.length === 6 && calls[5] === 9, 're-armed state draws once the in-flight draw finishes');

  console.log('\nOff state:');
  GF.Live.request(liveState(7, false));
  await sleep(220);
  check(statuses[statuses.length - 1] === 'off', 'live false -> off');
  check(calls.length === 6, 'live false never draws');

  console.log('\n' + (failures ? failures + ' FAILURE(S)' : 'ALL LIVE TESTS PASSED'));
  process.exit(failures ? 1 : 0);
})();
