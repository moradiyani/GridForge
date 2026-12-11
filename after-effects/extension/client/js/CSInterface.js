/* GridForge AE — minimal CEP bridge.
   A small, self-contained subset of Adobe's CSInterface surface: just
   evalScript(), which is all this panel needs. Avoids bundling third-party
   code while keeping the familiar call shape. */
(function () {
  function CSInterface() {}

  CSInterface.prototype.evalScript = function (script, callback) {
    if (typeof window.__adobe_cep__ === 'undefined') {
      if (callback) callback('EvalError: CEP bridge unavailable (open the panel inside After Effects)');
      return;
    }
    window.__adobe_cep__.evalScript(script, callback || function () {});
  };

  CSInterface.prototype.getHostEnvironment = function () {
    if (typeof window.__adobe_cep__ === 'undefined') return null;
    try { return JSON.parse(window.__adobe_cep__.getHostEnvironment()); } catch (e) { return null; }
  };

  window.CSInterface = CSInterface;
})();
