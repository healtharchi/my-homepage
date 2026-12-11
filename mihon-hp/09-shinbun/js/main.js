/* つばくろ普請新聞 — 動きと仕掛け(外の部品は使わない) */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var html = document.documentElement;

  /* ---------- 動きを減らす設定(毎回たずねる。差し替えにも効く) ---------- */
  function wantsLess() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }
  function applyRM() {
    if (wantsLess() && !html.classList.contains('rm')) {
      html.classList.add('rm');
      $$('.pr').forEach(function (el) { el.classList.add('on', 'done'); });
      if (range) { snowAnimDone = true; drawSnow(+range.value); }
    }
  }
  applyRM();
  try { window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', applyRM); } catch (e) {}

  function isWide() { return window.innerWidth >= 901; }

  /* ---------- 縦書きの段組み:必要な段の数だけ高さを取る ---------- */
  /* 帯に目次が収まらない幅では、目次ボタンに切り替える */
  function fitNav() {
    var nv = $('#nav'), ol = $('#nav ol');
    if (!isWide()) { html.classList.add('navfold'); return; }
    var was = html.classList.contains('navfold');
    html.classList.remove('navfold');
    var over = ol.scrollWidth > nv.clientWidth + 1;
    html.classList.toggle('navfold', over);
    if (was && !over && nv.classList.contains('open')) { nv.classList.remove('open'); $('.bar-menu').setAttribute('aria-expanded', 'false'); }
  }
  function fitDan() {
    var wide = isWide();
    html.classList.toggle('wide', wide);
    fitNav();
    $$('.dan').forEach(function (el) {
      if (!wide) { el.style.height = ''; el.style.columnCount = ''; return; }
      var cs = getComputedStyle(el), fs = parseFloat(cs.fontSize), ch = parseFloat(cs.getPropertyValue('--ch')) || +el.getAttribute('data-ch') || 13;
      var band = ch * fs, gap = 2.2 * fs;
      for (var n = 1; n <= 12; n++) {
        el.style.columnCount = n;
        el.style.height = Math.ceil(n * band + (n - 1) * gap) + 'px';
        if (el.scrollHeight <= el.clientHeight + 2 && el.scrollWidth <= el.clientWidth + 2) break;
      }
    });
  }
  fitDan();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitDan);
  window.addEventListener('load', fitDan);
  var rT = 0, lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    clearTimeout(rT);
    rT = setTimeout(function () { fitDan(); if (window.innerWidth !== lastW) { lastW = window.innerWidth; setupMobilePh(); } }, 120);
  });

  /* ---------- ① 刷り上がる:一面は開幕、下の面は画面に入ると右の段から ---------- */
  $$('.pr').forEach(function (el) { if ($('.dan', el)) el.classList.add('roll'); });
  setTimeout(function () { $$('.men1 .pr').forEach(function (el) { el.classList.add('on', 'done'); }); }, 2900);

  var lower = $$('.men:not(.men1) .pr');
  if (!('IntersectionObserver' in window)) {
    lower.forEach(function (el) { el.classList.add('on', 'done'); });
  } else {
    var prIO = new IntersectionObserver(function (ents) {
      applyRM();
      var batch = ents.filter(function (e) { return e.isIntersecting; }).map(function (e) { return e.target; });
      if (!batch.length) return;
      var wide = isWide();
      var pos = batch.map(function (el) { var r = el.getBoundingClientRect(); return { el: el, r: r.right, t: r.top }; });
      pos.sort(function (a, b) { return wide ? (Math.abs(b.r - a.r) > 40 ? b.r - a.r : a.t - b.t) : a.t - b.t; });
      pos.forEach(function (p, i) {
        var el = p.el;
        prIO.unobserve(el);
        el.style.setProperty('--d', Math.min(i * 0.16, 1.3).toFixed(2) + 's');
        el.classList.add('on');
        setTimeout(function () { el.classList.add('done'); }, 1400 + Math.min(i * 160, 1300));
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.06 });
    lower.forEach(function (el) { prIO.observe(el); });
  }

  /* 送り中は「動きを減らす」の切り替えだけ見張る(配置の計算はしない) */
  var tick = false;
  window.addEventListener('scroll', function () {
    if (tick) return; tick = true;
    requestAnimationFrame(function () { tick = false; applyRM(); });
  }, { passive: true });

  /* ---------- 目次:今いる面 / スマホの開け閉め ---------- */
  var navLinks = $$('.nav a');
  if ('IntersectionObserver' in window) {
    var secIO = new IntersectionObserver(function (ents) {
      ents.forEach(function (e) {
        if (!e.isIntersecting) return;
        var id = '#' + e.target.id;
        navLinks.forEach(function (a) { if (a.getAttribute('href') === id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    $$('.men').forEach(function (s) { secIO.observe(s); });
  }
  var menuBtn = $('.bar-menu'), nav = $('#nav');
  function setMenu(open) { nav.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false'); }
  menuBtn.addEventListener('click', function (e) { e.stopPropagation(); setMenu(!nav.classList.contains('open')); if (nav.classList.contains('open')) $('a', nav).focus(); });
  navLinks.forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  nav.addEventListener('focusout', function (e) {
    if (!nav.classList.contains('open')) return;
    var to = e.relatedTarget;
    if (to && (nav.contains(to) || to === menuBtn)) return;
    setMenu(false);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });
  document.addEventListener('click', function (e) { if (nav.classList.contains('open') && !e.target.closest('.bar')) setMenu(false); });

  /* ---------- ② 網点から色へ(スマホは画面の中ほどで) ---------- */
  var phIO = null;
  function setupMobilePh() {
    var touch = false;
    try { touch = window.matchMedia('(hover: none)').matches; } catch (e) {}
    var want = !isWide() || touch;
    var targets = $$('.ph[tabindex], .work');
    if (phIO) { phIO.disconnect(); phIO = null; targets.forEach(function (t) { t.classList.remove('on'); }); }
    if (!want || !('IntersectionObserver' in window)) return;
    phIO = new IntersectionObserver(function (ents) {
      ents.forEach(function (e) { e.target.classList.toggle('on', e.isIntersecting); });
    }, { rootMargin: '-34% 0px -34% 0px' });
    targets.forEach(function (t) { phIO.observe(t); });
  }
  setupMobilePh();

  /* ---------- ③ 積雪計 ---------- */
  var range = $('#snow'), out = $('#snowOut'), perT = $('#perTsubo'), tot = $('#total'), verdict = $('#verdict');
  var snowR = $('#snowR'), snowX = $('#snowX'), snowG = $('#snowG'), limit = $('#limit'), limitT = $('#limitT');
  var PX = 40, GL = 500, TSUBO = 400 / 121, KG = 300, LIMIT = 25;
  var snowAnimDone = false;
  limit.setAttribute('points', '98,' + (210.8 - 2.5 * PX) + ' 279.5,' + (174.5 - 2.5 * PX) + ' 461,' + (210.8 - 2.5 * PX));
  limitT.setAttribute('x', '478'); limitT.setAttribute('y', String(210.8 - 2.5 * PX + 4));
  function f1(n) { return n.toFixed(1); }
  function drawSnow(v) {             /* v は 0.1m 単位の整数(0〜30) */
    var d = v / 10, t = d * PX;
    if (t <= 0) { snowR.setAttribute('d', ''); snowG.setAttribute('d', ''); snowX.setAttribute('d', ''); }
    else {
      var o = Math.min(7, t * 0.35);
      snowR.setAttribute('d', 'M98 210.8 L279.5 174.5 L461 210.8 L' + f1(461 + o) + ' ' + f1(210.8 - t * 0.5) +
        ' Q' + f1(461 + o * 0.5) + ' ' + f1(208.1 - t) + ' 452 ' + f1(208.1 - t) + ' L279.5 ' + f1(174.5 - t) + ' L107 ' + f1(208.1 - t) +
        ' Q' + f1(98 - o * 0.5) + ' ' + f1(208.1 - t) + ' ' + f1(98 - o) + ' ' + f1(210.8 - t * 0.5) + ' Z');
      snowG.setAttribute('d', 'M0 500 V' + f1(GL - t + 2) + ' Q67 ' + f1(GL - t - 5) + ' 132 ' + f1(GL - t) + ' V500 Z M427 500 V' + f1(GL - t) + ' Q524 ' + f1(GL - t - 5) + ' 620 ' + f1(GL - t + 2) + ' V500 Z');
      if (v > LIMIT) {
        var L = 2.5 * PX;
        snowX.setAttribute('d', 'M107 ' + f1(208.1 - L) + ' L279.5 ' + f1(174.5 - L) + ' L452 ' + f1(208.1 - L) + ' L452 ' + f1(208.1 - t) + ' L279.5 ' + f1(174.5 - t) + ' L107 ' + f1(208.1 - t) + ' Z');
      } else snowX.setAttribute('d', '');
    }
    var kgT = KG * d * TSUBO, ton = kgT * 30 / 1000;
    out.textContent = f1(d);
    perT.textContent = Math.round(kgT).toLocaleString('ja-JP');
    tot.textContent = f1(ton);
    var ng = v > LIMIT;
    verdict.textContent = ng ? '下ろす' : '下ろさずに済む';
    verdict.classList.toggle('ng', ng);
    range.setAttribute('aria-valuetext', f1(d) + 'メートル。屋根1坪に' + Math.round(kgT) + 'キログラム、全体で' + f1(ton) + 'トン。' + verdict.textContent);
  }
  range.addEventListener('input', function () { snowAnimDone = true; drawSnow(+range.value); });
  drawSnow(+range.value);
  /* 画面に入ったら 0 から積もらせる(一度だけ) */
  if ('IntersectionObserver' in window && !wantsLess()) {
    var target = +range.value;
    var kIO = new IntersectionObserver(function (ents) {
      if (!ents[0].isIntersecting) return;
      kIO.disconnect();
      if (snowAnimDone || wantsLess()) return;
      var t0 = 0;
      (function step(ts) {
        if (snowAnimDone) return;
        if (!t0) t0 = ts;
        var k = Math.min(1, (ts - t0) / 1400), e = 1 - Math.pow(1 - k, 3);
        var v = Math.round(target * e);
        range.value = v; drawSnow(v);
        if (k < 1) requestAnimationFrame(step); else snowAnimDone = true;
      })(0);
    }, { threshold: 0.35 });
    kIO.observe($('#secSvg'));
  }

  /* ---------- 施工例の詳しい説明 ---------- */
  var ROOF5 = '切妻 2寸勾配 ガルバリウム鋼板 立平葺き・雪止めアングル3段';
  var WORKS = [
    { t: '田んぼの向こうに、杉板の平屋', tp: ['田んぼの向こうに、', '杉板の平屋'], img: 'img/work1.jpg', w: 1536, h: 1152,
      alt: '雪の残る田んぼの向こうに建つ、杉板張りの切妻の平屋。後ろは杉の山',
      p: ['南魚沼市の田んぼの縁。施主は七十代のご夫婦で、「もう屋根にも階段にも上がりたくない」と言われた。それで平屋にした。外壁は越後杉、屋根は施主の望みで、標準の立平でなく横葺き。',
          '平屋は屋根の面積が大きいぶん、載る雪も重い。梁のせいは三六〇ミリ、間を詰めて架けた。写真は三月の末。田んぼにはまだ雪が残り、屋根の雪はもう解けた。'],
      rows: [['場所', '南魚沼市'], ['完成', '2023年11月'], ['構造', '木造 平屋'], ['延床', '98.5㎡(29.8坪)'], ['屋根', '切妻 ガルバリウム鋼板 横葺き'], ['耐雪', '2.5m'], ['断熱', '等級6(UA値 0.28)'], ['工期', '2023年4月から11月']] },
    { t: '玄関まで、階段で二メートル上がる', tp: ['玄関まで、', '階段で', '二メートル上がる'], img: 'img/work2.jpg', w: 1152, h: 1536,
      alt: '高いコンクリートの基礎の上に建つ二階建て。玄関まで外の階段を上がる。道の両脇に雪が腰の高さまで積まれている',
      p: ['会社から車で五分、雪代町の町なか。道に寄せた雪が高く積まれるので、一階の床を地面から二メートル上げた。その下は鉄筋コンクリートの物置。玄関へは外の階段で上がる。',
          '妻を道に向け、両脇を二メートルずつ空けて建てた。雪は屋根から両脇の自分の敷地に落とす、この一棟だけの落雪型。居間の窓は、積もった雪よりずっと上にある。'],
      rows: [['場所', '雪代町'], ['完成', '2024年11月'], ['構造', '木造 2階建て・高基礎 鉄筋コンクリート'], ['延床', '124.2㎡(37.6坪)'], ['屋根', '切妻 急勾配 ガルバリウム鋼板(落雪型)'], ['耐雪', '落雪型のため載せない'], ['断熱', '等級6(UA値 0.28)'], ['工期', '2024年4月から11月']] },
    { t: '雪の無い季節の顔も、見てほしい', tp: ['雪の無い季節の顔も、', '見てほしい'], img: 'img/work3.jpg', w: 1536, h: 1152,
      alt: '田植えのあとの緑の田んぼの奥に建つ、濃い色の板壁の家。屋根に雪止めの金具が並ぶ',
      p: ['雪国の家は、一年の半分を雪の無い顔で過ごす。十日町市の田んぼの中に建てたこの家は、外壁を濃い色の杉板で張った。',
          '写真は田植えから間もない六月。この家も屋根は施主の好みで横葺きにした。点々と並ぶ雪止めで、冬は雪を春まで載せておく。'],
      rows: [['場所', '十日町市'], ['完成', '2021年10月'], ['構造', '木造 2階建て'], ['延床', '116.0㎡(35.1坪)'], ['屋根', '切妻 ガルバリウム鋼板 横葺き・雪止めつき'], ['耐雪', '2.5m'], ['断熱', '等級6(UA値 0.28)'], ['工期', '2021年4月から10月']] },
    { t: '梁を二本だけ見せた食堂', tp: ['梁を二本だけ', '見せた食堂'], img: 'img/work4.jpg', w: 1536, h: 1152,
      alt: '杉の梁が二本見える白い天井の食堂と、木の食卓。窓の外は雪',
      p: ['食堂の天井を白く塗り、杉の梁を二本だけ見せた。ほかの梁は、天井の上に隠してある。',
          '見せる梁を二本に絞ると、天井が低く感じない。冬は窓の外の雪の明るさが、白い天井と壁に回り込む。'],
      rows: [['場所', '魚沼市'], ['完成', '2022年11月'], ['構造', '木造 2階建て'], ['延床', '108.7㎡(32.9坪)'], ['屋根', ROOF5], ['耐雪', '2.5m'], ['断熱', '等級6(UA値 0.28)'], ['工期', '2022年4月から11月']] },
    { t: 'スキー場の町に、小さな二階建て', tp: ['スキー場の町に、', '小さな二階建て'], zu: 'zuA', alt: '立面図。切妻屋根に雪を載せた、小さな二階建て',
      p: ['湯沢町の、間口の狭い敷地。延床九二・七平方メートルの小さな二階建てに、夫婦と子ども一人が住む。',
          '隣の家まで二メートルしかなく、屋根の雪を落とす場所がない。雪を載せたまま春を待つ屋根は、こういう敷地でこそ役に立つ。'],
      rows: [['場所', '湯沢町'], ['完成', '2020年11月'], ['構造', '木造 2階建て・高基礎 鉄筋コンクリート'], ['延床', '92.7㎡(28.0坪)'], ['屋根', ROOF5], ['耐雪', '2.5m'], ['断熱', '等級6(UA値 0.28)'], ['工期', '2020年5月から11月']] },
    { t: '段丘の上、風の通り道を外して', tp: ['段丘の上、', '風の通り道を外して'], zu: 'zuB', alt: '立面図。横に長い片流れの屋根に雪を載せた平屋',
      p: ['津南町、河岸段丘の上の畑の縁。冬は段丘の下から、北西の風が吹き上がってくる。',
          '屋根は片流れにして、低い側を北西の風上に向けた。風は屋根を滑って越え、南の玄関の前に吹きだまりを作らない。平屋なので、冬は南の窓に雪囲いの板を落とす。'],
      rows: [['場所', '津南町'], ['完成', '2025年11月'], ['構造', '木造 平屋'], ['延床', '131.4㎡(39.7坪)'], ['屋根', '片流れ 2寸勾配 ガルバリウム鋼板 立平葺き・雪止めアングル3段'], ['耐雪', '2.5m'], ['断熱', '等級6(UA値 0.28)'], ['工期', '2025年4月から11月']] }
  ];
  var KAN6 = ['一', '二', '三', '四', '五', '六'];
  var dlg = $('#dlg'), lastBtn = null, lastY = 0, openW = 0, openH = 0;
  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text) e.textContent = text;
    return e;
  }
  function openWork(btn) {
    var i = +btn.getAttribute('data-w'), w = WORKS[i];
    lastBtn = btn; lastY = window.scrollY; openW = window.innerWidth; openH = window.innerHeight;
    $('#dlgNo').textContent = '四面　建てた家　其の' + KAN6[i] + '　' + w.rows[0][1];
    var T0 = $('#dlgT'); T0.textContent = '';
    w.tp.forEach(function (s) { T0.appendChild(el('span', { class: 'nb' }, s)); });
    var fig = $('#dlgFig'); fig.textContent = '';
    var f = el('figure');
    if (w.img) {
      f.appendChild(el('img', { src: w.img, alt: w.alt, width: w.w, height: w.h }));
    } else {
      var z = el('span', { class: 'zu', role: 'img', 'aria-label': w.alt });
      z.innerHTML = '<svg viewBox="0 0 400 300" aria-hidden="true"><use href="#' + w.zu + '"/></svg>';
      f.appendChild(z);
    }
    fig.appendChild(f);
    var P = $('#dlgP'); P.textContent = '';
    w.p.forEach(function (t) { P.appendChild(el('p', null, t)); });
    var T = $('#dlgTbl'); T.textContent = '';
    w.rows.forEach(function (r) { var tr = el('tr'); tr.appendChild(el('th', { scope: 'row' }, r[0])); tr.appendChild(el('td', null, r[1])); T.appendChild(tr); });
    html.classList.add('lock');
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    dlg.scrollTop = 0;
    $('#dlgClose').focus({ preventScroll: true });
  }
  function closeWork() { if (dlg.open) dlg.close(); }
  $$('.work').forEach(function (b) { b.addEventListener('click', function () { openWork(b); }); });
  $('#dlgClose').addEventListener('click', closeWork);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) closeWork(); });
  dlg.addEventListener('close', function () {
    html.classList.remove('lock');
    if (window.innerWidth !== openW || window.innerHeight !== openH) {
      /* 開いている間に画面の大きさが変わった時は、押したカードが見える位置へ */
      if (lastBtn) { lastBtn.focus({ preventScroll: true }); lastBtn.scrollIntoView({ block: 'center', behavior: 'instant' }); }
      return;
    }
    window.scrollTo({ top: lastY, left: 0, behavior: 'instant' });
    if (lastBtn) lastBtn.focus({ preventScroll: true });
    requestAnimationFrame(function () { if (Math.abs(window.scrollY - lastY) > 1) window.scrollTo({ top: lastY, left: 0, behavior: 'instant' }); });
  });

  /* ---------- 問い合わせ(実際には送らない) ---------- */
  var form = $('#form'), sum = $('#formSum'), ok = $('#formOk');
  function norm(v) {
    return v.replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
      .replace(/[－ー‐―−—–‑]/g, '-').replace(/（/g, '(').replace(/）/g, ')').replace(/＋/g, '+').replace(/＠/g, '@').replace(/．/g, '.').replace(/　/g, ' ');
  }
  var F = [
    { el: $('#fName'), err: $('#eName'), label: 'お名前', check: function (v) { return v ? '' : 'お名前を書いてください。'; } },
    { el: $('#fTel'), err: $('#eTel'), label: '電話かメール', check: function (v) {
      if (!v) return '電話番号かメールアドレスを書いてください。';
      var z = norm(v);
      if (z.indexOf('@') >= 0) return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(z.trim()) ? '' : 'メールアドレスの形が違うようです。例:name@example.jp';
      var digits = z.replace(/\D/g, '');
      if (/^\s*\+81/.test(z)) { digits = '0' + digits.slice(2).replace(/^0/, ''); }
      var okTel = /^[\d\-()+ ]+$/.test(z.trim()) && /^0\d{9,10}$/.test(digits);
      return okTel ? '' : '電話番号は、市外局番から書いてください。例:025-700-0000';
    } },
    { el: $('#fMsg'), err: $('#eMsg'), label: '相談の内容', check: function (v) { return v ? '' : '相談の内容を書いてください。一行でも構いません。'; } }
  ];
  /* まとめ:空の欄と、書き方の違う欄を、欄の名前で並べる */
  function sumText(bad) {
    if (!bad.length) return '';
    var empty = bad.filter(function (g) { return !g.el.value.trim(); }).map(function (g) { return g.label; });
    var wrong = bad.filter(function (g) { return g.el.value.trim(); }).map(function (g) { return g.label; });
    var s = '';
    if (empty.length) s += empty.join('・') + 'が、まだ書かれていません。';
    if (wrong.length) s += wrong.join('・') + 'の書き方を、見直してください。';
    return s;
  }
  F.forEach(function (f) {
    f.el.addEventListener('input', function () {
      if (f.el.getAttribute('aria-invalid') === 'true') {
        var m = f.check(f.el.value.trim());
        f.err.textContent = m;
        if (!m) f.el.removeAttribute('aria-invalid');
        sum.textContent = sumText(F.filter(function (g) { return g.el.getAttribute('aria-invalid') === 'true'; }));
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
      sum.textContent = sumText(bad);
      bad[0].el.focus({ preventScroll: true });
      /* まとめが上の帯のすぐ下に来る位置へ */
      var barH = $('.bar').getBoundingClientRect().bottom;
      window.scrollTo({ top: Math.max(0, sum.getBoundingClientRect().top + window.scrollY - barH - 12), left: 0, behavior: 'instant' });
      return;
    }
    sum.textContent = '';
    var name = F[0].el.value.trim();
    ok.textContent = '';
    ok.appendChild(el('b', null, '受け付けました。'));
    ok.appendChild(document.createTextNode(name + ' 様、ありがとうございます。三日以内に、大工か設計の者から連絡します。(見本のページなので、実際には送られていません。)'));
    ok.hidden = false;
    form.reset();
    ok.focus({ preventScroll: true });
    ok.scrollIntoView({ block: 'center', behavior: 'auto' });
  });
})();
