/* 白樺設計工務 — 動きと計算 */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var INK = '#141414', ACC = '#E8501A', PAPER = '#F4F3EE';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mqMobile = window.matchMedia('(max-width: 900px)');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var minus = function (n, d) { var s = Math.abs(n).toFixed(d); return (n < -0.0001 ? '−' : (n > 0.0001 ? '+' : '')) + s; };

  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function txt(parent, x, y, s, attrs) {
    var a = attrs || {}; a.x = x; a.y = y;
    var t = el('text', a, parent); t.textContent = s; return t;
  }

  /* ---------- 目次 ---------- */
  var menuBtn = $('.hd-menu'), nav = $('#nav');
  function closeMenu() { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
  menuBtn.addEventListener('click', function () {
    var open = !nav.classList.contains('open');
    nav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    if (open) { var f = $('a', nav); if (f) f.focus(); }
  });
  $$('a', nav).forEach(function (a) { a.addEventListener('click', closeMenu); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Tab') document.documentElement.style.scrollBehavior = 'auto'; });
  document.addEventListener('pointerdown', function () { document.documentElement.style.scrollBehavior = ''; });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('open')) { closeMenu(); menuBtn.focus(); }
  });

  // 今いる区間
  var navLinks = $$('a', nav).concat([$('.hd-cta')]);
  if ('IntersectionObserver' in window) {
    var secIO = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.id;
        navLinks.forEach(function (a) {
          if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main > section[id]').forEach(function (s) { secIO.observe(s); });
  }

  /* ---------- 開幕:数字 ---------- */
  var cnt = $('.hero-title [data-count]');
  if (cnt && !reduce) {
    var to = +cnt.getAttribute('data-count'), t0 = null;
    cnt.textContent = '0';
    var step = function (ts) {
      if (t0 === null) t0 = ts;
      var k = clamp((ts - t0 - 350) / 1300, 0, 1);
      var v = Math.round(to * ease(k));
      cnt.textContent = v === 0 ? '0' : minus(v, 0);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- 出てくる区間 ---------- */
  var revealIO = null;
  if ('IntersectionObserver' in window && !reduce) {
    revealIO = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); revealIO.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    $$('.reveal, .gantt').forEach(function (e) { revealIO.observe(e); });
  } else {
    $$('.reveal, .gantt').forEach(function (e) { e.classList.add('in'); });
  }

  /* ======================================================
     ① 壁の断面
     ====================================================== */
  var LAYERS = [
    { n: '外装 カラマツ板', s: '十勝産', mm: 18, kind: 'clad' },
    { n: '通気層', s: '縦胴縁 18×45', mm: 18, kind: 'air' },
    { n: '透湿防水シート', s: '', mm: 0.2, kind: 'wrb' },
    { n: '付加断熱 木質繊維', s: '140 kg/㎥', mm: 100, kind: 'ins' },
    { n: '構造用面材 MDF', s: '透湿型', mm: 9, kind: 'board' },
    { n: '柱間の断熱 木質繊維', s: '柱 105 角', mm: 105, kind: 'ins2' },
    { n: '防湿気密シート', s: 'ポリエチレン', mm: 0.2, kind: 'vb' },
    { n: '配線の層', s: '横胴縁 30×45', mm: 30, kind: 'svc' },
    { n: '内装 白樺合板', s: '道産', mm: 12, kind: 'ply' }
  ];
  // 熱貫流率の計算(部位仕様表と同じ数字)
  (function calcU() {
    var Rsi = 0.11, Rse = 0.11;
    var gen = Rse + 0.100 / 0.038 + 0.009 / 0.12 + 0.105 / 0.038 + 0.09 + 0.012 / 0.16 + Rsi;
    var col = Rse + 0.100 / 0.038 + 0.009 / 0.12 + 0.105 / 0.12 + 0.09 + 0.012 / 0.16 + Rsi;
    var U = 0.83 * (1 / gen) + 0.17 * (1 / col);
    var T = LAYERS.reduce(function (a, l) { return a + l.mm; }, 0);
    $('#wallU').textContent = U.toFixed(2);
    $('#wallT').textContent = Math.round(T);
  })();

  var wall = { svg: $('#wallSvg'), layers: [], labels: [], mode: null, p: -1, top: 0, h: 1 };

  function drawLayer(g, L, t, len, s) {
    // 局所座標:u = 厚み方向(0..t)、w = 壁の長さ方向(0..len)
    var k = L.kind;
    var box = function (fill) { return el('rect', { x: 0, y: 0, width: t, height: len, fill: fill || PAPER, stroke: INK, 'stroke-width': 1.2 }, g); };
    var line = function (d, w, col, dash) {
      var a = { d: d, fill: 'none', stroke: col || INK, 'stroke-width': w || 1 };
      if (dash) a['stroke-dasharray'] = dash;
      return el('path', a, g);
    };
    var zig = function (u0, u1, w0, w1, stepW) {
      var d = 'M' + u0 + ' ' + w0, i = 0;
      for (var w = w0 + stepW / 2; w <= w1 + 0.01; w += stepW / 2) { d += 'L' + (i % 2 === 0 ? u1 : u0) + ' ' + w; i++; }
      return d;
    };
    if (k === 'clad') {
      box('#ECE9DF');
      var d = '';
      for (var u = 5; u < t - 2; u += 5) {
        d += 'M' + u + ' 0';
        for (var w = 0; w <= len; w += 24) d += 'Q' + (u + 2) + ' ' + (w + 6) + ' ' + u + ' ' + (w + 12) + 'T' + u + ' ' + (w + 24);
      }
      line(d, 0.6, 'rgba(20,20,20,.45)');
      var j = ''; for (var w2 = len * 0.38; w2 < len; w2 += len * 0.5) j += 'M0 ' + w2 + 'H' + t;
      line(j, 1.4);
    } else if (k === 'air') {
      el('rect', { x: 0, y: 0, width: t, height: len, fill: 'rgba(244,243,238,.4)', stroke: INK, 'stroke-width': 1, 'stroke-dasharray': '6 4' }, g);
      var bw = 45 * s, by = len * 0.18;
      el('rect', { x: 0, y: by, width: t, height: bw, fill: PAPER, stroke: INK, 'stroke-width': 1.2 }, g);
      line('M0 ' + by + 'L' + t + ' ' + (by + bw) + 'M' + t + ' ' + by + 'L0 ' + (by + bw), 0.8);
      // 空気の流れ(上へ)
      var fr = Math.min(t * 0.32, 8);
      el('circle', { cx: t / 2, cy: len * 0.72, r: fr, fill: PAPER, stroke: INK, 'stroke-width': 1 }, g);
      el('circle', { cx: t / 2, cy: len * 0.72, r: Math.max(1.4, fr * 0.28), fill: INK }, g);
    } else if (k === 'wrb') {
      el('rect', { x: 0, y: 0, width: t, height: len, fill: INK }, g);
    } else if (k === 'vb') {
      el('rect', { x: 0, y: 0, width: t, height: len, fill: ACC }, g);
    } else if (k === 'ins' || k === 'ins2') {
      box('#F1EEE6');
      var step = Math.max(14, t * 0.22);
      if (k === 'ins') {
        line(zig(3, t - 3, 2, len - 2, step), 0.9);
      } else {
        var c0 = len * 0.48, c1 = c0 + 105 * s;
        line(zig(3, t - 3, 2, c0 - 2, step), 0.9);
        if (c1 < len - step / 2) line(zig(3, t - 3, c1 + 2, len - 2, step), 0.9);
        el('rect', { x: 0, y: c0, width: t, height: Math.min(c1, len) - c0, fill: PAPER, stroke: INK, 'stroke-width': 1.6 }, g);
        line('M0 ' + c0 + 'L' + t + ' ' + Math.min(c1, len) + 'M' + t + ' ' + c0 + 'L0 ' + Math.min(c1, len), 0.9);
      }
    } else if (k === 'board') {
      box('#E6E2D6');
      var h = '';
      for (var w3 = -t; w3 < len; w3 += 5) h += 'M0 ' + (w3 + t) + 'L' + t + ' ' + w3;
      line(h, 0.5, 'rgba(20,20,20,.55)');
    } else if (k === 'svc') {
      el('rect', { x: 0, y: 0, width: t, height: len, fill: 'rgba(244,243,238,.4)', stroke: INK, 'stroke-width': 1 }, g);
      el('rect', { x: 2, y: 3, width: t - 4, height: len - 6, fill: 'none', stroke: INK, 'stroke-width': 0.8, 'stroke-dasharray': '8 5' }, g);
      el('circle', { cx: t / 2, cy: len * 0.7, r: Math.min(t * 0.18, 7), fill: 'none', stroke: INK, 'stroke-width': 1.1 }, g);
    } else if (k === 'ply') {
      box('#EFE7D6');
      var p = ''; for (var u2 = t / 3; u2 < t - 0.5; u2 += t / 3) p += 'M' + u2 + ' 0V' + len;
      line(p, 0.6);
    }
  }

  function buildWall() {
    var svg = wall.svg;
    var mobile = mqMobile.matches;
    var mode = mobile ? 'v' : 'h';
    if (mode === wall.mode) return;
    wall.mode = mode;
    while (svg.lastChild && svg.lastChild.nodeName !== 'title') svg.removeChild(svg.lastChild);
    wall.layers = []; wall.labels = [];

    var W = mobile ? 400 : 1400, H = mobile ? 560 : 900;
    var s = mobile ? 0.98 : 2;          // 1 mm あたりの px
    var gap = mobile ? 21 : 70;         // 離れる幅
    var len = mobile ? 165 : 540;       // 見せる壁の長さ
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('preserveAspectRatio', mobile ? 'xMidYMin meet' : 'xMidYMid meet');

    var th = LAYERS.map(function (l) { return Math.max(l.mm * s, 3); });
    var total = th.reduce(function (a, b) { return a + b; }, 0);
    var spread = total + gap * (LAYERS.length - 1);
    var u0, w0;
    if (!mobile) { u0 = (W - spread) / 2; w0 = 180; } else { u0 = 26; w0 = 18; }

    // 局所 → 画面:横なら (u,w)→(x,y)。縦なら (u,w)→(y,x)
    var stage = el('g', { transform: mobile ? 'matrix(0 1 1 0 ' + w0 + ' ' + u0 + ')' : 'translate(' + u0 + ' ' + w0 + ')' }, svg);
    // 切断線(壁の上下の波線)
    var acc = 0;
    var centers = [];
    LAYERS.forEach(function (L, i) {
      var g = el('g', { 'class': 'wl' }, stage);
      var inner = el('g', { transform: 'translate(' + acc + ' 0)' }, g);
      drawLayer(inner, L, th[i], len, s);
      wall.layers.push({ g: g, i: i });
      centers.push(acc + th[i] / 2);
      acc += th[i];
    });
    // 屋外・室内の札
    var lab = el('g', { 'font-size': mobile ? 12 : 15, fill: INK }, svg);
    var outG = el('g', {}, lab), inG = el('g', {}, lab);
    if (!mobile) {
      txt(outG, u0 - 14, w0 + len / 2 - 6, '屋外', { 'text-anchor': 'end', 'font-weight': 700 });
      txt(outG, u0 - 14, w0 + len / 2 + 16, '−25℃', { 'text-anchor': 'end', 'class': 't-mm', fill: INK });
      txt(inG, u0 + total + 14, w0 + len / 2 - 6, '室内', { 'font-weight': 700 });
      txt(inG, u0 + total + 14, w0 + len / 2 + 16, '20℃', { 'class': 't-mm', fill: INK });
    } else {
      txt(outG, w0, u0 - 9, '屋外 −25℃', { 'font-weight': 700 });
      txt(inG, w0, u0 + total + 18, '室内 20℃', { 'font-weight': 700 });
    }
    wall.ends = [{ g: outG, i: 0 }, { g: inG, i: LAYERS.length - 1, shift: total }];

    // 引き出し線と札
    LAYERS.forEach(function (L, i) {
      var g = el('g', { 'class': 'wlab', opacity: 0 }, svg);
      var c = centers[i];
      var col = INK, dotCol = L.kind === 'vb' ? ACC : INK;
      if (!mobile) {
        var x = u0 + c;
        var tier = i % 4; // 0 上A 1 下A 2 上B 3 下B
        var top = tier === 0 || tier === 2;
        var ty = tier === 0 ? 58 : tier === 2 ? 118 : tier === 1 ? 790 : 850;
        var end = i >= 7;
        var dotY = top ? w0 + 22 : w0 + len - 22;
        el('circle', { cx: x, cy: dotY, r: 3.5, fill: dotCol }, g);
        el('path', { d: 'M' + x + ' ' + dotY + 'V' + (top ? ty + 10 : ty - 34), stroke: col, 'stroke-width': 1, fill: 'none' }, g);
        el('path', { d: 'M' + x + ' ' + (top ? ty + 10 : ty - 34) + 'h' + (end ? -10 : 10), stroke: col, 'stroke-width': 1 }, g);
        var tx = x + (end ? -14 : 14), anc = end ? 'end' : 'start';
        txt(g, tx, top ? ty : ty - 24, L.n, { 'font-size': 16, 'font-weight': 700, 'text-anchor': anc, fill: col });
        var t2 = txt(g, tx, top ? ty + 22 : ty - 2, '', { 'font-size': 14, 'text-anchor': anc, 'class': 't-mm', fill: col });
        var ts = el('tspan', { 'font-weight': 500 }, t2); ts.textContent = (L.mm < 1 ? L.mm.toFixed(1) : L.mm) + ' mm';
        if (L.s) { var ts2 = el('tspan', { fill: 'rgba(20,20,20,.6)', dx: 10 }, t2); ts2.textContent = L.s; }
      } else {
        var y = u0 + c;
        var x1 = w0 + len - 16, x2 = w0 + len + 18;
        el('circle', { cx: x1, cy: y, r: 2.6, fill: dotCol }, g);
        el('path', { d: 'M' + x1 + ' ' + y + 'H' + x2, stroke: col, 'stroke-width': 1 }, g);
        var tt = txt(g, x2 + 5, y + 4.5, '', { 'font-size': 12.5, fill: col });
        var a1 = el('tspan', { 'font-weight': 700 }, tt); a1.textContent = L.n.replace(' 木質繊維', '').replace(' MDF', '');
        var a2 = el('tspan', { 'class': 't-mm', dx: 6 }, tt); a2.textContent = (L.mm < 1 ? L.mm.toFixed(1) : L.mm);
      }
      wall.labels.push(g);
    });
    wall.p = -1;
    measure();
    updateWall(true);
  }

  var wallTrack = $('.wall-track'), wallTotal = $('.wall-total'), hintBar = $('.wall-hint-bar span');
  var gapNow = function () { return wall.mode === 'v' ? 21 : 70; };
  function wallProgress() {
    if (reduce) return 1;
    var y = window.scrollY - wall.top;
    return clamp(y / wall.h, 0, 1);
  }
  function updateWall(force) {
    var p = wallProgress();
    if (!force && Math.abs(p - wall.p) < 0.0005) return;
    wall.p = p;
    var sep = ease(clamp((p - 0.04) / 0.5, 0, 1));
    var G = gapNow();
    var mid = (LAYERS.length - 1) / 2;
    wall.layers.forEach(function (o) {
      var off = o.i * G * sep;
      o.off = off;
      o.g.style.transform = 'translate(' + off.toFixed(2) + 'px,0)';
    });
    var vertical = wall.mode === 'v';
    wall.labels.forEach(function (g, i) {
      var off = wall.layers[i].off;
      var a = clamp((p - (0.16 + i * 0.062)) / 0.07, 0, 1);
      g.style.opacity = a.toFixed(3);
      g.style.transform = vertical ? 'translate(0,' + off.toFixed(2) + 'px)' : 'translate(' + off.toFixed(2) + 'px,0)';
    });
    if (wall.ends) {
      var first = wall.layers[0].off, last = wall.layers[LAYERS.length - 1].off;
      wall.ends[0].g.style.transform = vertical ? 'translate(0,' + first + 'px)' : 'translate(' + first + 'px,0)';
      wall.ends[1].g.style.transform = vertical ? 'translate(0,' + last + 'px)' : 'translate(' + last + 'px,0)';
    }
    wallTotal.classList.toggle('on', p > 0.82);
    if (hintBar) hintBar.style.transform = 'scaleX(' + p.toFixed(3) + ')';
    void mid;
  }

  /* ---------- 送りに連動するもの ---------- */
  var scaleBar = $('.hd-scale span'), docH = 1;
  function measure() {
    var r = wallTrack.getBoundingClientRect();
    wall.top = r.top + window.scrollY - (mqMobile.matches ? 56 : 64);
    wall.h = Math.max(1, wallTrack.offsetHeight - (window.innerHeight - (mqMobile.matches ? 56 : 64)));
    docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  }
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      updateWall(false);
      scaleBar.style.transform = 'scaleX(' + clamp(window.scrollY / docH, 0, 1).toFixed(4) + ')';
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  var rT;
  window.addEventListener('resize', function () {
    clearTimeout(rT);
    rT = setTimeout(function () { buildWall(); buildChart(); measure(); updateWall(true); onScroll(); }, 120);
  });
  window.addEventListener('load', function () { measure(); onScroll(); });

  /* ======================================================
     ② 外の気温
     ====================================================== */
  var A = 380, V = 300, GAIN = 0.5, UNIT = 4.0;
  var HOUSES = {
    std: { UA: 0.46, C: 2.0, hr: 0, k2: 0.72, ksum: 0.8, share: { roof: .2, wall: .3, win: .4, floor: .1 } },
    'this': { UA: 0.20, C: 0.2, hr: 0.8, k2: 0.998, ksum: 0.35, share: { roof: .18, wall: .32, win: .4, floor: .1 } }
  };
  function houseCalc(h, To) {
    var qEnv = h.UA * A;
    var qVent = 0.35 * 0.5 * V * (1 - h.hr);
    var qLeak = 0.35 * (h.C / 10) * V;
    var q = qEnv + qVent + qLeak; // W/K
    var dT = 20 - To;
    var P = Math.max(0, q * dT / 1000 - GAIN);
    var t1, t2;
    if (To <= 20) { t1 = 20; t2 = To + (20 - To) * h.k2; }
    else { t1 = 20 + (To - 20) * h.ksum; t2 = t1 + (To - 20) * h.ksum * 0.25; }
    var parts = {
      roof: qEnv * h.share.roof * dT / 1000, wall: qEnv * h.share.wall * dT / 1000,
      win: qEnv * h.share.win * dT / 1000, floor: qEnv * h.share.floor * dT / 1000,
      vent: (qVent + qLeak) * dT / 1000
    };
    return { q: q, P: P, t1: t1, t2: t2, parts: parts };
  }
  function warm(T) { return (0.04 + clamp((T + 5) / 27, 0, 1) * 0.3).toFixed(3); }

  var houseEls = $$('.house').map(function (box) {
    var svg = $('.house-svg', box);
    var key = box.getAttribute('data-house');
    var o = { box: box, key: key, svg: svg, nums: {} };
    $$('[data-k]', box).forEach(function (e) { o.nums[e.getAttribute('data-k')] = e; });
    // 断面図
    var snowG = el('path', { fill: PAPER, stroke: INK, 'stroke-width': 1, 'stroke-dasharray': '2 3' }, svg);
    var roofSnow = el('path', { fill: PAPER, stroke: INK, 'stroke-width': 1, 'stroke-dasharray': '2 3' }, svg);
    o.snow = snowG; o.roofSnow = roofSnow;
    el('path', { d: 'M0 322H560', stroke: INK, 'stroke-width': 2 }, svg);
    o.fHouse = el('path', { d: 'M150 300V86L410 125V300Z', fill: ACC, 'fill-opacity': 0.2 }, svg);
    o.fLiv = el('rect', { x: 150, y: 205, width: 150, height: 95, fill: ACC, 'fill-opacity': 0.3 }, svg);
    o.f2 = el('path', { d: 'M280 195V107L410 125V195Z', fill: ACC, 'fill-opacity': 0.3 }, svg);
    var thick = key === 'this' ? 9 : 4;
    var shell = 'M150 300V86M410 300V125M130 300H430M150 195H410M120 80L440 128';
    el('path', { d: shell, stroke: INK, 'stroke-width': 2, fill: 'none' }, svg);
    el('path', { d: 'M' + (150 - thick) + ' 300V' + (84 - thick / 3) + 'M' + (410 + thick) + ' 300V' + (126) + 'M' + (124) + ' ' + (80 - thick) + 'L' + 444 + ' ' + (128 - thick), stroke: INK, 'stroke-width': 1, fill: 'none', 'stroke-dasharray': key === 'this' ? 'none' : '4 3' }, svg);
    if (key === 'this') el('path', { d: 'M153 297V90M407 297V129', stroke: ACC, 'stroke-width': 1.6, fill: 'none' }, svg);
    el('path', { d: 'M280 195V107M300 300V205', stroke: INK, 'stroke-width': 1, fill: 'none' }, svg);
    // 基礎
    el('path', { d: 'M140 300V336H420V300', stroke: INK, 'stroke-width': 1.6, fill: 'none' }, svg);
    // 窓
    var gl = key === 'this' ? [-3, 0, 3] : [-1.5, 1.5];
    var wd = gl.map(function (g) { return 'M' + (150 + g) + ' 222V272M' + (410 + g) + ' 140V176'; }).join('');
    el('rect', { x: 140, y: 222, width: 20, height: 50, fill: PAPER }, svg);
    el('rect', { x: 400, y: 140, width: 20, height: 36, fill: PAPER }, svg);
    el('path', { d: wd, stroke: INK, 'stroke-width': 1, fill: 'none' }, svg);
    // 暖房
    el('rect', { x: 166, y: 278, width: 34, height: 18, fill: PAPER, stroke: INK, 'stroke-width': 1.4 }, svg);
    o.heat = el('path', { d: 'M174 272c-4-6 4-8 0-14M183 272c-4-6 4-8 0-14M192 272c-4-6 4-8 0-14', stroke: ACC, 'stroke-width': 1.4, fill: 'none' }, svg);
    txt(svg, 183, 291, '暖', { 'font-size': 11, 'text-anchor': 'middle', fill: INK, 'font-family': 'IBM Plex Sans JP, sans-serif' });
    // 室温
    o.tLiv = txt(svg, 225, 262, '', { 'class': 'rt', 'font-size': 26, 'text-anchor': 'middle', fill: INK, 'font-weight': 500 });
    txt(svg, 225, 224, '1F 居間', { 'class': 'rl', 'font-size': 14, 'text-anchor': 'middle', fill: INK });
    o.t2 = txt(svg, 345, 178, '', { 'class': 'rt', 'font-size': 26, 'text-anchor': 'middle', fill: INK, 'font-weight': 500 });
    txt(svg, 345, 136, '2F 北', { 'class': 'rl', 'font-size': 14, 'text-anchor': 'middle', fill: INK });
    o.tOut = txt(svg, 14, 34, '', { 'class': 'ro', 'font-size': 20, fill: INK });
    // 熱の矢印(位置、向き)
    var defs = [
      { k: 'roof', x: 220, y: 70, dx: 0, dy: -1 },
      { k: 'wall', x: 410, y: 250, dx: 1, dy: 0 },
      { k: 'win', x: 140, y: 247, dx: -1, dy: 0 },
      { k: 'floor', x: 360, y: 336, dx: 0, dy: 1 },
      { k: 'vent', x: 420, y: 158, dx: 1, dy: 0 }
    ];
    o.arrows = defs.map(function (d) {
      var p = el('path', { fill: ACC, 'fill-opacity': 0.9 }, svg);
      var t = txt(svg, 0, 0, '', { 'class': 'al', 'font-size': 14, fill: INK });
      return { d: d, p: p, t: t };
    });
    return o;
  });
  var NAMES = { roof: '屋根', wall: '壁', win: '窓', floor: '床', vent: '換気・隙間' };
  function arrowPath(x, y, dx, dy, w, len) {
    // 太さ w の矢印。根本 (x,y) から (dx,dy) の向きへ
    var hw = w / 2, head = Math.max(8, w * 0.9), hh = hw + 5;
    var px = -dy, py = dx; // 直角
    var ex = x + dx * (len - head), ey = y + dy * (len - head);
    var tx = x + dx * len, ty = y + dy * len;
    var pts = [
      [x + px * hw, y + py * hw], [ex + px * hw, ey + py * hw], [ex + px * hh, ey + py * hh],
      [tx, ty], [ex - px * hh, ey - py * hh], [ex - px * hw, ey - py * hw], [x - px * hw, y - py * hw]
    ];
    return 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L') + 'Z';
  }
  var range = $('#tempRange'), out = $('#tempOut');
  function updateTemp() {
    var To = +range.value;
    out.innerHTML = minus(To, 0) + '<small>℃</small>';
    range.setAttribute('aria-valuetext', '外の気温 ' + (To < 0 ? 'マイナス' : '') + Math.abs(To) + '度');
    var snow = clamp(-To, 0, 25) * 0.7;
    houseEls.forEach(function (o) {
      var h = HOUSES[o.key], r = houseCalc(h, To);
      o.nums.p.textContent = r.P.toFixed(1);
      o.nums.t1.textContent = r.t1.toFixed(1);
      o.nums.t2.textContent = r.t2.toFixed(1);
      o.nums.bar.style.transform = 'scaleX(' + clamp(r.P / 12, 0, 1).toFixed(3) + ')';
      var units = r.P / UNIT;
      o.nums.units.textContent = r.P <= 0.05 ? '暖房は使わない' :
        (units <= 1 ? '寒冷地エアコン 1 台で足りる(能力の ' + Math.round(units * 100) + '%)' :
          '寒冷地エアコン ' + units.toFixed(1) + ' 台分。1 台では足りない');
      o.tLiv.textContent = r.t1.toFixed(1) + '℃';
      o.t2.textContent = r.t2.toFixed(1) + '℃';
      o.tOut.textContent = '外 ' + minus(To, 0) + '℃';
      var sp = $('[data-s="' + o.key + '-p"]'), st = $('[data-s="' + o.key + '-t"]');
      if (sp) { sp.textContent = r.P.toFixed(1); st.textContent = r.t2.toFixed(1); }
      o.fLiv.setAttribute('fill-opacity', warm(r.t1));
      o.f2.setAttribute('fill-opacity', warm(r.t2));
      o.fHouse.setAttribute('fill-opacity', warm((r.t1 + r.t2) / 2));
      o.heat.style.opacity = r.P > 0.05 ? 1 : 0;
      o.snow.setAttribute('d', snow > 0.5 ? 'M0 322V' + (322 - snow) + 'Q70 ' + (320 - snow * 1.2) + ' 130 ' + (322 - snow) + 'V322ZM430 322V' + (322 - snow) + 'Q500 ' + (320 - snow * 1.3) + ' 560 ' + (322 - snow) + 'V322Z' : '');
      o.roofSnow.setAttribute('d', snow > 0.5 ? 'M120 80L440 128L440 ' + (128 - snow) + 'L120 ' + (80 - snow) + 'Z' : '');
      o.arrows.forEach(function (a) {
        var kw = r.parts[a.d.k];
        var sign = kw >= 0 ? 1 : -1;
        var w = clamp(Math.abs(kw) * 7, 0, 30);
        var len = 34 + w * 0.6;
        if (Math.abs(kw) < 0.02) { a.p.setAttribute('d', ''); a.t.textContent = ''; return; }
        var x = a.d.x, y = a.d.y, dx = a.d.dx * sign, dy = a.d.dy * sign;
        if (sign < 0) { x = a.d.x + a.d.dx * len; y = a.d.y + a.d.dy * len; }
        a.p.setAttribute('d', arrowPath(x, y, dx, dy, Math.max(w, 1.5), len));
        var lx = a.d.x + a.d.dx * (len + 8), ly = a.d.y + a.d.dy * (len + 8);
        if (a.d.dy !== 0) { lx = a.d.x + 14 + w / 2; ly = a.d.y + a.d.dy * (len * 0.55) + 4; }
        a.t.setAttribute('x', lx.toFixed(1)); a.t.setAttribute('y', (a.d.dx !== 0 ? ly - 12 - w / 2 : ly).toFixed(1));
        a.t.setAttribute('text-anchor', a.d.dx < 0 ? 'end' : 'start');
        if (a.d.dx < 0) a.t.setAttribute('x', (a.d.x - 2).toFixed(1));
        if (a.d.dx > 0) a.t.setAttribute('x', (a.d.x + 2).toFixed(1));
        a.t.textContent = (a.d.k === 'vent' && mqMobile.matches ? '換気' : NAMES[a.d.k]) + ' ' + Math.abs(kw).toFixed(1);
      });
    });
  }
  var tPend = false;
  range.addEventListener('input', function () {
    if (tPend) return; tPend = true;
    requestAnimationFrame(function () { tPend = false; updateTemp(); });
  });
  updateTemp();

  /* ======================================================
     ③ 計器と記録
     ====================================================== */
  // 測定の記録(架空)。2014 年から全棟。年ごとに [完成, 工事中]。施工例 W-01〜06 の値もこの中にある
  var REC = [
    /* 2014 */ [[0.13, 0.21], [0.14, 0.20], [0.12, 0.17], [0.16, 0.23], [0.19, 0.23]],
    /* 2015 */ [[0.17, 0.30], [0.14, 0.19], [0.13, 0.16], [0.13, 0.24], [0.16, 0.35], [0.17, 0.27]],
    /* 2016 */ [[0.18, 0.28], [0.14, 0.19], [0.16, 0.22], [0.12, 0.18], [0.16, 0.20], [0.15, 0.18]],
    /* 2017 */ [[0.16, 0.24], [0.15, 0.19], [0.14, 0.21], [0.13, 0.28], [0.12, 0.15], [0.16, 0.21], [0.16, 0.20]],
    /* 2018 */ [[0.12, 0.23], [0.10, 0.32], [0.15, 0.31], [0.17, 0.22], [0.13, 0.26], [0.12, 0.19], [0.12, 0.15]],
    /* 2019 */ [[0.14, 0.35], [0.17, 0.28], [0.14, 0.27], [0.14, 0.22], [0.13, 0.25], [0.15, 0.17], [0.13, 0.19]],
    /* 2020 */ [[0.15, 0.20], [0.10, 0.21], [0.14, 0.16], [0.16, 0.30], [0.10, 0.12], [0.13, 0.21], [0.10, 0.12]],
    /* 2021 */ [[0.16, 0.20], [0.11, 0.13], [0.10, 0.24], [0.18, 0.24], [0.10, 0.18], [0.10, 0.16], [0.07, 0.11]],
    /* 2022 */ [[0.10, 0.15], [0.07, 0.10], [0.09, 0.11], [0.15, 0.28], [0.13, 0.22], [0.15, 0.19], [0.13, 0.20]],
    /* 2023 */ [[0.14, 0.17], [0.12, 0.14], [0.14, 0.19], [0.10, 0.16], [0.08, 0.14], [0.09, 0.18]],
    /* 2024 */ [[0.11, 0.19], [0.12, 0.35], [0.10, 0.15], [0.12, 0.21], [0.06, 0.10], [0.14, 0.28], [0.09, 0.20]],
    /* 2025 */ [[0.07, 0.11], [0.06, 0.15], [0.08, 0.27], [0.09, 0.13], [0.06, 0.21], [0.13, 0.28]],
    /* 2026 */ [[0.06, 0.21], [0.11, 0.16], [0.09, 0.14], [0.07, 0.20], [0.11, 0.23], [0.12, 0.14]]
  ];
  var DATA = [], no = 0;
  REC.forEach(function (row, yi) {
    row.forEach(function (v, j) { no++; DATA.push({ no: no, year: 2014 + yi, j: j, c: row.length, fin: v[0], mid: v[1] }); });
  });
  var avg = DATA.reduce(function (a, d) { return a + d.fin; }, 0) / DATA.length;
  var mx = DATA.reduce(function (a, d) { return Math.max(a, d.fin); }, 0);
  var cRoll = $('.r-c .roll');
  cRoll.setAttribute('data-to', avg.toFixed(2)); cRoll.textContent = avg.toFixed(2);
  var cMax = $('#cMax'); if (cMax) cMax.textContent = mx.toFixed(2);

  var chartSvg = $('#chart'), tip = $('#chartTip'), chartMode = null, chartShown = false;
  function buildChart() {
    var mobile = mqMobile.matches;
    var mode = mobile ? 'v' : 'h';
    if (mode === chartMode) return;
    chartMode = mode;
    while (chartSvg.lastChild && chartSvg.lastChild.nodeName !== 'title') chartSvg.removeChild(chartSvg.lastChild);
    var W = 1000, H = mobile ? 760 : 520, L = mobile ? 120 : 76, Rm = mobile ? 190 : 110, T = mobile ? 70 : 40, B = mobile ? 100 : 54;
    var fs = mobile ? 36 : 15;
    chartSvg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var X = function (yr) { return L + (yr - 2014) / 13 * (W - L - Rm); };
    var Y = function (v) { return H - B - v / 0.45 * (H - B - T); };
    var g = el('g', {}, chartSvg);
    for (var v = 0; v <= 0.401; v += 0.1) {
      el('path', { d: 'M' + L + ' ' + Y(v) + 'H' + (W - Rm), stroke: 'rgba(20,20,20,.14)', 'stroke-width': 1 }, g);
      txt(g, L - 10, Y(v) + fs * 0.35, v.toFixed(1), { 'font-size': fs, 'text-anchor': 'end', fill: INK });
    }
    for (var yr = 2014; yr <= 2026; yr++) {
      el('path', { d: 'M' + X(yr) + ' ' + (H - B) + 'v8', stroke: INK }, g);
      if (!mobile || yr % 3 === 2) txt(g, X(yr + 0.5), H - B + fs + 12, String(yr), { 'font-size': fs, 'text-anchor': 'middle', fill: INK });
    }
    el('path', { d: 'M' + L + ' ' + T + 'V' + (H - B) + 'H' + (W - Rm), stroke: INK, 'stroke-width': 1.5, fill: 'none' }, g);
    txt(g, L, T - 14, 'C値 ㎠/㎡', { 'font-size': fs, fill: INK });
    el('path', { d: 'M' + L + ' ' + Y(0.2) + 'H' + (W - Rm), stroke: ACC, 'stroke-width': 2, 'stroke-dasharray': '8 6' }, g);
    txt(g, W - Rm + 10, Y(0.2) + fs * 0.35, '上限 0.2', { 'font-size': fs, fill: INK });
    el('path', { d: 'M' + L + ' ' + Y(avg) + 'H' + (W - Rm), stroke: INK, 'stroke-width': 1, 'stroke-dasharray': '2 4' }, g);
    txt(g, W - Rm + 10, Y(avg) + fs * 0.35, '平均 ' + avg.toFixed(2), { 'font-size': fs, fill: INK });
    var pts = el('g', {}, chartSvg);
    var r = mobile ? 9 : 4.6;
    DATA.forEach(function (d, i) {
      var x = X(d.year + (d.j + 0.5) / d.c);
      var p = el('g', { 'class': 'pt', 'data-i': i }, pts);
      el('path', { d: 'M' + x + ' ' + Y(d.mid) + 'V' + Y(d.fin), stroke: 'rgba(20,20,20,.3)', 'stroke-width': 1 }, p);
      el('circle', { cx: x, cy: Y(d.mid), r: r, fill: PAPER, stroke: 'rgba(20,20,20,.55)', 'stroke-width': 1.4 }, p);
      el('circle', { 'class': 'hit', cx: x, cy: Y(d.fin), r: r, fill: INK, stroke: 'transparent', 'stroke-width': mobile ? 14 : 6 }, p);
      if (!reduce) { p.style.opacity = chartShown ? 1 : 0; p.style.transition = 'opacity .4s ' + (i * 14) + 'ms'; }
    });
  }
  buildChart();
  var selPt = null;
  function showPt(p) {
    if (selPt && selPt !== p) selPt.classList.toggle('sel', false);
    selPt = p; p.classList.add('sel');
    var d = DATA[+p.getAttribute('data-i')];
    var hit = $('circle.hit', p).getBoundingClientRect(), wr = chartSvg.parentNode.getBoundingClientRect();
    tip.textContent = 'No.' + String(d.no).padStart(3, '0') + '  ' + d.year + ' 年  完成 ' + d.fin.toFixed(2) + ' / 工事中 ' + d.mid.toFixed(2);
    var half = tip.offsetWidth / 2 + 4;
    tip.style.left = clamp(hit.left + hit.width / 2 - wr.left, half, Math.max(half, wr.width - half)) + 'px';
    tip.style.top = (hit.top - wr.top) + 'px';
    tip.classList.add('on');
  }
  // 指やマウスの横の位置から、いちばん近い棟を選ぶ
  function nearPt(e) {
    var best = null, bd = 1e9;
    $$('.pt', chartSvg).forEach(function (p) {
      var r = $('circle.hit', p).getBoundingClientRect(), dx = Math.abs(r.left + r.width / 2 - e.clientX);
      if (dx < bd) { bd = dx; best = p; }
    });
    if (best) showPt(best);
  }
  chartSvg.addEventListener('pointermove', nearPt);
  chartSvg.addEventListener('pointerdown', nearPt);
  chartSvg.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { tip.classList.toggle('on', false); if (selPt) selPt.classList.toggle('sel', false); } });

  // 計器:UA の針
  var gauge = $('.gauge');
  var needle;
  (function buildGauge() {
    var cx = 160, cy = 168, R0 = 132;
    var ang = function (v) { return Math.PI - (1 - v) * Math.PI; }; // v=1 左、v=0 右
    var P = function (v, r) { var a = ang(v); return [cx + Math.cos(a) * r, cy - Math.sin(a) * r]; };
    var a0 = P(1, R0), a1 = P(0, R0);
    el('path', { d: 'M' + a0[0] + ' ' + a0[1] + 'A' + R0 + ' ' + R0 + ' 0 0 1 ' + a1[0] + ' ' + a1[1], fill: 'none', stroke: INK, 'stroke-width': 1.5 }, gauge);
    var b0 = P(0.2, R0 - 8), b1 = P(0, R0 - 8);
    el('path', { d: 'M' + b0[0] + ' ' + b0[1] + 'A' + (R0 - 8) + ' ' + (R0 - 8) + ' 0 0 1 ' + b1[0] + ' ' + b1[1], fill: 'none', stroke: ACC, 'stroke-width': 8 }, gauge);
    for (var i = 0; i <= 20; i++) {
      var v = i / 20, o = P(v, R0), n = P(v, R0 - (i % 2 ? 8 : 16));
      el('path', { d: 'M' + o[0] + ' ' + o[1] + 'L' + n[0] + ' ' + n[1], stroke: INK, 'stroke-width': i % 2 ? 0.8 : 1.4 }, gauge);
      if (i % 4 === 0) { var tp = (i === 0 || i === 20) ? [P(v, R0)[0], cy + 40] : P(v, R0 + 32); txt(gauge, tp[0], tp[1] + 9, v.toFixed(1), { 'font-size': 27, 'text-anchor': 'middle', fill: INK }); }
    }
    var m = P(0.46, R0 - 62);
    el('circle', { cx: P(0.46, R0)[0], cy: P(0.46, R0)[1], r: 3.5, fill: INK }, gauge);
    txt(gauge, m[0] - 26, m[1] + 8, '基準 0.46', { 'font-size': 26, fill: INK, 'text-anchor': 'middle' });
    needle = el('g', { 'class': 'needle' }, gauge);
    el('path', { d: 'M' + cx + ' ' + (cy + 2) + 'L' + (cx - 112) + ' ' + cy + 'L' + cx + ' ' + (cy - 2) + 'Z', fill: INK }, needle);
    el('circle', { cx: cx, cy: cy, r: 7, fill: ACC }, gauge);
    needle.style.transformOrigin = cx + 'px ' + cy + 'px';
    needle.style.transformBox = 'view-box';
    setNeedle(reduce ? 0.2 : 1.0);
  })();
  function setNeedle(v) { needle.style.transform = 'rotate(' + ((1 - v) * 180).toFixed(2) + 'deg)'; }

  // 桁の回る数字(各桁が回って止まる。止まった後の文字は値そのもの)
  function makeRoll(b) {
    var s = b.textContent.trim();
    b.textContent = '';
    var cols = [];
    s.split('').forEach(function (ch) {
      var sp = document.createElement('span');
      if (/\d/.test(ch)) { sp.className = 'dg'; sp.textContent = '0'; cols.push({ el: sp, d: +ch }); }
      else sp.textContent = ch;
      b.appendChild(sp);
    });
    b._cols = cols;
  }
  function spin(b) {
    var n = b._cols.length, t0 = null;
    var stops = b._cols.map(function (c, i) { return 700 + (n - i) * 380; });
    var step = function (ts) {
      if (t0 === null) t0 = ts;
      var el = ts - t0, live = false;
      b._cols.forEach(function (c, i) {
        var v;
        if (el >= stops[i]) v = c.d;
        else { live = true; v = (c.d + Math.floor((stops[i] - el) / 55)) % 10; }
        if (c.el.textContent !== String(v)) {
          c.el.textContent = v;
          c.el.className = 'dg';
          void c.el.offsetWidth;
          c.el.className = 'dg tick';
        }
      });
      if (live) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  var rolls = $$('.roll');
  var segs = $$('.seg span');
  if (reduce || !('IntersectionObserver' in window)) {
    segs.forEach(function (s) { s.classList.add('on'); });
    $$('.pt', chartSvg).forEach(function (p) { p.style.opacity = 1; });
  } else {
    rolls.forEach(makeRoll);
    var mIO = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        mIO.unobserve(en.target);
        var t = en.target;
        if (t.classList.contains('rec')) {
          rolls.forEach(function (b, i) { setTimeout(function () { spin(b); }, 150 + i * 180); });
          setTimeout(function () { setNeedle(0.2); }, 200);
          segs.forEach(function (s, i) { setTimeout(function () { s.classList.add('on'); }, 600 + i * 380); });
        } else {
          chartShown = true;
          $$('.pt', chartSvg).forEach(function (p) { p.style.opacity = 1; });
        }
      });
    }, { threshold: 0.3 });
    mIO.observe($('#rec'));
    mIO.observe($('.chart-wrap'));
  }

  /* ======================================================
     施工例の詳しい説明
     ====================================================== */
  var WORKS = [
    { t: '南の窓 3.6 m。冬の晴れた昼は、暖房が止まる。', p: ['芽室町の畑の縁。南に遮る物が無い敷地だったので、居間の南面に幅 3.6 m・高さ 2.2 m の木製三層ガラス窓を入れました。冬至の正午の太陽高度は約 23°。軒の出 600 mm で、冬は日を入れ、夏は切ります。', '1 年目の冬の実測では、晴れた日の 11 時から 15 時まで、暖房がほぼ止まっていました。'], rows: [['場所', '芽室町'], ['完成', '2024 年 11 月'], ['構造・規模', '木造 2 階建て'], ['延床', '118.4 ㎡'], ['UA値', '0.19 W/(㎡·K)'], ['C値', '工事中 0.21 → 完成 0.12'], ['暖房', '寒冷地エアコン 1 台/年 8.6 万円'], ['工期', '6 か月']] },
    { t: '薪ストーブ 1 台、6 kW。白樺の薪で一冬まかなう。', p: ['鹿追町の林の中。施主が自分で薪を割る家です。ストーブは居間の一角、木の梁と柱で囲った所に 1 台、出力 6 kW。足もとと背の壁の下半分は石張りで、横に白樺の薪かごを置いています。', '外気を直接ストーブに取り込む給気管を床下から引き、室内の空気を燃やさない作りにしました。気密を落とさずに薪を焚くための納まりです。'], rows: [['場所', '鹿追町'], ['完成', '2022 年 10 月'], ['構造・規模', '木造 2 階建て'], ['延床', '104.3 ㎡'], ['UA値', '0.20 W/(㎡·K)'], ['C値', '工事中 0.28 → 完成 0.15'], ['暖房', '薪ストーブ 6 kW/薪 年 4 棚'], ['工期', '6 か月']] },
    { t: '白樺を 3 本だけ切って建てた平屋。', p: ['幌内別町の白樺林。木を残すために、建物を東西に細長く 4.55 m 幅に抑え、切ったのは 3 本だけです。切った白樺は乾かして、2 年後に内装の棚板にしました。', '夏は北と南の窓を 1 か所ずつ開ければ、林の中の涼しい風が通ります。'], rows: [['場所', '幌内別町'], ['完成', '2023 年 9 月'], ['構造・規模', '木造 平屋'], ['延床', '96.1 ㎡'], ['UA値', '0.20 W/(㎡·K)'], ['C値', '工事中 0.16 → 完成 0.10'], ['暖房', '寒冷地エアコン 1 台/年 7.2 万円'], ['工期', '5 か月半']] },
    { t: '吹き抜け 5.4 m。上と下の温度の差は 1.2℃。', p: ['帯広市の住宅地。階段室を兼ねた吹き抜けの高さは 5.4 m、南の高窓から冬の低い日差しを入れ、壁と床に日だまりをつくります。', '吹き抜けの上と下の温度差は、1 年目の 1 月の実測で 1.2℃。暖房は 1 階の床下に置いたエアコン 1 台で、床のガラリから家じゅうへ温風を回します。'], rows: [['場所', '帯広市'], ['完成', '2025 年 3 月'], ['構造・規模', '木造 2 階建て'], ['延床', '132.5 ㎡'], ['UA値', '0.18 W/(㎡·K)'], ['C値', '工事中 0.13 → 完成 0.09'], ['暖房', '床下エアコン 1 台/年 9.1 万円'], ['工期', '6 か月']] },
    { t: '屋根の雪は落とさず載せておく。隣家まで 1.8 m。', p: ['帯広市 西17条の町なか。隣の家まで 1.8 m しかないため、屋根に雪止めを付けて雪を落とさず、積雪 1.4 m を載せたまま構造を計算しました。1 階はカラマツ板、2 階は塗り壁です。', '窓を減らすと暗くなるので、隣家の窓と向き合わない位置を、現地で 1 か所ずつ測って決めています。'], rows: [['場所', '帯広市 西17条'], ['完成', '2021 年 12 月'], ['構造・規模', '木造 2 階建て'], ['延床', '112.0 ㎡'], ['UA値', '0.19 W/(㎡·K)'], ['C値', '工事中 0.24 → 完成 0.18'], ['暖房', '寒冷地エアコン 1 台/年 8.4 万円'], ['工期', '6 か月半']] },
    { t: '畑の真ん中。納屋と並べ、北西の窓は小さく。', p: ['清水町の畑作農家の母屋の建て替えと、隣に建つ納屋の改修です。冬は畑を渡って北西から強い風が来るので、母屋の玄関と大きな窓は風の当たらない南東に寄せました。', '北西の面の窓は 2 か所、どちらも幅 780 mm。代わりに南東へ大きく開いています。納屋は断熱をせず、農機具と薪の置き場として屋根と外壁だけ張り替えました。'], rows: [['場所', '清水町'], ['完成', '2020 年 11 月'], ['構造・規模', '母屋 木造 2 階建て/納屋は改修'], ['延床', '母屋 128.6 ㎡'], ['UA値', '0.20 W/(㎡·K)'], ['C値', '工事中 0.30 → 完成 0.16'], ['暖房', '寒冷地エアコン 1 台/年 9.8 万円'], ['工期', '7 か月']] }
  ];
  var dlg = $('#dlg'), lastBtn = null, lastY = 0;
  function openWork(btn) {
    var i = +btn.getAttribute('data-w'), w = WORKS[i], img = $('img', btn);
    lastBtn = btn; lastY = window.scrollY;
    $('#dlgNo').textContent = 'W-0' + (i + 1) + ' / 資料';
    $('#dlgT').textContent = w.t;
    var di = $('#dlgImg');
    di.src = img.getAttribute('src'); di.alt = img.alt;
    di.width = img.width; di.height = img.height;
    di.style.objectPosition = getComputedStyle(img).objectPosition;
    di.className = i === 1 ? 'crop-w2' : '';
    $('#dlgTxt').innerHTML = w.p.map(function (p) { return '<p>' + p + '</p>'; }).join('');
    $('#dlgTbl').innerHTML = w.rows.map(function (r) { return '<tr><th>' + r[0] + '</th><td>' + r[1] + '</td></tr>'; }).join('');
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    $('#dlgClose').focus({ preventScroll: true });
    dlg.scrollTop = 0; $('.dlg-body').scrollTop = 0;
    requestAnimationFrame(function () { dlg.scrollTop = 0; $('.dlg-body').scrollTop = 0; });
  }
  $$('.work').forEach(function (b) { b.addEventListener('click', function () { openWork(b); }); });
  $('#dlgClose').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () {
    window.scrollTo({ top: lastY, behavior: 'instant' });
    if (lastBtn) lastBtn.focus({ preventScroll: true });
  });

  /* ======================================================
     問い合わせ
     ====================================================== */
  var form = $('#form'), sum = $('#formSum'), ok = $('#formOk');
  var F = [
    { el: $('#fName'), err: $('#eName'), label: 'お名前', check: function (v) { return v ? '' : 'お名前を書いてください。'; } },
    { el: $('#fTel'), err: $('#eTel'), label: '電話かメール', check: function (v) {
      if (!v) return '電話番号かメールアドレスを書いてください。';
      if (v.indexOf('@') >= 0) return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'メールアドレスの形が違うようです(例:name@example.jp)。';
      var z = v.replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); }).replace(/[ー－‐]/g, '-');
      var d = z.replace(/\D/g, '');
      if (/^\s*\+81/.test(z)) { d = d.slice(2); if (d.charAt(0) !== '0') d = '0' + d; }
      var okTel = /^\s*\+?[\d\-() ]+$/.test(z) && /^0\d{9,10}$/.test(d) && !/^(\d)\1+$/.test(d.slice(1));
      return okTel ? '' : '電話番号は 0 から始まる市外局番つきで書いてください(例:0155-00-0000)。';
    } },
    { el: $('#fMsg'), err: $('#eMsg'), label: '相談の内容', check: function (v) { return v ? '' : '相談の内容を書いてください。1 行で構いません。'; } }
  ];
  F.forEach(function (f) {
    f.el.addEventListener('input', function () {
      if (f.el.getAttribute('aria-invalid') === 'true') {
        var m = f.check(f.el.value.trim());
        f.err.textContent = m;
        if (!m) f.el.removeAttribute('aria-invalid');
      }
    });
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    ok.hidden = true;
    var bad = [];
    F.forEach(function (f) {
      var m = f.check(f.el.value.trim());
      f.err.textContent = m;
      if (m) { f.el.setAttribute('aria-invalid', 'true'); bad.push(f); } else f.el.removeAttribute('aria-invalid');
    });
    if (bad.length) {
      sum.hidden = false;
      sum.textContent = bad.length + ' か所が足りません:' + bad.map(function (f) { return f.label; }).join('、') + '。';
      bad[0].el.focus();
      return;
    }
    sum.hidden = true;
    var name = F[0].el.value.trim();
    form.reset();
    ok.hidden = false;
    ok.textContent = name + ' 様、受け付けました。2 営業日以内に設計の者からご連絡します。(このページは見本のため、実際には送っていません)';
    ok.focus();
  });

  /* ---------- 届いていない写真は枠だけ残す ---------- */
  $$('img').forEach(function (im) {
    var miss = function () { im.style.visibility = 'hidden'; };
    var ok = function () { im.style.visibility = ''; };
    if (im.complete && im.naturalWidth === 0 && im.getAttribute('loading') !== 'lazy') miss();
    im.addEventListener('error', miss);
    im.addEventListener('load', ok);
  });

  /* ---------- 始める ---------- */
  buildWall();
  measure();
  onScroll();
  if (mqMobile.addEventListener) mqMobile.addEventListener('change', function () { buildWall(); buildChart(); measure(); onScroll(); });
})();
