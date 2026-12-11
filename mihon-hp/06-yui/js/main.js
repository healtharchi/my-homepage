/* 結 古民家再生舎 ― 絵巻の仕掛け(外の部品は使わない) */
(() => {
  'use strict';
  const d = document, root = d.documentElement, body = d.body;
  const $ = (s, el = d) => el.querySelector(s);
  const $$ = (s, el = d) => [...el.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const wideMQ = matchMedia('(min-width: 900px) and (min-height: 520px)');
  let reduce = reduceMQ.matches;

  const stage = $('#stage'), track = $('#track');
  const secs = $$('.sec');
  const navLinks = $$('#maki a');
  const navItems = navLinks.map(a => a.parentElement);
  const fill = $('.maki-fill');
  const maki = $('#maki'), menuBtn = $('.top-menu');

  /* ───── 漢数字と和暦 ───── */
  const KD = '〇一二三四五六七八九';
  function kan(n) {
    if (n === 0) return '〇';
    const h = Math.floor(n / 100), t = Math.floor(n % 100 / 10), o = n % 10;
    let s = '';
    if (h) s += (h > 1 ? KD[h] : '') + '百';
    if (t) s += (t > 1 ? KD[t] : '') + '十';
    if (o) s += KD[o];
    return s;
  }
  function wareki(y) {
    const e = y >= 2019 ? ['令和', y - 2018] : y >= 1989 ? ['平成', y - 1988] : y >= 1926 ? ['昭和', y - 1925] : y >= 1912 ? ['大正', y - 1911] : ['明治', y - 1867];
    return e[0] + (e[1] === 1 ? '元' : kan(e[1])) + '年';
  }

  /* ───── 墨のにじみ ───── */
  let inkN = 0;
  const veils = [];
  function makeVeil(fig) {
    const img = $('img', fig);
    if (!img) return;
    const [rw, rh] = (fig.dataset.ratio || '4/3').split('/').map(Number);
    const W = Math.round(rw * 40), H = Math.round(rh * 40);
    const id = 'ink' + (++inkN);
    const seed = 3 + inkN * 7;
    // 墨の落ちる所:いくつかの点から広がる
    const pts = [[.46, .52, 0], [.2, .3, .25], [.74, .7, .4], [.8, .22, .6], [.26, .8, .7]];
    const R = Math.hypot(W, H) * .62;
    const blots = pts.map(([x, y, dl], i) =>
      `<circle class="blot" cx="${(x * W).toFixed(1)}" cy="${(y * H).toFixed(1)}" r="${(R * (i ? .7 : 1)).toFixed(1)}" fill="#fff" style="transition-delay:${dl}s"/>`).join('');
    const ins = 7;
    const pos = fig.dataset.pos || 'xMidYMid';
    const svg = `<svg class="veil" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true" focusable="false">
<defs>
<filter id="${id}f" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="4" seed="${seed}" result="n"><animate attributeName="baseFrequency" values="0.03;0.018" dur="2.6s" begin="indefinite" fill="freeze"/></feTurbulence>
<feDisplacementMap in="SourceGraphic" in2="n" scale="16" xChannelSelector="R" yChannelSelector="G"><animate attributeName="scale" values="90;40;16" dur="2.6s" begin="indefinite" fill="freeze"/></feDisplacementMap>
</filter>
<filter id="${id}e" x="-10%" y="-10%" width="120%" height="120%">
<feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="3" seed="${seed + 1}" result="n"/>
<feDisplacementMap in="SourceGraphic" in2="n" scale="8" xChannelSelector="R" yChannelSelector="G"/>
</filter>
<mask id="${id}c" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
<rect x="${ins}" y="${ins}" width="${W - ins * 2}" height="${H - ins * 2}" fill="#fff" filter="url(#${id}e)"/>
</mask>
<mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
<g mask="url(#${id}c)"><g filter="url(#${id}f)">${blots}<rect class="core" x="0" y="0" width="${W}" height="${H}" fill="#fff"/></g></g>
</mask>
</defs>
<image href="${img.currentSrc || img.getAttribute('src')}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="${pos} slice" mask="url(#${id}m)"/>
</svg>`;
    const box = d.createElement('span');
    box.className = 'inkbox inked';
    img.replaceWith(box);
    box.appendChild(img);
    box.insertAdjacentHTML('beforeend', svg);
    const v = box.lastElementChild;
    veils.push(v);
    return v;
  }
  function runVeil(v) {
    if (!v || v.classList.contains('on')) return;
    v.classList.add('on');
    const box = v.parentElement;
    if (reduce) { box.classList.add('done'); return; }
    $$('animate', v).forEach(a => { try { a.beginElement(); } catch (e) { /* 古い仕組みでは無視 */ } });
    // にじみは現れる時だけ。現れ終わったら、まっすぐな縁の写真に落ち着く
    setTimeout(() => box.classList.add('done'), 3000);
  }
  $$('.ink').forEach(makeVeil);

  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
    es.forEach(e => {
      if (!e.isIntersecting) return;
      const t = e.target;
      if (t.classList.contains('veil')) { if (!t.closest('.jo') || !root.classList.contains('opening')) runVeil(t); }
      else t.classList.add('seen');
      io.unobserve(t);
    });
  }, { threshold: .18 }) : null;
  if (reduce || !io) veils.forEach(runVeil);
  else veils.forEach(v => io.observe(v));
  const months = $('.months');
  if (io && months) io.observe(months); else if (months) months.classList.add('seen');

  /* ───── 年表:年輪をつくる ───── */
  const ringG = $('.rings');
  const RN = 150, RING0 = 14;
  let rings = [];
  if (ringG) {
    let h = '';
    for (let i = 0; i < RN; i++) {
      const base = 4 + i * .53;
      let p = '';
      for (let a = 0; a <= 80; a++) {
        const th = a / 80 * Math.PI * 2;
        const wob = 1 + .03 * Math.sin(th * 3 + i * .7) + .018 * Math.sin(th * 7 + i * 1.9) + .01 * Math.sin(th * 13 + i);
        const ecc = 1 + .06 * Math.cos(th - .7) * (i / RN);
        const r = base * wob * ecc;
        p += (a ? 'L' : 'M') + (r * Math.cos(th) - 3).toFixed(2) + ' ' + (r * Math.sin(th) * .95 + 2).toFixed(2);
      }
      h += `<path class="ring${i % 10 === 9 ? ' late' : ''}" pathLength="1" d="${p}Z"/>`;
    }
    ringG.innerHTML = h;
    rings = $$('.ring', ringG);
  }
  const tl = $('#tl'), tlEra = $('#tl-era'), tlAge = $('#tl-age'), tlNew = $('.tl-new'), tlOld = $('.tl-old');
  const tlPhoto = $('.tl-photo'), tlBig = $('#tl-big');
  const tlEs = $$('.tl-e');
  let ringsOn = 0, lastYear = -1;
  function setTimeline(p) {
    p = clamp(p, 0, 1);
    const year = Math.round(1873 + p * 150);
    if (year !== lastYear) {
      lastYear = year;
      tlEra.textContent = wareki(year);
      const age = year - 1873;
      tlAge.textContent = age === 0 ? '上棟の年' : '築 ' + kan(age) + '年';
      let last = null;
      tlEs.forEach(e => { const on = +e.dataset.year <= year; e.classList.toggle('on', on); if (on) last = e; });
      // 写真の無い時代は、その時の出来事を大きく立てる
      const t = last ? $('.tl-t', last).textContent : '';
      if (tlBig.textContent !== t) tlBig.textContent = t;
      tl.classList.toggle('end', year >= 2023);
    }
    const n = RING0 + Math.round(p * (RN - RING0)); // 輪は木の歳。内から外へなぞる
    if (n !== ringsOn) {
      const [a, b] = n > ringsOn ? [ringsOn, n] : [n, ringsOn];
      for (let i = a; i < b; i++) rings[i].classList.toggle('on', n > ringsOn);
      ringsOn = n;
    }
    // 色あせた写真が、空き家の頃から今の色へ
    const c = clamp((year - 2003) / 20, 0, 1);
    tlNew.style.opacity = (c * c * (3 - 2 * c)).toFixed(3);
    // 写真は鉄板をかぶせた昭和三十八年ごろから、枠ごと現れる
    const o = clamp((year - 1957) / 6, 0, 1);
    tlPhoto.style.setProperty('--ph', o.toFixed(3));
  }

  /* ───── 絵巻:縦の送りを、右から左への進みに変える ───── */
  let emaki = false, V = 0, H = 0, TW = 0, maxY = 0;
  let cur = 0, target = 0, raf = 0, expectLeft = null, negScroll = true;
  let starts = [], tlM = null, jump = null, activeI = -1, pastJo = null;

  function leftFor(y) { return negScroll ? -y : (maxY - y); }
  function yFromLeft(l) { return negScroll ? -l : (maxY - l); }
  function setStage(y) {
    const l = leftFor(y);
    expectLeft = l;
    stage.scrollLeft = l;
  }

  // 画面の大きさを変えた時に、見ていた物へ戻れるよう覚えておく
  let anchorEl = null, anchorF = .92, anchorT = 0;
  const ANCH = '.work,.way,.oboe,figure,.step,.tl-head,.sha-table,.form-wrap,.sec>h2,.tx,.months,.okuzuke';
  function noteAnchor() {
    const el = d.elementFromPoint(innerWidth / 2, emaki ? innerHeight * .45 : Math.min(innerHeight * .3, 220));
    let a = el && el.closest && (el.closest('#tl') || el.closest(ANCH));
    if (!a && el && el.closest) a = el.closest('.sec');
    if (!a || !stage.contains(a)) return;
    anchorEl = a;
    // 年表の中では、針の位置(年)をそのまま覚える
    anchorF = emaki ? a.getBoundingClientRect().right / innerWidth : .92;
    if (emaki && a.id === 'tl') anchorTl = clamp((tlM.right - ((TW - V - cur) + V / 2) - tlM.pw / 2) / (tlM.w - tlM.pw - tlM.te), 0, 1);
    else anchorTl = null;
  }
  let anchorTl = null;
  function laterAnchor() { clearTimeout(anchorT); anchorT = setTimeout(noteAnchor, 160); }

  function measure() {
    const was = emaki;
    const changed = was !== wideMQ.matches;
    const anc = (changed || (was && wideMQ.matches)) && anchorEl && stage.contains(anchorEl) ? anchorEl : null;
    const ancF = changed ? .92 : anchorF, ancTl = changed ? null : anchorTl;
    const keepI = activeI < 0 ? 0 : activeI;
    const keepRatio = was && maxY ? cur / maxY : 0;
    emaki = wideMQ.matches;
    root.classList.toggle('emaki', emaki);
    H = innerHeight;
    if (emaki) {
      maki.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
      V = stage.clientWidth;
      TW = track.offsetWidth;
      maxY = Math.max(0, TW - V);
      body.style.height = (maxY + H) + 'px';
      // rtl の scrollLeft の向きを確かめる
      stage.scrollLeft = -50;
      negScroll = stage.scrollLeft < 0;
      starts = secs.map(s => clamp(TW - (s.offsetLeft + s.offsetWidth), 0, maxY));
      // 目次の位置:巻物の進みに合わせる
      navItems.forEach((li, i) => { li.style.right = (maxY ? starts[i] / maxY * 100 : 0) + '%'; });
      // 年表の寸法
      const tlSec = $('#nenpyo');
      const pin = $('#tl-pin');
      const tlLeft = tlSec.offsetLeft + tl.offsetLeft;
      const te = parseFloat(getComputedStyle(tl).getPropertyValue('--te')) * H / 100 || 0;
      tlM = { right: tlLeft + tl.offsetWidth, w: tl.offsetWidth, pw: pin.offsetWidth, te };
      let y;
      if (!was) y = starts[keepI] || 0; else y = keepRatio * maxY;
      if (anc && ancTl !== null) {
        // 年表:同じ年が針に来る所へ
        y = TW - V + V / 2 - tlM.right + tlM.pw / 2 + ancTl * (tlM.w - tlM.pw - tlM.te);
      } else if (anc) {
        const tr = track.getBoundingClientRect(), r = anc.getBoundingClientRect();
        y = TW - (r.right - tr.left) - V + ancF * V;
      }
      cur = target = clamp(y, 0, maxY);
      window.scrollTo(0, cur);
      setStage(cur);
    } else {
      body.style.height = '';
      navItems.forEach(li => { li.style.right = ''; });
      starts = secs.map(s => s.getBoundingClientRect().top + scrollY);
      const r = tl.getBoundingClientRect();
      tlM = { top: r.top + scrollY, h: tl.offsetHeight };
      if (was) {
        const top = anc ? anc.getBoundingClientRect().top + scrollY - 72 : (starts[keepI] || 0) - 56;
        window.scrollTo(0, Math.max(0, top));
        starts = secs.map(s => s.getBoundingClientRect().top + scrollY);
      }
      cur = target = scrollY;
    }
    update(cur);
  }

  function update(y) {
    if (emaki) {
      fill.style.transform = `scaleX(${maxY ? (y / maxY).toFixed(4) : 0})`;
      // 年表:画面の真ん中の針が、軸のどこにあるか
      const needle = (TW - V - y) + V / 2;
      const dist = tlM.right - needle;
      setTimeline((dist - tlM.pw / 2) / (tlM.w - tlM.pw - tlM.te));
    } else {
      setTimeline((y + H * .55 - tlM.top) / Math.max(1, tlM.h - H * .3));
    }
    let a = 0;
    const probe = emaki ? y + V * .45 : y + H * .4;
    for (let i = 0; i < starts.length; i++) if (starts[i] <= probe) a = i;
    if (a !== activeI) {
      activeI = a;
      navLinks.forEach((l, i) => { if (i === a) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current'); });
    }
    const pj = emaki ? y > V * .55 : false;
    if (pj !== pastJo) { pastJo = pj; root.classList.toggle('past-jo', pj); }
  }

  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function tick(now) {
    raf = 0;
    if (jump) {
      const t = clamp((now - jump.t0) / jump.dur, 0, 1);
      cur = jump.from + (jump.to - jump.from) * ease(t);
      if (t >= 1) { cur = jump.to; jump = null; }
    } else {
      const k = reduce ? 1 : .24;
      cur += (target - cur) * k;
      if (Math.abs(target - cur) < .4) cur = target;
    }
    if (emaki) setStage(cur);
    update(cur);
    if (jump || cur !== target) raf = requestAnimationFrame(tick);
    else laterAnchor(); // 止まった所で、見ている物を覚える
  }
  function kick() { if (!raf) raf = requestAnimationFrame(tick); }

  addEventListener('scroll', () => {
    laterAnchor();
    if (!emaki) { cur = target = scrollY; kick(); return; }
    target = clamp(scrollY, 0, maxY);
    if (jump && Math.abs(target - jump.to) > 2) jump = null; // 途中で人が送ったら任せる
    kick();
  }, { passive: true });

  // フォーカスやトラックパッドの横の送りで、巻物が直接動いた時
  stage.addEventListener('scroll', () => {
    if (!emaki) return;
    if (stage.scrollTop) stage.scrollTop = 0; // 縦には動かさない
    if (restoring) { setStage(savedY); return; }
    const l = stage.scrollLeft;
    if (expectLeft !== null && Math.abs(l - expectLeft) < 2) return;
    const y = clamp(yFromLeft(l), 0, maxY);
    jump = null;
    cur = target = y;
    expectLeft = l;
    window.scrollTo(0, y);
    update(y);
  }, { passive: true });

  // ホイール:一回で進む量を増やす(横に払うトラックパッドは、巻物にそのまま任せる)
  addEventListener('wheel', e => {
    if (!emaki || e.ctrlKey || dlg.open) return;
    const t = e.target;
    if (t.closest && t.closest('.form-wrap')) {
      const fw = t.closest('.form-wrap');
      if (fw.scrollHeight > fw.clientHeight + 1) return;
    }
    const ax = Math.abs(e.deltaX), ay = Math.abs(e.deltaY);
    let dy;
    if (ay >= ax) dy = e.deltaY; else if (e.shiftKey) dy = e.deltaX; else return;
    if (e.deltaMode === 1) dy *= 40; else if (e.deltaMode === 2) dy *= V;
    e.preventDefault();
    target = clamp(target + dy * 2.4, 0, maxY);
    window.scrollTo(0, target);
    kick();
  }, { passive: false });

  function goY(y, focusEl) {
    y = clamp(y, 0, maxY);
    if (reduce) { cur = target = y; window.scrollTo(0, y); setStage(y); update(y); }
    else {
      const dist = Math.abs(y - cur);
      jump = { from: cur, to: y, t0: performance.now(), dur: clamp(500 + dist * .045, 600, 1500) };
      target = y;
      window.scrollTo(0, y);
      kick();
    }
    if (focusEl) focusEl.focus({ preventScroll: true });
  }

  // 目次・巻頭へ・便りのリンク
  d.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    const el = id && d.getElementById(id);
    if (!el) return;
    if (maki.classList.contains('open')) toggleMenu(false);
    if (!emaki) {
      e.preventDefault();
      let top = el.getBoundingClientRect().top + scrollY - 56;
      let fe = el;
      if (id === 'tayori') {
        // 便りは、お名前の欄が画面に入る所まで送る
        top = $('.form-wrap').getBoundingClientRect().top + scrollY - 72;
        fe = $('#f-name');
      }
      window.scrollTo({ top: id === 'jo' ? 0 : top, behavior: reduce ? 'auto' : 'smooth' });
      fe.focus({ preventScroll: true });
      return;
    }
    e.preventDefault();
    const i = secs.indexOf(el);
    let y = i >= 0 ? starts[i] : 0;
    if (id === 'tayori') {
      const fw = $('.form-wrap');
      // 問い合わせ欄が画面にまるごと入る所まで進める
      const right = $('#tayori').offsetLeft + fw.offsetLeft + fw.offsetWidth;
      y = Math.max(y, TW - right - V * .08);
      goY(y, $('#f-name'));
      return;
    }
    goY(y, el);
  });

  // キーボード:上下・左右・Page・Space・Home・End
  addEventListener('keydown', e => {
    if (!emaki || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (dlg.open) return;
    const t = e.target;
    if (t.closest && t.closest('input,textarea,select,[contenteditable="true"]')) return;
    let dy = null;
    switch (e.key) {
      case 'ArrowLeft': dy = V * .3; break;
      case 'ArrowRight': dy = -V * .3; break;
      case 'ArrowDown': dy = 140; break;
      case 'ArrowUp': dy = -140; break;
      case 'PageDown': dy = V * .85; break;
      case 'PageUp': dy = -V * .85; break;
      case ' ': if (t.closest && t.closest('button,a,summary')) return; dy = (e.shiftKey ? -1 : 1) * V * .85; break;
      case 'Home': e.preventDefault(); goY(0); return;
      case 'End': e.preventDefault(); goY(maxY); return;
      default: return;
    }
    e.preventDefault();
    jump = null;
    target = clamp(target + dy, 0, maxY); // 続けて押した分だけ足す
    window.scrollTo(0, target);
    kick();
  });

  // Tab で移った先が、必ず画面に入るように(余白つき)
  // マウスや指で押した時は、位置を動かさない(キーで来た時だけ画面に入れる)
  let pointerT = 0, restoring = false;
  d.addEventListener('pointerdown', () => { pointerT = performance.now(); }, true);
  d.addEventListener('focusin', e => {
    if (!emaki || dlg.open) return;
    if (performance.now() - pointerT < 800 || restoring) return;
    const el = e.target;
    if (!stage.contains(el) || el.classList.contains('sec')) return;
    requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();
      const m = Math.min(80, V * .06);
      let dy = 0;
      if (r.left < m) dy = m - r.left;              // 左に切れている → 進める
      else if (r.right > V - m) dy = -(r.right - (V - m)); // 右に切れている → 戻す
      if (r.width > V - m * 2) dy = -(r.right - (V - m));
      if (Math.abs(dy) > 1) {
        const y = clamp(cur + dy, 0, maxY);
        jump = null; cur = target = y;
        window.scrollTo(0, y); setStage(y); update(y);
      }
    });
  });

  /* ───── スマホの目次 ───── */
  function toggleMenu(open) {
    maki.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    if (open) { const a = navLinks[Math.max(0, activeI)]; a && a.focus(); }
  }
  menuBtn.addEventListener('click', () => toggleMenu(!maki.classList.contains('open')));
  d.addEventListener('keydown', e => {
    if (e.key === 'Escape' && maki.classList.contains('open')) { toggleMenu(false); menuBtn.focus(); }
  });
  d.addEventListener('click', e => {
    if (maki.classList.contains('open') && !maki.contains(e.target) && e.target !== menuBtn) toggleMenu(false);
  });

  /* ───── 施工例の詳しい説明 ───── */
  const dlg = $('#dlg'), dlgFig = $('#dlg-fig'), dlgTx = $('#dlg-tx');
  let opener = null, savedY = 0;
  $$('.work').forEach(w => {
    $('.work-open', w).addEventListener('click', () => {
      opener = $('.work-open', w);
      savedY = emaki ? cur : scrollY;
      const more = $('.work-more', w);
      dlgTx.innerHTML = more.innerHTML;
      const h = $('h3', dlgTx); if (h) h.id = 'dlg-title';
      const img = $('.work-fig img', w);
      dlgFig.innerHTML = '';
      dlgFig.classList.remove('two');
      const im = d.createElement('img');
      im.src = img.getAttribute('src'); im.alt = img.alt;
      if (+img.getAttribute('width') < +img.getAttribute('height')) im.classList.add('tall');
      if (w.classList.contains('w3')) im.classList.add('sq');
      if (w.classList.contains('w5')) im.classList.add('c5');
      dlgFig.appendChild(im);
      if (w.classList.contains('w2')) {
        // 園部の家は、直す前の同じ座敷も並べる
        // 先に読む側(右・上)に直す前、そのあとに直した後
        const b = d.createElement('figure'); b.className = 'dlg-sub';
        b.innerHTML = '<img src="img/before.jpg" alt="直す前の奥の間。障子紙が破れ、畳が沈んでいる"><figcaption>直す前の奥の間</figcaption>';
        const a = d.createElement('figure'); a.className = 'dlg-sub';
        im.remove(); a.appendChild(im);
        a.insertAdjacentHTML('beforeend', '<figcaption>直した後の座敷</figcaption>');
        dlgFig.append(b, a); dlgFig.classList.add('two');
      }
      root.classList.add('modal');
      dlg.showModal();
      $('#dlg-close').focus();
    });
  });
  function closeDlg() { if (dlg.open) dlg.close(); }
  $('#dlg-close').addEventListener('click', closeDlg);
  dlg.addEventListener('click', e => { if (e.target === dlg) closeDlg(); });
  function backToSaved() {
    if (emaki) { cur = target = savedY; jump = null; window.scrollTo(0, savedY); setStage(savedY); update(savedY); }
    else if (Math.abs(scrollY - savedY) > 0.5) window.scrollTo({ top: savedY, behavior: 'instant' });
  }
  dlg.addEventListener('close', () => {
    root.classList.remove('modal');
    // 元の位置に戻す。ブラウザがフォーカスを戻す時に画面を動かしても、少しの間は元へ戻し続ける
    restoring = true;
    backToSaved();
    if (opener) opener.focus({ preventScroll: true });
    requestAnimationFrame(backToSaved);
    setTimeout(() => { backToSaved(); restoring = false; }, 120);
  });

  /* ───── 便り(問い合わせ) ───── */
  const form = $('#form'), sum = $('#form-sum'), done = $('#form-done');
  const fields = [
    { el: $('#f-name'), err: $('#e-name'), check: v => v ? '' : 'お名前が書かれていません。' },
    { el: $('#f-tel'), err: $('#e-tel'), check: v => {
      if (!v) return '電話番号かメールアドレスが書かれていません。';
      const h = v.replace(/[０-９Ａ-Ｚａ-ｚ＠．（）＋]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
        .replace(/[－ー―‐‑–—−]/g, '-').replace(/[\u3000]/g, ' ');
      // 電話とメールのどちらか 1 つが正しければよい
      const mail = h.split(/[\s,、，;／/]+/).some(t => /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[A-Za-z]{2,}$/.test(t));
      if (mail) return '';
      const tel = (h.match(/[0-9+()\- ]{10,}/g) || []).some(r => /^0\d{9,10}$/.test(r.replace(/[^0-9]/g, '')));
      if (tel) return '';
      return '連絡先の形が違うようです。0 から始まる電話番号か、メールアドレスを書いてください。';
    } },
    { el: $('#f-body'), err: $('#e-body'), check: v => v ? '' : '家のこと、困っていることが書かれていません。ひと言でも構いません。' }
  ];
  function checkField(f) {
    const msg = f.check(f.el.value.trim());
    f.err.textContent = msg;
    f.el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return msg;
  }
  function updateSum() {
    if (sum.hidden) return;
    const n = fields.filter(f => f.el.getAttribute('aria-invalid') === 'true').length;
    if (!n) { sum.hidden = true; sum.textContent = ''; return; }
    sum.textContent = `まだ送れません。足りない所が${kan(n)}つあります。何が足りないかは、それぞれの欄の下に書きました。`;
  }
  fields.forEach(f => f.el.addEventListener('input', () => { if (f.el.getAttribute('aria-invalid') === 'true') { checkField(f); updateSum(); } }));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const msgs = fields.map(checkField).filter(Boolean);
    if (msgs.length) {
      sum.hidden = false;
      sum.textContent = `まだ送れません。足りない所が${kan(msgs.length)}つあります。何が足りないかは、それぞれの欄の下に書きました。`;
      $('.form-wrap').scrollTop = 0;
      const first = fields.find(f => f.el.getAttribute('aria-invalid') === 'true');
      if (emaki) { first && first.el.focus(); return; }
      // スマホ:足りない所の一覧(出ない時は最初の欄の見出し)が、上の帯のすぐ下に来るまで送る
      first && first.el.focus({ preventScroll: true });
      const mark = sum.offsetHeight > 2 ? sum : first && first.el.closest('.f');
      if (mark) toBelowBar(mark);
      return;
    }
    sum.hidden = true;
    $('#done-name').textContent = fields[0].el.value.trim();
    form.hidden = true;
    done.hidden = false;
    done.focus({ preventScroll: true });
    if (emaki) { stage.scrollTop = 0; $('.form-wrap').scrollTop = 0; }
    else toBelowBar(done);
  });
  function toBelowBar(el) {
    const bar = $('.top');
    const h = bar ? bar.getBoundingClientRect().bottom : 56;
    window.scrollTo({ top: Math.max(0, Math.round(el.getBoundingClientRect().top + scrollY - h - 16)), behavior: 'instant' });
  }
  $('#again').addEventListener('click', () => {
    form.reset();
    fields.forEach(f => { f.el.removeAttribute('aria-invalid'); f.err.textContent = ''; });
    done.hidden = true; form.hidden = false;
    fields[0].el.focus();
  });

  /* ───── 開幕 ───── */
  if (!reduce) {
    root.classList.add('opening');
    // 社名の一字ずつ、筆の遅れ
    $$('.jo-h1 .c').forEach((c, i) => c.style.setProperty('--d', (.7 + (i ? .4 + i * .1 : 0)).toFixed(2) + 's'));
    const heroVeil = $('.jo .veil');
    setTimeout(() => runVeil(heroVeil), 750);
    setTimeout(() => root.classList.add('unrolled'), 1500);
    const endOpening = () => {
      if (!root.classList.contains('opening')) return;
      root.classList.remove('opening');
      root.classList.add('unrolled');
      runVeil(heroVeil);
    };
    setTimeout(endOpening, 2700);
    // 開幕の途中で送り始めたら、待たせずに巻物を開ききる
    const skip = () => { if (scrollY > 4) endOpening(); };
    addEventListener('scroll', skip, { passive: true });
    addEventListener('keydown', e => { if (e.key !== 'Tab' && e.key !== 'Shift') endOpening(); });
  }

  /* ───── 始める ───── */
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(measure, 120); });
  wideMQ.addEventListener('change', measure);
  reduceMQ.addEventListener('change', () => { reduce = reduceMQ.matches; if (reduce) veils.forEach(runVeil); });
  measure();
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(measure);
  addEventListener('load', measure);
})();
