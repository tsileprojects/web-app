/* TSPL · Happy New Year 2027 strip — cinematic version (sample 26-Dec-2026)
   One file, no libraries. Canvas VFX: rockets with trails, bursts with shockwave + lens flare + crackle,
   god-ray light beams, bokeh, and "2027" assembled from thousands of gold particles that hold, shimmer and explode.
   3D chrome-gold title with light sweep, glass countdown to 1-Jan-2027, then "CHEERS TO 2027".
   × hides it for the day · switches itself off after 10-Jan-2027 · ?ny=1 preview, ?ny=after = after-midnight look. */
(function () {
  'use strict';
  if (window.__tsplNY) return; window.__tsplNY = 1;
  try { if (window.top !== window.self) return; } catch (e) { return; }   // only on the main page, never inside embedded frames
  var END = new Date('2027-01-10T23:59:59+05:30').getTime(), NY = new Date('2027-01-01T00:00:00+05:30').getTime();
  var Q = new URLSearchParams(location.search), FORCE = Q.get('ny');
  if (Date.now() > END && !FORCE) return;
  try { if (!FORCE && sessionStorage.getItem('tsplNYhide')) return; localStorage.removeItem('tsplNYhide'); } catch (e) {}
  var MOB = matchMedia('(max-width:760px)').matches, H = MOB ? 62 : 96;
  var css = document.createElement('style');
  css.textContent = [
    '#tsplNY{position:fixed;left:0;right:0;top:0;height:' + H + 'px;z-index:2147483000;overflow:hidden;font-family:"Segoe UI",system-ui,sans-serif;background:#04050c;',
    'border-bottom:1px solid rgba(245,183,49,.7);box-shadow:0 8px 40px rgba(245,183,49,.25),inset 0 -1px 0 rgba(255,240,200,.25);clip-path:inset(0 50% 0 50%);animation:nyOpen 1.4s cubic-bezier(.7,0,.2,1) .15s forwards}',
    '@keyframes nyOpen{to{clip-path:inset(0 0 0 0)}}',
    '#tsplNY:before{content:"";position:absolute;inset:-60%;background:conic-gradient(from 0deg at 50% 50%,#1b0b3a,#062a3a,#3a1d00,#2b0630,#1b0b3a);filter:blur(40px);opacity:.75;animation:nyAur 18s linear infinite}',
    '@keyframes nyAur{to{transform:rotate(360deg)}}',
    '#tsplNY:after{content:"";position:absolute;left:0;right:0;bottom:0;height:2px;background:linear-gradient(90deg,transparent,#fff2c2,#f5b731,#fff2c2,transparent);background-size:200% 100%;animation:nyLine 3s linear infinite}',
    '@keyframes nyLine{to{background-position:-200% 0}}',
    '#tsplNY canvas{position:absolute;inset:0;width:100%;height:100%}',
    '#tsplNY .ny-c{position:relative;height:100%;display:flex;align-items:center;justify-content:center;gap:26px;pointer-events:none}',
    '#tsplNY .ny-s{font-size:11px;letter-spacing:.42em;color:#f7dc94;text-transform:uppercase;white-space:nowrap;text-align:right;line-height:1.6;opacity:0;animation:nyFade 1s ease 1.4s forwards;text-shadow:0 0 10px rgba(245,183,49,.6)}',
    '#tsplNY .ny-s b{display:block;font-size:13px;letter-spacing:.3em;color:#fff}',
    '@keyframes nyFade{to{opacity:1}}',
    '#tsplNY .ny-t{position:relative;font-weight:900;font-size:' + (MOB ? 18 : 40) + 'px;letter-spacing:.1em;text-transform:uppercase;white-space:nowrap;font-family:"Segoe UI Black","Arial Black",Impact,sans-serif;',
    'background:linear-gradient(180deg,#fffdf0 0%,#ffe9a8 22%,#e8b64a 45%,#7a4a00 52%,#c98a17 60%,#ffe39a 82%,#fff6d6 100%);-webkit-background-clip:text;background-clip:text;color:transparent;',
    'filter:drop-shadow(0 1px 0 #b77d10) drop-shadow(0 2px 0 #8a5a00) drop-shadow(0 3px 0 #5e3c00) drop-shadow(0 6px 8px rgba(0,0,0,.7)) drop-shadow(0 0 22px rgba(255,190,60,.55));',
    'opacity:0;transform:scale(1.8);animation:nyTitle 1.3s cubic-bezier(.16,1,.3,1) .9s forwards}',
    '@keyframes nyTitle{to{opacity:1;transform:none}}',
    '#tsplNY .ny-t:after{content:attr(data-t);position:absolute;inset:0;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,1) 50%,transparent 60%);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:nySweep 4.2s ease-in-out 2.4s infinite}',
    '@keyframes nySweep{0%{background-position:150% 0}55%,100%{background-position:-50% 0}}',
    '#tsplNY .ny-slot{width:' + (MOB ? 70 : 190) + 'px;height:' + (MOB ? 34 : 70) + 'px;flex:none}',
    '#tsplNY .ny-cd{display:flex;gap:8px;opacity:0;animation:nyFade 1s ease 1.8s forwards}',
    '#tsplNY .ny-cd div{min-width:52px;padding:6px 6px 5px;border-radius:10px;background:linear-gradient(180deg,rgba(255,255,255,.16),rgba(255,255,255,.02));border:1px solid rgba(255,214,120,.55);text-align:center;backdrop-filter:blur(6px);box-shadow:0 0 18px rgba(245,183,49,.18),inset 0 1px 0 rgba(255,255,255,.35),inset 0 -10px 16px rgba(0,0,0,.4)}',
    '#tsplNY .ny-cd b{display:block;font-size:22px;color:#fff;font-variant-numeric:tabular-nums;line-height:1.05;text-shadow:0 0 12px rgba(255,220,140,.8)}',
    '#tsplNY .ny-cd i{display:block;font-style:normal;font-size:9px;letter-spacing:.22em;color:#f7dc94}',
    '#tsplNY .ny-x{position:absolute;right:14px;top:50%;transform:translateY(-50%);width:30px;height:30px;border-radius:50%;border:1px solid rgba(245,183,49,.6);background:rgba(0,0,0,.4);color:#f7dc94;font-size:17px;cursor:pointer;pointer-events:auto;line-height:28px;text-align:center;z-index:2}',
    '#tsplNY .ny-x:hover{background:#f5b731;color:#111}',
    'html.ny-on body{padding-top:' + H + 'px!important}',
    // full-screen portal layouts (.app = 100vh grid) must shrink by the strip height, or their bottom is cut off (28-Dec-2026)
    'html.ny-on .app{height:calc(100vh - ' + H + 'px)!important}',
    'html.ny-on main.app-main{height:calc(100vh - var(--header-h) - var(--footer-h) - ' + H + 'px)!important}',
    '@media(max-width:760px){#tsplNY .ny-s,#tsplNY .ny-cd{display:none}#tsplNY .ny-c{gap:6px;padding-right:30px}}',
    '@media(prefers-reduced-motion:reduce){#tsplNY{animation:none!important;clip-path:none!important}#tsplNY *,#tsplNY:before{animation:none!important;opacity:1!important;transform:none!important}}'
  ].join('');
  document.head.appendChild(css);

  var el = document.createElement('div'); el.id = 'tsplNY';
  el.innerHTML = '<canvas></canvas><div class="ny-c"><div class="ny-s">Texport Syndicate<b>wishes you a</b></div>' +
    '<span class="ny-t" data-t="Happy New Year">Happy New Year</span><span class="ny-slot"></span>' +
    '<div class="ny-cd" id="nyCd"></div></div><button class="ny-x" title="Close">×</button>';

  function mount() {
    document.body.appendChild(el); document.documentElement.classList.add('ny-on');
    [].forEach.call(document.querySelectorAll('body *'), function (n) { if (n === el || el.contains(n)) return; var s = getComputedStyle(n);
      if ((s.position === 'fixed' || s.position === 'sticky') && parseInt(s.top) === 0 && n.offsetHeight < 160) { n.dataset.nyTop = n.style.top || ''; n.style.top = H + 'px'; } });
    // any other page block that fills the whole screen height: shrink it by the strip so nothing at the bottom is hidden
    [].forEach.call(document.querySelectorAll('body > *, body > * > *'), function (n) { if (n === el || el.contains(n)) return; var s = getComputedStyle(n);
      if (s.position !== 'fixed' && Math.abs(n.getBoundingClientRect().height - innerHeight) < 3 && !n.matches('.app,main.app-main')) { n.dataset.nyH = n.style.height || ''; n.style.height = 'calc(100vh - ' + H + 'px)'; } });
    cd(); setInterval(cd, 1000); vfx();
    setTimeout(function () { el.style.clipPath = 'none'; [].forEach.call(el.querySelectorAll('.ny-t,.ny-s,.ny-cd'), function (n) { n.style.opacity = 1; n.style.transform = 'none'; }); }, 3200);
  }
  el.querySelector('.ny-x').onclick = function () { try { sessionStorage.setItem('tsplNYhide', '1'); } catch (e) {}
    el.style.transition = 'transform .7s cubic-bezier(.7,0,.2,1)'; el.style.transform = 'translateY(-110%)';
    setTimeout(function () { el.remove(); document.documentElement.classList.remove('ny-on'); [].forEach.call(document.querySelectorAll('[data-ny-top]'), function (n) { n.style.top = n.dataset.nyTop; delete n.dataset.nyTop; }); [].forEach.call(document.querySelectorAll('[data-ny-h]'), function (n) { n.style.height = n.dataset.nyH; delete n.dataset.nyH; }); }, 720); };

  function cd() { var c = document.getElementById('nyCd'); if (!c) return; var ms = FORCE === 'after' ? -1 : NY - Date.now();
    if (ms <= 0) { c.innerHTML = '<div style="padding:8px 14px"><b style="font-size:15px;letter-spacing:.18em;color:#ffe39a">CHEERS TO 2027 ✦</b></div>'; return; }
    var p = function (v) { return ('0' + v).slice(-2); };
    c.innerHTML = [[Math.floor(ms / 864e5), 'DAYS'], [p(Math.floor(ms / 36e5) % 24), 'HRS'], [p(Math.floor(ms / 6e4) % 60), 'MIN'], [p(Math.floor(ms / 1e3) % 60), 'SEC']]
      .map(function (x) { return '<div><b>' + x[0] + '</b><i>' + x[1] + '</i></div>'; }).join(''); }

  function vfx() {
    var cv = el.querySelector('canvas'), x = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1), W, Hh, slot;
    var R = [], P = [], F = [], B = [], T = [], last = 0, t0 = performance.now(), phase = 0, phT = 0;
    var COL = ['#ffd76a', '#ffb02e', '#ff5e7e', '#7dd3fc', '#c4b5fd', '#ffffff', '#5eead4', '#ff9f43'];
    function rs() { W = el.clientWidth; Hh = el.clientHeight; cv.width = W * dpr; cv.height = Hh * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
      var a = el.querySelector('.ny-slot').getBoundingClientRect(), b = el.getBoundingClientRect(); slot = { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; targets(); }
    // "2027" target points from an offscreen render
    function targets() { var o = document.createElement('canvas'), w = Math.max(10, slot.w | 0), h = Math.max(10, slot.h | 0); o.width = w; o.height = h; var c = o.getContext('2d');
      c.fillStyle = '#fff'; c.font = '900 ' + (h * .95 | 0) + 'px "Arial Black",Impact,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('2027', w / 2, h / 2 + h * .04);
      var d = c.getImageData(0, 0, w, h).data, pts = [], st = MOB ? 2 : 2; for (var yy = 0; yy < h; yy += st) for (var xx = 0; xx < w; xx += st) if (d[(yy * w + xx) * 4 + 3] > 128) pts.push([slot.x + xx, slot.y + yy]);
      var keep = T.length; T.length = pts.length; for (var i = 0; i < pts.length; i++) { var q = T[i] || (T[i] = { x: Math.random() * W, y: Math.random() * Hh, vx: 0, vy: 0 }); q.tx = pts[i][0]; q.ty = pts[i][1]; q.s = Math.random() * 6.3; } }
    rs(); addEventListener('resize', rs);
    for (var i = 0; i < 26; i++) B.push({ x: Math.random(), y: Math.random(), r: 4 + Math.random() * 14, v: .2 + Math.random() * .6, a: .04 + Math.random() * .08, c: COL[i % COL.length] });
    function rocket() { R.push({ x: W * (.05 + Math.random() * .9), y: Hh + 4, vy: -(2.2 + Math.random() * 1.4), vx: (Math.random() - .5) * .6, ty: 8 + Math.random() * (Hh * .55), c: COL[(Math.random() * COL.length) | 0], tr: [] }); }
    function burst(bx, by, c, big) { var n = big ? 110 : 60 + (Math.random() * 30 | 0), two = Math.random() < .4 ? COL[(Math.random() * COL.length) | 0] : c;
      for (var i = 0; i < n; i++) { var a = Math.PI * 2 * i / n + Math.random() * .1, v = (big ? 2.4 : 1.4) + Math.random() * (big ? 3.4 : 2.2);
        P.push({ x: bx, y: by, px: bx, py: by, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .62, l: 1, d: .010 + Math.random() * .008, c: i % 2 ? c : two, k: Math.random() < .3 }); }
      F.push({ x: bx, y: by, r: 0, l: 1, c: c }); }
    function glow(px, py, r, c, a) { var g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = a; x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); x.globalAlpha = 1; }
    function frame(now) {
      var dt = Math.min(48, now - (last || now)), k = dt / 16; last = now; var tt = (now - t0) / 1000;
      // motion-blur trails
      x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,' + Math.min(.5, .22 * k) + ')'; x.fillRect(0, 0, W, Hh);
      x.globalCompositeOperation = 'lighter';
      // god rays from behind the title
      var cx = slot.x - (MOB ? 60 : 180), cy = Hh * .5; x.save(); x.translate(cx, cy);
      for (var r = 0; r < 9; r++) { var an = tt * .15 + r * Math.PI * 2 / 9; x.rotate(Math.PI * 2 / 9); var gr = x.createLinearGradient(0, 0, W * .5, 0); gr.addColorStop(0, 'rgba(255,214,120,.05)'); gr.addColorStop(1, 'rgba(255,214,120,0)');
        x.fillStyle = gr; x.beginPath(); x.moveTo(0, 0); x.lineTo(W * .5, -18 - 10 * Math.sin(an * 3)); x.lineTo(W * .5, 18 + 10 * Math.sin(an * 2)); x.closePath(); x.fill(); }
      x.restore();
      // bokeh
      B.forEach(function (b) { b.x += b.v * .0003 * dt; if (b.x > 1.05) b.x = -.05; glow(b.x * W, b.y * Hh, b.r, b.c, b.a * (.6 + .4 * Math.sin(tt * 2 + b.r))); });
      // rockets
      if (Math.random() < dt / (MOB ? 900 : 380)) rocket();
      for (var i = R.length - 1; i >= 0; i--) { var o = R[i]; o.x += o.vx * k; o.y += o.vy * k; o.vy *= .995;
        x.strokeStyle = o.c; x.lineWidth = 1.4; x.globalAlpha = .9; x.beginPath(); x.moveTo(o.x, o.y); x.lineTo(o.x - o.vx * 6, o.y - o.vy * 6); x.stroke(); x.globalAlpha = 1; glow(o.x, o.y, 6, '#fff7d6', .9);
        if (o.y <= o.ty) { burst(o.x, o.y, o.c, false); R.splice(i, 1); } }
      // particles
      for (i = P.length - 1; i >= 0; i--) { var p = P[i]; p.px = p.x; p.py = p.y; p.x += p.vx * k; p.y += p.vy * k; p.vx *= .975; p.vy = p.vy * .975 + .025 * k; p.l -= p.d * k;
        if (p.l <= 0) { P.splice(i, 1); continue; }
        var fl = p.k && p.l < .5 ? (Math.random() < .5 ? 1 : .15) : 1;   // crackle strobe at the end of life
        x.globalAlpha = Math.max(0, p.l) * fl; x.strokeStyle = p.c; x.lineWidth = 1.6; x.beginPath(); x.moveTo(p.px, p.py); x.lineTo(p.x, p.y); x.stroke(); }
      x.globalAlpha = 1;
      // shockwave + lens flare
      for (i = F.length - 1; i >= 0; i--) { var f = F[i]; f.r += 2.6 * k; f.l -= .03 * k; if (f.l <= 0) { F.splice(i, 1); continue; }
        x.globalAlpha = f.l * .5; x.strokeStyle = f.c; x.lineWidth = 1; x.beginPath(); x.ellipse(f.x, f.y, f.r, f.r * .62, 0, 0, 6.3); x.stroke(); x.globalAlpha = 1;
        glow(f.x, f.y, 40 + f.r * .6, f.c, f.l * .35);
        if (f.l > .7) { x.globalAlpha = (f.l - .7) * 2; x.fillStyle = '#fff'; x.fillRect(f.x - 60, f.y - .5, 120, 1); x.globalAlpha = 1; } }
      // "2027" particle assembly: 0 gather · 1 hold & shimmer · 2 explode · 3 rest
      phT += dt; var dur = [2200, 5200, 1100, 900][phase]; if (phT > dur) { phT = 0; phase = (phase + 1) % 4;
        if (phase === 2) { T.forEach(function (q) { var a = Math.random() * 6.3, v = 1 + Math.random() * 4; q.vx = Math.cos(a) * v; q.vy = Math.sin(a) * v * .6; }); burst(slot.x + slot.w / 2, slot.y + slot.h / 2, '#ffd76a', true); }
        if (phase === 0) T.forEach(function (q) { q.x = Math.random() < .5 ? -10 : W + 10; q.y = Math.random() * Hh; }); }
      var al = phase === 3 ? 0 : phase === 2 ? 1 - phT / dur : 1;
      for (i = 0; i < T.length; i++) { var q = T[i];
        if (phase < 2) { var e = phase === 0 ? .035 + .06 * (phT / dur) : .2; q.x += (q.tx - q.x) * e * k; q.y += (q.ty - q.y) * e * k; }
        else { q.x += q.vx * k; q.y += q.vy * k; q.vy += .03 * k; }
        var sh = phase === 1 ? .55 + .45 * Math.sin(tt * 6 + q.s + q.tx * .05) : .9;
        x.globalAlpha = al * sh; x.fillStyle = (q.tx + tt * 120) % 160 < 18 && phase === 1 ? '#ffffff' : '#ffcf5a'; x.fillRect(q.x, q.y, MOB ? 1.4 : 1.8, MOB ? 1.4 : 1.8); }
      x.globalAlpha = 1;
      if (phase === 1) glow(slot.x + slot.w / 2, slot.y + slot.h / 2, slot.w * .7, 'rgba(255,190,60,.55)', .25 + .1 * Math.sin(tt * 3));
      x.globalCompositeOperation = 'source-over';
      if (!document.hidden) requestAnimationFrame(frame); else setTimeout(function () { last = 0; requestAnimationFrame(frame); }, 600);
    }
    setTimeout(function () { rs(); requestAnimationFrame(frame); }, 300); setTimeout(rs, 2600);
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
