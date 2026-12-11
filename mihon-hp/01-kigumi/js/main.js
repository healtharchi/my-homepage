/* 樋ノ口工務店 — 動きと操作 */
(() => {
  'use strict';
  const html = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  const mqMobile = matchMedia('(max-width: 999px)');
  let reduce = mqReduce.matches;
  html.classList.toggle('rm', reduce);

  /* ───── 写真が無い時も枠を保つ ───── */
  $$('img').forEach(img => {
    const miss = () => img.classList.add('is-missing');
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) miss();
    img.addEventListener('error', miss);
    img.addEventListener('load', () => { img.classList.remove('is-missing'); });
  });

  /* ───── スマホの目次 ───── */
  const menuBtn = $('.hd__menu');
  const spnav = $('#spnav');
  const setMenu = open => {
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? '目次を閉じる' : '目次を開く');
    spnav.hidden = !open;
    if (open) $('a', spnav).focus();
  };
  menuBtn.addEventListener('click', () => setMenu(spnav.hidden));
  spnav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !spnav.hidden) { setMenu(false); menuBtn.focus(); }
  });

  /* ───── 位置の覚え書き(大きさが変わった時だけ測る) ───── */
  const kangae = $('.kangae');
  const vls = $$('.vl');
  const joto = $('.joto');
  const works = $('.works');
  const track = $('.works__track');
  const wbar = $('.works__bar');
  const nagare = $('.nagare');
  // 目次の印:上の目次と「相談する」、スマホの目次を同じ章で揃える
  const spyIds = ['kangae', 'joto', 'works', 'zairyo', 'nagare', 'kaisha', 'soudan'];
  const spySecs = spyIds.map(id => document.getElementById(id));
  const spyLinks = spyIds.map(id => $$(`.hd__nav a[href="#${id}"], .hd__cta[href="#${id}"], .spnav ol a[href="#${id}"]`));
  const allSecs = $$('main > section');
  const L = { vh: innerHeight, vw: innerWidth };
  const absTop = el => el.getBoundingClientRect().top + scrollY;

  function measure() {
    L.vh = innerHeight; L.vw = document.documentElement.clientWidth;
    L.mobile = mqMobile.matches;
    // 施工例:横の長さぶんだけ縦に送る
    if (!reduce) {
      track.style.transform = 'none';
      const maxT = Math.max(0, track.scrollWidth - L.vw);
      L.worksMax = maxT;
      works.style.height = (maxT + L.vh) + 'px';
    } else {
      works.style.height = '';
      L.worksMax = 0;
    }
    L.worksTop = absTop(works);
    L.jotoTop = absTop(joto); L.jotoH = joto.offsetHeight;
    L.kTop = absTop(kangae); L.kH = kangae.offsetHeight;
    // 縦書き:行ごとに現れる位置
    const n = vls.length;
    if (!L.mobile) {
      const run = Math.max(1, L.kH - L.vh);
      L.vlAt = vls.map((_, i) => L.kTop + run * (0.04 + 0.78 * i / (n - 1)));
    } else {
      const counter = new Map();
      L.vlAt = vls.map(v => {
        const p = v.parentElement;
        const k = counter.get(p) || 0; counter.set(p, k + 1);
        return absTop(p) - L.vh * 0.78 + k * L.vh * 0.07;
      });
    }
    L.spy = spySecs.map(s => absTop(s));
    L.secs = allSecs.map(s => ({ top: absTop(s), h: s.offsetHeight }));
    L.nTop = absTop($('.tl-wrap'));
    // 施工例:各写真の元の位置(Tab で来た時に見える所まで送るため)
    L.cards = $$('.wk', track).map(c => ({ el: c, left: c.offsetLeft, w: c.offsetWidth }));
    jotoResize();
    last = {};
  }

  /* ───── ③ 縦書き ───── */
  function updKangae(y) {
    if (reduce) return;
    vls.forEach((v, i) => v.classList.toggle('on', y >= L.vlAt[i]));
    if (!L.mobile) {
      const p = clamp((y - L.kTop + L.vh * .5) / Math.max(1, L.kH - L.vh * .5));
      kangae.style.setProperty('--kp', p.toFixed(3));
    }
  }

  /* ───── ② 上棟(軸測図を Canvas に描く) ───── */
  const cv = $('.joto__cv');
  const ctx = cv.getContext('2d');
  const timeEl = $('.joto__time');
  const countEl = $('.joto__count b');
  const jps = $$('.jp');
  const M = [];
  const add = (ph, p0, p1, w, h) => M.push({ ph, p0, p1, w, h });
  const XS = [0, 1.82, 3.64, 5.46, 7.28, 9.10, 10.92];
  const YS = [0, 3.64, 7.28];
  const D = 7.28;
  const zr = y => 3.14 + 0.445 * Math.min(y, D - y); // 屋根の面(四寸五分勾配)
  // I 土台 栗
  YS.forEach(y => add(0, [0, y, .06], [10.92, y, .06], .12, .12));
  XS.forEach(x => add(0, [x, 0, .06], [x, D, .06], .12, .12));
  // II 柱 桧
  XS.forEach(x => YS.forEach(y => {
    const corner = (x === 0 || x === 10.92) && (y === 0 || y === D);
    add(1, [x, y, .12], [x, y, 2.82], corner ? .15 : .12, corner ? .15 : .12);
  }));
  // III 梁・桁
  [0, D].forEach(y => add(2, [-.5, y, 2.955], [11.42, y, 2.955], .12, .27));
  XS.forEach(x => add(2, [x, -.12, 3.0], [x, D + .12, 3.0], .12, .24));
  add(2, [0, 3.64, 2.94], [10.92, 3.64, 2.94], .12, .24);
  // IV 小屋束・棟木・母屋
  XS.forEach(x => {
    add(3, [x, 1.82, 3.12], [x, 1.82, zr(1.82) - .105], .105, .105);
    add(3, [x, 3.64, 3.12], [x, 3.64, zr(3.64) - .18], .105, .105);
    add(3, [x, 5.46, 3.12], [x, 5.46, zr(5.46) - .105], .105, .105);
  });
  add(3, [-.5, 1.82, zr(1.82) - .0525], [11.42, 1.82, zr(1.82) - .0525], .105, .105);
  add(3, [-.5, 3.64, zr(3.64) - .09], [11.42, 3.64, zr(3.64) - .09], .12, .18);
  add(3, [-.5, 5.46, zr(5.46) - .0525], [11.42, 5.46, zr(5.46) - .0525], .105, .105);
  // V 垂木 杉 @455(両側 25 本ずつ)
  for (let i = 0; i < 25; i++) {
    const x = i * .455;
    const lo = 3.14 - .445 * .8 + .0525, hi = zr(3.64) + .0525;
    add(4, [x, -.8, lo], [x, 3.64, hi], .06, .105);
    add(4, [x, D + .8, lo], [x, 3.64, hi], .06, .105);
  }
  // 段ごとの並び順と、入る時刻
  const PH = [[.03, .19], [.19, .36], [.36, .53], [.53, .70], [.70, .88]];
  const TIMES = [null, [7 * 60, 9 * 60 + 40], [9 * 60 + 40, 12 * 60 + 30], [13 * 60 + 30, 15 * 60], [15 * 60, 17 * 60]];
  [0, 1, 2, 3, 4].forEach(ph => {
    const list = M.filter(m => m.ph === ph);
    list.sort((a, b) => (a.p0[0] + a.p1[0]) - (b.p0[0] + b.p1[0]) || (a.p0[1] - b.p0[1]));
    const [a, b] = PH[ph];
    list.forEach((m, j) => {
      m.s = a + (b - a) * .72 * (list.length > 1 ? j / (list.length - 1) : 0);
      m.d = (b - a) * .28;
    });
  });

  // 見る向き
  const A = 30 * Math.PI / 180, E = 30 * Math.PI / 180;
  const cA = Math.cos(A), sA = Math.sin(A), cE = Math.cos(E), sE = Math.sin(E);
  const V = [cE * sA, -cE * cA, sE];
  const LIGHT = (() => { const v = [-.4, -.6, .9]; const l = Math.hypot(...v); return v.map(c => c / l); })();
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const proj = p => {
    const X = p[0] * cA + p[1] * sA, Y = -p[0] * sA + p[1] * cA;
    return [X, -(p[2] * cE + Y * sE), Y * cE - p[2] * sE];
  };
  const FACES = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]];
  M.forEach(m => {
    const d = norm(sub(m.p1, m.p0));
    const up = Math.abs(d[2]) > .9 ? [1, 0, 0] : [0, 0, 1];
    const side = norm(cross(d, up)), up2 = norm(cross(side, d));
    const C = [];
    [m.p0, m.p1].forEach(e => [-1, 1].forEach(si => [-1, 1].forEach(ui => {
      C.push([e[0] + side[0] * si * m.w / 2 + up2[0] * ui * m.h / 2,
        e[1] + side[1] * si * m.w / 2 + up2[1] * ui * m.h / 2,
        e[2] + side[2] * si * m.w / 2 + up2[2] * ui * m.h / 2]);
    })));
    m.C = C;
    const ctr = [(m.p0[0] + m.p1[0]) / 2, (m.p0[1] + m.p1[1]) / 2, (m.p0[2] + m.p1[2]) / 2];
    m.depth = proj(ctr)[2];
    m.faces = FACES.map(f => {
      const fc = f.reduce((s, i) => [s[0] + C[i][0] / 4, s[1] + C[i][1] / 4, s[2] + C[i][2] / 4], [0, 0, 0]);
      const n = norm(sub(fc, ctr));
      return { f, vis: dot(n, V) > 1e-4, shade: clamp(dot(n, LIGHT), 0, 1) };
    }).filter(f => f.vis);
  });
  // 奥から手前へ
  const ORDER = M.slice().sort((a, b) => b.depth - a.depth);
  const GRID = (() => {
    const g = [];
    XS.forEach((x, i) => g.push({ a: [x, -1.3, 0], b: [x, D + .6, 0], lab: 'いろはにほへと'[i], at: [x, -1.75, 0] }));
    YS.forEach((y, i) => g.push({ a: [-.6, y, 0], b: [11.9, y, 0], lab: '一二三'[i], at: [12.35, y, 0] }));
    return g;
  })();

  let J = { s: 1, ox: 0, oy: 0, w: 0, h: 0, dpr: 1 };
  function jotoResize() {
    const r = cv.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    J.w = r.width; J.h = r.height; J.dpr = dpr;
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    const pts = [];
    M.forEach(m => m.C.forEach(c => pts.push(c)));
    GRID.forEach(g => pts.push(g.a, g.b, g.at));
    pts.forEach(p => { const q = proj(p); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
    const padX = J.w * (L.mobile ? .06 : .09), padT = J.h * .08, padB = J.h * (L.mobile ? .2 : .2);
    J.s = Math.min((J.w - 2 * padX) / (x1 - x0), (J.h - padT - padB) / (y1 - y0));
    J.ox = (J.w - (x1 - x0) * J.s) / 2 - x0 * J.s;
    J.oy = padT + ((J.h - padT - padB) - (y1 - y0) * J.s) / 2 - y0 * J.s;
    jLast = -1;
  }
  const P = (p, dz = 0) => { const q = proj([p[0], p[1], p[2] + dz]); return [q[0] * J.s + J.ox, q[1] * J.s + J.oy]; };
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  let jLast = -1;

  function drawJoto(p) {
    if (Math.abs(p - jLast) < .0004) return;
    jLast = p;
    const c = ctx;
    c.setTransform(J.dpr, 0, 0, J.dpr, 0, 0);
    c.clearRect(0, 0, J.w, J.h);
    // 通り芯
    c.save();
    c.setLineDash([8, 4, 2, 4]);
    c.strokeStyle = 'rgba(239,234,224,.22)'; c.lineWidth = 1;
    GRID.forEach(g => { const a = P(g.a), b = P(g.b); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); });
    c.setLineDash([]);
    c.font = `${Math.max(11, J.s * .3)}px "Shippori Mincho", serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    GRID.forEach(g => {
      const q = P(g.at), r = Math.max(9, J.s * .26);
      c.strokeStyle = 'rgba(155,58,37,.9)'; c.beginPath(); c.arc(q[0], q[1], r, 0, Math.PI * 2); c.stroke();
      c.fillStyle = 'rgba(239,234,224,.85)'; c.fillText(g.lab, q[0], q[1] + 1);
    });
    c.restore();
    // 部材
    let cur = -1;
    PH.forEach(([a], i) => { if (p >= a) cur = i; });
    let done = 0;
    c.lineJoin = 'round';
    for (const m of ORDER) {
      const t = clamp((p - m.s) / m.d);
      if (t <= 0) continue;
      if (t >= 1) done++;
      const e = easeOut(t);
      const dz = (1 - e) * (m.ph === 0 ? .6 : 1.4);
      const Q = m.C.map(pt => P(pt, dz));
      c.globalAlpha = e;
      const isCur = m.ph === cur && p < .9;
      for (const fc of m.faces) {
        c.beginPath();
        fc.f.forEach((i, k) => k ? c.lineTo(Q[i][0], Q[i][1]) : c.moveTo(Q[i][0], Q[i][1]));
        c.closePath();
        c.fillStyle = '#1A1815'; c.fill();
        c.fillStyle = `rgba(239,234,224,${(.05 + fc.shade * .2).toFixed(3)})`; c.fill();
        c.strokeStyle = isCur ? 'rgba(239,234,224,.95)' : 'rgba(239,234,224,.6)';
        c.lineWidth = isCur ? 1.15 : .8;
        c.stroke();
      }
      // 今入った部材に弁柄の小さな印(仕口の位置)
      if (isCur && t < 1) {
        const q = P(m.p0, dz);
        c.fillStyle = '#9B3A25'; c.fillRect(q[0] - 2.5, q[1] - 2.5, 5, 5);
      }
    }
    c.globalAlpha = 1;
    // 表示
    countEl.textContent = done;
    let label = '前日';
    if (cur >= 1) {
      const [a, b] = PH[cur];
      const [t0, t1] = TIMES[cur];
      const mins = Math.round(t0 + (t1 - t0) * clamp((p - a) / (b - a)));
      label = String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
    } else if (cur < 0) label = '前日';
    if (p >= .88) label = '17:00';
    timeEl.textContent = label;
    jps.forEach((li, i) => {
      li.classList.toggle('done', i <= cur);
      li.classList.toggle('cur', i === cur);
    });
  }
  function updJoto(y) {
    const p = reduce ? 1 : clamp((y - L.jotoTop) / Math.max(1, L.jotoH - L.vh));
    drawJoto(p);
  }

  /* ───── 施工例:横に流す ───── */
  function updWorks(y) {
    if (reduce || !L.worksMax) return;
    const p = clamp((y - L.worksTop) / L.worksMax);
    track.style.transform = `translate3d(${(-p * L.worksMax).toFixed(1)}px,0,0)`;
    wbar.style.setProperty('--wp', p.toFixed(4));
  }
  // Tab で写真に来た時だけ、その写真が見える所まで送る(マウス・指で押した時は動かさない)
  let restoring = false, closedAt = -1e9, byKey = false;
  addEventListener('keydown', e => { if (e.key === 'Tab' || e.key.startsWith('Arrow')) byKey = true; }, true);
  ['pointerdown', 'mousedown', 'touchstart'].forEach(t => addEventListener(t, () => { byKey = false; }, { capture: true, passive: true }));
  track.addEventListener('focusin', e => {
    if (reduce || !L.worksMax || dlg.open || restoring || performance.now() - closedAt < 600) return;
    if (!byKey || !e.target.matches(':focus-visible')) return;
    const li = e.target.closest('.wk'); if (!li) return;
    const c = L.cards.find(k => k.el === li); if (!c) return;
    const want = clamp(c.left - (L.vw - c.w) / 2, 0, L.worksMax);
    window.scrollTo({ top: L.worksTop + want, behavior: 'instant' });
  });

  /* ───── 今どこにいるか(目次の印) ───── */
  let spyIdx = -2;
  function updSpy(y) {
    let idx = -1;
    L.spy.forEach((t, i) => { if (y + L.vh * .4 >= t) idx = i; });
    if (idx === spyIdx) return;
    spyIdx = idx;
    spyLinks.forEach((as, i) => as.forEach(a => i === idx ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  }

  /* ───── 送りに合わせて 1 コマにまとめて動かす ───── */
  let last = {}, ticking = false;
  // 画面の大きさが変わっても、見ていた章の同じあたりに留まるための覚え書き
  let anchor = null, resizing = false, saved = null;
  function setAnchor(y) {
    if (!L.secs) return;
    let i = 0;
    L.secs.forEach((s, k) => { if (y >= s.top - 2) i = k; });
    const s = L.secs[i];
    anchor = { i, f: clamp((y - s.top) / Math.max(1, s.h)) };
  }
  function frame() {
    ticking = false;
    const y = scrollY;
    if (!resizing) setAnchor(y);
    if (last.y === y) return;
    last.y = y;
    updKangae(y);
    updJoto(y);
    updWorks(y);
    updSpy(y);
    if (y + L.vh * .8 > L.nTop) nagare.classList.add('in');
  }
  // 画面が裏に回って rAF が止まっている時のための予備
  let fb;
  const req = () => {
    if (!ticking) { ticking = true; requestAnimationFrame(frame); }
    clearTimeout(fb); fb = setTimeout(frame, 150);
  };
  addEventListener('scroll', req, { passive: true });
  let rt;
  const remeasure = () => { measure(); frame(); };
  addEventListener('resize', () => {
    if (!resizing) { resizing = true; saved = anchor; }
    clearTimeout(rt);
    rt = setTimeout(() => {
      measure();
      if (saved && L.secs[saved.i] && scrollY > 0) {
        const s = L.secs[saved.i];
        window.scrollTo({ top: Math.round(s.top + saved.f * s.h), behavior: 'instant' });
      }
      resizing = false; saved = null;
      last = {}; frame();
    }, 120);
  });
  addEventListener('load', remeasure);
  if (document.fonts) document.fonts.ready.then(remeasure);
  mqReduce.addEventListener('change', e => {
    reduce = e.matches; html.classList.toggle('rm', reduce);
    if (reduce) { vls.forEach(v => v.classList.add('on')); track.style.transform = ''; }
    remeasure();
  });
  if (reduce) vls.forEach(v => v.classList.add('on'));
  measure(); frame();

  /* ───── 一年の流れ:見えたら線を引く ───── */
  if (reduce) nagare.classList.add('in');

  /* ───── 施工例の詳しい説明 ───── */
  const WORKS = [
    {
      img: 'img/work1.jpg', alt: '土間の隅、壁を背に据えた薪ストーブ。一段上がった板の間の居間と、奥に台所が見える。', p: false,
      title: '土間で薪を焚く家', meta: '樫尾町 西原 ・ 2023 年 完成 ・ 平屋 延床 32 坪(105.8㎡)',
      text: ['玄関から居間の手前までを土間にしました。三和土は、樫尾町の山土と消石灰、にがりを混ぜて三日かけて叩いています。',
        '薪ストーブは土間の隅に、漆喰の壁を背にして据えました。一段上がった板の間に座ったまま、火が見えます。冬の朝、火を入れると二時間で家じゅうが温まります。'],
      spec: [['構造', '木造平屋 手刻み 伝統的な継手・仕口'], ['柱', '伊那の桧 四寸角'], ['床', '桧 30mm ・ 土間 三和土'], ['壁', '漆喰'], ['工期', '刻み 1.5 か月 ・ 現場 5 か月']]
    },
    {
      img: 'img/work2.jpg', alt: '町なかに建つ、杉板を縦に張った二階建ての外観。玄関に小さな庇。', p: true,
      title: '町なかの板張りの家', meta: '伊那市 荒井 ・ 2021 年 完成 ・ 二階建て 延床 36 坪(119.0㎡)',
      text: ['間口 7.2m、奥行きの長い町なかの土地。隣家との間を 1.5m あけ、二階の大きな窓から家並みの向こうの山が見えるようにしました。',
        '外壁は高遠の杉板を縦に張っています。塗装はしていません。五年たって、雨の当たる所から順に銀色になっています。'],
      spec: [['構造', '木造二階建て 手刻み'], ['外壁', '杉 縦張り 15mm 無塗装'], ['屋根', '板金葺き 切妻 四寸勾配'], ['断熱', 'UA値 0.44'], ['工期', '刻み 2 か月 ・ 現場 6 か月']]
    },
    {
      img: 'img/work3.jpg', alt: '窓に向いて造り付けた木の台所。栗の天板と流し、引き出し。窓の外に雪の庭木。', p: false,
      title: '庭の窓に向いた台所の家', meta: '箕輪町 ・ 2022 年 完成 ・ 平屋 延床 30 坪(99.2㎡)',
      text: ['料理をする施主の希望で、流しを北の庭に向いた窓の前に据えました。洗い物をしながら、雪をかぶった庭木が見えます。',
        '天板は栗の板を三枚はぎ合わせた、厚さ 40mm。戸と引き出しの前板も、同じ栗の残りで造っています。'],
      spec: [['構造', '木造平屋 手刻み'], ['台所', '造り付け 栗 三枚はぎ 天板 厚 40mm'], ['床', '桧 30mm'], ['壁', '漆喰'], ['工期', '刻み 1.5 か月 ・ 現場 5 か月']]
    },
    {
      img: 'img/work4.jpg', alt: '深い軒の下に続く板張りの縁側。ガラス戸の奥に畳の間、軒先の柱は礎石の上に立つ。', p: false,
      title: '縁側を軒の下に通した平屋', meta: '駒ヶ根市 赤穂 ・ 2020 年 完成 ・ 平屋 延床 28 坪(92.6㎡)',
      text: ['南に幅 1,365mm の縁側を通し、その外に柱を立てて軒を深く出しました。夏至の昼の日差しは縁側の手前で止まり、冬至の日差しは畳の間の奥まで届きます。',
        '縁側の床板と軒先の柱、ガラス戸は、町内で取り壊された古い家から譲り受けた桧と建具を直して使いました。新しい家ですが、縁側だけは六十年分の色をしています。'],
      spec: [['構造', '木造平屋 手刻み'], ['軒の出', '南 2,100mm(軒先を柱で受ける)・ 北 600mm'], ['縁側', '古材の桧 36mm 幅 1,365mm ・ 柱は礎石建て'], ['断熱', 'UA値 0.46'], ['工期', '刻み 1.5 か月 ・ 現場 5 か月']]
    },
    {
      img: 'img/work5.jpg', alt: '床に座った高さから見た居間の窓辺。木枠の掃き出し窓に引き違いの障子が二枚。右の一枚を左へ引いて重ねてあり、空いた右側のガラス越しに雪の庭が白く見える。濃い茶の板の床に、厚い板の丸い低い卓と座布団二枚、湯のみと赤い実の枝の小さな壺。', p: true,
      title: '障子の窓辺に座る家', meta: '宮田村 ・ 2019 年 完成 ・ 平屋 延床 34 坪(112.4㎡)',
      text: ['居間に椅子を置かず、床に座って暮らす家です。掃き出し窓の内側に障子を二枚入れ、雪の日の強い照り返しを、やわらかい光にして部屋に入れています。',
        '窓辺の丸い卓は、施主の家にあった栗の厚板を削り直したもの。障子は二枚の引き違い。右の一枚を左へ引いて重ねると、座ったまま雪の庭が見えます。'],
      spec: [['構造', '木造平屋 手刻み'], ['窓', '木製の掃き出し窓 ・ 内側に引き違いの障子 2 枚'], ['床', '桧 30mm 柿渋塗り'], ['壁', '漆喰'], ['工期', '刻み 1.5 か月 ・ 現場 5 か月']]
    },
    {
      img: 'img/work6.jpg', alt: '雪の中に建つ切妻屋根の平屋。杉板の外壁、深い軒の下に玄関と薪棚。', p: false,
      title: '標高 980m の雪の平屋', meta: '樫尾町 上ノ平 ・ 2024 年 完成 ・ 平屋 延床 24 坪(79.5㎡)',
      text: ['冬は −15℃ まで下がる土地です。玄関の前は軒を深く出して柱で受け、屋根の雪が落ちても出入りと薪棚に掛からないようにしました。',
        '基礎は凍結深度に合わせて 600mm 下げています。窓は木製の三層ガラス。'],
      spec: [['構造', '木造平屋 手刻み'], ['屋根', '板金 立平葺き 切妻 三寸五分勾配'], ['基礎', '根入れ 600mm'], ['断熱', 'UA値 0.34 ・ C値 0.4'], ['工期', '刻み 1.5 か月 ・ 現場 5 か月']]
    }
  ];
  const dlg = $('#wd');
  const dImg = $('.wd__img', dlg);
  let opener = null;
  dImg.addEventListener('error', () => dImg.classList.add('is-missing'));
  $$('.wk__btn').forEach(btn => btn.addEventListener('click', () => {
    const w = WORKS[+btn.dataset.work];
    opener = btn;
    dImg.classList.remove('is-missing');
    dImg.src = w.img; dImg.alt = w.alt;
    dImg.width = w.p ? 1200 : 1600; dImg.height = w.p ? 1600 : 1200;
    dImg.classList.toggle('is-p', w.p);
    $('.wd__no', dlg).textContent = '施工例 ' + '一二三四五六'[+btn.dataset.work];
    $('.wd__title', dlg).textContent = w.title;
    $('.wd__meta', dlg).textContent = w.meta;
    $('.wd__text', dlg).innerHTML = w.text.map(t => `<p>${t}</p>`).join('');
    $('.wd__spec', dlg).innerHTML = w.spec.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
    dlg.scrollTop = 0;
    html.classList.add('modal');
    dlg.showModal();
    $('.wd__close', dlg).focus();
  }));
  const closeDlg = () => { closedAt = performance.now(); if (dlg.open) dlg.close(); };
  dlg.addEventListener('cancel', () => { closedAt = performance.now(); });
  $('.wd__close', dlg).addEventListener('click', closeDlg);
  dlg.addEventListener('click', e => { if (e.target === dlg) closeDlg(); });
  dlg.addEventListener('close', () => {
    closedAt = performance.now();
    html.classList.remove('modal');
    restoring = true;
    if (opener) opener.focus({ preventScroll: true });
    restoring = false;
  });

  /* ───── 「相談する」:着いてから名前の欄へ ───── */
  $$('a[href="#soudan"]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    const target = $('#soudan');
    const go = () => { const f = $('#f-name'); if (f && !f.closest('[hidden]')) f.focus({ preventScroll: true }); else target.focus?.(); };
    if (reduce) { target.scrollIntoView(); go(); history.replaceState(null, '', '#soudan'); return; }
    target.scrollIntoView({ behavior: 'smooth' });
    history.replaceState(null, '', '#soudan');
    let done = false;
    const fin = () => { if (done) return; done = true; removeEventListener('scrollend', fin); clearTimeout(tm); go(); };
    addEventListener('scrollend', fin);
    const tm = setTimeout(fin, 1600);
  }));

  /* ───── 問い合わせ欄 ───── */
  const form = $('#form');
  const done = $('#form-done');
  const sum = $('.form__sum', form);
  const fields = {
    name: { el: $('#f-name'), err: $('#e-name') },
    contact: { el: $('#f-contact'), err: $('#e-contact') },
    body: { el: $('#f-body'), err: $('#e-body') }
  };
  // 電話番号:全角の数字、いろいろな横棒、+81 で始まる形もそろえてから確かめる
  const telNorm = c => {
    let t = c.replace(/[０-９＋]/g, d => String.fromCharCode(d.charCodeAt(0) - 0xFEE0))
      .replace(/[\s\-ー－−‐‑‒–—―ｰ()（）.]/g, '');
    if (t.startsWith('+81')) t = '0' + t.slice(3).replace(/^0/, '');
    return t;
  };
  function check() {
    const out = [];
    const v = k => fields[k].el.value.trim();
    if (!v('name')) out.push(['name', 'お名前を書いてください。']);
    const c = v('contact');
    if (!c) out.push(['contact', '電話番号かメールアドレスを書いてください。']);
    else if (c.includes('@') || c.includes('＠') ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.replace(/＠/g, '@')) : !/^0\d{9,10}$/.test(telNorm(c)))
      out.push(['contact', c.includes('@') ? 'メールアドレスの形が違うようです。' : '電話番号は 0 から始まる 10 か 11 桁の数字で書いてください。']);
    if (!v('body')) out.push(['body', '相談の内容を書いてください。ひと言でもかまいません。']);
    return out;
  }
  function show(errs) {
    Object.entries(fields).forEach(([k, f]) => {
      const e = errs.find(x => x[0] === k);
      f.err.textContent = e ? e[1] : '';
      f.el.closest('.f').classList.toggle('bad', !!e);
      f.el.setAttribute('aria-invalid', e ? 'true' : 'false');
    });
  }
  form.addEventListener('submit', e => {
    e.preventDefault();
    const errs = check();
    show(errs);
    if (errs.length) {
      sum.hidden = false;
      const fmt = errs.filter(([k]) => fields[k].el.value.trim()).length;
      const head = fmt === errs.length ? `${errs.length} か所、書き方を確かめてください。`
        : fmt ? `${errs.length} か所、書き足りない所と書き方の違う所があります。`
        : `${errs.length} か所、書き足りない所があります。`;
      sum.innerHTML = `<strong>${head}</strong><ul>${errs.map(([k, m]) => `<li><a href="#${fields[k].el.id}">${m}</a></li>`).join('')}</ul>`;
      sum.focus();
      return;
    }
    sum.hidden = true;
    form.hidden = true;
    done.hidden = false;
    done.focus();
  });
  sum.addEventListener('click', e => {
    const a = e.target.closest('a'); if (!a) return;
    e.preventDefault(); $(a.hash).focus();
  });
  Object.values(fields).forEach(f => f.el.addEventListener('input', () => {
    if (f.el.closest('.f').classList.contains('bad')) show(check().filter(x => fields[x[0]] === f).concat(
      check().filter(x => fields[x[0]] !== f && fields[x[0]].el.closest('.f').classList.contains('bad'))));
  }));
  $('.form__again').addEventListener('click', () => {
    form.reset(); show([]); done.hidden = true; form.hidden = false; fields.name.el.focus();
  });
})();
