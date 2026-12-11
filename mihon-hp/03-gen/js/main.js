/* 玄建築工房 ― 明かり(①)、幕(②)、線と数字(③) */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]still\b/.test(location.search);
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var easeIO = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ───── 施工例の詳しい説明 ───── */
  var WORKS = [
    { img: 'img/work1.jpg', pos: '22% 50%', name: '葉山・石壁の家', meta: '神奈川県三浦郡葉山町/2024年完成/延床 142㎡/夫婦と子ども二人',
      alt: '夕暮れの居間。大谷石を積んだ壁一面を、床に置いた小さな行灯が照らし、左の窓の外に海と岬が見える',
      txt: ['石の壁一枚に、居間の灯りを全部あずけた。',
        '居間の天井には照明が一つもありません。幅 7.2 メートルの大谷石の壁に、床に置いた行灯を一つだけ向け、石の凹凸を横から浮かせています。',
        '夕方は、窓の外の岬に灯りがともるまで部屋の灯りを点けません。テレビは置かず、ソファは石の壁と海の両方が見える向きにしました。'],
      spec: [['構造', '鉄筋コンクリート造+木造 2 階建て'], ['外壁', '焼杉 15mm 縦張り'], ['居間の壁', '大谷石 荒目 厚 60mm'], ['床', '栗 幅 120mm'], ['夜の照度', '居間 25〜35 ルクス'], ['設計/工事', '15 か月/12 か月']] },
    { img: 'img/work2.jpg', name: '逗子・ヤマモミジの中庭', meta: '神奈川県逗子市/2023年完成/延床 118㎡/夫婦二人',
      alt: '夜の中庭。紅葉したヤマモミジが一本立ち、ガラス戸の奥に室内の灯りが見える',
      txt: ['ヤマモミジ一本のために、家をロ⁠の⁠字に曲げた。',
        '敷地にもとからあった樹齢およそ四十年のヤマモミジを残すため、家を中庭の周りに回しました。どの部屋からも、同じ一本の木が違う角度で見えます。',
        '夜は庭の隅に、高さ 400 ミリの灯りを一本だけ。室内の灯りを落とすと、ガラスの映り込みが消えて、葉の色が廊下から見えるようになります。'],
      spec: [['構造', '木造 平屋'], ['外壁', '焼杉 15mm'], ['中庭', '4.5m × 5.4m、那智石の砂利敷き'], ['床', '栗'], ['中庭の照明', '低い柱の灯り 1 本'], ['設計/工事', '13 か月/11 か月']] },
    { img: 'img/work3.jpg', name: '鎌倉・二階堂の階段の家', meta: '神奈川県鎌倉市二階堂/2022年完成/延床 131㎡/夫婦と母',
      alt: '黒い鉄の桁に木の段板を載せた階段。上の高窓から光が入り、奥に食堂と庭が見える',
      txt: ['黒皮鉄のささら桁に、栗の段板を十四枚。',
        '谷戸の奥の細長い敷地です。食堂の脇を二層の吹き抜けにして、壁に沿って階段を一本掛けました。壁は墨を混ぜた左官で、上の高窓の光を鈍く受けます。',
        '段板の下には蹴込みを付けていません。夕方、段の隙間から奥の庭が透けて見えます。夜は階段の足元の行灯ひとつで上り下りします。'],
      spec: [['構造', '木造 2 階建て(階段は鉄骨)'], ['階段', '黒皮鉄 12mm+栗 段板 厚 45mm'], ['壁', '墨入りの左官'], ['床', '土間コンクリート 金ごて押さえ'], ['蹴上げ', '196mm'], ['設計/工事', '14 か月/12 か月']] },
    { img: 'img/work4.jpg', name: '秋谷・縦一本の窓の湯殿', meta: '神奈川県横須賀市秋谷/2021年完成/延床 104㎡/一人暮らし',
      alt: '黒い石張りの浴室。縦に細い窓の光が、湯を張った浴槽の水面に映っている',
      txt: ['玄昌石の浴室。窓は、幅 300 ミリの縦長を一本だけ。',
        '壁と床、浴槽の縁まで、宮城県雄勝の玄昌石で張りました。窓は曇りガラスの縦長一本。外の木の影が映り、湯を張ると水面にもう一本の窓ができます。',
        '照明は腰掛けの下の足元灯だけです。昼は窓、夜は足元。どちらの時間も、石の黒が一番深く見える明るさにしています。'],
      spec: [['構造', '木造 平屋'], ['浴室', '玄昌石(宮城県雄勝)壁・床・浴槽'], ['窓', '幅 300mm × 高さ 1,500mm'], ['外壁', '焼杉'], ['浴室の照明', '足元灯 1 つ'], ['設計/工事', '12 か月/10 か月']] },
    { img: 'img/work5.jpg', name: '三崎・海へ振った食卓', meta: '神奈川県三浦市三崎/2020年完成/延床 156㎡/夫婦と子ども二人',
      alt: '夕暮れの海に面した食堂。窓の前に厚い木の食卓と椅子四脚が置かれている',
      txt: ['食卓を 7 度だけ海へ振った。窓を背にした席からも、横を向けば城ヶ島。',
        '四人家族の食堂です。窓は床から 750 ミリ、食卓の天板と同じ高さから始め、座ると海だけが見えるようにしました。',
        '天板は厚 60 ミリの栗を三枚、継ぎ目を見せて剥ぎ合わせました。食卓の上には照明を吊らず、部屋の隅の行灯と、夕方の空の明るさだけで食事をします。'],
      spec: [['構造', '鉄筋コンクリート造+木造 2 階建て'], ['食卓', '栗 三枚剥ぎ 2,700mm × 1,000mm、椅子 4 脚'], ['窓', '床から 750mm、幅 6.3m'], ['外壁', '焼杉/打放しコンクリート'], ['食堂の照度', '夕方 40 ルクス'], ['設計/工事', '16 か月/13 か月']] },
    { img: 'img/work6.jpg', name: '汐見・十一メートルの廊下', meta: '神奈川県三浦郡汐見町/2019年完成/延床 97㎡/夫婦二人',
      alt: '玄関の土間から奥へ続く長い廊下。壁の足元に埋めた小さな明かりだけが灯っている',
      txt: ['玄関から居間まで十一メートル。灯りは床から 150 ミリ。',
        '事務所から歩いて十分の家です。玄関の土間から、居間まで真っ直ぐの廊下が続きます。灯りは焼杉の壁の足元に、150 ミリの高さで五つだけ。',
        '帰ってきた人は、暗い廊下を光の点に沿って歩き、左の坪庭を横目に居間へ入ります。一番短い工期で建てた家ですが、一番よく見学をお願いされる家です。'],
      spec: [['構造', '木造 平屋'], ['廊下', '長さ 11m × 幅 1,050mm'], ['足元の灯り', '床から 150mm に 5 つ'], ['床', '栗、土間は玄昌石'], ['外壁', '焼杉'], ['設計/工事', '12 か月/9 か月']] }
  ];

  /* ───── 動きを減らす設定・JS あり ───── */
  if (!reduced) {
    root.classList.add('lamp-on');
  }

  /* ───── 上の帯 ───── */
  var bar = $('#bar');
  var menuBtn = $('#menuBtn');
  var nav = $('#nav');
  function setMenu(open) {
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    nav.classList.toggle('is-open', open);
    $('.bar__menu-txt').textContent = open ? '閉じる' : '目次';
  }
  menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
  $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); }
  });

  /* 今いる区間をメニューに */
  var navLinks = $$('a', nav);
  if ('IntersectionObserver' in window) {
    var secIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        navLinks.forEach(function (a) {
          a.setAttribute('aria-current', a.getAttribute('href') === '#' + e.target.id ? 'true' : 'false');
        });
      });
    }, { rootMargin: '-48% 0px -48% 0px' });
    ['top', 'idea', 'works', 'material', 'numbers', 'flow', 'company', 'contact'].forEach(function (id) {
      var el = document.getElementById(id); if (el) secIO.observe(el);
    });
  }

  /* ───── ③ 線と数字・文字の出現 ───── */
  var reveal = $$('.rise, .seam, .num, .flow__step');
  if (reduced || !('IntersectionObserver' in window)) {
    reveal.forEach(function (el) { el.classList.add('is-on'); });
  } else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-on'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });
    reveal.forEach(function (el) { io.observe(el); });
  }

  /* ───── ① 明かり ───── */
  var input = { x: -1, y: -1, mode: finePointer ? 'auto' : 'auto', last: 0, touched: 0 };
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
      input.x = e.clientX; input.y = e.clientY; input.mode = 'mouse'; input.last = performance.now();
    }
  }, { passive: true });
  function onTouch(e) {
    var t = e.touches && e.touches[0]; if (!t) return;
    input.x = t.clientX; input.y = t.clientY; input.mode = 'touch'; input.touched = performance.now();
  }
  window.addEventListener('touchstart', onTouch, { passive: true });
  window.addEventListener('touchmove', onTouch, { passive: true });
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Tab' || e.key.indexOf('Arrow') === 0 || e.key === ' ' || e.key === 'PageDown' || e.key === 'PageUp') {
      if (input.mode === 'mouse') input.mode = 'auto';
    }
  });

  function Lamp(box, opts) {
    this.box = box;
    this.cv = $('.lamp', box);
    this.ctx = this.cv.getContext('2d');
    this.amb = opts.amb;
    this.rf = opts.r;
    this.seed = opts.seed || 0;
    this.on = false;
    this.I = opts.I == null ? 1 : opts.I;
    this.grow = 1;
    this.x = -1; this.y = -1; this.r = 0;
    this.prev = '';
    this.resize();
  }
  Lamp.prototype.resize = function () {
    var w = this.box.clientWidth, h = this.box.clientHeight;
    var s = Math.min(window.devicePixelRatio || 1, 1) * 0.5;
    this.w = w; this.h = h; this.s = s;
    this.cv.width = Math.max(2, Math.round(w * s));
    this.cv.height = Math.max(2, Math.round(h * s));
    this.base = Math.max(w, h) * (w < 700 ? this.rf * 1.55 : this.rf);
    if (this.x < 0) { this.x = w * 0.62; this.y = h * 0.5; }
    this.prev = '';
  };
  Lamp.prototype.target = function (now, rect) {
    var w = this.w, h = this.h;
    var fe = document.activeElement;
    if (fe && fe !== document.body && this.box.contains(fe) && input.mode !== 'mouse') {
      var r = fe.getBoundingClientRect();
      return [r.left + r.width / 2 - rect.left, r.top + r.height / 2 - rect.top];
    }
    if (input.mode === 'mouse' || (input.mode === 'touch' && now - input.touched < 2600)) {
      return [input.x - rect.left, input.y - rect.top];
    }
    /* ゆっくり自分で動く(スマホ・キーボード・最初) */
    var t = now / 1000 + this.seed;
    /* 狭い画面は楕円を一定の速さで回る(3 秒で 60〜90px ほど) */
    if (w < 700) return [w * (0.5 + 0.3 * Math.cos(t * 0.18)), h * (0.5 + 0.2 * Math.sin(t * 0.18))];
    return [w * (0.55 + 0.3 * Math.sin(t * 0.23) * Math.cos(t * 0.07)),
            h * (0.48 + 0.22 * Math.sin(t * 0.31 + 1.3))];
  };
  Lamp.prototype.frame = function (now, dt) {
    var rect = this.box.getBoundingClientRect();
    var tg = this.target(now, rect);
    var k = 1 - Math.pow(0.0015, dt / 1000);   /* なめらかに追う */
    this.x += (tg[0] - this.x) * k;
    this.y += (tg[1] - this.y) * k;
    var tr = this.base * this.grow;
    this.r += (tr - this.r) * (1 - Math.pow(0.02, dt / 1000));
    /* 描く解像度(半分)で 1 画素も動いていない時は描き直さない */
    var s = this.s;
    var key = ((this.x * s) | 0) + ',' + ((this.y * s) | 0) + ',' + ((this.r * s) | 0) + ',' + this.I.toFixed(2);
    if (key === this.prev) return;
    this.prev = key;
    this.draw();
  };
  Lamp.prototype.draw = function () {
    var c = this.ctx, s = this.s, I = this.I;
    var x = this.x * s, y = this.y * s, r = Math.max(1, this.r * s);
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, this.cv.width, this.cv.height);
    c.fillStyle = 'rgba(8,7,6,' + this.amb + ')';
    c.fillRect(0, 0, this.cv.width, this.cv.height);
    if (I <= 0.001) return;
    c.globalCompositeOperation = 'destination-out';
    var g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(0,0,0,' + (0.98 * I) + ')');
    g.addColorStop(0.35, 'rgba(0,0,0,' + (0.92 * I) + ')');
    g.addColorStop(0.7, 'rgba(0,0,0,' + (0.38 * I) + ')');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.globalCompositeOperation = 'source-over';
    var g2 = c.createRadialGradient(x, y, 0, x, y, r * 0.8);
    g2.addColorStop(0, 'rgba(255,196,128,' + (0.07 * I) + ')');
    g2.addColorStop(1, 'rgba(255,196,128,0)');
    c.fillStyle = g2;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };

  var lamps = [];
  var heroLamp = null, worksLamp = null;
  if (!reduced) {
    heroLamp = new Lamp($('.hero'), { amb: 0.86, r: 0.23, I: 0, seed: 0 });
    worksLamp = new Lamp($('#worksStage'), { amb: 0.8, r: 0.26, I: 1, seed: 7 });
    lamps = [heroLamp, worksLamp];
    if ('IntersectionObserver' in window) {
      var lio = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          lamps.forEach(function (l) { if (l.box === e.target) { l.on = e.isIntersecting; l.prev = ''; } });
        });
      });
      lamps.forEach(function (l) { lio.observe(l.box); });
    } else {
      lamps.forEach(function (l) { l.on = true; });
    }
  }

  /* ───── 開幕:線 → 社名 → 明かりが灯る(約 3.4 秒) ───── */
  var introStart = 0;
  function startIntro() {
    if (root.classList.contains('is-in')) return;
    /* 途中の位置で開いた時(再読み込み・リンク)は、開幕を待たせない */
    var skip = window.scrollY > 40 || (location.hash && location.hash !== '#top');
    if (skip) root.classList.add('skip-in');
    root.classList.add('is-in');
    introStart = performance.now() - (skip ? 4000 : 0);
  }
  requestAnimationFrame(function () { requestAnimationFrame(startIntro); });
  setTimeout(startIntro, 400);

  /* ───── ② 幕(施工例を固定して切り替える) ───── */
  var pin = !reduced;
  var track = $('#worksTrack'), stage = $('#worksStage');
  var slides = $$('.slide', stage);
  var N = slides.length;
  var hudCur = $('#hudCur'), hudName = $('#hudName'), hudBar = $('#hudBar');
  var idxBtns = $$('.works__idx button', stage);
  var openBtns = $$('.slide .slide__open', stage);
  var geo = { top: 0, h: 0, vh: 0, cw: 0, ang: 0 };
  var curIdx = -1, lastP = -1;
  var parts = slides.map(function (s) {
    return { c: $('.curtain', s), i: $('.curtain__in', s), img: $('.slide__img', s), t: -1 };
  });

  if (pin) root.classList.add('pin');

  function measure() {
    var vh = window.innerHeight;
    if (pin) {
      var W = stage.clientWidth, H = stage.clientHeight;
      var deg = W < 900 ? 9 : 12, a = deg * Math.PI / 180;
      var rx = W / 2 * Math.cos(a) + H / 2 * Math.sin(a);
      var ry = W / 2 * Math.sin(a) + H / 2 * Math.cos(a);
      geo.cw = Math.ceil(rx * 2) + 6; geo.ang = deg;
      stage.style.setProperty('--cw', geo.cw + 'px');
      stage.style.setProperty('--ch', (Math.ceil(ry * 2) + 6) + 'px');
      stage.style.setProperty('--sw', W + 'px');
      stage.style.setProperty('--sh', H + 'px');
      stage.style.setProperty('--ang', deg + 'deg');
      parts.forEach(function (p) { p.t = -1; });
    }
    var r = track.getBoundingClientRect();
    geo.top = r.top + window.scrollY; geo.h = track.offsetHeight; geo.vh = H || vh;
    lamps.forEach(function (l) { l.resize(); });
    lastP = -1;
  }
  var H = 0;

  var jumpNow = false;
  function setIdx(i) {
    if (i === curIdx) return;
    var first = curIdx < 0 || jumpNow || Math.abs(i - curIdx) > 1, dir = i > curIdx ? 1 : -1;
    curIdx = i;
    var no = ('0' + (i + 1)).slice(-2), nm = WORKS[i].name;
    idxBtns.forEach(function (b, k) { b.setAttribute('aria-current', k === i ? 'true' : 'false'); });
    fillMeta(i, !first);
    if (first || !hudCur.animate) {
      [hudCur, hudName].forEach(function (el) { if (el.getAnimations) el.getAnimations().forEach(function (a) { a.onfinish = null; a.cancel(); }); });
      hudCur.textContent = no; hudName.textContent = nm; return;
    }
    [hudCur, hudName].forEach(function (el, k) {
      if (el.getAnimations) el.getAnimations().forEach(function (a) { a.onfinish = null; a.cancel(); });
      var out = el.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(' + (-dir * 105) + '%)', opacity: 0 }],
        { duration: 300, easing: 'cubic-bezier(.7,0,.8,.3)', fill: 'forwards', delay: k * 60 });
      out.onfinish = function () {
        el.textContent = k === 0 ? ('0' + (curIdx + 1)).slice(-2) : WORKS[curIdx].name;
        el.animate([{ transform: 'translateY(' + (dir * 105) + '%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }],
          { duration: 620, easing: 'cubic-bezier(.2,.7,.1,1)', fill: 'forwards' });
      };
    });
  }

  var hudMeta = $('#hudMeta'), hmOpen = $('#hmOpen'), metaT;
  function fillMeta(i, anim) {
    var put = function () {
      var s = slides[i];
      $('#hmName').textContent = ('0' + (i + 1)).slice(-2) + ' ' + WORKS[i].name;
      $('#hmDl').innerHTML = $('.slide__dl', s).innerHTML;
      $('#hmWord').textContent = $('.slide__word', s).textContent;
      hmOpen.setAttribute('aria-label', WORKS[i].name + 'を見る');
      hudMeta.classList.remove('is-swap');
    };
    clearTimeout(metaT);
    if (!anim) { put(); return; }
    hudMeta.classList.add('is-swap');
    metaT = setTimeout(put, 280);
  }
  hmOpen.addEventListener('click', function () { openWork(curIdx < 0 ? 0 : curIdx, hmOpen); });

  function updateWorks(p) {
    var seg = p * (N - 1);
    var idx = 0;
    for (var i = 1; i < N; i++) {
      var t = clamp((seg - (i - 1) - 0.12) / 0.76, 0, 1);
      if (t >= 0.5) idx = i;
      var pr = parts[i];
      if (Math.abs(t - pr.t) < 0.0005) continue;
      pr.t = t;
      var e = easeIO(t);
      var tx = (geo.cw * (1 - e)).toFixed(1);
      pr.c.style.transform = 'rotate(' + geo.ang + 'deg) translateX(' + tx + 'px)';
      pr.i.style.transform = 'translateX(' + (-tx) + 'px) rotate(' + (-geo.ang) + 'deg)';
      pr.img.style.transform = 'scale(' + (1.14 - 0.14 * easeOut(t)).toFixed(4) + ')';
      pr.c.style.willChange = (t > 0 && t < 1) ? 'transform' : 'auto';
    }
    /* 完全に覆われた幕と、まだ出ていない幕は描かない */
    var base = 0;
    for (var j = 1; j < N; j++) if (parts[j].t >= 1) base = j;
    for (var k = 0; k < N; k++) {
      var show = k === base || (k > base && parts[k].t > 0);
      var v = show ? 'visible' : 'hidden';
      if (parts[k].vis !== v) { parts[k].vis = v; slides[k].style.visibility = v; }
    }
    /* 下の写真もわずかに沈む */
    hudBar.style.transform = 'scaleX(' + ((seg + 1) / N).toFixed(4) + ')';
    setIdx(idx);
  }

  function slideTop(i) {
    return Math.round(geo.top + (i / (N - 1)) * (geo.h - geo.vh));
  }
  function goSlide(i, focus) {
    if (pin) window.scrollTo({ top: slideTop(i), behavior: 'instant' in document.documentElement.style ? 'instant' : 'auto' });
    if (focus) hmOpen.focus({ preventScroll: true });
  }
  idxBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var i = +b.getAttribute('data-go');
      jumpNow = true;
      if (pin) { root.style.scrollBehavior = 'auto'; goSlide(i, false); root.style.scrollBehavior = ''; }
      lastP = -1;
      updateWorks(clamp((window.scrollY - geo.top) / Math.max(1, geo.h - geo.vh), 0, 1));
      setIdx(i);
      fillMeta(i, false);
      jumpNow = false;
      (pin ? hmOpen : openBtns[i]).focus({ preventScroll: true });
    });
  });
  /* 覆われた幕の中が勝手に送られないように */
  slides.forEach(function (s) {
    [s, $('.curtain', s)].forEach(function (el) {
      el.addEventListener('scroll', function () { el.scrollTop = 0; el.scrollLeft = 0; });
    });
  });

  /* 写真の上では明かりが少し広がる */
  if (pin && finePointer) {
    stage.addEventListener('pointermove', function (e) {
      var onCtrl = e.target.closest('button, a, .hudm, .works__idx');
      stage.classList.toggle('is-hover', !onCtrl);
      if (worksLamp) worksLamp.grow = onCtrl ? 1 : 1.18;
    });
    stage.addEventListener('pointerleave', function () {
      stage.classList.remove('is-hover'); if (worksLamp) worksLamp.grow = 1;
    });
  }
  stage.addEventListener('click', function (e) {
    if (e.target.closest('button, a, .hudm')) return;
    if (pin) openWork(curIdx < 0 ? 0 : curIdx, hmOpen);
    else {
      var s = e.target.closest('.slide');
      if (s) openWork(+s.getAttribute('data-i'), $('.slide__open', s));
    }
  });
  openBtns.forEach(function (b) {
    b.addEventListener('click', function () { openWork(+b.getAttribute('data-work'), b); });
  });

  /* ───── 施工例の詳細(開く・閉じると元の位置へ) ───── */
  var dlg = $('#detail');
  var opener = null, savedY = 0, toContact = false;
  function openWork(i, from) {
    var w = WORKS[i];
    opener = from || null; savedY = window.scrollY;
    $('#dImg').src = w.img; $('#dImg').alt = w.alt; $('#dImg').style.objectPosition = w.pos || '';
    toContact = false;
    $('#dNo').textContent = ('0' + (i + 1)).slice(-2) + ' / 06';
    $('#dName').textContent = w.name;
    $('#dMeta').textContent = w.meta;
    $('#dTxt').innerHTML = w.txt.map(function (t) { return '<p>' + t + '</p>'; }).join('');
    $('#dSpec').innerHTML = w.spec.map(function (s) { return '<div><dt>' + s[0] + '</dt><dd>' + s[1] + '</dd></div>'; }).join('');
    if (typeof dlg.showModal === 'function') {
      root.classList.add('is-locked');
      dlg.showModal();
      dlg.scrollTop = 0;
      $('#dClose').focus();
    } else {
      dlg.setAttribute('open', '');
    }
  }
  function closeWork() { if (dlg.open) dlg.close(); }
  dlg.addEventListener('close', function () {
    root.classList.remove('is-locked');
    root.style.scrollBehavior = 'auto';
    if (toContact) {
      toContact = false;
      window.scrollTo(0, $('#contact').getBoundingClientRect().top + window.scrollY);
      $('#f-name').focus({ preventScroll: true });
    } else {
      window.scrollTo(0, savedY);
      if (opener) opener.focus({ preventScroll: true });
    }
    root.style.scrollBehavior = '';
  });
  $('#dClose').addEventListener('click', closeWork);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) closeWork(); });
  $('#dCta').addEventListener('click', function (e) {
    e.preventDefault();
    toContact = true;
    dlg.close();
  });

  /* ───── 毎コマの処理(まとめて 1 回) ───── */
  var lastT = performance.now(), solid = null;
  function tick(now) {
    var dt = Math.min(64, now - lastT); lastT = now;
    var y = window.scrollY;

    var s = y > 40;
    if (s !== solid) { solid = s; bar.classList.toggle('is-solid', s); }

    if (heroLamp && introStart) {
      var it = clamp((now - introStart - 1700) / 1500, 0, 1);
      heroLamp.I = easeIO(it);
      heroLamp.grow = 0.35 + 0.65 * easeOut(it);
    }
    for (var i = 0; i < lamps.length; i++) if (lamps[i].on) lamps[i].frame(now, dt);

    if (pin) {
      var p = clamp((y - geo.top) / Math.max(1, geo.h - geo.vh), 0, 1);
      if (p !== lastP) { lastP = p; updateWorks(p); }
    }
    requestAnimationFrame(tick);
  }

  function init() {
    H = pin ? stage.clientHeight : 0;
    measure();
    requestAnimationFrame(tick);
  }
  var rT;
  window.addEventListener('resize', function () {
    clearTimeout(rT);
    rT = setTimeout(function () { H = pin ? stage.clientHeight : 0; measure(); }, 120);
  });
  window.addEventListener('load', function () { H = pin ? stage.clientHeight : 0; measure(); });
  init();

  /* ───── 問い合わせ ───── */
  var form = $('#form');
  var fields = [
    { el: $('#f-name'), err: $('#e-name'), msg: 'お名前を書いてください。' },
    { el: $('#f-contact'), err: $('#e-contact'), msg: '電話番号かメールアドレスを書いてください。',
      check: function (v) {
        var digits = v.replace(/[^0-9０-９]/g, '');
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || digits.length >= 10;
      }, bad: '電話番号(数字 10 桁以上)か、メールアドレスの形で書いてください。' },
    { el: $('#f-msg'), err: $('#e-msg'), msg: '相談の内容を、一言でもいいので書いてください。' }
  ];
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var miss = [], firstBad = null;
    fields.forEach(function (f) {
      var v = f.el.value.trim(), m = '';
      if (!v) m = f.msg;
      else if (f.check && !f.check(v)) m = f.bad;
      f.err.textContent = m;
      f.el.setAttribute('aria-invalid', m ? 'true' : 'false');
      if (m) { miss.push(f.el.labels[0].firstChild.textContent.trim()); if (!firstBad) firstBad = f.el; }
    });
    var sum = $('#formSum'), done = $('#formDone');
    if (miss.length) {
      sum.textContent = '足りない所があります:' + miss.join('、');
      done.hidden = true;
      firstBad.focus({ preventScroll: true });
      /* 上の帯に隠れないよう、欄の見出しからエラー文までを帯の下に出す */
      var row = firstBad.closest('.form__row').getBoundingClientRect();
      var barH = $('.bar').getBoundingClientRect().bottom;
      if (row.top < barH + 16 || row.bottom > window.innerHeight - 16) {
        root.style.scrollBehavior = 'auto';
        window.scrollTo(0, window.scrollY + row.top - barH - 24);
        root.style.scrollBehavior = '';
      }
      return;
    }
    sum.textContent = '';
    done.hidden = false;
    form.querySelector('.form__send').hidden = true;
    done.focus();
  });
  fields.forEach(function (f) {
    f.el.addEventListener('input', function () {
      var v = f.el.value.trim();
      if (f.el.getAttribute('aria-invalid') === 'true' && v && (!f.check || f.check(v))) {
        f.err.textContent = ''; f.el.setAttribute('aria-invalid', 'false');
        /* まとめの文も、残っている欄だけにする */
        var sum = $('#formSum');
        if (sum.textContent) {
          var left = fields.filter(function (g) { return g.el.getAttribute('aria-invalid') === 'true'; })
            .map(function (g) { return g.el.labels[0].firstChild.textContent.trim(); });
          sum.textContent = left.length ? '足りない所があります:' + left.join('、') : '';
        }
      }
    });
  });
})();
