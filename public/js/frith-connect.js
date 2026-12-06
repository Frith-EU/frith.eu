/* frith connect line: optional. Hand-written, no dependencies, ~1 KB.
   Markup (see DESIGN.md, "The connect line"):
     <div class="f-connect"><div class="f-page">
       <span class="f-connect-l"><span class="f-led" data-frith-rx>rx</span><span class="f-led" data-frith-tx>tx</span>
         <span class="f-connect-msg">connected to frith.eu<span data-frith-detail></span></span></span>
     </div></div>
   rx lights while the page loads, tx when a form is sent, and the detail shows the real size and load time.
   Without this script the line still reads "connected to frith.eu". */
(function () {
  var ON = 'f-led--on';
  var rx = document.querySelector('[data-frith-rx]');
  var tx = document.querySelector('[data-frith-tx]');
  var detail = document.querySelector('[data-frith-detail]');
  if (rx) rx.classList.add(ON);

  function done() {
    if (rx) setTimeout(function () { rx.classList.remove(ON); }, 250);
    if (!detail || !window.performance || !performance.getEntriesByType) return;
    var nav = performance.getEntriesByType('navigation')[0];
    var all = [nav].concat(performance.getEntriesByType('resource'));
    var bytes = 0;
    all.forEach(function (e) { if (e) bytes += e.transferSize || e.encodedBodySize || 0; });
    var ms = nav ? nav.loadEventStart || nav.domContentLoadedEventEnd : performance.now();
    if (!bytes) return;
    var kb = Math.max(1, Math.round(bytes / 1024));
    detail.textContent = ' · ' + kb + ' KB in ' + (ms / 1000).toFixed(1) + ' s';
  }
  if (document.readyState === 'complete') setTimeout(done, 0);
  else window.addEventListener('load', function () { setTimeout(done, 0); });

  if (tx) document.addEventListener('submit', function () {
    tx.classList.add(ON);
    setTimeout(function () { tx.classList.remove(ON); }, 600);
  });
})();
