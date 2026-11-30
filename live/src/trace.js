// Boot labels (Flight of the Flightless fotf-trace.js, carried over): every module marks a § line when it
// loads, and any error before the first frame is kept, so a blank page names the file that broke it.
// Plain script (not a module) so it runs even when an ES module fails to parse.
(function () {
  const t0 = performance.now();
  const log = [];
  window.__AK_TRACE = log;
  window.__AK_ERRORS = 0;
  window.akMark = (label) => log.push('§ ' + (performance.now() - t0).toFixed(0).padStart(6) + 'ms ' + label);
  const keep = (kind, msg, where) => {
    window.__AK_ERRORS++;
    log.push('§ERR ' + kind + ' ' + msg + (where ? ' @ ' + where : ''));
  };
  window.addEventListener('error', (e) => keep('error', e.message, (e.filename || '') + ':' + (e.lineno || 0)));
  window.addEventListener('unhandledrejection', (e) => keep('promise', String(e.reason && (e.reason.stack || e.reason))));
  window.akMark('trace.js');
})();
