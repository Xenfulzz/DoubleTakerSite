// DoubleTake download page: 3-2-1 countdown, then starts the real release zip.
//  - Checks the file is reachable first, and shows a retry if it isn't.
//  - Starts the download only once per tab: refreshing shows "ready" with Download again.
//  - If a Chrome Web Store link is configured, offers that instead of auto-downloading.
(function () {
  'use strict';
  var body = document.body;
  var zip = body.dataset.zip;
  var version = body.dataset.version;
  var store = /^https:\/\//.test(body.dataset.store || '') ? body.dataset.store : '';
  var KEY = 'dt-downloaded-' + version;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var $ = function (id) { return document.getElementById(id); };
  var title = $('dlTitle'), sub = $('dlSub'), cd = $('countdown'), num = $('cdNum'), ring = $('ringProg');
  var again = $('dlAgain'), retry = $('dlRetry'), toGuide = $('toGuide'), storeBtn = $('storeBtn');
  var CIRC = 2 * Math.PI * 120;
  ring.style.strokeDasharray = String(CIRC);
  ring.style.strokeDashoffset = String(CIRC);

  function setNumber(n) {
    var old = num.querySelector('span');
    var next = document.createElement('span');
    next.textContent = String(n);
    if (reduce || !old) {
      num.innerHTML = '';
      num.appendChild(next);
      return;
    }
    next.className = 'pre';
    num.appendChild(next);
    requestAnimationFrame(function () {
      old.className = 'out';
      next.className = '';
      setTimeout(function () { if (old.parentNode) old.parentNode.removeChild(old); }, 650);
    });
  }

  function animateRing(ms) {
    if (reduce) { ring.style.strokeDashoffset = '0'; return; }
    ring.style.transition = 'stroke-dashoffset ' + ms + 'ms linear';
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { ring.style.strokeDashoffset = '0'; });
    });
  }

  function fmtSize(bytes) {
    if (!bytes) return '';
    return bytes > 1e6 ? (bytes / 1e6).toFixed(1) + ' MB' : Math.round(bytes / 1e3) + ' KB';
  }

  // Is the release file there? Resolves to { ok, size }.
  function preflight() {
    var ctrl = 'AbortController' in window ? new AbortController() : null;
    var t = setTimeout(function () { if (ctrl) ctrl.abort(); }, 10000);
    return fetch(zip, { method: 'HEAD', cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) {
        clearTimeout(t);
        return { ok: r.ok, size: Number(r.headers.get('content-length')) || 0 };
      })
      .catch(function () {
        clearTimeout(t);
        return { ok: false, size: 0 };
      });
  }

  function startDownload() {
    var a = document.createElement('a');
    a.href = zip;
    a.download = zip.split('/').pop();
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    try { sessionStorage.setItem(KEY, String(Date.now())); } catch (e) {}
  }

  function showSize(size) {
    if (!size) return;
    var el = $('dlSize');
    el.querySelector('b').textContent = fmtSize(size);
    el.hidden = false;
  }

  function ready(already) {
    cd.classList.add('done');
    cd.setAttribute('aria-label', 'Download started');
    ring.style.transition = 'none';
    ring.style.strokeDashoffset = '0';
    title.textContent = 'Your download is ready.';
    sub.textContent = already
      ? 'You already downloaded DoubleTake v' + version + ' in this tab. Use Download again if you need another copy.'
      : 'DoubleTake v' + version + ' has started downloading. Check your browser’s downloads, then follow the steps below.';
    again.hidden = false;
    toGuide.hidden = false;
    retry.hidden = true;
  }

  function failed() {
    cd.classList.add('failed');
    cd.setAttribute('aria-label', 'Download failed');
    title.textContent = 'We couldn’t start your download.';
    sub.textContent = 'The download didn’t respond. Check your connection and try again.';
    retry.hidden = false;
    again.hidden = true;
    toGuide.hidden = true;
  }

  function run() {
    cd.classList.remove('failed', 'done');
    title.textContent = 'Your DoubleTake experience starts here.';
    sub.textContent = 'Preparing your download…';
    retry.hidden = true;
    ring.style.transition = 'none';
    ring.style.strokeDashoffset = String(CIRC);
    setNumber(3);
    var check = preflight();
    animateRing(3000);
    setTimeout(function () { setNumber(2); }, 1000);
    setTimeout(function () { setNumber(1); }, 2000);
    setTimeout(function () {
      check.then(function (res) {
        showSize(res.size);
        if (!res.ok) return failed();
        startDownload();
        ready(false);
      });
    }, 3000);
  }

  retry.addEventListener('click', run);
  again.addEventListener('click', function () {
    try { sessionStorage.setItem(KEY, String(Date.now())); } catch (e) {}
  });

  if (store) {
    // Official install available: don't push the zip, offer the store first.
    title.textContent = 'Get DoubleTake from the Chrome Web Store.';
    sub.textContent = 'One click to install, with automatic updates.';
    cd.hidden = true;
    storeBtn.hidden = false;
    again.hidden = false;
    again.lastChild.textContent = 'Download the zip instead';
    again.className = 'btn btn-glass btn-lg';
    $('manualNote').innerHTML = '<b>Prefer a manual install?</b> Download the zip and follow the steps below. Manual installs don’t update automatically.';
    preflight().then(function (r) { showSize(r.size); });
  } else {
    var done = null;
    try { done = sessionStorage.getItem(KEY); } catch (e) {}
    if (done) {
      setNumber('');
      ready(true);
      preflight().then(function (r) { showSize(r.size); });
    } else {
      run();
    }
  }

  // Copy chrome://extensions
  var toastT;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }
  var copyBtn = $('copyBtn');
  var picks = document.querySelectorAll('.browser-pick button');
  function pick(b) {
    picks.forEach(function (x) {
      x.classList.toggle('on', x === b);
      x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
    });
    copyBtn.dataset.copy = b.dataset.url;
    $('extUrl').textContent = b.dataset.url;
    document.querySelectorAll('.ill-url').forEach(function (u) { u.textContent = b.dataset.url; });
  }
  picks.forEach(function (b) { b.addEventListener('click', function () { pick(b); }); });
  if (navigator.userAgent.indexOf('OPR/') > -1) pick(document.querySelector('.browser-pick [data-browser="opera"]'));
  copyBtn.addEventListener('click', function () {
    var text = copyBtn.dataset.copy;
    function ok() {
      copyBtn.textContent = 'Copied ✓';
      toast('Copied — paste it into your address bar');
      setTimeout(function () { copyBtn.textContent = 'Copy URL'; }, 2000);
    }
    function fallback() {
      var r = document.createRange();
      r.selectNodeContents($('extUrl'));
      var s = window.getSelection();
      s.removeAllRanges();
      s.addRange(r);
      try {
        if (document.execCommand('copy')) return ok();
      } catch (e) {}
      toast('Press Ctrl+C (or ⌘C) to copy');
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(ok, fallback);
    else fallback();
  });
})();
