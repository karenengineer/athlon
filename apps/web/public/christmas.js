/*!
 * Christmas decorations: snow, Santa hat on logo, twinkling lights.
 * Drop-in, no dependencies. Configure BEFORE loading via window.XMAS_CONFIG.
 *
 *   <script>window.XMAS_CONFIG = { hatTarget: '.header-logo' };</script>
 *   <script src="christmas.js" defer></script>
 *
 * Force on outside season for testing: add ?xmas=1 to the URL. Remove: window.XMAS.destroy()
 */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.XMAS) return;

  var CFG = Object.assign({
    start: '12-01',          // MM-DD, auto-enable
    end: '01-10',            // MM-DD, auto-disable (wraps over new year)
    snow: true,
    snowMax: 140,            // upper cap on flakes
    snowDensity: 11000,      // screen px² per flake: lower = more flakes
    snowSpeed: 1,            // fall speed multiplier: 1.5 = 50% faster
    snowColor: '#bcd6f0',    // pale blue reads on white AND dark backgrounds
    snowTop: '0px',          // CSS length: snow starts this far down (e.g. below a fixed header)
    lights: true,
    lightsTarget: null,      // selector: hang lights under this element (e.g. 'header'); null = top of viewport
    hat: true,
    hatTarget: '.logo',      // logo container (if it's an <img>, its parent is used)
    hatScale: 1.1,           // hat width relative to logo height
    toggle: true,            // small button letting visitors turn snow off (remembered)
    zIndex: 9999
  }, window.XMAS_CONFIG || {});

  var forced = /[?&]xmas=1\b/.test(location.search);
  if (!forced && !inSeason()) return;

  var reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cleanups = [];

  injectCSS();
  ready(function () {
    if (CFG.lights) lights();
    if (CFG.hat) hat();
    if (CFG.snow && !reduceMotion) {
      var off = store('xmas-snow-off') === '1';
      var snowCtl = snow(!off);
      if (CFG.toggle) toggle(snowCtl, !off);
    }
  });

  window.XMAS = { destroy: function () { cleanups.splice(0).forEach(function (f) { f(); }); } };

  /* ---------- helpers ---------- */
  function inSeason() {
    var d = new Date();
    var md = pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    return CFG.start <= CFG.end ? (md >= CFG.start && md <= CFG.end) : (md >= CFG.start || md <= CFG.end);
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ready(fn) { document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn) : fn(); }
  function store(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; }
  }
  function el(tag, cls, parent) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    n.setAttribute('aria-hidden', 'true');
    (parent || document.body).appendChild(n);
    cleanups.push(function () { n.remove(); });
    return n;
  }

  /* ---------- snow ---------- */
  function snow(startOn) {
    var c = el('canvas', 'xmas-snow');
    var ctx = c.getContext('2d');
    var w, h, flakes = [], raf = 0, last = 0, on = false;

    function make(anywhere) {
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : -8,
        r: Math.random() * 2.4 + 0.8,
        v: Math.random() * 0.5 + 0.35,
        p: Math.random() * Math.PI * 2,
        o: Math.random() * 0.5 + 0.45
      };
    }
    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      // The canvas's own box: it may start below a fixed header (snowTop).
      w = c.clientWidth || innerWidth; h = c.clientHeight || innerHeight;
      c.width = w * dpr; c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.min(CFG.snowMax, Math.round((w * h) / CFG.snowDensity));
      while (flakes.length < n) flakes.push(make(true));
      flakes.length = n;
    }
    function tick(t) {
      var dt = last ? Math.min((t - last) / 16.67, 3) : 1;
      last = t;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = CFG.snowColor;
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.p += 0.012 * dt;
        f.y += f.v * (0.6 + f.r * 0.45) * CFG.snowSpeed * dt;   // bigger = closer = faster
        f.x += Math.sin(f.p) * 0.45 * dt;
        if (f.y > h + 6) flakes[i] = f = make(false);
        if (f.x > w + 6) f.x = -6; else if (f.x < -6) f.x = w + 6;
        ctx.globalAlpha = f.o;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.2832); ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    }
    function start() { if (on) return; on = true; c.style.display = ''; resize(); last = 0; raf = requestAnimationFrame(tick); }
    function stop() { on = false; cancelAnimationFrame(raf); c.style.display = 'none'; }
    function vis() { if (document.hidden) cancelAnimationFrame(raf); else if (on) { last = 0; raf = requestAnimationFrame(tick); } }

    resize();
    addEventListener('resize', resize);
    var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(function () { if (on) resize(); }) : null;
    if (ro) { ro.observe(c); cleanups.push(function () { ro.disconnect(); }); }
    document.addEventListener('visibilitychange', vis);
    cleanups.push(function () { stop(); removeEventListener('resize', resize); document.removeEventListener('visibilitychange', vis); });
    startOn ? start() : stop();
    return { start: start, stop: stop };
  }

  function toggle(ctl, on) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'xmas-toggle';
    document.body.appendChild(b);
    cleanups.push(function () { b.remove(); });
    function render() { b.textContent = '❄'; b.setAttribute('aria-pressed', String(on)); b.title = b.ariaLabel = on ? 'Turn snow off' : 'Turn snow on'; b.classList.toggle('is-off', !on); }
    b.addEventListener('click', function () { on = !on; on ? ctl.start() : ctl.stop(); store('xmas-snow-off', on ? '0' : '1'); render(); });
    render();
  }

  /* ---------- string lights ---------- */
  function lights() {
    var target = CFG.lightsTarget && document.querySelector(CFG.lightsTarget);
    var strip = el('div', 'xmas-lights' + (target ? ' is-attached' : ''), target || document.body);
    if (target && getComputedStyle(target).position === 'static') target.style.position = 'relative';
    var colors = ['#e63946', '#2a9d8f', '#f4c430', '#3a86ff', '#ff6fb5'];
    function build() {
      strip.innerHTML = '';
      var n = Math.ceil(strip.clientWidth / 44);
      for (var i = 0; i < n; i++) {
        var b = document.createElement('span');
        b.className = 'xmas-bulb';
        b.style.setProperty('--c', colors[i % colors.length]);
        b.style.animationDelay = (-(i * 0.37) % 2.4).toFixed(2) + 's';
        strip.appendChild(b);
      }
    }
    build();
    addEventListener('resize', build);
    cleanups.push(function () { removeEventListener('resize', build); });
  }

  /* ---------- Santa hat ---------- */
  function hat() {
    var t = document.querySelector(CFG.hatTarget);
    if (!t) return;
    if (/^(IMG|SVG|PICTURE)$/i.test(t.tagName)) t = t.parentElement;
    if (getComputedStyle(t).position === 'static') t.style.position = 'relative';
    var h = el('span', 'xmas-hat', t);
    var size = Math.max(30, Math.round(t.getBoundingClientRect().height * CFG.hatScale));
    h.style.width = size + 'px';
    h.innerHTML =
      '<svg viewBox="0 0 100 82" xmlns="http://www.w3.org/2000/svg">' +
      '<path d="M12 64C16 34 40 8 70 9c16 1 24 15 19 33-4-10-12-14-20-10-9 5-7 20-2 32z" fill="#d62828"/>' +
      '<path d="M40 62c4-20 14-38 30-44-10 10-16 26-15 44z" fill="#a4161a" opacity=".45"/>' +
      '<rect x="5" y="57" width="70" height="17" rx="8.5" fill="#fff"/>' +
      '<circle cx="88" cy="45" r="9.5" fill="#fff"/>' +
      '</svg>';
  }

  /* ---------- styles ---------- */
  function injectCSS() {
    var z = CFG.zIndex;
    var wire = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='44' height='14'%3E%3Cpath d='M0 2Q22 16 44 2' fill='none' stroke='%23333' stroke-width='1.5'/%3E%3C/svg%3E";
    var css =
      '.xmas-snow{position:fixed;left:0;top:' + CFG.snowTop + ';width:100%;height:calc(100% - ' + CFG.snowTop + ');pointer-events:none;z-index:' + z + '}' +
      '.xmas-lights{position:fixed;top:0;left:0;right:0;height:30px;display:flex;pointer-events:none;z-index:' + z + ';background:url("' + wire + '") repeat-x 0 0}' +
      '.xmas-lights.is-attached{position:absolute;top:100%}' +
      '.xmas-bulb{flex:0 0 44px;position:relative}' +
      '.xmas-bulb::before{content:"";position:absolute;left:19px;top:8px;width:6px;height:5px;background:#555;border-radius:1px}' +
      '.xmas-bulb::after{content:"";position:absolute;left:17px;top:12px;width:10px;height:15px;border-radius:50% 50% 50% 50%/40% 40% 60% 60%;background:var(--c);box-shadow:0 2px 10px 2px var(--c);animation:xmas-twinkle 2.4s ease-in-out infinite;animation-delay:inherit}' +
      '@keyframes xmas-twinkle{0%,100%{opacity:1}50%{opacity:.35;box-shadow:0 2px 3px 0 var(--c)}}' +
      '.xmas-hat{position:absolute;left:-14%;top:0;transform:translate(-10%,-58%) rotate(-16deg);pointer-events:none;z-index:2;line-height:0;filter:drop-shadow(0 2px 2px rgba(0,0,0,.18))}' +
      '.xmas-hat svg{width:100%;height:auto;display:block}' +
      '.xmas-toggle{position:fixed;left:16px;bottom:16px;z-index:' + (z + 1) + ';width:40px;height:40px;border-radius:50%;border:1px solid rgba(0,0,0,.12);background:rgba(255,255,255,.92);color:#3a86ff;font-size:20px;line-height:1;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.12)}' +
      '.xmas-toggle.is-off{color:#999;text-decoration:line-through}' +
      '.xmas-toggle:focus-visible{outline:2px solid #3a86ff;outline-offset:2px}' +
      '@media (prefers-reduced-motion:reduce){.xmas-bulb::after{animation:none}}' +
      '@media print{.xmas-snow,.xmas-lights,.xmas-hat,.xmas-toggle{display:none!important}}';
    var s = document.createElement('style');
    s.id = 'xmas-css';
    s.textContent = css;
    document.head.appendChild(s);
    cleanups.push(function () { s.remove(); });
  }
})();
