/* タテイエ建築 ― 断面を降りる仕掛け(外の部品は使わない) */
(() => {
  'use strict';
  const d = document, root = d.documentElement;
  const $ = (s, el = d) => el.querySelector(s);
  const $$ = (s, el = d) => [...el.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rmMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const wideMQ = matchMedia('(min-width: 1100px)');
  let rm = rmMQ.matches;
  const setRM = () => { rm = rmMQ.matches; root.classList.toggle('rm', rm); };
  setRM();
  rmMQ.addEventListener && rmMQ.addEventListener('change', () => { setRM(); revealAll(); schedule(); });

  const TOP = 9.42, BOT = -1.80, REF = 0.45;

  /* ───── ① 降りる断面:高さの物差しと案内図 ───── */
  const house = $('#house');
  const beam = $('.beam', house);
  const mk = $('.r-mk'), mkB = $('b', mk), scale = $('.r-scale');
  const glnow = $('.glnow');
  const ticks = $$('.r-t').map(t => [t, parseFloat(t.style.getPropertyValue('--p'))]);
  const floors = $$('[data-floor]');
  const slabs = $$('.slab');
  const levels = $$('[data-level]');
  const miniLinks = $$('.mini a');
  const navLinks = $$('.gnav a:not(.go)');
  const mBands = $$('.msvg [data-f]'), menuLbl = $('.menu-btn span');
  const FN = { rf: 'RF', f3: '3F', f2: '2F', f1: '1F', fnd: 'FND', gl: 'GL−', base: '地盤' };
  const flNos = $$('.fl-no');
  let anchors = [], fTops = [], sRanges = [], scaleH = 0, vh = innerHeight, noPos = [];
  let lastTxt = '', lastFloor = '', lastSlab = null, mkHalf = 30;

  const docTop = el => el.getBoundingClientRect().top + scrollY;

  // 案内図:名前の行から、図のその階の帯へ引き出し線
  const mLead = $('.m-lead'), mBox = $('.mini-b');
  function leads() {
    const b = mBox.getBoundingClientRect();
    if (!b.width) return;
    mLead.innerHTML = miniLinks.map(a => {
      const band = $(`.msvg .bd[data-f="${a.dataset.f}"]`).getBoundingClientRect(), r = a.getBoundingClientRect();
      const x1 = band.right - b.left, y1 = band.top + band.height / 2 - b.top, x2 = r.left - b.left - 1, y2 = r.top + r.height / 2 - b.top;
      return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
    }).join('');
  }
  if ('ResizeObserver' in window) new ResizeObserver(leads).observe(mBox);
  function measure() {
    leads();
    vh = innerHeight;
    const docH = root.scrollHeight;
    flNos.forEach(n => { n.style.transform = ''; });
    anchors = [[vh * REF, TOP]];
    levels.forEach(el => {
      const y = docTop(el);
      if (y > anchors[anchors.length - 1][0] + 1) anchors.push([y, +el.dataset.level]);
    });
    const yEnd = Math.max(docH - vh + vh * REF, anchors[anchors.length - 1][0] + 1);
    anchors.push([yEnd, BOT]);
    fTops = floors.map(f => [docTop(f), f.dataset.floor]);
    sRanges = slabs.map(s => { const t = docTop(s); return [t, t + s.offsetHeight]; });
    scaleH = scale.clientHeight; mkHalf = mkB.offsetHeight / 2 + 14;
    noPos = flNos.map(n => { const r = n.getBoundingClientRect(); return r.top + scrollY + r.height / 2; });
    // 光の井戸:天窓から 1 階の床まで
    const roof = $('.slab-roof', house), f1 = $('.slab-1f', house);
    const hTop = docTop(house);
    const bt = docTop(roof) - hTop + 20, bb = docTop(f1) - hTop;
    house.style.setProperty('--bt', bt + 'px');
    house.style.setProperty('--bh', Math.max(0, bb - bt) + 'px');
    // 隣家は 2 階建て:屋根が 2F の途中に来る
    const f2 = $('#f2');
    house.style.setProperty('--nbt', (docTop(f2) - hTop + 120) + 'px');
    schedule();
  }

  function levelAt(y) {
    if (y <= anchors[0][0]) return anchors[0][1];
    for (let i = 1; i < anchors.length; i++) {
      const [y1, l1] = anchors[i];
      if (y <= y1) {
        const [y0, l0] = anchors[i - 1];
        return l0 + (l1 - l0) * (y - y0) / (y1 - y0);
      }
    }
    return BOT;
  }
  const fmt = l => (l < -0.004 ? 'GL−' : 'GL+') + Math.abs(l).toFixed(2);

  let ticking = false;
  function schedule() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  function update() {
    ticking = false;
    const sy = scrollY, ref = sy + vh * REF;
    const lv = clamp(levelAt(ref), BOT, TOP);
    const txt = fmt(lv);
    const my = (TOP - lv) / (TOP - BOT) * scaleH;
    mk.style.transform = `translateY(${my.toFixed(1)}px)`;
    ticks.forEach(([el, p]) => el.classList.toggle('hid', Math.abs(p * scaleH - my) < mkHalf));
    if (txt !== lastTxt) { lastTxt = txt; mkB.textContent = txt; glnow.textContent = txt + 'm'; }
    let f = fTops[0] ? fTops[0][1] : 'rf';
    for (const [t, id] of fTops) if (ref >= t - 2) f = id;
    if (sy + vh >= root.scrollHeight - 4) f = 'base';
    if (f !== lastFloor) {
      lastFloor = f;
      miniLinks.forEach(a => a.classList.toggle('on', a.dataset.f === f));
      mBands.forEach(b => b.classList.toggle('on', b.dataset.f === f));
      menuLbl.innerHTML = (FN[f] || '階') + '<i class="mb-ar">▼</i>';
      navLinks.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + f));
      $('.gnav .go').classList.toggle('on', f === 'base');
    }
    const inSlab = sRanges.some(([a, b]) => ref >= a && ref <= b);
    if (inSlab !== lastSlab) { lastSlab = inSlab; mk.classList.toggle('slab', inSlab); }
    if (!rm && wideMQ.matches) {
      const c = sy + vh / 2;
      for (let i = 0; i < flNos.length; i++) {
        const dy = c - noPos[i];
        if (Math.abs(dy) < vh * 1.2) flNos[i].style.transform = `translate3d(0,${(24 + clamp(dy * 0.1, -24, 24)).toFixed(1)}px,0)`;
      }
    }
  }
  addEventListener('scroll', schedule, { passive: true });
  let rT = 0;
  addEventListener('resize', () => { cancelAnimationFrame(rT); rT = requestAnimationFrame(measure); });
  if ('ResizeObserver' in window) new ResizeObserver(() => { cancelAnimationFrame(rT); rT = requestAnimationFrame(measure); }).observe(d.body);
  wideMQ.addEventListener && wideMQ.addEventListener('change', () => { if (wideMQ.matches) closeMenu(); flNos.forEach(n => { n.style.transform = ''; }); measure(); });

  /* 狭い画面のメニュー(案内図を開く) */
  const menuBtn = $('.menu-btn'), mini = $('#mini');
  function closeMenu(back) {
    if (!root.classList.contains('menu-open')) return;
    root.classList.remove('menu-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    if (back) menuBtn.focus();
  }
  menuBtn.addEventListener('click', () => {
    const open = !root.classList.contains('menu-open');
    root.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    if (open) { const on = $('a.on', mini) || $('a', mini); on.focus({ preventScroll: true }); }
  });
  miniLinks.forEach(a => a.addEventListener('click', () => closeMenu(false)));
  mini.addEventListener('focusout', e => {
    const t = e.relatedTarget;
    if (root.classList.contains('menu-open') && t && !mini.contains(t) && t !== menuBtn) closeMenu(true);
  });
  d.addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu-open')) closeMenu(true); });
  d.addEventListener('click', e => {
    if (root.classList.contains('menu-open') && !mini.contains(e.target) && !menuBtn.contains(e.target)) closeMenu(false);
  });

  /* ───── 現れ方 ───── */
  const rvEls = $$('[data-rv]');
  function revealAll() { rvEls.forEach(el => el.classList.add('in')); }
  if (rm || !('IntersectionObserver' in window)) revealAll();
  else {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
    rvEls.forEach(el => io.observe(el));
  }

  /* ───── ③ 光の井戸:この階に届く光 ───── */
  if (!rm && 'IntersectionObserver' in window) {
    const lio = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      lio.unobserve(e.target);
      const nums = $$('.lux b, .lx-t b', e.target);
      nums.forEach(b => {
        const end = parseInt(b.textContent.replace(/[^\d]/g, ''), 10);
        const unit = b.textContent.includes('lx') ? ' lx' : '';
        const t0 = performance.now();
        const step = now => {
          if (rm) { b.textContent = end.toLocaleString('en-US') + unit; return; }
          const k = clamp((now - t0) / 1300, 0, 1), e2 = 1 - Math.pow(1 - k, 3);
          b.textContent = Math.round(end * e2).toLocaleString('en-US') + unit;
          if (k < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    }), { threshold: 0.05 });
    $$('.room').forEach(r => lio.observe(r));
  }

  /* ───── ② 間口を変える ───── */
  const mg = $('#mg'), out = $('#mg-out'), gIn = $('#mg-in'), gArea = $('#mg-area'), gTsubo = $('#mg-tsubo'), fit = $('#mg-fit'), plan = $('#plan-g');
  const DEPTH = 14.0, OFF = 0.30, WALL = 0.15;
  let shown = +mg.value, target = +mg.value, tw = 0;

  // 1 階の決め方(内のり W=間口−0.9m)。車は壁から 15cm に寄せ、運転席の側(車の右)に 60cm 以上。
  // 人の通り道は 75cm 以上(車の奥の玄関へは 90cm)。車の前後の空きは 30cm。車庫の道の側は壁で狭めず、門型フレームで開ける
  const Wcm = v => Math.round(v * 100) - 90;
  const KEI = [148, 340], STD = [175, 470], ENT = 95; // 車の幅と長さ、横に並べる玄関の最小の幅(角の柱 12 + 戸 80 + 袖 3)
  function caseOf(v) {
    const W = Wcm(v);
    if (W < 210) return 'A';
    if (W < KEI[0] + 15 + 90) return 'B';             // 2.53m 未満:車は入らない
    if (W < KEI[0] + 15 + 60 + 10 + ENT) return 'C';   // 3.28m 未満:軽、玄関は車の奥
    if (W < STD[0] + 15 + 60 + 10 + ENT) return 'C2';  // 3.55m 未満:軽と玄関が並ぶ
    return 'E';                                        // 普通車と玄関が並ぶ
  }
  const sideSplit = (W, c) => { // 横に並べる時の 車庫の幅・玄関の幅
    const cw = (c === 'E' ? STD : KEI)[0], min = cw + 15 + 60;
    const ent = Math.min(W - 10 - min, 130);
    return { ent, ga: W - 10 - ent, cw };
  };
  function fitText(v) {
    const W = Wcm(v), m = (W / 100).toFixed(2), c = caseOf(v);
    switch (c) {
      case 'A': return `<b>車は入らない。階段は直進。</b>内のり ${m}m。幅 80cm の階段を片側の壁に沿って真っすぐ上げ、残り ${W - 80}cm を通り道に。手前に玄関と自転車 2 台、奥に浴室。`;
      case 'B': return `<b>車は入らない。自転車 2 台。</b>内のり ${m}m。軽自動車は、車幅 1.48m と壁から 15cm、降りて通る 90cm で 2.53m 要る。自転車は壁に沿って縦に。`;
      case 'C': return `<b>軽自動車が 1 台。</b>車の右に ${((W - 163) / 100).toFixed(2)}m。ここを通って奥の玄関へ。道の側は門型フレームで開口を取る。階段は奥行の真ん中で折り返し。`;
      default: {
        const { ent, ga, cw } = sideSplit(W, c);
        return `<b>${c === 'E' ? '普通車と玄関が並ぶ。' : '軽と玄関が並ぶ。'}</b>車庫 ${(ga / 100).toFixed(2)}m(車 ${(cw / 100).toFixed(2)}m・壁から 15cm・運転席の側 ${ga - cw - 15}cm)と玄関 ${ent}cm。道の側は門型フレームで開口を取る。`;
      }
    }
  }

  const f1 = n => (+n).toFixed(1);
  const R = (x, y, w, h, c = '') => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(Math.max(0, w))}" height="${f1(Math.max(0, h))}" ${c}/>`;
  const L = (x1, y1, x2, y2, c = '') => `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" ${c}/>`;
  const INK = '#131313', Y = '#EFC000';
  let FS = 1; // 図の中の字の下限(図の単位)。画面で 11.5px 以上になるように
  const fz = f => Math.max(f, FS);
  // 字は図の後ろに重ねる(階段と光の井戸が左、車庫も左=断面と同じ向き)
  let TX = [];
  const mx = x => x;

  // 字の置き場所(箱)に収まる時だけ置く。横で入らなければ縦、それでも入らなければ短い言い方、どれも駄目なら置かない
  function lab(list, box, f, w = 500) {
    const F = fz(f);
    for (const s of list) {
      const n = [...s].length, cx = box.x + box.w / 2, cy = box.y + box.h / 2;
      if (n * F * 1.05 <= box.w && F * 1.5 <= box.h) {
        TX.push(`<text data-k="t" x="${f1(mx(cx))}" y="${f1(cy + F * .36)}" text-anchor="middle" font-size="${f1(F)}" font-weight="${w}">${s}</text>`); return '';
      }
      if (F * 1.6 <= box.w && n * F * 1.05 <= box.h) {
        TX.push(`<text data-k="t" x="${f1(mx(cx))}" y="${f1(cy)}" text-anchor="middle" dominant-baseline="central" writing-mode="vertical-rl" font-size="${f1(F)}" font-weight="${w}">${s}</text>`); return '';
      }
    }
    return '';
  }
  function car(x, y, w, l, label) {
    const F = fz(40), n = [...label].length;
    TX.push(n * F <= w - 16 ? `<text data-k="c" x="${f1(mx(x + w / 2))}" y="${f1(y + l * .52 + F * .36)}" text-anchor="middle" font-size="${f1(F)}" font-weight="700">${label}</text>`
      : `<text data-k="c" x="${f1(mx(x + w / 2))}" y="${f1(y + l * .52)}" text-anchor="middle" dominant-baseline="central" writing-mode="vertical-rl" font-size="${f1(Math.min(F, (l * .44) / n))}" font-weight="700">${label}</text>`);
    return `<g data-k="o" class="car">${R(x, y, w, l, `rx="22" fill="${Y}" stroke="${INK}" stroke-width="5"`)}
      ${L(x + 14, y + l * .2, x + w - 14, y + l * .2, `stroke="${INK}" stroke-width="3"`)}
      ${L(x + 14, y + l * .84, x + w - 14, y + l * .84, `stroke="${INK}" stroke-width="3"`)}</g>`;
  }
  function bikeV(x, y) { // 縦向き。y が奥の端、長さ 175
    return `<g data-k="o" fill="none" stroke="${INK}" stroke-width="4">${L(x, y, x, y + 175)}${L(x - 26, y + 36, x + 26, y + 36)}${R(x - 7, y + 4, 14, 52)}${R(x - 7, y + 120, 14, 52)}</g>`;
  }
  function bikeH(x, y) { // 横向き。x が左の端、y が中心
    return `<g data-k="o" fill="none" stroke="${INK}" stroke-width="4">${L(x, y, x + 175, y)}${L(x + 36, y - 26, x + 36, y + 26)}${R(x + 4, y - 7, 52, 14)}${R(x + 120, y - 7, 52, 14)}</g>`;
  }
  function stairsStraight(x, y, w, n) { // y が上り切った奥の端
    let s = R(x, y, w, n * 21, `fill="#fff" fill-opacity=".45" stroke="${INK}" stroke-width="3"`);
    for (let i = 1; i < n; i++) s += L(x, y + i * 21, x + w, y + i * 21, `stroke="${INK}" stroke-width="1.6"`);
    s += L(x + w / 2, y + n * 21 - 10, x + w / 2, y + 14, `stroke="${INK}" stroke-width="2.4"`) +
      `<path d="M${f1(x + w / 2 - 12)} ${f1(y + 30)}l12-18 12 18" fill="none" stroke="${INK}" stroke-width="2.4"/>`;
    return `<g data-k="o">${s}</g>`;
  }
  const UH = 82 + 6 * 21; // 折り返し階段の奥行(踊り場 + 6 段)
  function stairsU(x, y, w) { // 上り 6 枚 + 踊り場 + 5 枚 = 蹴上げ 13
    const h = w / 2, run = 6 * 21, land = 82;
    let s = R(x, y, w, land + run, `fill="#fff" fill-opacity=".45" stroke="${INK}" stroke-width="3"`);
    s += L(x, y + land, x + w, y + land, `stroke="${INK}" stroke-width="2"`) + L(x + h, y + land, x + h, y + land + run, `stroke="${INK}" stroke-width="3"`);
    for (let i = 1; i < 6; i++) s += L(x + (i < 5 ? 0 : h), y + land + i * 21, x + w, y + land + i * 21, `stroke="${INK}" stroke-width="1.4"`);
    s += L(x, y + land + 5 * 21, x + h, y + land + 5 * 21, `stroke="${INK}" stroke-width="2.4"`);
    s += `<path d="M${f1(x + h * 1.5)} ${f1(y + land + run - 8)}V${f1(y + land / 2)}H${f1(x + h / 2)}V${f1(y + land + 5 * 21 - 12)}" fill="none" stroke="${INK}" stroke-width="2.4"/>`;
    return `<g data-k="o">${s}</g>`;
  }
  // 引き戸:開口 x〜x+w、壁の内側の線 y に沿う。dir は引き込む向き(+1 右/−1 左)
  function slide(x, y, w, cls, dir) {
    const a = dir > 0 ? x + w * .25 : x + w * .75, b = dir > 0 ? x + w * .75 : x + w * .25;
    return `<g data-k="o" class="${cls}" data-dir="${dir}">${R(x, y, w, 6, `fill="#fff" stroke="${INK}" stroke-width="2.4"`)}${L(a, y + 3, b, y + 3, `stroke="${INK}" stroke-width="1.6" marker-end="url(#ar)"`)}</g>`;
  }
  // 開き戸:吊り元(hx, wy)、壁に沿って h 向き(±1)に幅 w、扉は s 向き(±1:下=手前)に開く
  function door(hx, wy, w, h, s, cls) {
    const sw = s * h > 0 ? 0 : 1;
    return `<g data-k="o" class="${cls}">${L(hx, wy, hx, wy + s * w, `stroke="${INK}" stroke-width="4"`)}<path d="M${f1(hx)} ${f1(wy + s * w)}A${w} ${w} 0 0 ${sw} ${f1(hx + h * w)} ${f1(wy)}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-dasharray="7 5"/></g>`;
  }
  // 横の壁(開口を残す)。y0〜y0+t、x0〜x1、ops は [左, 右] の組
  function hWall(x0, x1, y0, t, ops, cls) {
    let g = '', x = x0;
    [...ops, [x1, x1]].forEach(([a, b]) => { if (a - x > 0.5) g += R(x, y0, a - x, t, `data-k="w" class="${cls}" fill="${INK}"`); x = b; });
    return g;
  }

  function drawPlan(v) {
    const r = svg.getBoundingClientRect();
    const ps = r.width && r.height ? Math.min(r.width / 700, r.height / 1580) : 1;
    FS = 11.5 / ps;
    const lw = Math.round(v * 100), lotL = 350 - lw / 2, lotR = 350 + lw / 2;
    const bl = lotL + 30, br = lotR - 30, yb = 90, yf = 1390;
    const ix0 = bl + 15, ix1 = br - 15, iy0 = yb + 15, iy1 = yf - 15, W = ix1 - ix0;
    const c = caseOf(v);
    TX = [];
    const X = a => ix0 + a, Dy = d => iy1 - d; // 内のりの左端から a、前の壁の内側から奥へ d
    const zone = (a0, a1, d0, d1) => ({ x: X(a0), w: a1 - a0, y: Dy(d1), h: d1 - d0 });
    let g = '';
    // 道
    g += R(0, 1440, 700, 140, `fill="#C9C6BF"`) + L(0, 1440, 700, 1440, `stroke="${INK}" stroke-width="3"`);
    g += lab(['前の道 幅 6.0m', '前の道'], { x: 10, y: 1452, w: 680, h: 120 }, 36);
    // 隣家
    const hatch = `fill="url(#pNb)" stroke="${INK}" stroke-width="2"`;
    g += R(-10, 110, lotL - 30 + 10, 1290, hatch) + R(lotR + 30, 110, 700 - lotR - 30 + 10, 1290, hatch);
    g += lab(['隣家'], { x: 0, y: 600, w: lotL - 34, h: 320 }, 34) + lab(['隣家'], { x: lotR + 34, y: 600, w: 700 - lotR - 34, h: 320 }, 34);
    // 敷地の線と間口の寸法
    g += R(lotL, 40, lw, 1400, `fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="40 10 6 10"`);
    g += L(lotL, 14, lotR, 14, `stroke="${INK}" stroke-width="2"`) + L(lotL, 0, lotL, 40, `stroke="${INK}" stroke-width="2"`) + L(lotR, 0, lotR, 40, `stroke="${INK}" stroke-width="2"`);
    g += R(ix0, iy0, W, iy1 - iy0, `fill="#EDEBE6"`);

    let p = '', fr; // fr = 前の壁の開口
    const doma = (a0, a1, d0, d1) => R(X(a0), Dy(d1), a1 - a0, d1 - d0, `fill="#D2CFC8"`);
    const kamachi = (a0, a1, d) => R(X(a0), Dy(d), a1 - a0, 25, `class="shiki" fill="#E6E3DD" stroke="${INK}" stroke-width="1.5"`) + R(X(a0), Dy(d - 25), a1 - a0, 25, `class="shiki" fill="#E6E3DD" stroke="${INK}" stroke-width="1.5"`) + L(X(a0), Dy(d), X(a1), Dy(d), `stroke="${INK}" stroke-width="3"`); // 土間から 150 ずつ 3 段(式台 2 段 + 框)
    const frame = (a0, a1) => L(X(a0), iy1 + 7.5, X(a1), iy1 + 7.5, `stroke="${INK}" stroke-width="3" stroke-dasharray="14 8"`); // 門型フレームの開口
    const walk = (a, d0, d1) => `<path d="M${f1(X(a))} ${f1(Dy(d0))}V${f1(Dy(d1))}" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="6 6" marker-end="url(#ar)"/>`;
    if (c === 'A' || c === 'B') { // 階段は左の壁に沿って直進、自転車は右の壁に沿って縦に 2 台
      const dk = 430;
      p += doma(0, W, 0, dk) + kamachi(0, W, dk);
      p += slide(X(15), iy1 - 7, 80, 'door-ent', 1);
      p += bikeV(X(W - 30), Dy(195)) + bikeV(X(W - 30), Dy(375));
      p += lab(['玄関', '土間'], zone(0, W - 60, 80, dk - 54), 34, 700);
      p += stairsStraight(X(0), Dy(840), 80, 12); // 13 段の踏み板は 12 枚
      p += lab(['ホール'], zone(80, W, dk + 8, 840 - 8), 30);
      fr = [[15, 95]];
    } else if (c === 'C') { // 軽は左の壁から 15cm。右に残る幅が通り道で、奥の玄関の戸へ
      const [cw, cl] = KEI, dg = cl + 60, dk = dg + 10 + 190;
      p += doma(0, W, 0, dg);
      p += car(X(15), Dy(30 + cl), cw, cl, '軽');
      p += hWall(X(0), X(W), Dy(dg + 10), 10, [[X(W - 95), X(W - 15)]], 'gw');
      p += slide(X(W - 95), Dy(dg + 10) + 2, 80, 'door-ent', -1);
      p += walk(W - 55, -40, dg - 4);
      p += doma(0, W, dg + 10, dk) + kamachi(0, W, dk);
      p += lab(['玄関'], zone(0, W, dg + 14, dk - 54), 34, 700);
      p += stairsU(X(0), Dy(dk + 40 + UH), 160);
      fr = [[12, W - 12]];
      p += frame(12, W - 12);
    } else { // 左に車庫、右に玄関。車庫は道の側が開いていて、降りた人は車の右から道の側へ出て玄関へ
      const { ent, ga } = sideSplit(W, c), [cw, cl] = c === 'E' ? STD : KEI, dg = cl + 60, dk = 230, ex = ga + 10;
      p += doma(0, ga, 0, dg);
      p += car(X(15), Dy(30 + cl), cw, cl, c === 'E' ? '普通車' : '軽');
      p += R(X(ga), Dy(dg + 10), 10, dg + 10, `data-k="w" class="gw" fill="${INK}"`);
      p += hWall(X(0), X(ga), Dy(dg + 10), 10, [], 'gw');
      p += doma(ex, W, 0, dk) + kamachi(ex, W, dk);
      p += door(X(W - 12), iy1, 80, -1, -1, 'door-ent'); // 幅が引き戸に足りないので、土間の中へ開く開き戸
      p += lab(c === 'E' ? ['玄関土間', '玄関'] : ['玄関'], zone(ex, W, 92, dk - 54), 32, 700);
      p += stairsU(X(0), Dy(Math.max(dg + 10, dk + 50) + 40 + UH), 160);
      fr = [[12, ga], [W - 92, W - 12]];
      p += frame(12, ga);
    }
    // 奥の浴室・洗面。戸は手前(廊下の側)へ開く
    const by = iy0 + 300;
    p += hWall(X(0), X(W), by, 6, [[X(15), X(85)]], 'bw');
    p += door(X(85), by + 6, 70, -1, 1, 'door-bath');
    p += lab(['浴室・洗面', '浴室'], { x: X(0), y: iy0 + 12, w: W, h: 300 - 24 }, 32);
    g += p;
    // 外壁(切った所は太く)
    const wall = `data-k="w" fill="${INK}"`;
    g += R(bl, yb, 15, yf - yb, wall) + R(br - 15, yb, 15, yf - yb, wall) + R(bl, yb, br - bl, 15, wall);
    g += hWall(bl, br, iy1, 15, fr.map(([a, b]) => [X(a), X(b)]), 'fw');
    plan.innerHTML = g + TX.join('');
    // 上の寸法の字
    const dF = fz(36), dt = $('#plan-dim'), bg = $('#plan-dimbg');
    dt.setAttribute('font-size', f1(dF)); dt.setAttribute('y', f1(dF * .8 + 2));
    bg.setAttribute('y', '0'); bg.setAttribute('height', f1(dF + 8)); bg.setAttribute('width', f1(dF * 5.4)); bg.setAttribute('x', f1(350 - dF * 2.7));
  }

  function setReadouts(v) {
    const W = v - 0.9, area = v * DEPTH;
    out.textContent = v.toFixed(1);
    gIn.textContent = W.toFixed(2);
    gArea.textContent = area.toFixed(1);
    gTsubo.textContent = (area / 3.3058).toFixed(1) + ' 坪';
    const html = fitText(v).replace(/<b>(.*?)<\/b>/, (_, t) => '<b>' + t.split(/(?<=。)/).map(x => `<span class="nw">${x.replace(/ /g, '\u00a0')}</span>`).join('') + '</b>');
    if (fit.innerHTML !== html) fit.innerHTML = html;
    mg.setAttribute('aria-valuetext', `間口 ${v.toFixed(1)} メートル`);
    $('#plan-dim').textContent = `間口 ${Math.round(v * 1000).toLocaleString('en-US')}`;
  }

  // 寸法の文字は固定の要素(毎回作り直さない)
  const svg = $('#plan');
  svg.insertAdjacentHTML('afterbegin', `<defs><pattern id="pNb" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="24" height="24" fill="#DAD8D3"/><line x1="0" y1="0" x2="0" y2="24" stroke="#131313" stroke-opacity=".35" stroke-width="2"/></pattern></defs>`);
  svg.insertAdjacentHTML('beforeend', `<g class="dimg"><rect id="plan-dimbg" x="240" y="-6" width="220" height="44" fill="#DAD8D3"/><text id="plan-dim" x="350" y="28" text-anchor="middle" font-size="36" font-weight="700" class="en"></text></g>`);
  $('defs', svg).insertAdjacentHTML('beforeend', `<marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M1 1 9 5 1 9" fill="none" stroke="#131313" stroke-width="1.6"/></marker><marker id="tk" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="10" markerHeight="10" orient="auto"><path d="M2 8 8 2" stroke="#131313" stroke-width="1.5"/></marker>`);

  function tween() {
    const k = 0.22;
    shown += (target - shown) * k;
    if (Math.abs(target - shown) < 0.004) shown = target;
    drawPlan(shown);
    if (shown !== target) tw = requestAnimationFrame(tween); else tw = 0;
  }
  function onMg() {
    target = Math.round(+mg.value * 10) / 10;
    setReadouts(target);
    if (rm) { shown = target; drawPlan(shown); return; }
    if (!tw) tw = requestAnimationFrame(tween);
  }
  mg.addEventListener('input', onMg);
  setReadouts(target); drawPlan(shown);
  if ('ResizeObserver' in window) new ResizeObserver(() => drawPlan(shown)).observe(svg);
  const stick = $('.mg-stick');
  if (stick && 'IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => stick.classList.toggle('mg-off', !e.isIntersecting))).observe($('.mg-plan'));

  /* ───── 施工例の詳しい説明 ───── */
  const WORKS = [
    { no: '01', t: '九条の家', img: 'img/front.jpg', w: 900, h: 1200, c: '軽自動車と玄関戸を、1 階に横並びで。',
      dl: [['場所', '大阪市西区九条'], ['完成', '2023 年'], ['敷地', '60.2m²(18.2 坪)'], ['間口', '4.3m(内のり 3.40m)'], ['延床', '108.5m²'], ['工事', '6 か月']],
      p: ['間口 4.3m、内のり 3.40m。軽自動車の横に、玄関の戸 1 枚分の幅が残りました。車を停める所と玄関を、同じ軒の下に並べています。', '両隣の建物まで 60cm ほど。建てた後は外壁に手が届かないので、塗り替えの要らない濃い灰の金属の板にしました。玄関の戸だけ木にしています。'] },
    { no: '02', t: '玉川の角の家', img: 'img/work1.jpg', w: 900, h: 1200, c: '角地の 1 階だけ、木の格子で道から隠す。',
      dl: [['場所', '大阪市福島区玉川'], ['完成', '2024 年'], ['敷地', '61.8m²(18.7 坪)'], ['間口', '4.4m(内のり 3.50m)'], ['延床', '112.4m²'], ['工事', '6 か月']],
      p: ['2 面が道に面した角地です。道から近い 1 階の 2 面に、木の格子を立てました。玄関の戸も格子の面に揃えています。', '2 階と 3 階は白い塗り壁。窓は道の側に大きく開け、角地の明るさを上の階で受けています。'] },
    { no: '03', t: '昭和町の家', img: 'img/ldk.jpg', w: 1200, h: 900, c: '2 階は前の窓から奥の窓まで、仕切りなし。',
      dl: [['場所', '大阪市阿倍野区昭和町'], ['完成', '2022 年'], ['敷地', '57.0m²(17.2 坪)'], ['間口', '4.1m(内のり 3.20m)'], ['延床', '104.0m²'], ['工事', '6 か月']],
      p: ['2 階を一つの部屋にしました。居間と台所が、前の窓から奥の窓まで一直線に続きます。', '内のりは 3.20m でも、奥行が 12m 以上あれば狭くは感じません。床の板は、長い方向に張っています。'] },
    { no: '04', t: '中崎町の家', img: 'img/void.jpg', w: 900, h: 1200, c: '天窓 1 枚で、3 つの階を明るくする。',
      dl: [['場所', '大阪市北区中崎町'], ['完成', '2021 年'], ['敷地', '48.6m²(14.7 坪)'], ['間口', '3.4m(内のり 2.50m)'], ['延床', '89.3m²'], ['工事', '6 か月']],
      p: ['間口 3.4m。両隣が近く、横の窓は小さくしか開けられません。そこで階段の上を吹き抜けにして、屋根に天窓を 1 枚開けました。', '階段は蹴込みのある木の階段。光は吹き抜けの白い壁で下の階へ返します。上の階の床の高さに、外の木が見える窓を 1 つ開けました。'] },
    { no: '05', t: '東野田の家', img: 'img/work2.jpg', w: 1200, h: 900, c: '道路斜線で切られた屋根を、寝室の天井に。',
      dl: [['場所', '大阪市都島区東野田町'], ['完成', '2025 年'], ['敷地', '66.1m²(20.0 坪)'], ['間口', '4.8m(内のり 3.90m)'], ['延床', '118.2m²'], ['工事', '6 か月']],
      p: ['3 階は、道路斜線(前の道の幅で決まる高さの決まり)で屋根を斜めに切る必要がありました。その斜めを天井にそのまま出して、寝室にしています。', '窓は小さく 1 つ。寝る部屋には、それで足ります。1 階は普通車が 1 台入ります。'] },
    { no: '06', t: '寺田町の家', img: 'img/work3.jpg', w: 1200, h: 900, c: '車は持たない。土間に自転車 2 台。',
      dl: [['場所', '大阪市天王寺区寺田町'], ['完成', '2020 年'], ['敷地', '58.8m²(17.8 坪)'], ['間口', '4.2m(内のり 3.30m)'], ['延床', '88.6m²'], ['工事', '6 か月']],
      p: ['間口 4.2m、内のり 3.30m。車は持たない施主さんでした。1 階の前の方を広い土間にして、自転車 2 台を置いています。', 'この家は土間を道から上げて GL+300、框 1 段で床へ。奥へ真っすぐ上がる階段です。'] }
  ];
  const dlg = $('#dlg'), dImg = $('#dlg-img');
  let openY = 0, opener = null, openWH = '';
  function openWork(i, btn) {
    const w = WORKS[i];
    opener = btn; openY = scrollY; openWH = innerWidth + 'x' + innerHeight;
    dImg.src = w.img; dImg.width = w.w; dImg.height = w.h;
    $('.dlg-ph', dlg).style.setProperty('--dr', `${w.w} / ${w.h}`);
    dImg.alt = $('img', btn).alt;
    $('#dlg-no').innerHTML = `<span>${w.no}</span> / 06`;
    $('#dlg-t').textContent = w.t;
    $('#dlg-c').textContent = w.c;
    $('#dlg-dl').innerHTML = w.dl.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
    $('#dlg-p').innerHTML = w.p.map(t => `<p>${t}</p>`).join('');
    root.classList.add('dlg-open');
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    dlg.scrollTop = 0;
    $('.dlg-x', dlg).focus({ preventScroll: true });
  }
  $$('.w-btn').forEach(b => b.addEventListener('click', () => openWork(+b.dataset.w, b)));
  $('.dlg-x', dlg).addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => {
    root.classList.remove('dlg-open');
    let y = openY;
    if (openWH !== innerWidth + 'x' + innerHeight && opener) { // 向きや大きさが変わった時は、押したボタンが画面に入る位置へ
      const hd = $('.bar').offsetHeight, ob = opener.getBoundingClientRect(), r = ob.height <= innerHeight - hd ? ob : ($('.w-t', opener) || opener).getBoundingClientRect();
      y = Math.max(0, Math.round(scrollY + r.top + r.height / 2 - (innerHeight + hd) / 2));
    }
    if (Math.abs(scrollY - y) > 0.5) window.scrollTo({ top: y, behavior: 'instant' });
    if (opener) opener.focus({ preventScroll: true });
    requestAnimationFrame(() => { if (Math.abs(scrollY - y) > 0.5) window.scrollTo({ top: y, behavior: 'instant' }); });
  });

  /* ───── 問い合わせ ───── */
  const form = $('#contact'), sum = $('#err-sum'), done = $('#done');
  const F = [
    { el: $('#f-name'), err: $('#e-name'), name: 'お名前', check: v => v.trim() ? '' : 'お名前を書いてください。' },
    { el: $('#f-tel'), err: $('#e-tel'), name: '電話かメール', check: v => {
      const s = v.normalize('NFKC').trim().replace(/[‐‑‒–—―ー−]/g, '-');
      if (!s) return '電話番号かメールアドレスを書いてください。';
      if (s.includes('@')) return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? '' : 'メールアドレスの形が違うようです。@ の後ろも確かめてください。';
      const n = s.replace(/[-\s()]/g, '');
      if (/^\+\d{9,14}$/.test(n)) return '';
      return /^0\d{9,10}$/.test(n) ? '' : '電話番号は 0 から始まる 10〜11 桁で書いてください(ハイフンはあってもなくても構いません)。';
    } },
    { el: $('#f-msg'), err: $('#e-msg'), name: '相談の内容', check: v => v.trim() ? '' : '相談の内容を書いてください。間口と場所だけでも構いません。' }
  ];
  F.forEach(f => f.el.addEventListener('input', () => {
    if (!sum.hidden) sum.hidden = true;
    if (f.el.getAttribute('aria-invalid') !== 'true') return;
    const m = f.check(f.el.value);
    if (!m) { f.el.removeAttribute('aria-invalid'); f.err.textContent = ''; }
  }));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const bad = [];
    F.forEach(f => {
      const m = f.check(f.el.value);
      f.err.textContent = m;
      if (m) { f.el.setAttribute('aria-invalid', 'true'); bad.push(f); } else f.el.removeAttribute('aria-invalid');
    });
    if (bad.length) {
      sum.hidden = false;
      const empty = bad.filter(b => !b.el.value.trim()), form2 = bad.filter(b => b.el.value.trim()), nm = a => a.map(b => b.name).join('、');
      sum.textContent = [empty.length ? `足りない所が ${empty.length} つあります:${nm(empty)}。` : '', form2.length ? `${nm(form2)}の書き方を見直してください。` : ''].join('');
      const first = bad[0];
      first.el.focus({ preventScroll: true });
      const hdr = $('.bar').offsetHeight;
      const box = first.el.closest('.fld').getBoundingClientRect();
      const sumBox = sum.getBoundingClientRect();
      // 足りない欄が画面に入るように。まとめの文も入るなら一緒に見せる
      let top = box.top + scrollY - hdr - 16;
      const withSum = sumBox.top + scrollY - hdr - 16;
      if (box.bottom - sumBox.top + hdr + 32 < innerHeight) top = withSum;
      window.scrollTo({ top: Math.max(0, Math.round(top)), behavior: 'instant' });
      return;
    }
    sum.hidden = true;
    form.hidden = true;
    done.hidden = false;
    done.focus({ preventScroll: true });
    const hdr = $('.bar').offsetHeight;
    window.scrollTo({ top: Math.round(done.getBoundingClientRect().top + scrollY - hdr - 24), behavior: 'instant' });
  });

  /* 計測のやり直し */
  measure();
  addEventListener('load', measure);
  d.fonts && d.fonts.ready.then(measure);
})();
