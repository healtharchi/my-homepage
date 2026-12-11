/* ホーソン ビルダーズ — 動きと操作 */
(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const RMQ = '(prefers-reduced-motion: reduce)';

  /* ---------- 動きを減らす設定 ---------- */
  let reduced = null;
  const onReduced = [];
  function checkReduced() {
    const m = window.matchMedia(RMQ).matches;
    if (m !== reduced) {
      reduced = m;
      root.classList.toggle('rm', m);
      onReduced.forEach((fn) => fn(m));
    }
    return reduced;
  }
  try { window.matchMedia(RMQ).addEventListener('change', checkReduced); } catch (e) { /* 古い環境 */ }

  /* ---------- ① ガレージの戸 ---------- */
  const door = $('#door');
  function dropDoor() { if (door && door.parentNode) door.parentNode.removeChild(door); }
  onReduced.push((m) => { if (m) dropDoor(); });

  /* ---------- 帯のメニュー(スマホ) ---------- */
  const menuBtn = $('.bar-menu');
  const nav = $('#nav');
  function setMenu(open) {
    nav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  }
  menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  $$('a', nav).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  $('.bar-write').addEventListener('click', () => setMenu(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
  });

  /* ---------- 現れる動き ---------- */
  const rvs = $$('.rv');
  function showAll() { rvs.forEach((el) => el.classList.add('in')); }
  onReduced.push((m) => { if (m) showAll(); });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((ents) => {
      ents.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rvs.forEach((el) => io.observe(el));
  } else {
    showAll();
  }

  /* ---------- ② ペンキの色見本 ---------- */
  const svg = $('.elev-svg');
  const EDGE = (() => {
    // 刷毛の毛先のぎざぎざ(決まった並び)
    let d = 'M-900 -20 L0 -20';
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let y = -10; y <= 520; y += 9) {
      const dx = 6 + rnd() * 26;
      d += ` L${dx.toFixed(1)} ${y} L${(dx * 0.4).toFixed(1)} ${y + 4.5}`;
    }
    return d + ' L0 530 L-900 530 Z';
  })();
  const PART_RANGE = { siding: [160, 640], trim: [110, 690], door: [366, 434] };
  const parts = {};
  ['siding', 'trim', 'door'].forEach((name) => {
    const clip = $('#wipe-' + name + ' .wipe', svg);
    clip.setAttribute('d', EDGE);
    clip.setAttribute('transform', 'translate(-40 0)');
    parts[name] = {
      base: $('.base[data-part="' + name + '"]', svg),
      wet: $('.wet[data-part="' + name + '"]', svg),
      clip,
      raf: 0,
      target: null,
    };
  });
  function finishPaint(p) {
    if (p.raf) cancelAnimationFrame(p.raf);
    p.raf = 0;
    if (p.target) p.base.setAttribute('fill', p.target);
    p.clip.setAttribute('transform', 'translate(-40 0)');
    p.target = null;
  }
  function paint(name, color) {
    const p = parts[name];
    finishPaint(p);
    if (checkReduced()) { p.base.setAttribute('fill', color); p.wet.setAttribute('fill', color); return; }
    p.target = color;
    p.wet.setAttribute('fill', color);
    const [x0, x1] = PART_RANGE[name];
    const from = x0 - 34, to = x1 + 2;
    const dur = 540;
    let t0 = 0;
    const step = (now) => {
      if (!t0) t0 = now;
      const k = clamp((now - t0) / dur);
      const e = 1 - Math.pow(1 - k, 2.2);
      p.clip.setAttribute('transform', 'translate(' + (from + (to - from) * e).toFixed(1) + ' 0)');
      if (k < 1) { p.raf = requestAnimationFrame(step); } else { p.raf = 0; finishPaint(p); }
    };
    p.raf = requestAnimationFrame(step);
  }
  const combo = $('#combo .combo-v');
  const LABEL = { siding: '外壁', trim: 'トリム', door: 'ドア' };
  function updateCombo() {
    combo.textContent = ['siding', 'trim', 'door'].map((n) => {
      const b = $('.chip-set[data-part="' + n + '"] .chip[aria-pressed="true"]');
      return LABEL[n] + ' ' + b.dataset.code + ' ' + b.dataset.name;
    }).join(' × ');
  }
  $$('.chip-set').forEach((set) => {
    const name = set.dataset.part;
    set.addEventListener('click', (e) => {
      const b = e.target.closest('.chip');
      if (!b || b.getAttribute('aria-pressed') === 'true') return;
      $$('.chip', set).forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
      paint(name, b.dataset.color);
      updateCombo();
    });
  });

  /* ---------- ③ 2×6の壁をほどく ---------- */
  const wall = $('#wall');
  const pin = $('.wall-pin', wall);
  const stack = $('#stack');
  const layers = $$('.ly', stack);
  const rows = $$('#parts li');
  const N = layers.length;
  let wallTop = 0, wallRun = 1, gap = 30, lastP = -1, flat = false;
  const FLAT_Q = '(max-width: 360px), (max-height: 660px)';
  const tagOn = new Array(N).fill(false);
  const rowOn = new Array(N).fill(false);
  function measureWall() {
    flat = window.matchMedia(FLAT_Q).matches;
    root.classList.toggle('wall-flat', flat);
    const r = wall.getBoundingClientRect();
    wallTop = r.top + window.scrollY;
    wallRun = Math.max(1, wall.offsetHeight - pin.offsetHeight);
    const packed = layers.reduce((s, l) => s + l.offsetWidth, 0);
    gap = clamp((stack.clientWidth - packed) / (N - 1), 2, 70);
    lastP = -1;
  }
  function setWall(p) {
    const t = (reduced || flat) ? 1 : clamp(p / 0.82);
    let off = 0;
    for (let i = 0; i < N; i++) {
      let on, tag;
      if (i > 0) {
        const s = clamp(t * (N - 1) - (i - 1));
        off += gap * s;
        on = s > 0.55;
        tag = on;
      } else {
        on = t > 0.02;
        tag = true;
      }
      if (on !== rowOn[i]) { rowOn[i] = on; rows[i].classList.toggle('on', on); }
      if (tag !== tagOn[i]) { tagOn[i] = tag; layers[i].classList.toggle('on', tag); }
      layers[i].style.transform = 'translate3d(' + off.toFixed(1) + 'px,0,0)';
    }
  }

  /* ---------- 送りの処理(rAF でまとめる) ---------- */
  let ticking = false;
  function frame() {
    ticking = false;
    const rm = checkReduced();
    const p = (rm || flat) ? 1 : clamp((window.scrollY + barH() - wallTop) / wallRun);
    if (Math.abs(p - lastP) > 0.0005) { lastP = p; setWall(p); }
  }
  let _barH = 0;
  function barH() { return _barH; }
  function onScroll() { checkReduced(); if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  function onResize() {
    _barH = $('#bar').offsetHeight;
    measureWall();
    onScroll();
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(document.body);
  onReduced.push(() => { lastP = -1; onScroll(); });

  /* ---------- 施工例の詳しい札 ---------- */
  const WORKS = [
    {
      no: 'W-01', title: '一宮町の2階建て。灰青の板と、米杉の戸2枚',
      img: 'img/work1.jpg', alt: '灰青色の横張りの板の外壁の2階建て。窓まわりは白いトリムで、ガレージに木の戸が2枚。左に小さな屋根の玄関と階段。', tall: false,
      dl: [['場所', '千葉県 長生郡 一宮町'], ['完成', '2023年'], ['延床', '132㎡(2階建て)'], ['色', '外壁 HB-226 ハーバーブルー/トリム HB-101 ミルクホワイト']],
      body: ['家族4人とサーフボード5枚。玄関は左の小さな庇の下で、広いポーチは庭の側に回した。写真は道の側。車2台のガレージは奥行きを深めにとり、奥の壁にボードと自転車を掛ける。', 'ガレージの戸は、米杉の板を縦に張って2枚に分けた。上の小窓から、昼はガレージの中に光が入る。']
    },
    {
      no: 'W-02', title: '長生村の平屋。赤いドアと、3段の階段',
      img: 'img/work2.jpg', alt: '白い横張りの板の外壁に、格子窓の付いた赤い玄関ドア。ポーチへ上がる木の階段が3段と、白い手すり。', tall: true,
      dl: [['場所', '千葉県 長生郡 長生村'], ['完成', '2021年'], ['延床', '98㎡(平屋)'], ['色', '外壁 HB-211 ソルトホワイト/ドア HB-512 バーンレッド']],
      body: ['玄関の前は、小さな庇の下に階段3段の踊り場。施主は色見本の札を3週間玄関に貼って、最後にこの赤に決めた。ドアの上半分は6枚の格子のガラス。', 'ポーチの床は庭より3段上げた。大雨の時に、庭の水が床下に入らない高さ。']
    },
    {
      no: 'W-03', title: '白子町の家。玄関の横に、長靴を脱ぐ土間',
      img: 'img/work3.jpg', alt: '外から入る紺のドアの横の土間。白い縦張りの板の壁に掛け金物、長い木のベンチ、その下に長靴。', tall: false,
      dl: [['場所', '千葉県 長生郡 白子町'], ['完成', '2024年'], ['延床', '115㎡(2階建て)'], ['工事の範囲', '新築。外から入る土間を含む']],
      body: ['アメリカではマッドルームと呼ぶ。外から帰って、泥と砂を落とす部屋。紺のドアから直接入れる。', '長いベンチに座って長靴を脱ぎ、上着と帽子は壁の金物に掛ける。床はモルタルの土間で、砂はほうきで外へ掃き出せる。壁は白く塗った縦張りの板。']
    },
    {
      no: 'W-04', title: '山武市の小さな平屋。深緑の外壁と砂利の庭',
      img: 'img/work4.jpg', alt: '深緑の横張りの板の外壁の小さな平屋。赤い玄関ドアに木の階段と手すり。前庭は砂利敷きで、横に松の木。', tall: false,
      dl: [['場所', '千葉県 山武市'], ['完成', '2019年'], ['延床', '76㎡(平屋)'], ['色', '外壁 HB-232 パインシェード']],
      body: ['夫婦2人の家。部屋は2つと、広い居間。敷地が狭く、ポーチは奥行き1.2mの小さな物にした。', '外壁の深緑は、横に立つ松に合わせて選んだ。前庭は芝をやめて砂利にした。海からの砂が混ざっても、掃かずに済む。']
    },
    {
      no: 'W-05', title: '九十九里町の家。白い羽目板の居間',
      img: 'img/living.jpg', alt: '白い板張りの壁と上げ下げ窓のある居間。木の床に、使い込んだ革のソファ。', tall: false,
      dl: [['場所', '千葉県 山武郡 九十九里町'], ['完成', '2020年'], ['延床', '104㎡(2階建て)'], ['窓', '上げ下げ窓']],
      body: ['居間の壁は横張りの羽目板を白く塗った。窓の枠も同じ白。', '窓は上げ下げ窓が2つ。窓台はソファの背より高くそろえ、座ったまま外の松が見える。']
    },
    {
      no: 'W-06', title: '大網白里市の家。紺の框組の台所',
      img: 'img/kitchen.jpg', alt: '紺色に塗った框の扉が並ぶ台所。木の天板に、窓から光が入る。', tall: false,
      dl: [['場所', '千葉県 大網白里市'], ['完成', '2022年'], ['延床', '121㎡(2階建て)'], ['台所', '扉 HB-115 ネイビー/天板 木']],
      body: ['台所の扉は、うちの大工が框を組んで作り、塗装班が紺に塗った。', '天板は木。流しの前に窓を取り、朝の光が手元に入るようにした。']
    }
  ];
  const sheet = $('#sheet');
  const sFig = $('#sheet-fig');
  let savedY = 0;
  let savedSize = '';
  let opener = null;
  function openWork(i, btn) {
    const w = WORKS[i];
    savedY = window.scrollY;
    savedSize = window.innerWidth + 'x' + window.innerHeight;
    window.scrollTo({ top: savedY, left: 0, behavior: 'instant' });
    opener = btn;
    $('#sheet-no').textContent = w.no;
    $('#sheet-h').textContent = w.title;
    const sImg = new Image();
    sImg.width = w.tall ? 900 : 1200; sImg.height = w.tall ? 1200 : 900;
    sImg.alt = w.alt; sImg.src = w.img;
    if (w.tall) sImg.className = 'tall';
    sFig.replaceChildren(sImg);
    const dl = $('#sheet-dl'); dl.textContent = '';
    w.dl.forEach(([k, v]) => {
      const dt = document.createElement('dt'); dt.textContent = k;
      const dd = document.createElement('dd'); dd.textContent = v;
      dl.append(dt, dd);
    });
    const body = $('#sheet-body'); body.textContent = '';
    w.body.forEach((t) => { const p = document.createElement('p'); p.textContent = t; body.append(p); });
    root.classList.add('lock');
    sheet.showModal();
    sheet.scrollTop = 0;
    $('#sheet-x').focus({ preventScroll: true });
  }
  $$('.work-btn').forEach((b) => b.addEventListener('click', () => openWork(+b.dataset.w, b)));
  $('#sheet-x').addEventListener('click', () => sheet.close());
  sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });
  sheet.addEventListener('close', () => {
    root.classList.remove('lock');
    const same = savedSize === window.innerWidth + 'x' + window.innerHeight;
    const back = () => {
      if (same || !opener) window.scrollTo({ top: savedY, left: 0, behavior: 'instant' });
      else opener.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    };
    back();
    if (opener) opener.focus({ preventScroll: true });
    requestAnimationFrame(() => { if (!same || Math.abs(window.scrollY - savedY) > 1) back(); });
  });

  /* ---------- 問い合わせ ---------- */
  const form = $('#form');
  const done = $('#done');
  const sum = $('#form-sum');
  const toHalf = (s) => s
    .replace(/[０-９Ａ-Ｚａ-ｚ＠．＿＋]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
    .replace(/[‐‑‒–—―−ー－﹣]/g, '-')
    .replace(/[\s　（）()]/g, '');
  function checkContact(v) {
    const s = toHalf(v);
    if (!s) return '電話番号かメールアドレスを書いてください。';
    if (s.includes('@')) {
      return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s) ? '' : 'メールアドレスの形が違うようです。○○@○○.jp のように書いてください。';
    }
    if (/^\+?[0-9-]+$/.test(s)) {
      const d = s.replace(/^\+81/, '0').replace(/-/g, '');
      if (/^0\d{9,10}$/.test(d)) return '';
      return '電話番号は0から始まる10桁か11桁で書いてください。';
    }
    return '電話番号かメールアドレスを書いてください。';
  }
  const fields = [
    { el: $('#f-name'), err: $('#e-name'), test: (v) => (v.trim() ? '' : 'お名前を書いてください。') },
    { el: $('#f-contact'), err: $('#e-contact'), test: checkContact },
    { el: $('#f-msg'), err: $('#e-msg'), test: (v) => (v.trim() ? '' : '相談の内容を書いてください。') },
  ];
  function validate(f) {
    const msg = f.test(f.el.value);
    f.err.textContent = msg;
    f.err.classList.toggle('show', !!msg);
    if (msg) f.el.setAttribute('aria-invalid', 'true'); else f.el.removeAttribute('aria-invalid');
    return !msg;
  }
  fields.forEach((f) => {
    f.el.addEventListener('input', () => {
      if (f.el.hasAttribute('aria-invalid') && validate(f) && !fields.some((g) => g.el.hasAttribute('aria-invalid'))) sum.hidden = true;
    });
    f.el.addEventListener('blur', () => { if (f.el.value.trim()) validate(f); });
  });
  function scrollToBlock(el) {
    const top = el.getBoundingClientRect().top + window.scrollY - barH() - 16;
    window.scrollTo({ top: Math.max(0, top), left: 0, behavior: 'instant' });
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const bad = fields.filter((f) => !validate(f));
    if (bad.length) {
      const names = bad.map((f) => f.el.closest('.f').querySelector('label').firstChild.textContent.trim());
      sum.textContent = '';
      const strong = document.createElement('b');
      strong.textContent = '足りない所が' + bad.length + 'つあります:';
      sum.append(strong, document.createTextNode(names.join('・')));
      sum.hidden = false;
      bad[0].el.focus({ preventScroll: true });
      scrollToBlock(sum);
      return;
    }
    sum.hidden = true;
    form.reset();
    form.hidden = true;
    done.hidden = false;
    done.focus({ preventScroll: true });
    scrollToBlock(done);
  });

  /* ---------- 始める ---------- */
  checkReduced();
  if (!reduced && door) {
    void door.offsetWidth;
    door.classList.add('go');
    door.addEventListener('animationend', (e) => { if (e.target === door) dropDoor(); });
    setTimeout(dropDoor, 2400);
  } else {
    dropDoor();
  }
  onResize();
  window.addEventListener('load', onResize);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(onResize);
})();
