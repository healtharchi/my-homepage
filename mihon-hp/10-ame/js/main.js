/* 軒先工務店 — 雨・竪樋・軒の出の実験 */
(function () {
  'use strict';

  var doc = document, html = doc.documentElement, body = doc.body;
  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  var mqRM = window.matchMedia('(prefers-reduced-motion: reduce)');
  var mqSP = window.matchMedia('(max-width: 820px), (max-height: 500px)');
  var RM = !!mqRM.matches;
  html.classList.toggle('rm', RM);

  /* ================= 寸法を覚えておく(送るたびには測らない) ================= */
  var vw = 0, vh = 0, maxScroll = 1;
  var shelters = [];   // 軒:{x1,x2,top,bottom,drip,t1,t2}(top/bottom はページの頭からの位置)
  var secs = [];       // {id,top,link}
  var pipeLen = 0;

  var navLinks = $$('.nav a');
  var jointsBox = $('.toi-joints');
  var water = $('.toi-water'), flow = $('.toi-flow');
  var tankW = $('.tank-water'), tankL = $('#tankL'), tankL2 = $('#tankL2');
  var TANK_MAX = 200; // L(屋根 100㎡ に 2mm の雨)

  function measure() {
    vw = html.clientWidth; vh = window.innerHeight;
    var sy = window.scrollY;
    maxScroll = Math.max(1, html.scrollHeight - vh);

    shelters = [];
    $$('[data-noki]').forEach(function (el) {
      if (el.parentElement && el.parentElement.closest('[data-noki]')) return; // 軒の下の軒は数えない
      var r = el.getBoundingClientRect();
      if (!r.width) return;
      var oh = parseFloat(getComputedStyle(el).getPropertyValue('--oh')) || 0;
      var lineTop = el.classList.contains('noki-thin') ? -9 : 0;
      shelters.push({
        x1: r.left - oh, x2: r.right + oh,
        top: r.top + sy + lineTop, bottom: r.bottom + sy,
        drip: el.getAttribute('data-noki') === 'drip',
        t1: Math.random() * 1.5, t2: Math.random() * 1.5
      });
    });

    secs = navLinks.map(function (a) {
      var id = a.getAttribute('href').slice(1);
      var el = doc.getElementById(id);
      return { id: id, el: el, link: a, top: id === 'top' ? 0 : el.getBoundingClientRect().top + sy };
    });

    layoutPipe();
    sizeCanvas();
    lastSy = -1;
    onScrollFrame();
    if (RM) drawStatic();
  }

  /* ================= ② 竪樋と雨水タンク ================= */
  function layoutPipe() {
    pipeLen = jointsBox.clientHeight;
    var hd = HD = parseFloat(getComputedStyle(html).getPropertyValue('--hd')) || 64;
    var ys = secs.map(function (s) {
      var p = clamp((s.top - hd) / maxScroll, 0, 1);
      return p * pipeLen;
    });
    // 名前どうしが重ならないように、間を 26px 以上あける
    var gap = mqSP.matches ? 46 : 26;
    for (var i = 1; i < ys.length; i++) if (ys[i] < ys[i - 1] + gap) ys[i] = ys[i - 1] + gap;
    if (ys[ys.length - 1] > pipeLen - 4) {
      ys[ys.length - 1] = pipeLen - 4;
      for (var j = ys.length - 2; j >= 0; j--) if (ys[j] > ys[j + 1] - gap) ys[j] = ys[j + 1] - gap;
    }
    ys[0] = Math.max(ys[0], 12);
    for (var i3 = 1; i3 < ys.length; i3++) if (ys[i3] < ys[i3 - 1] + gap) ys[i3] = ys[i3 - 1] + gap;
    jointsBox.innerHTML = '';
    ys.forEach(function (y, k) {
      // 継ぎ手の印。押すとその区間へ移る(スマホでは名前の代わりにこれを押す)
      var a2 = doc.createElement('a'), L2 = secs[k].link;
      a2.href = '#' + secs[k].id; a2.className = 'jt'; a2.tabIndex = -1;
      a2.setAttribute('aria-label', L2.textContent.replace(/\s+/g, ' ').trim());
      a2.style.top = y + 'px';
      a2.appendChild(doc.createElement('i'));
      a2.addEventListener('click', function (e) { e.preventDefault(); L2.click(); });
      jointsBox.appendChild(a2);
      secs[k].link.parentNode.style.setProperty('--y', y + 'px');
    });
  }

  var lastSy = -1, lastL = -1, current = '', HD = 64;
  function onScrollFrame() {
    var sy = window.scrollY;
    if (sy === lastSy) return;
    lastSy = sy;
    var p = clamp(sy / maxScroll, 0, 1);
    water.style.transform = 'translate3d(0,' + ((p - 1) * 100).toFixed(2) + '%,0)';
    tankW.style.transform = 'translate3d(0,' + ((1 - p) * 100).toFixed(2) + '%,0)';
    var L = Math.round(p * TANK_MAX);
    if (L !== lastL) { tankL.textContent = L; tankL2.textContent = L; lastL = L; }
    var hd = HD;
    var cur = secs.length ? secs[0].id : '';
    for (var i = 0; i < secs.length; i++) if (secs[i].top - hd - vh * 0.3 <= sy) cur = secs[i].id;
    if (p > 0.995 && secs.length) cur = secs[secs.length - 1].id;
    if (cur !== current) {
      current = cur;
      secs.forEach(function (s) {
        if (s.id === cur) s.link.setAttribute('aria-current', 'true');
        else s.link.removeAttribute('aria-current');
      });
    }
  }

  /* ================= ① 雨(Canvas) ================= */
  var cv = $('#rain'), ctx = cv.getContext('2d');
  var dpr = 1;
  var LV = {
    1: { n: 120, vy: 640, wind: 0.10, a: 0.20, l0: 8, l1: 14, w: 1, drip: [1.6, 3.2] },
    2: { n: 260, vy: 1000, wind: 0.20, a: 0.28, l0: 12, l1: 22, w: 1, drip: [0.7, 1.6] },
    3: { n: 420, vy: 1350, wind: 0.70, a: 0.32, l0: 18, l1: 34, w: 1.15, drip: [0.35, 0.9] }
  };
  var level = 2;
  var CAP = 520;
  var drops = [], parts = [], drips = [];
  var gust = 1, tNow = 0, started = 0;

  var cvW = 0, cvH = 0;
  function sizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (cvW === vw && cvH === vh) return;
    cvW = vw; cvH = vh;
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
    cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fillDrops();
  }
  function want() {
    var L = LV[level];
    return Math.min(CAP, Math.round(L.n * clamp((vw * vh) / (1920 * 1080), 0.35, 1.3)));
  }
  function newDrop(d, top) {
    var L = LV[level];
    var slant = vh * L.wind * 1.3;
    d.x = Math.random() * (vw + slant) - slant;
    d.y = top ? -Math.random() * 120 - 30 : Math.random() * (vh + 100) - 100;
    d.len = L.l0 + Math.random() * (L.l1 - L.l0);
    d.v = 0.78 + Math.random() * 0.44;
    return d;
  }
  function fillDrops() {
    var n = want();
    while (drops.length < n) drops.push(newDrop({}, false));
    if (drops.length > n) drops.length = n;
  }

  function splash(x, y, vx) {
    if (parts.length > 260) return;
    var k = level === 3 ? 3 : 2;
    for (var i = 0; i < k; i++) {
      parts.push({ x: x, y: y, y0: y, vx: (Math.random() - 0.5) * 140 + vx * 0.15, vy: -(50 + Math.random() * 130), life: 0.22 + Math.random() * 0.14 });
    }
  }

  var raf = 0, last = 0, running = false;
  function frame(t) {
    raf = requestAnimationFrame(frame);
    var dt = last ? Math.min((t - last) / 1000, 0.05) : 0.016;
    last = t; tNow += dt;
    onScrollFrame();
    step(dt);
    draw();
  }

  function step(dt) {
    var L = LV[level];
    var sy = window.scrollY;
    gust = level === 3 ? 1 + 0.28 * Math.sin(tNow * 0.8) + 0.12 * Math.sin(tNow * 2.9) : 1 + 0.05 * Math.sin(tNow * 0.6);
    var vyB = L.vy, vxB = L.vy * L.wind * gust;

    // 画面の中にある軒だけを使う
    var vis = [];
    for (var s = 0; s < shelters.length; s++) {
      var S = shelters[s], top = S.top - sy, bot = S.bottom - sy;
      if (bot < -40 || top > vh + 40) continue;
      vis.push({ x1: S.x1, x2: S.x2, top: top, bot: bot, S: S });
    }

    var ramp = clamp((tNow - started) / 1.3, 0, 1);
    var nAct = Math.round(drops.length * ramp);
    for (var i = 0; i < nAct; i++) {
      var d = drops[i];
      var ny = d.y + vyB * d.v * dt, nx = d.x + vxB * d.v * dt;
      var dead = false;
      for (var k = 0; k < vis.length; k++) {
        var V = vis[k];
        if (nx < V.x1 - 2 || nx > V.x2 + 2) continue;
        if (d.y <= V.top && ny >= V.top) {           // 軒に当たった:止まって小さくはねる
          var hx = d.x + (V.top - d.y) / (ny - d.y) * (nx - d.x);
          if (hx >= V.x1 && hx <= V.x2) { if (Math.random() < 0.55) splash(hx, V.top - 1, vxB); dead = true; break; }
        }
        if (ny > V.top && d.y < V.bot) { dead = true; break; } // 軒の下には入らない
      }
      if (dead || ny - d.len > vh || nx - 40 > vw) { newDrop(d, true); continue; }
      d.x = nx; d.y = ny;
    }

    // はね
    for (var j = parts.length - 1; j >= 0; j--) {
      var P = parts[j];
      P.life -= dt;
      if (P.life <= 0) { parts.splice(j, 1); continue; }
      P.vy += 900 * dt; P.x += P.vx * dt; P.y += P.vy * dt;
      if (P.vy > 0 && P.y > P.y0) { parts.splice(j, 1); }
    }

    // 軒の先から落ちる雫
    if (ramp >= 1) {
      for (var m = 0; m < vis.length; m++) {
        var V2 = vis[m], S2 = V2.S;
        if (!S2.drip || V2.top < 30 || V2.top > vh) continue;
        S2.t1 -= dt; S2.t2 -= dt;
        if (S2.t1 <= 0) { S2.t1 = L.drip[0] + Math.random() * (L.drip[1] - L.drip[0]); if (S2.x1 > 8) addDrip(S2.x1 - 3, S2.top + 8); }
        if (S2.t2 <= 0) { S2.t2 = L.drip[0] + Math.random() * (L.drip[1] - L.drip[0]); if (S2.x2 < vw - 8) addDrip(S2.x2 + 3, S2.top + 8); }
      }
    }
    for (var q = drips.length - 1; q >= 0; q--) {
      var D = drips[q];
      if (D.hang > 0) { D.hang -= dt; D.r = Math.min(2.8, D.r + dt * 6); continue; }
      var oy = D.y;
      D.vy += 1500 * dt; D.y += D.vy * dt;
      var yv = D.y - sy, oyv = oy - sy, gone = false;
      if (yv > vh + 20) gone = true;
      for (var z = 0; z < vis.length && !gone; z++) {
        var W = vis[z];
        if (D.x >= W.x1 && D.x <= W.x2 && oyv <= W.top && yv >= W.top) { splash(D.x, W.top - 1, 0); splash(D.x, W.top - 1, 0); gone = true; }
      }
      if (gone) drips.splice(q, 1);
    }
  }
  function addDrip(x, yDoc) {
    if (drips.length > 40) return;
    drips.push({ x: x, y: yDoc, vy: 0, r: 0.4, hang: 0.35 + Math.random() * 0.35 });
  }

  function draw() {
    var L = LV[level];
    ctx.clearRect(0, 0, vw, vh);
    var vyB = L.vy, vxB = L.vy * L.wind * gust;
    var mag = Math.sqrt(vyB * vyB + vxB * vxB), ux = vxB / mag, uy = vyB / mag;
    var ramp = clamp((tNow - started) / 1.3, 0, 1);
    var nAct = Math.round(drops.length * ramp);
    // 軒の下には一滴も描かない(画面から軒の形を抜いて、その中だけに描く)
    var sy0 = window.scrollY;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, vw, vh);
    for (var s = 0; s < shelters.length; s++) {
      var S = shelters[s], t = S.top - sy0, b = S.bottom - sy0;
      if (b < 0 || t > vh) continue;
      ctx.rect(S.x2, t, S.x1 - S.x2, b - t); // 逆回りにして穴にする
    }
    ctx.clip('evenodd');
    ctx.lineWidth = L.w;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(27,35,39,' + L.a + ')';
    ctx.beginPath();
    for (var i = 0; i < nAct; i++) {
      var d = drops[i];
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - ux * d.len, d.y - uy * d.len);
    }
    ctx.stroke();

    ctx.fillStyle = 'rgba(27,35,39,0.45)';
    for (var j = 0; j < parts.length; j++) { var P = parts[j]; ctx.fillRect(P.x - 0.8, P.y - 0.8, 1.7, 1.7); }

    var sy = window.scrollY;
    ctx.fillStyle = 'rgba(47,134,116,0.85)';
    for (var k = 0; k < drips.length; k++) {
      var D = drips[k], y = D.y - sy;
      if (y < -10 || y > vh + 10) continue;
      ctx.beginPath();
      if (D.hang > 0) { ctx.arc(D.x, y + D.r, D.r, 0, Math.PI * 2); }
      else {
        var st = Math.min(14, D.vy * 0.012);
        ctx.moveTo(D.x, y - st - 2);
        ctx.quadraticCurveTo(D.x + 2.6, y, D.x, y + 2.6);
        ctx.quadraticCurveTo(D.x - 2.6, y, D.x, y - st - 2);
      }
      ctx.fill();
    }
    ctx.restore();
  }

  // 動きを減らす設定:止まった雨を薄く一度だけ描く。軒の中と、軒に遮られる所には描かない
  function drawStatic() {
    var L = LV[level];
    ctx.clearRect(0, 0, vw, vh);
    var sl = L.wind, mag = Math.sqrt(1 + sl * sl), ux = sl / mag, uy = 1 / mag;
    var sy = window.scrollY, vis = [];
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, vw, vh);
    for (var s = 0; s < shelters.length; s++) {
      var S = shelters[s], t = S.top - sy, b = S.bottom - sy;
      if (b < -40 || t > vh) continue;
      vis.push({ x1: S.x1, x2: S.x2, top: t });
      ctx.rect(S.x2, t, S.x1 - S.x2, b - t);
    }
    ctx.clip('evenodd');
    ctx.lineWidth = L.w;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(27,35,39,' + (L.a * 0.6).toFixed(3) + ')';
    ctx.beginPath();
    for (var i = 0; i < drops.length; i++) {
      var d = drops[i], hit = false;
      for (var k = 0; k < vis.length && !hit; k++) {
        var V = vis[k];
        if (V.top > d.y) continue;
        var xa = d.x - sl * (d.y - V.top);
        if (xa >= V.x1 - 2 && xa <= V.x2 + 2) hit = true;
      }
      if (hit) continue;
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - ux * d.len, d.y - uy * d.len);
    }
    ctx.stroke();
    ctx.restore();
  }

  function start() {
    if (running || RM || doc.hidden) return;
    running = true; last = 0;
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  // 動きを減らす設定では、Canvas を止める。送りに合わせて樋だけ動かす
  var scrollQueued = false;
  window.addEventListener('scroll', function () {
    if (running || scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(function () { scrollQueued = false; onScrollFrame(); if (RM) drawStatic(); });
  }, { passive: true });

  doc.addEventListener('visibilitychange', function () { if (doc.hidden) stop(); else start(); });

  // 小雨/本降り/台風
  var swBtns = $$('.sw button');
  swBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      level = +b.getAttribute('data-rain');
      body.setAttribute('data-rain', level);
      swBtns.forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
      drops.forEach(function (d) { newDrop(d, false); });
      fillDrops();
      if (RM) drawStatic();
    });
  });

  /* ================= 目次・ページ内の移り ================= */
  var menuBtn = $('.hd-menu'), nav = $('#nav');
  // 幅の狭い画面では、雨の切り替えを目次の中へ移す(帯の文字が割れないように)
  var sw = $('.sw'), swHome = sw.parentNode, mqNarrow = window.matchMedia('(max-width:440px)');
  function placeSw() { if (mqNarrow.matches) nav.insertBefore(sw, nav.firstChild); else swHome.insertBefore(sw, swHome.firstChild); }
  placeSw(); if (mqNarrow.addEventListener) mqNarrow.addEventListener('change', placeSw);
  function closeMenu() { nav.classList.remove('open'); html.classList.remove('menu-open'); menuBtn.setAttribute('aria-expanded', 'false'); }
  // 目次を開いたまま Tab で外へ出たら閉じる
  nav.addEventListener('focusout', function (e) {
    if (nav.classList.contains('open') && e.relatedTarget && !nav.contains(e.relatedTarget) && e.relatedTarget !== menuBtn) closeMenu();
  });
  menuBtn.addEventListener('click', function () {
    var open = !nav.classList.contains('open');
    nav.classList.toggle('open', open);
    html.classList.toggle('menu-open', open); // 開いている間は後ろのページを送らせない
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { var a = nav.querySelector('button, a'); if (a) a.focus(); }
  });
  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('open')) { closeMenu(); menuBtn.focus(); }
  });
  // 目次の最後から Tab、最初から Shift+Tab で抜けたら、閉じて目次ボタンへ戻す
  nav.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab' || !nav.classList.contains('open')) return;
    var f = Array.prototype.filter.call(nav.querySelectorAll('a, button'), function (x) { return x.getClientRects().length; });
    if ((!e.shiftKey && doc.activeElement === f[f.length - 1]) || (e.shiftKey && doc.activeElement === f[0])) {
      e.preventDefault(); closeMenu(); menuBtn.focus();
    }
  });
  doc.addEventListener('click', function (e) {
    if (nav.classList.contains('open') && !nav.contains(e.target) && !menuBtn.contains(e.target)) closeMenu();
  });

  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href').slice(1);
      var el = id ? doc.getElementById(id) : null;
      if (!el) return;
      e.preventDefault();
      closeMenu();
      var hd = parseFloat(getComputedStyle(html).getPropertyValue('--hd')) || 64;
      var y = id === 'top' ? 0 : el.getBoundingClientRect().top + window.scrollY - hd - 8;
      window.scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' });
      if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
      el.focus({ preventScroll: true });
      if (history.replaceState) history.replaceState(null, '', '#' + id);
    });
  });

  /* ================= 見出しが軒の下へ入る ================= */
  var rvs = $$('.h2');
  if ('IntersectionObserver' in window && !RM) {
    rvs.forEach(function (h) { h.classList.add('rv'); });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    rvs.forEach(function (h) { io.observe(h); });
  }

  /* ================= ③ 軒の出の実験 ================= */
  var H = 3.0, VT = 6;
  var WINDS = { 1: { u: 2, name: 'ふだんの雨' }, 2: { u: 8, name: '吹き降り' }, 3: { u: 25, name: '台風' } };
  var BASE = 0.6; // 基礎の高さ。漆喰の壁は 0.6〜3.0m
  var rngD = $('#rngD'), rngW = $('#rngW'), svg = $('#expSvg');
  function X(m) { return (m + 2.6) * 100; }
  function Y(m) { return (3.6 - m) * 100; }
  function f2(v) { return v.toFixed(2); }
  function r2(v) { return Math.round(v * 100 + 1e-7) / 100; } // 小数 2 けたの四捨五入(2.625 → 2.63)
  function pts(arr) { return 'M' + arr.map(function (p) { return X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join('L') + 'Z'; }
  var lastAngle = null;

  function updateExp() {
    var D = Math.round(parseFloat(rngD.value) * 10) / 10;
    var w = WINDS[rngW.value];
    var t = w.u / VT;                 // 雨の角度の tan(横に進む速さ ÷ 落ちる速さ)
    var raw = H - D * VT / w.u;       // 三角形:軒先から下へ D÷tanθ のところまで乾く
    var hw = Math.max(0, r2(raw));
    var ang = Math.atan(t) * 180 / Math.PI;

    // 屋根(5 寸勾配)と平らな軒裏
    // 屋根は図の上で切って、破断線を引く(棟はこの先)
    // 屋根は壁の芯を越えて室内側まで 5 寸で延ばし、そこで破断線を引く。壁は屋根の下面で止める
    var tipX = -D - 0.04, top0 = H + 0.16, xc = 0.42;
    var rt = function (x) { return top0 + 0.5 * (x - tipX); }, rb = function (x) { return rt(x) - 0.1; };
    $('#roof').setAttribute('d', pts([[tipX, H], [tipX, top0], [xc, rt(xc)], [xc, rb(xc)], [tipX + 0.06, rb(tipX + 0.06)]]));
    $('#soffit').setAttribute('d', 'M' + X(tipX) + ' ' + Y(H) + 'H' + X(0) + 'V' + Y(rb(0)).toFixed(1) + 'M' + X(0.15) + ' ' + Y(H) + 'V' + Y(rb(0.15)).toFixed(1));
    var y1 = Y(rt(xc)) - 3, y2 = Y(rb(xc)) + 3, ym = (y1 + y2) / 2;
    $('#roofBreak').setAttribute('d', 'M' + X(xc) + ' ' + y1.toFixed(1) + 'V' + (ym - 3).toFixed(1) + 'l3 2l-6 2l3 2V' + y2.toFixed(1));
    var g = $('#gutter'); g.setAttribute('cx', X(-D - 0.1)); g.setAttribute('cy', Y(H + 0.06));

    // 雨の降る空気の形(乾く三角形を除く)
    var air = [[-2.7, -0.05]];
    var xg = -D + H * t;
    if (hw > 0) air.push([0, -0.05], [0, hw], [-D, H]);
    else air.push([xg, -0.05], [-D, H]);
    var yTopExit = 4.25, xExit = tipX + (yTopExit - top0) / 0.5;
    air.push([tipX, H], [tipX, top0], [xExit, yTopExit], [-2.7, yTopExit]);
    $('#airPath').setAttribute('d', pts(air));
    $('#shadowLine').setAttribute('d', 'M' + X(-D) + ' ' + Y(H) + 'L' + (hw > 0 ? X(0) + ' ' + Y(hw) : X(xg) + ' ' + Y(0)));

    // 雨の線(角度が変わった時だけ作り直す)
    if (lastAngle !== t) {
      lastAngle = t;
      var gR = $('#expRain'); gR.innerHTML = '';
      var dy = 480, dx = t * dy, step = 15 + t * 3;
      var ns = 'http://www.w3.org/2000/svg';
      for (var x0 = -dx - 20; x0 < 520; x0 += step) {
        var ln = doc.createElementNS(ns, 'line');
        ln.setAttribute('x1', x0.toFixed(1)); ln.setAttribute('y1', -80);
        ln.setAttribute('x2', (x0 + dx).toFixed(1)); ln.setAttribute('y2', dy - 80);
        ln.style.animationDelay = (-Math.random() * 0.42).toFixed(2) + 's';
        gR.appendChild(ln);
      }
    }

    // 濡れる所(緑青)
    var wf = $('#wetFound'), fTop = Math.min(hw, BASE);
    wf.setAttribute('y', Y(fTop)); wf.setAttribute('height', (fTop * 100).toFixed(1));
    var wetTop = Math.max(hw, BASE);
    ['#wetRect'].forEach(function (s) {
      var r = $(s); r.setAttribute('y', Y(wetTop)); r.setAttribute('height', ((wetTop - BASE) * 100).toFixed(1));
    });

    // 寸法
    var yD = Y(H - 0.14);
    $('#dimD').setAttribute('d', 'M' + X(-D) + ' ' + (yD - 5) + 'v10M' + X(0) + ' ' + (yD - 5) + 'v10M' + X(-D) + ' ' + yD + 'H' + X(0));
    var tD = $('#dimDText');
    if (D < 0.9) { tD.setAttribute('text-anchor', 'end'); tD.setAttribute('x', X(-D) - 8); }
    else { tD.setAttribute('text-anchor', 'middle'); tD.setAttribute('x', X(-D / 2)); }
    var fsD = parseFloat(getComputedStyle(tD).fontSize) || 14;
    tD.setAttribute('y', (yD + 6 + fsD * 0.9).toFixed(1)); tD.textContent = '軒の出 ' + D.toFixed(1) + 'm';
    var bb = tD.getBBox(), bg = $('#dimDBg');
    bg.setAttribute('x', (bb.x - 4).toFixed(1)); bg.setAttribute('y', (bb.y - 2).toFixed(1));
    bg.setAttribute('width', (bb.width + 8).toFixed(1)); bg.setAttribute('height', (bb.height + 4).toFixed(1));
    var tH = $('#dimHText');
    if (hw > 0) {
      // 寸法線は室内の床の線のところで切る(床の線を貫かない)
      var yF = Y(BASE), dH = 'M' + X(0.3) + ' ' + Y(0) + 'V' + (hw > BASE ? (yF + 5) + 'M' + X(0.3) + ' ' + (yF - 5) + 'V' : '') + Y(hw);
      $('#dimH').setAttribute('d', dH + 'M' + (X(0.3) - 5) + ' ' + Y(hw) + 'h10');
      var fsH = parseFloat(getComputedStyle(tH).fontSize) || 15, ty = Math.min(Y(hw) + fsH + 6, Y(0) - 8);
      if (ty > yF - 6 && ty - fsH < yF + 6) ty = hw > BASE ? yF - 8 : Y(0) - 8;
      tH.setAttribute('x', X(0.36)); tH.setAttribute('y', ty.toFixed(1)); tH.textContent = '濡れる ' + f2(hw) + 'm';
    } else {
      $('#dimH').setAttribute('d', '');
      tH.setAttribute('x', X(0.36)); tH.setAttribute('y', Y(2.3)); tH.textContent = '壁は濡れない';
    }

    // 読み
    $('#outD').textContent = D.toFixed(1) + ' m';
    rngD.setAttribute('aria-valuetext', D.toFixed(1) + 'メートル');
    $('#outW').textContent = w.name + ' ' + w.u + ' m/s';
    rngW.setAttribute('aria-valuetext', w.name + ' 風速' + w.u + 'メートル');
    $('#resH').textContent = f2(hw);
    $('#resSub').textContent = hw > BASE ? '漆喰の壁の ' + Math.round((hw - BASE) / (H - BASE) * 100) + '% が濡れる'
      : hw > 0 ? '漆喰の壁は濡れない(基礎だけ)' : '壁は濡れない(0%)';
    $('#resA').textContent = ang.toFixed(1) + '°';
    var f = f2(H) + ' − ' + f2(D) + ' × 6 ÷ ' + w.u + ' = ' + f2(r2(raw)).replace('-', '−');
    if (raw <= 0) f += ' → 0';
    $('#formula').textContent = f;
  }
  // 狭い画面では図の字を、画面の上で 13px 以上に保つ
  function fitExpText() {
    var k = svg.getBoundingClientRect().width / 500;
    if (k > 0) svg.style.setProperty('--f13', Math.max(13, 13 / k).toFixed(1) + 'px');
    updateExp();
  }
  window.addEventListener('resize', fitExpText);
  // つまみの上で縦に送った時は、値を変えない
  [rngD, rngW].forEach(function (r) {
    var sx = 0, sy = 0, sv = '';
    r.addEventListener('touchstart', function (e) { var t0 = e.touches[0]; sx = t0.clientX; sy = t0.clientY; sv = r.value; }, { passive: true });
    r.addEventListener('touchmove', function (e) {
      var t0 = e.touches[0], dx = Math.abs(t0.clientX - sx), dy = Math.abs(t0.clientY - sy);
      if (dy > 8 && dy > dx && r.value !== sv) { r.value = sv; updateExp(); }
    }, { passive: true });
  });
  rngD.addEventListener('input', updateExp);
  rngW.addEventListener('input', updateExp);
  fitExpText();

  /* 画面に入っている間だけ、図の雨と雨量の棒を動かす */
  var bars = $('#bars');
  $$('li', bars).forEach(function (li, i) {
    li.style.setProperty('--h', (+li.getAttribute('data-mm') / 450).toFixed(3));
    li.querySelector('.bar').style.setProperty('--i', i);
    li.querySelector('.bar-w').style.setProperty('--i', i);
  });
  if ('IntersectionObserver' in window) {
    var io2 = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (en.target === svg) svg.classList.toggle('play', en.isIntersecting && !RM);
        else if (en.isIntersecting) { bars.classList.add('in'); io2.unobserve(bars); }
      });
    }, { threshold: 0.2 });
    io2.observe(svg); io2.observe(bars);
  } else { bars.classList.add('in'); }

  /* ================= 施工例の詳しい説明 ================= */
  var dlg = $('#dlg'), dlgMedia = $('#dlgMedia'), dlgBody = $('#dlgBody');
  var lastBtn = null, lastY = 0, lastW = 0, lastVH = 0;
  $$('.work-btn').forEach(function (btn) {
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.addEventListener('click', function () {
      lastBtn = btn; lastY = window.scrollY; lastW = window.innerWidth; lastVH = window.innerHeight;
      var art = btn.closest('.work');
      var ph = art.querySelector('.ph').cloneNode(true);
      var im = ph.querySelector('img'); if (im) im.removeAttribute('loading');
      ph.style.aspectRatio = '';
      dlgMedia.innerHTML = ''; dlgMedia.appendChild(ph);
      dlgBody.innerHTML = '';
      dlgBody.appendChild(doc.getElementById('work-' + btn.getAttribute('data-work')).content.cloneNode(true));
      var t = dlgBody.querySelector('.d-title'); if (t) t.id = 'dlgTitle';
      html.classList.add('dlg-open');
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
      $('.dlg-in').scrollTop = 0;
      $('#dlgClose').focus({ preventScroll: true });
    });
  });
  function restore() {
    html.classList.remove('dlg-open');
    // 開いている間に画面の大きさが変わったら、押したボタンが画面の中ほどに来る位置へ戻す
    if (lastBtn && (window.innerWidth !== lastW || window.innerHeight !== lastVH)) {
      var br = lastBtn.getBoundingClientRect();
      lastY = Math.max(0, window.scrollY + br.top - window.innerHeight / 2);
    }
    window.scrollTo({ top: lastY, behavior: 'instant' });
    if (lastBtn) lastBtn.focus({ preventScroll: true });
    requestAnimationFrame(function () { if (Math.abs(window.scrollY - lastY) > 1) window.scrollTo({ top: lastY, behavior: 'instant' }); });
  }
  dlg.addEventListener('close', restore);
  $('#dlgClose').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });

  /* ================= 相談の欄 ================= */
  var form = $('#form');
  function toHalf(s) {
    return s.replace(/[！-～]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
      .replace(/[‐-―−ーｰ﹣]/g, '-')
      .replace(/[\s　]/g, '');
  }
  function checkContact(v) {
    var s = toHalf(v || '');
    if (!s) return '電話番号かメールアドレスを書いてください。';
    if (s.indexOf('@') >= 0) {
      return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s) ? '' : 'メールアドレスの形を確かめてください(例:name@example.jp)。';
    }
    var digits = s.replace(/^\+81[-(]?0?/, '0').replace(/[-()+.]/g, '');
    if (!/^\d+$/.test(digits)) return '電話番号は数字で書いてください。メールなら @ を入れてください。';
    if (digits.length < 10 || digits.length > 11) return '電話番号のけた数を確かめてください(市外局番から 10 けたか 11 けた)。';
    return '';
  }
  var rules = [
    { name: 'お名前', el: $('#fName'), err: $('#eName'), test: function (v) { return v.trim() ? '' : 'お名前を書いてください。'; } },
    { name: '電話かメール', el: $('#fTel'), err: $('#eTel'), test: checkContact },
    { name: '相談の内容', el: $('#fMsg'), err: $('#eMsg'), test: function (v) { return v.trim() ? '' : '相談の内容を書いてください。ひとことで大丈夫です。'; } }
  ];
  function setErr(r, msg) {
    if (msg) { r.err.textContent = msg; r.err.hidden = false; r.el.setAttribute('aria-invalid', 'true'); }
    else { r.err.textContent = ''; r.err.hidden = true; r.el.removeAttribute('aria-invalid'); }
  }
  rules.forEach(function (r) {
    r.el.addEventListener('input', function () { if (r.el.getAttribute('aria-invalid')) setErr(r, r.test(r.el.value)); });
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = [];
    rules.forEach(function (r) { var m = r.test(r.el.value); setErr(r, m); if (m) bad.push(r); });
    var sum = $('#eSum');
    if (bad.length) {
      var empty = bad.filter(function (r) { return !r.el.value.trim(); }).map(function (r) { return r.name; });
      var msg = empty.length ? empty.join('・') + 'が、まだ書かれていません。' : '';
      if (bad.some(function (r) { return r.el.value.trim(); })) msg += '電話かメールの形を確かめてください。';
      sum.textContent = msg;
      sum.hidden = false;
      var first = bad[0].el;
      first.focus({ preventScroll: true });
      // 欄とその下のエラー文がまとめて画面に入るように
      var r = first.getBoundingClientRect(), er = bad[0].err.getBoundingClientRect();
      var hd = parseFloat(getComputedStyle(html).getPropertyValue('--hd')) || 64;
      var sr = sum.getBoundingClientRect();
      // まとめの文を帯のすぐ下へ。その下に最初の欄が来る
      window.scrollTo({ top: window.scrollY + sr.top - hd - 16, behavior: RM ? 'auto' : 'smooth' });
      return;
    }
    sum.hidden = true;
    form.hidden = true;
    var done = $('#done');
    done.hidden = false;
    done.focus({ preventScroll: true });
    var dr = done.getBoundingClientRect();
    if (dr.top < 80 || dr.bottom > vh) window.scrollTo({ top: window.scrollY + dr.top - vh * 0.3, behavior: RM ? 'auto' : 'smooth' });
  });

  /* ================= はじめ ================= */
  var mTimer = 0;
  function remeasure() { clearTimeout(mTimer); mTimer = setTimeout(measure, 120); }
  window.addEventListener('resize', remeasure);
  window.addEventListener('load', function () {
    measure();
    // 送りの途中で写真を開かなくて済むよう、読み込みが済んだら先に用意しておく
    setTimeout(function () {
      $$('img[loading="lazy"]').forEach(function (im) {
        im.loading = 'eager';
        if (im.decode) im.decode().catch(function () {});
      });
    }, 1200);
  });
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(measure);
  if ('ResizeObserver' in window) {
    var lastH = 0;
    new ResizeObserver(function () { var h = html.scrollHeight; if (h !== lastH) { lastH = h; remeasure(); } }).observe(body);
  }
  measure();
  started = 0; tNow = 0;
  start();

  function onRM() {
    RM = !!mqRM.matches;
    html.classList.toggle('rm', RM);
    if (RM) { stop(); drawStatic(); svg.classList.remove('play'); rvs.forEach(function (h) { h.classList.add('in'); }); }
    else start();
  }
  if (mqRM.addEventListener) mqRM.addEventListener('change', onRM);
  else if (mqRM.addListener) mqRM.addListener(onRM);
  void mqSP;
})();
