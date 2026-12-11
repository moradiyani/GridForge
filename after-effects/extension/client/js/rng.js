/* GridForge — deterministic random helpers */
(function () {
  var GF = (window.GF = window.GF || {});

  /* mulberry32: small, fast, deterministic PRNG */
  function makeRng(seed) {
    var s = (Math.floor(seed) || 1) >>> 0;
    if (s === 0) s = 0x9e3779b9;
    return function () {
      s = (s + 0x6d2b79f5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function range(rng, a, b) {
    return a + (b - a) * rng();
  }

  function int(rng, a, b) {
    return Math.floor(range(rng, a, b + 1));
  }

  function pick(rng, arr) {
    return arr[Math.floor(rng() * arr.length) % arr.length];
  }

  function shuffle(rng, arr) {
    var out = arr.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = out[i];
      out[i] = out[j];
      out[j] = t;
    }
    return out;
  }

  GF.Rng = {
    make: makeRng,
    range: range,
    int: int,
    pick: pick,
    shuffle: shuffle
  };
})();
