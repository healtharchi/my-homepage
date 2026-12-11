/* ひなた建築舎 ― 送ると一日が進むページ
   ① 時刻と地の色  ② 窓の格子の光  ③ 日照の図
   外の部品は使わない。送りに連動する物は transform / opacity と CSS 変数だけを書き換える。 */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let RM = reduce.matches;

  /* ───── 小道具 ───── */
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const toHex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const lum = (c) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const toMin = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
  const fmt = (t) => { const m = Math.floor(t + 1e-6); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };

  /* ───── 時刻ごとの地の色(明け方の灰青 → 朝の白 → 昼の白 → 夕方の琥珀 → 夜の藍墨) ───── */
  const SKY = [
    [340, '#C9D1D8'], [385, '#DDE2E3'], [450, '#F2F1EC'], [600, '#F8F7F3'], [750, '#FBFAF7'],
    [900, '#F6F0E4'], [1000, '#F0DDBA'], [1060, '#E8C48E'], [1135, '#D9A86E'],
    [1135.01, '#3A322F'], [1150, '#2A2A2E'], [1290, '#15171C']
  ].map(([t, c]) => [t, hex(c)]);
  const INK_D = hex('#22201C');
  const INK_L = hex('#F3EEE3');
  const PATCH = [[340, hex('#E6E2DA')], [480, hex('#F4E6CC')], [780, hex('#F6EAD3')], [960, hex('#F1D7A8')], [1100, hex('#EBAE62')]];

  const sample = (stops, t) => {
    if (t <= stops[0][0]) return stops[0][1];
    for (let i = 1; i < stops.length; i++) {
      if (t <= stops[i][0]) {
        const [t0, c0] = stops[i - 1], [t1, c1] = stops[i];
        return mix(c0, c1, (t - t0) / (t1 - t0));
      }
    }
    return stops[stops.length - 1][1];
  };

  /* ───── 要素 ───── */
  const secs = [...document.querySelectorAll('.t-sec')];
  const times = secs.map((s) => toMin(s.dataset.time));
  const scenes = secs.map((s) => s.dataset.scene);
  const clocks = [...document.querySelectorAll('[data-clock]')];
  const sceneEl = document.querySelector('[data-scene]:not(section)');
  const sun = document.querySelector('.rail-arc .sun');
  const done = document.querySelector('.rail-arc .path-done');
  const miniSun = document.querySelector('.mini-sun');
  const patch = document.querySelector('.sunpatch-win');
  const dawn = document.querySelector('.hero-dawn');
  const ticks = [...document.querySelectorAll('.rail-ticks a')];
  const navLinks = [...document.querySelectorAll('.gnav a')];
  const head = document.querySelector('.site-head');
  const duskSun = document.querySelector('.dusk-sun');

  /* ───── 送り位置 → 時刻 ───── */
  let anchors = [];
  let skyTop = 0; // 日の入りの図の、ページの上からの位置(測り直しの時だけ計算)
  let vw = 0, vh = 0, railW = 0;
  function measure() {
    vw = window.innerWidth; vh = window.innerHeight;
    railW = parseFloat(getComputedStyle(root).getPropertyValue('--rail')) || 0;
    const max = Math.max(1, document.documentElement.scrollHeight - vh);
    anchors = secs.map((s, i) => {
      if (i === 0) return 0;
      let y = 0, el = s;
      while (el) { y += el.offsetTop; el = el.offsetParent; }
      return clamp(y - vh * 0.45, 0, max);
    });
    anchors[anchors.length - 1] = Math.min(anchors[anchors.length - 1], max);
    const sky = document.querySelector('.dusk-sky');
    skyTop = 0; for (let el = sky; el; el = el.offsetParent) skyTop += el.offsetTop;
    for (let i = 1; i < anchors.length; i++) anchors[i] = Math.max(anchors[i], anchors[i - 1] + 1);
    lastT = -1;
    paint(true);
  }
  function sunsetAt(y) {
    // 図の上端が画面の 62% の所で沈み始め、28% の所で沈み切る
    return clamp((y + vh * 0.62 - skyTop) / (vh * 0.34), 0, 1);
  }
  function timeAt(y) {
    if (y <= anchors[0]) return times[0];
    for (let i = 1; i < anchors.length; i++) {
      if (y <= anchors[i]) {
        const L = anchors[i] - anchors[i - 1], d = y - anchors[i - 1];
        if (RM) return times[d < L * 0.5 ? i - 1 : i]; // 動きを減らす時は区間ごとに切り替えるだけ
        // 区間を読んでいる間は時刻をゆっくり、区間の境目で一気に進める
        const Z = Math.min(L * 0.6, vh * 0.75);
        const u = d < L - Z ? 0.3 * d / (L - Z) : 0.3 + 0.7 * (d - (L - Z)) / Z;
        return lerp(times[i - 1], times[i], u);
      }
    }
    return times[times.length - 1];
  }
  function indexAt(y) {
    let k = 0;
    for (let i = 0; i < anchors.length; i++) if (y >= anchors[i] - vh * 0.1) k = i;
    return k;
  }

  /* ───── 描く ───── */
  let lastT = -1, lastIdx = -1, lastTid = '', lastInk = null, override = null, flipT = 0;
  function paint(force) {
    const y = window.scrollY;
    const idx = indexAt(y);
    const t = override != null ? override : (RM ? times[idx] : timeAt(y));

    if (force || Math.abs(t - lastT) >= 0.25) {
      lastT = t;
      // 地と文字
      if (root.classList.contains('timed')) {
        // 日が沈み切るまでは琥珀、沈んだら夜の色(中間の茶色は通らない)
        const set = sunsetAt(window.scrollY) >= 1;
        const bg = sample(SKY, t >= 1060 && t <= 1150 ? (set ? Math.max(t, 1135.02) : Math.min(t, 1134.9)) : t);
        const ink = contrast(bg, INK_D) >= contrast(bg, INK_L) ? INK_D : INK_L;
        root.style.setProperty('--bg', toHex(bg));
        root.classList.toggle('amber', t >= 990 && !set);
        if (ink !== lastInk) {
          if (lastInk) { root.classList.add('flip'); clearTimeout(flipT); flipT = setTimeout(() => root.classList.remove('flip'), 700); }
          root.style.setProperty('--ink', toHex(ink)); lastInk = ink;
        }
      }
      // 数字
      const label = fmt(t);
      for (const c of clocks) {
        const v = c.dataset.clock === 'dusk' && t < 1060 ? '18:50' : label; // 日の入りの数字は、近づくまで 18:50 のまま
        if (c.textContent !== v) c.textContent = v;
      }
      // 太陽(5:10 に地平、19:10 に沈む)
      const s = (t - 310) / (1150 - 310);
      const sc = clamp(s, 0, 1);
      const ang = Math.PI * (1 - sc);
      const below = s < 0 || s > 1;
      const sx = 50 + 44 * Math.cos(ang), sy = 50 - 44 * Math.sin(ang) + (below ? 6 : 0);
      if (sun) { sun.style.transform = `translate(${sx}px, ${sy}px)`; sun.style.opacity = below ? 0.35 : 1; }
      if (done) done.style.strokeDashoffset = String(1 - sc);
      if (miniSun) {
        miniSun.style.transform = `translate(${20 + 17 * Math.cos(ang)}px, ${20 - 17 * Math.sin(ang) + (below ? 3 : 0)}px)`;
        miniSun.style.opacity = below ? 0.35 : 1;
      }
      // 明け方の青み(最初の画面の写真)
      if (dawn && !RM) dawn.style.opacity = String(0.3 * clamp(1 - (t - 340) / 90, 0, 1) + 0.18 * clamp((340 - t) / 40, 0, 1));
      // 日の入りの帯:日が海へ沈む
      if (duskSun && !RM) duskSun.style.transform = `translate3d(0, ${(sunsetAt(window.scrollY) * 105).toFixed(2)}%, 0)`;
      // ② 窓の光
      if (patch && !RM) {
        const a = Math.sin(Math.PI * sc);
        const W = vw - railW, H = vh;
        const small = W < 760;
        const pw = small ? 210 : 420;
        const skew = (0.5 - sc) * 2 * 36;                 // 朝は右へ、夕方は左へ倒れる
        const sy2 = lerp(1.85, 0.72, a);                   // 日が高いほど短い
        const x = lerp(W * 0.04, W * 0.7 - pw * 0.3, sc) + (small ? 0 : 0);
        const yy = H * lerp(0.1, 0.36, a);
        const op = clamp((t - 355) / 70, 0, 1) * clamp((1092 - t) / 40, 0, 1);
        patch.style.transform = `translate3d(${x.toFixed(1)}px, ${yy.toFixed(1)}px, 0) rotate(${(-6 + 12 * sc).toFixed(2)}deg) skewX(${skew.toFixed(2)}deg) scaleY(${sy2.toFixed(3)})`;
        patch.style.opacity = (op * 0.9).toFixed(3);
        patch.style.setProperty('--patch', toHex(sample(PATCH, t)));
      }
    }
    // 日の入りの区間は、日が沈み切ったら次(19:30)に印を移す
    const tid = secs[idx].id === 'hinoiri' ? (sunsetAt(y) >= 1 ? 'kaisha' : 'nagare') : secs[idx].id;
    if (force || idx !== lastIdx || tid !== lastTid) {
      lastIdx = idx; lastTid = tid;
      if (sceneEl) sceneEl.textContent = scenes[idx];
      if (RM) { root.style.setProperty('--bg', secs[idx].style.getPropertyValue('--sbg')); root.style.setProperty('--ink', secs[idx].style.getPropertyValue('--sink')); }
      ticks.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + tid || (tid === 'soudan' && a.getAttribute('href') === '#toi')));
      navLinks.forEach((a) => a.removeAttribute('aria-current'));
      const id = secs[idx].id;
      const cur = navLinks.find((a) => a.getAttribute('href') === '#' + id || (id === 'soudan' && a.getAttribute('href') === '#toi'));
      if (cur) cur.setAttribute('aria-current', 'true');
    }
    head.classList.toggle('scrolled', y > 10);
  }

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; paint(false); });
  };

  function setMode() {
    RM = reduce.matches;
    root.classList.toggle('timed', !RM);
    if (RM) { root.style.removeProperty('--bg'); root.style.removeProperty('--ink'); lastInk = null; if (patch) patch.style.opacity = '0'; if (dawn) dawn.style.opacity = '0'; }
    measure();
  }
  reduce.addEventListener ? reduce.addEventListener('change', setMode) : reduce.addListener(setMode);

  /* ───── 開幕:日の出前 5:00 から 5:40 まで、写真に光が走る ───── */
  function finishOpening() { root.classList.remove('opening'); override = null; paint(true); }
  function opening() {
    if (RM || !root.classList.contains('opening') || document.hidden) { finishOpening(); return; }
    // 描き直しが止まっても(タブが裏)、時間が来れば終わった状態にする
    setTimeout(() => { if (root.classList.contains('opening') || override != null) finishOpening(); }, 2600);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && (root.classList.contains('opening') || override != null)) finishOpening(); }, { once: true });
    const t0 = performance.now(), dur = 2200;
    override = 300;
    const step = (now) => {
      if (override == null) return;
      if (window.scrollY > 40) { override = null; paint(true); return; }
      const k = clamp((now - t0) / dur, 0, 1);
      const e = 1 - Math.pow(1 - k, 3);
      override = lerp(300, 340, e);
      paint(true);
      if (k < 1) requestAnimationFrame(step); else { override = null; paint(true); }
    };
    requestAnimationFrame(() => requestAnimationFrame(() => {
      root.classList.add('opened');
      root.classList.remove('opening');
      requestAnimationFrame(step);
    }));
  }

  /* ───── メニュー(スマホ・中くらいの幅) ───── */
  const menuBtn = document.querySelector('.menu-btn');
  const gnav = document.getElementById('gnav');
  const closeMenu = (focusBtn) => {
    gnav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false');
    if (focusBtn) menuBtn.focus();
  };
  menuBtn.addEventListener('click', () => {
    const open = !gnav.classList.contains('open');
    gnav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    if (open) { const f = gnav.querySelector('a'); f && f.focus(); }
  });
  gnav.addEventListener('click', (e) => { if (e.target.closest('a')) closeMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && gnav.classList.contains('open')) closeMenu(true); });

  /* ───── ③ 日照の図 ───── */
  const LAT = 34.6 * Math.PI / 180;
  const DECL = { summer: 23.44, equinox: 0, winter: -23.44 };
  const EAVE_H = 2.4, EAVE_O = 0.9, WIN_H = 2.1;
  const WINS = [[130, 270], [320, 380]]; // 平面図の窓(1m = 30px)
  const WALL_Y = 332;
  const ROOM_D = 4.4;                         // 居間・台所の奥行き(南の壁から北の壁まで)
  const ROOMS = [[92, 298], [302, 448]];      // 窓ごとの部屋の東西の壁(y は 200〜332)
  // 多角形を四角で切り取る(Sutherland–Hodgman)
  function clipRect(pts, x0, y0, x1, y1) {
    const edges = [
      [(p) => p[0] >= x0, (a, b) => [x0, a[1] + (b[1] - a[1]) * (x0 - a[0]) / (b[0] - a[0])]],
      [(p) => p[0] <= x1, (a, b) => [x1, a[1] + (b[1] - a[1]) * (x1 - a[0]) / (b[0] - a[0])]],
      [(p) => p[1] >= y0, (a, b) => [a[0] + (b[0] - a[0]) * (y0 - a[1]) / (b[1] - a[1]), y0]],
      [(p) => p[1] <= y1, (a, b) => [a[0] + (b[0] - a[0]) * (y1 - a[1]) / (b[1] - a[1]), y1]]
    ];
    let out = pts;
    for (const [inside, cut] of edges) {
      const src = out; out = [];
      for (let i = 0; i < src.length; i++) {
        const a = src[i], b = src[(i + 1) % src.length];
        if (inside(b)) { if (!inside(a)) out.push(cut(a, b)); out.push(b); }
        else if (inside(a)) out.push(cut(a, b));
      }
      if (!out.length) break;
    }
    return out;
  }
  const polyArea = (p) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
  // 台所の東の窓(x=450、y=236〜292、窓台 1.1m〜窓の上 2.1m。妻側なので軒は無い)
  const EWIN = [236, 292], EX = 450, SILL = 1.1;
  function eastPatch(v) {
    if (v.alt <= 0.02 || Math.sin(v.az) > -0.05) return [];
    const k = 30 / Math.tan(v.alt), sx = Math.sin(v.az), cy = Math.cos(v.az);
    const P = (y, h) => [EX + h * k * sx, y - h * k * cy];
    return clipRect([P(EWIN[0], SILL), P(EWIN[1], SILL), P(EWIN[1], WIN_H), P(EWIN[0], WIN_H)], 302, 200, 448, 332);
  }
  function patches(v) {
    const dpx = v.depth * 30, dxp = v.dx * 30;
    return WINS.map(([x1, x2], i) => {
      if (dpx < 0.01) return [];
      const raw = [[x1, WALL_Y], [x2, WALL_Y], [x2 + dxp, WALL_Y - dpx], [x1 + dxp, WALL_Y - dpx]];
      return clipRect(raw, ROOMS[i][0], WALL_Y - ROOM_D * 30, ROOMS[i][1], WALL_Y);
    }).concat([eastPatch(v)]);
  }
  let season = 'winter', hour = 12;
  const lightPolys = [...document.querySelectorAll('.js-plan .light')];
  const ray = document.querySelector('.js-section .ray');
  const floorLight = document.querySelector('.js-section .floor-light');
  const out = (k) => document.querySelector(`[data-out="${k}"]`);

  function sunCalc(se, h) {
    const d = DECL[se] * Math.PI / 180;
    const H = (h - 12) * 15 * Math.PI / 180;
    const sinAlt = Math.sin(LAT) * Math.sin(d) + Math.cos(LAT) * Math.cos(d) * Math.cos(H);
    const alt = Math.asin(sinAlt);
    const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(LAT) - Math.tan(d) * Math.cos(LAT));
    let p = Math.PI / 2, top = 0, depth = 0;
    if (alt > 0 && Math.cos(az) > 0.06) {
      p = Math.atan(Math.tan(alt) / Math.cos(az));        // 窓の面で見た光の角度
      top = Math.min(WIN_H, EAVE_H - EAVE_O * Math.tan(p)); // 軒の影が窓のどこまで下りるか
      depth = top > 0 ? top / Math.tan(p) : 0;
    }
    const dx = depth * Math.tan(az);
    return { alt, az, p, top: Math.max(0, top), depth, dx };
  }
  let cur = sunCalc(season, hour), anim = null;
  function drawSun(v) {
    const ps = patches(v);
    lightPolys.forEach((pl, i) => {
      pl.setAttribute('points', ps[i].length ? ps[i].map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ') : '0,0');
      pl.style.visibility = ps[i].length > 2 ? 'visible' : 'hidden';
    });
    // 断面(1m = 30px、床 y=190、南の壁 x=280、軒先 (307, 118))
    const cp = Math.cos(v.p), sp = Math.sin(v.p);
    let a, b;
    if (v.top > 0.001) {
      const W = [280, 190 - v.top * 30];
      // 奥の壁(4.4m)より先へ届く時は、壁に当たった所で止める
      b = v.depth > ROOM_D ? [280 - ROOM_D * 30, 190 - (v.depth - ROOM_D) * Math.tan(v.p) * 30] : [280 - v.depth * 30, 190];
      a = [W[0] + 300 * cp, W[1] - 300 * sp];
    } else {
      const E = [307, 118];
      const gx = 307 - (72 / Math.max(Math.tan(v.p), 0.01));
      b = [Math.max(gx, 280), 190];
      a = [E[0] + 300 * cp, E[1] - 300 * sp];
    }
    ray.setAttribute('x1', a[0].toFixed(1)); ray.setAttribute('y1', a[1].toFixed(1));
    ray.setAttribute('x2', b[0].toFixed(1)); ray.setAttribute('y2', b[1].toFixed(1));
    const fw = v.top > 0.001 ? Math.min(v.depth, ROOM_D) * 30 : 0;
    floorLight.setAttribute('x', (280 - fw).toFixed(1)); floorLight.setAttribute('width', fw.toFixed(1));
  }
  function readout(v) {
    out('alt').textContent = (Math.max(0, v.alt) * 180 / Math.PI).toFixed(1);
    const azd = v.az * 180 / Math.PI;
    out('az').textContent = Math.abs(azd) < 3 ? '真南' : (azd < 0 ? `南から東へ ${Math.abs(azd).toFixed(0)}度` : `南から西へ ${azd.toFixed(0)}度`);
    out('depth').textContent = Math.min(v.depth, ROOM_D).toFixed(2);
    out('area').textContent = (patches(v).reduce((s, p) => s + (p.length > 2 ? polyArea(p) : 0), 0) / 900).toFixed(1);
  }
  function setSun() {
    const to = sunCalc(season, hour);
    readout(to);
    if (anim) cancelAnimationFrame(anim);
    if (RM) { cur = to; drawSun(cur); return; }
    const from = { ...cur }, t0 = performance.now(), dur = 850;
    const step = (now) => {
      const k = clamp((now - t0) / dur, 0, 1);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      cur = {};
      for (const key of Object.keys(to)) cur[key] = lerp(from[key], to[key], e);
      drawSun(cur);
      if (k < 1) anim = requestAnimationFrame(step); else { cur = to; anim = null; }
    };
    anim = requestAnimationFrame(step);
  }
  document.querySelectorAll('.seg button').forEach((b) => {
    b.addEventListener('click', () => {
      const grp = b.closest('.seg');
      grp.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      if (b.dataset.season) season = b.dataset.season;
      if (b.dataset.hour) hour = Number(b.dataset.hour);
      setSun();
    });
  });
  // 最初は夏至の線から冬至へ動かして見せる
  cur = sunCalc('summer', 12); drawSun(cur); readout(sunCalc(season, hour));
  const jsTool = document.querySelector('.js-tool');
  if ('IntersectionObserver' in window && !RM) {
    const io = new IntersectionObserver((en) => { if (en[0].isIntersecting) { setSun(); io.disconnect(); } }, { threshold: 0.35 });
    io.observe(jsTool);
  } else { cur = sunCalc(season, hour); drawSun(cur); }

  /* ───── 施工例の詳しい説明 ───── */
  const dlg = document.getElementById('work-dialog');
  let opener = null, savedY = 0;
  document.querySelectorAll('.work-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const li = btn.closest('.work');
      const img = btn.querySelector('img');
      const dImg = dlg.querySelector('.wd-img img');
      dImg.src = img.getAttribute('src'); dImg.alt = img.alt;
      dImg.width = img.width; dImg.height = img.height;
      dImg.style.objectPosition = getComputedStyle(img).objectPosition;
      dlg.querySelector('.wd-no').textContent = btn.querySelector('.work-no').textContent;
      dlg.querySelector('.wd-title').textContent = btn.querySelector('.work-title').textContent;
      const m = [...btn.querySelectorAll('.work-meta span')].map((s) => s.textContent);
      dlg.querySelector(".wd-meta").innerHTML = [m[0], /年/.test(m[1]) ? m[1] : m[1] + " 年完成", m[2]].map((x) => `<span class="ph">${x}</span>`).join(" / ");
      dlg.querySelector('.wd-body').innerHTML = li.querySelector('.work-detail').innerHTML;
      opener = btn; savedY = window.scrollY;
      root.classList.add('dlg-open');
      if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
      dlg.querySelector('.wd-text').scrollTop = 0; dlg.scrollTop = 0;
      dlg.querySelector('.wd-close').focus();
    });
  });
  dlg.querySelector('.wd-close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => {
    root.classList.remove('dlg-open');
    if (opener) opener.focus({ preventScroll: true });
    // 閉じた後にブラウザがフォーカスを戻して送ることがあるので、もう一度開く直前の位置へ
    const back = () => window.scrollTo({ top: savedY, behavior: 'instant' });
    back(); requestAnimationFrame(back); setTimeout(back, 60);
  });

  /* ───── 問い合わせ ───── */
  const form = document.getElementById('form');
  const formErr = document.getElementById('form-err');
  const formDone = document.getElementById('form-done');
  const rules = [
    ['f-name', 'e-name', (v) => v ? '' : 'お名前を書いてください。', 'お名前'],
    ['f-contact', 'e-contact', (v) => {
      if (!v) return '電話番号かメールアドレスを書いてください。';
      v = v.replace(/[！-～]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/　/g, ' ');
      const digits = v.replace(/＋/g, '+').replace(/[-‐‑–—―−－ー()\s()]/g, '').replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || /^(0\d{9,10}|\+81\d{9,10})$/.test(digits)) return '';
      return '電話番号(0 か +81 で始まる数字)か、メールアドレス(例:name@example.jp)の形で書いてください。';
    }, '電話かメール'],
    ['f-body', 'e-body', (v) => v ? '' : '相談の内容を、一言でも書いてください。', '相談の内容']
  ];
  function check(id) {
    const r = rules.find((x) => x[0] === id);
    const el = document.getElementById(r[0]);
    const msg = r[2](el.value.trim());
    document.getElementById(r[1]).textContent = msg;
    el.closest('.field').classList.toggle('bad', !!msg);
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return msg;
  }
  rules.forEach(([id]) => {
    const el = document.getElementById(id);
    el.addEventListener('blur', () => { if (el.closest('.field').classList.contains('bad')) check(id); });
    el.addEventListener('input', () => { if (el.closest('.field').classList.contains('bad')) check(id); });
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const bad = rules.map(([id, , , name]) => ({ id, name, msg: check(id) })).filter((x) => x.msg);
    if (bad.length) {
      formErr.hidden = false;
      formErr.innerHTML = `直してほしい所が ${bad.length} つあります:${bad.map((b) => `<a href="#${b.id}">${b.name}</a>`).join('、')}`;
      document.getElementById(bad[0].id).focus();
      return;
    }
    formErr.hidden = true;
    form.hidden = true;
    formDone.hidden = false;
    formDone.focus();
    measure();
  });

  /* ───── 始める ───── */
  root.classList.toggle('timed', !RM);
  measure();
  window.addEventListener('scroll', onScroll, { passive: true });
  let rz;
  window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(measure, 120); });
  window.addEventListener('load', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  if ('ResizeObserver' in window) { let ro; new ResizeObserver(() => { clearTimeout(ro); ro = setTimeout(measure, 150); }).observe(document.getElementById('main')); }
  opening();
})();
