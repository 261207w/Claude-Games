/* Claude Games kit 1.0.1: captures, auto-share, opt-in play data, feedback.
 * Drop a copy into the game's own folder and load it FIRST in <head> (before the game's scripts):
 *   <script src="cg-kit.js" data-game="<id>" data-version="<x.y.z>" data-pos="tr" data-dy="0"></script>
 * data-pos: tr | tl | br | bl (corner for the small button), data-dx / data-dy: extra px offset.
 * data-button="on" shows the corner button (hidden by default since 1.0.1, Wes: it got in the way of game UI; play data still works).
 * data-capture="off" hides picture saving (for games drawn in HTML, not a canvas).
 * Optional calls from the game:  cgKit.moment("game-over")  (auto-capture now if sharing is on)
 *                                cgKit.usage({score: 12, wave: 3})  (merged into this session's play data)
 * Formats: BACKEND.md. Never blocks play; if the backend is missing, it quietly does nothing. */
(function () {
  'use strict';
  var me = document.currentScript || {};
  var ds = me.dataset || {};
  var GAME = ds.game || 'unknown', VER = ds.version || '', POS = ds.pos || 'tr';
  var DX = +ds.dx || 0, DY = +ds.dy || 0, CAPTURE = ds.capture !== 'off', BUTTON = ds.button === 'on';
  var KIT = '1.0.1', K_SHARE = GAME + ':shareCaps', K_DATA = 'cg:shareData';
  var backend = '', sess = Math.random().toString(36).slice(2, 12), extra = {}, uploads = 0, autos = 0;
  var stats = { start: Date.now(), active: 0, keys: 0, mouse: 0, touch: 0, pen: 0, moments: [], kit: KIT };
  var lastVis = Date.now(), visible = true, sentSeq = 0;

  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function on(k) { return ls(k) === '1'; }

  // WebGL canvases must keep their last frame so a screenshot isn't blank.
  if (CAPTURE) {
    var gc = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, opts) {
      if (/webgl/i.test(type)) { opts = Object.assign({}, opts || {}); opts.preserveDrawingBuffer = true; }
      return gc.call(this, type, opts);
    };
  }

  fetch('../../games.json', { cache: 'no-store' }).then(function (r) { return r.json(); })
    .then(function (j) { backend = j.backend || j.captures || ''; }).catch(function () {});

  function platform() {
    var coarse = matchMedia('(pointer: coarse)').matches, m = Math.min(screen.width, screen.height);
    return coarse ? (m >= 700 ? 'tablet' : 'phone') : 'pc';
  }
  function post(obj, beacon) {
    if (!backend) return Promise.resolve({ ok: false });
    var body = JSON.stringify(obj);
    if (beacon && navigator.sendBeacon) {
      try { if (navigator.sendBeacon(backend, new Blob([body], { type: 'text/plain' }))) return Promise.resolve({ ok: true }); } catch (e) {}
    }
    return fetch(backend, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: body, keepalive: body.length < 60000 })
      .then(function (r) { return r.json(); }).catch(function () { return { ok: false }; });
  }

  // ---------- play data ----------
  function tick() { var t = Date.now(); if (visible) stats.active += t - lastVis; lastVis = t; }
  function sendUsage(reason) {
    if (!on(K_DATA)) return;
    tick();
    var d = Object.assign({}, stats, extra, { reason: reason, seq: ++sentSeq, secs: Math.round(stats.active / 1000),
      w: innerWidth, h: innerHeight, dpr: devicePixelRatio || 1 });
    delete d.active; delete d.start;
    post({ action: 'usage', game: GAME, version: VER, session: sess, platform: platform(), data: d }, true);
  }
  document.addEventListener('visibilitychange', function () {
    tick(); visible = document.visibilityState === 'visible';
    if (!visible) sendUsage('hidden');
  });
  addEventListener('pagehide', function () { if (visible) sendUsage('leave'); });
  addEventListener('keydown', function () { stats.keys++; }, true);
  addEventListener('pointerdown', function (e) { var k = e.pointerType || 'mouse'; if (k in stats) stats[k]++; }, true);

  // ---------- captures ----------
  function canvases() {
    return [].slice.call(document.querySelectorAll('canvas')).filter(function (c) {
      var r = c.getBoundingClientRect(), st = getComputedStyle(c);
      return r.width > 40 && r.height > 40 && st.visibility !== 'hidden' && st.display !== 'none' && +st.opacity > 0.05 &&
        r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth && c.width > 0 && !c.closest('#cgk');
    });
  }
  function canCapture() {
    if (!CAPTURE) return false;
    var a = 0; canvases().forEach(function (c) { var r = c.getBoundingClientRect(); a += r.width * r.height; });
    return a > innerWidth * innerHeight * 0.25;
  }
  // Composite every visible canvas (in page order) into one picture, max 1280 px wide.
  function snapshot() {
    var list = canvases(); if (!list.length) return null;
    var s = Math.min(devicePixelRatio || 1, 1280 / innerWidth, 1280 / innerHeight);
    var out = document.createElement('canvas'); out.width = Math.round(innerWidth * s); out.height = Math.round(innerHeight * s);
    var x = out.getContext('2d'); x.fillStyle = getComputedStyle(document.body).backgroundColor || '#000';
    if (/rgba\(0, 0, 0, 0\)|transparent/.test(x.fillStyle)) x.fillStyle = '#000';
    x.fillRect(0, 0, out.width, out.height);
    list.forEach(function (c) {
      var r = c.getBoundingClientRect();
      try { x.globalAlpha = +getComputedStyle(c).opacity || 1; x.drawImage(c, r.left * s, r.top * s, r.width * s, r.height * s); } catch (e) {}
    });
    x.globalAlpha = 1;
    // skip near-blank frames (loading screens)
    try {
      var px = x.getImageData(0, 0, out.width, out.height).data, n = 0, first = px[0] + px[1] + px[2];
      for (var i = 0; i < px.length; i += 4 * 997) if (Math.abs(px[i] + px[i + 1] + px[i + 2] - first) > 30) n++;
      if (n < 8) return null;
    } catch (e) { return null; }
    return out;
  }
  function upload(c, why) {
    if (window.cgKitPrivate && window.cgKitPrivate()) return Promise.resolve(false); // Warhead: never share face islands
    if (!on(K_SHARE) || !backend || uploads >= 8) return Promise.resolve(false);
    uploads++;
    var q = 0.85, url = c.toDataURL('image/jpeg', q);
    while (url.length > 2.6e6 && q > 0.4) { q -= 0.15; url = c.toDataURL('image/jpeg', q); }
    stats.moments.push(why);
    return post({ action: 'capture', game: GAME, version: VER, data: url }).then(function (r) { return !!(r && r.ok); });
  }
  function save() {
    var c = snapshot();
    if (!c) { toast('Nothing to capture yet'); return; }
    upload(c, 'manual').then(function (ok) { if (ok) toast('Shared with Claude Games ✓'); });
    c.toBlob(function (b) {
      var name = GAME + '-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.jpg';
      var f = null; try { f = new File([b], name, { type: 'image/jpeg' }); } catch (e) {}
      if (f && navigator.canShare && navigator.canShare({ files: [f] }) && matchMedia('(pointer: coarse)').matches) {
        navigator.share({ files: [f], title: document.title }).catch(function () {});
      } else {
        var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name;
        document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
        toast('Picture saved');
      }
    }, 'image/jpeg', 0.9);
  }
  function auto(why) {
    if (window.cgKitPrivate && window.cgKitPrivate()) return;
    if (!on(K_SHARE) || autos >= 4 || document.visibilityState !== 'visible' || !canCapture()) return;
    var c = snapshot(); if (!c) return;
    autos++; upload(c, why);
  }
  // Automatic shares when the toggle is on: about 40 s in, then every 3 min (max 4 a visit), plus game moments.
  setTimeout(function loop() { auto('auto'); setTimeout(loop, 180000); }, 40000);

  // ---------- UI ----------
  var css = '#cgk-b{position:fixed;z-index:2147483000;width:44px;height:44px;border-radius:50%;border:2px solid rgba(255,255,255,.55);' +
    'background:rgba(20,20,28,.55);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;' +
    '-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;opacity:.75;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}' +
    '#cgk-b:hover,#cgk-b:focus-visible{opacity:1;outline:2px solid #fff;outline-offset:2px}#cgk-b svg{width:22px;height:22px}' +
    '#cgk{position:fixed;inset:0;z-index:2147483001;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.6);' +
    'padding:max(12px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));' +
    'font:15px/1.4 system-ui,-apple-system,Segoe UI,sans-serif;color:#eee;-webkit-user-select:none;user-select:none}' +
    '#cgk.open{display:flex}#cgk .p{background:#1c1c24;border:1px solid #444;border-radius:16px;max-width:420px;width:100%;max-height:100%;overflow:auto;padding:16px 18px;box-shadow:0 10px 40px #000a}' +
    '#cgk h2{margin:0 0 10px;font-size:18px;display:flex;justify-content:space-between;align-items:center}#cgk h3{margin:14px 0 6px;font-size:14px;color:#aab}' +
    '#cgk button.k{min-height:44px;padding:0 16px;border-radius:10px;border:0;background:#3b6cff;color:#fff;font:inherit;font-weight:600;cursor:pointer}' +
    '#cgk button.k:focus-visible,#cgk label:focus-within{outline:2px solid #fff;outline-offset:2px}#cgk button.x{width:44px;height:44px;border:0;background:none;color:#ccc;font-size:26px;cursor:pointer}' +
    '#cgk label{display:flex;gap:12px;align-items:flex-start;min-height:44px;padding:6px 0;cursor:pointer}#cgk input[type=checkbox]{width:24px;height:24px;flex:none;margin:2px 0 0}' +
    '#cgk small{display:block;color:#999;font-size:12.5px}#cgk textarea{width:100%;box-sizing:border-box;min-height:90px;border-radius:10px;border:1px solid #555;background:#111;color:#eee;' +
    'font:16px/1.4 system-ui,sans-serif;padding:10px;-webkit-user-select:text;user-select:text;resize:vertical}#cgk .row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:8px}' +
    '#cgk .v{margin-top:14px;color:#777;font-size:12px}#cgk-t{position:fixed;left:50%;top:max(14px,env(safe-area-inset-top));transform:translateX(-50%);z-index:2147483002;' +
    'background:#222d;color:#fff;padding:8px 14px;border-radius:20px;font:14px system-ui,sans-serif;pointer-events:none;opacity:0;transition:opacity .3s}';
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
  var btn, panel, tEl, tTimer;
  function toast(m) {
    if (!tEl) return; tEl.textContent = m; tEl.style.opacity = 1;
    clearTimeout(tTimer); tTimer = setTimeout(function () { tEl.style.opacity = 0; }, 2200);
  }
  function build() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    btn = document.createElement('button'); btn.id = 'cgk-b'; btn.type = 'button';
    btn.setAttribute('aria-label', 'Capture, sharing and feedback'); btn.title = 'Capture, sharing and feedback'; btn.innerHTML = ICON;
    var v = POS.charAt(0) === 'b' ? 'bottom' : 'top', h = POS.charAt(1) === 'l' ? 'left' : 'right';
    btn.style[v] = 'calc(env(safe-area-inset-' + v + ') + ' + (10 + DY) + 'px)';
    btn.style[h] = 'calc(env(safe-area-inset-' + h + ') + ' + (10 + DX) + 'px)';
    panel = document.createElement('div'); panel.id = 'cgk'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true');
    panel.innerHTML = '<div class="p"><h2>Capture &amp; feedback <button class="x" type="button" aria-label="Close">×</button></h2>' +
      (CAPTURE ? '<div class="row"><button class="k" type="button" data-a="save">Save picture</button></div>' +
      '<label><input type="checkbox" data-k="share"><span>Auto-share captures with Claude Games<small>Off by default. When on, this game sends a few screenshots of the game (never your camera or anything you type) and they show publicly on the games hub.</small></span></label>' : '') +
      '<label><input type="checkbox" data-k="data"><span>Send anonymous play data<small>How long you play, how far you get, which controls you use. No names or personal info. Helps improve the games. Same switch as the hub\'s.</small></span></label>' +
      '<h3>Feedback</h3><textarea maxlength="2000" placeholder="What do you like? What\'s broken or annoying?" aria-label="Feedback"></textarea>' +
      '<small>Don\'t include personal info.</small><div class="row"><button class="k" type="button" data-a="send">Send feedback</button><span data-m></span></div>' +
      '<div class="v">' + document.title.replace(/</g, '') + ' ' + VER + ' · kit ' + KIT + '</div></div>';
    tEl = document.createElement('div'); tEl.id = 'cgk-t'; tEl.setAttribute('aria-live', 'polite');
    if (!BUTTON) btn.style.display = 'none';
    document.body.appendChild(btn); document.body.appendChild(panel); document.body.appendChild(tEl);
    var share = panel.querySelector('[data-k=share]'), data = panel.querySelector('[data-k=data]');
    var ta = panel.querySelector('textarea'), msg = panel.querySelector('[data-m]');
    function sync() { if (share) share.checked = on(K_SHARE); data.checked = on(K_DATA); }
    if (share) share.onchange = function () { ls(K_SHARE, share.checked ? '1' : '0'); };
    data.onchange = function () { ls(K_DATA, data.checked ? '1' : '0'); };
    function open() { sync(); panel.classList.add('open'); var f = panel.querySelector('button.k,input'); if (f) f.focus(); }
    function close() { panel.classList.remove('open'); if (BUTTON) btn.focus(); }
    btn.onclick = open;
    panel.querySelector('.x').onclick = close;
    panel.addEventListener('click', function (e) { if (e.target === panel) close(); });
    var sv = panel.querySelector('[data-a=save]');
    if (sv) sv.onclick = function () { close(); setTimeout(save, 120); };
    panel.querySelector('[data-a=send]').onclick = function () {
      var t = ta.value.trim(); if (t.length < 2) { msg.textContent = 'Type something first'; return; }
      msg.textContent = 'Sending…';
      post({ action: 'feedback', game: GAME, version: VER, platform: platform(), text: t }).then(function (r) {
        if (r && r.ok) { ta.value = ''; msg.textContent = 'Thanks, sent ✓'; } else msg.textContent = "Couldn't send, try later";
      });
    };
    // Keep the game from reacting to anything done inside the kit (typing, taps): stop events at the kit's own elements.
    panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') { close(); e.preventDefault(); } });
    ['keydown', 'keyup', 'keypress', 'pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'touchmove', 'click', 'wheel', 'contextmenu']
      .forEach(function (t) {
        [panel, btn].forEach(function (el) { el.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
      });
    if (!canCapture()) setTimeout(function () { if (sv && !canCapture()) sv.title = 'Start playing to capture'; }, 3000);
  }
  if (document.body) build(); else document.addEventListener('DOMContentLoaded', build);

  window.cgKit = {
    moment: function (label) { stats.moments.length < 40 && stats.moments.push(String(label).slice(0, 30)); setTimeout(function () { auto(String(label)); }, 400); },
    usage: function (o) { if (o && typeof o === 'object') Object.assign(extra, o); },
    send: function (reason) { sendUsage(reason || 'game'); },
    open: function () { btn && btn.click(); }
  };
})();
