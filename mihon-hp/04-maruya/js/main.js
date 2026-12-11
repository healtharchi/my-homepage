/* まるや工務店 — 動きはすべて手書き。外の部品は使わない。 */
(function () {
  'use strict';
  var root = document.documentElement;
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduced = mqReduce.matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var seg = function (p, a, b) { return ease(clamp((p - a) / (b - a), 0, 1)); };

  /* ---------- ① 見比べ ---------- */
  function Cmp(el) {
    var knob = $('.cmp-knob', el);
    var x = 50, drag = false, rect = null, pid = null, introId = 0, startX = 0, moved = false;
    function set(v) {
      x = clamp(v, 0, 100);
      el.style.setProperty('--x', x.toFixed(2) + '%');
      el.classList.toggle('at-l', x < 9);
      el.classList.toggle('at-r', x > 91);
      var r = Math.round(x);
      knob.setAttribute('aria-valuenow', r);
      knob.setAttribute('aria-valuetext', '直す前 ' + r + '%、直した後 ' + (100 - r) + '%');
    }
    function stopIntro() { if (introId) { cancelAnimationFrame(introId); introId = 0; } }
    function fromEvent(e) { return (e.clientX - rect.left) / rect.width * 100; }
    el.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      stopIntro();
      rect = el.getBoundingClientRect();
      drag = true; moved = false; pid = e.pointerId; startX = e.clientX;
      if (e.pointerType === 'mouse') { set(fromEvent(e)); el.setPointerCapture(pid); el.classList.add('is-drag'); e.preventDefault(); }
    });
    el.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== pid) return;
      if (e.pointerType !== 'mouse' && !moved) {
        if (Math.abs(e.clientX - startX) < 6) return;
        moved = true; try { el.setPointerCapture(pid); } catch (_) {}
        el.classList.add('is-drag');
      }
      set(fromEvent(e));
    });
    function end() { drag = false; el.classList.remove('is-drag'); }
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);
    knob.addEventListener('keydown', function (e) {
      var step = e.shiftKey ? 10 : 4, k = e.key;
      if (k === 'ArrowLeft' || k === 'ArrowDown') set(x - step);
      else if (k === 'ArrowRight' || k === 'ArrowUp') set(x + step);
      else if (k === 'Home') set(0);
      else if (k === 'End') set(100);
      else if (k === 'PageDown') set(x - 20);
      else if (k === 'PageUp') set(x + 20);
      else return;
      stopIntro(); e.preventDefault();
    });
    // 開幕で一度、線が左右に動く(動かせると分かるように)
    this.intro = function (delay) {
      if (reduced) return;
      var keys = [[0, 50], [.32, 14], [.72, 86], [1, 50]], dur = 1900, t0 = 0;
      setTimeout(function () {
        function frame(now) {
          if (!t0) t0 = now;
          var t = clamp((now - t0) / dur, 0, 1), i = 1;
          while (i < keys.length - 1 && t > keys[i][0]) i++;
          var a = keys[i - 1], b = keys[i], lt = (t - a[0]) / (b[0] - a[0]);
          set(a[1] + (b[1] - a[1]) * ease(lt));
          introId = t < 1 ? requestAnimationFrame(frame) : 0;
        }
        introId = requestAnimationFrame(frame);
      }, delay);
    };
  }
  $$('[data-cmp]').forEach(function (el) {
    var c = new Cmp(el);
    if (el.hasAttribute('data-intro')) c.intro(1500);
  });

  /* ---------- 目次(スマホ) ---------- */
  var menuBtn = $('.bar-menu'), list = $('#navlist');
  function closeMenu() { list.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
  menuBtn.addEventListener('click', function () {
    var open = !list.classList.contains('open');
    list.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { var a = $('a', list); a && a.focus(); }
  });
  $$('a', list).forEach(function (a) { a.addEventListener('click', closeMenu); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && list.classList.contains('open')) { closeMenu(); menuBtn.focus(); } });
  document.addEventListener('click', function (e) { if (list.classList.contains('open') && !e.target.closest('.bar-nav')) closeMenu(); });

  /* 今いる区間を目次に出す */
  var navLinks = $$('.bar-list a');
  var secMap = {};
  navLinks.forEach(function (a) { secMap[a.getAttribute('href').slice(1)] = a; });
  var navIds = ['hajime', 'kangae', 'rei', 'madori', 'mitsumori', 'nagare', 'zairyo', 'mise', 'soudan'];
  var navSecs = navIds.map(function (id) { return document.getElementById(id); });
  var navCur = null;
  function navUpdate() {
    var sy = window.scrollY || window.pageYOffset, line = sy + navGeo.vh * .45, id = null;
    if (sy + navGeo.vh >= navGeo.h - 4) id = 'soudan';
    else for (var i = 0; i < navGeo.tops.length; i++) { if (navGeo.tops[i] <= line) id = navIds[i]; }
    var a = id ? secMap[id] || null : null;
    if (a !== navCur) {
      if (navCur) navCur.removeAttribute('aria-current');
      if (a) a.setAttribute('aria-current', 'true');
      navCur = a;
    }
  }
  var navGeo = { tops: [], vh: 0, h: 0 };
  function navMeasure() {
    var sy = window.scrollY || window.pageYOffset;
    navGeo.vh = window.innerHeight; navGeo.h = document.documentElement.scrollHeight;
    navGeo.tops = navSecs.map(function (el) { return el ? el.getBoundingClientRect().top + sy : Infinity; });
    navUpdate();
  }
  window.addEventListener('scroll', navUpdate, { passive: true });
  window.addEventListener('hashchange', navUpdate);
  window.addEventListener('resize', navMeasure);
  window.addEventListener('load', navMeasure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(navMeasure);
  if ('ResizeObserver' in window) new ResizeObserver(navMeasure).observe(document.body);
  navMeasure();

  /* ---------- 出てくる動き ---------- */
  var rvs = $$('.rv');
  if (reduced || !('IntersectionObserver' in window)) {
    rvs.forEach(function (el) { el.classList.add('in'); });
  } else {
    var rio = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); rio.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
    rvs.forEach(function (el) { rio.observe(el); });
  }

  /* ---------- ② 間取り と 流れの線(送りに連動) ---------- */
  var madori = $('#madori');
  function planRefs(svg) {
    var q = function (c) { return svg.querySelector(c); };
    return {
      rmA: q('.pl-rm-a'), rmB: q('.pl-rm-b'), gA: q('.pl-ghost-a'), gB: q('.pl-ghost-b'),
      col: q('.pl-col'), note: q('.pl-note'), mv: q('.pl-mv'), sink: q('.pl-sink'), tg: q('.pl-tategu'),
      dA: q('.pl-dA'), dB: q('.pl-dB'), hk: q('.pl-hk'),
      labB: q('.pl-lab-b'), labA: q('.pl-lab-a'), flB: q('.pl-floor-b'), flA: q('.pl-floor-a')
    };
  }
  var mainSvg = $('.plan', madori);
  var pl = planRefs(mainSvg);
  var side = {
    mwB: $('.mw-b'), mwA: $('.mw-a'),
    steps: $$('.madori-steps li'),
    cWall: $('[data-count="wall"]'), cCol: $('[data-count="col"]'), cDay: $('[data-count="day"]')
  };
  var lastTxt = { w: '', c: '', d: '' };
  function txt(el, key, v) { if (lastTxt[key] !== v) { el.textContent = v; lastTxt[key] = v; } }
  // 1 間 = 100(1,820mm)。洗面との壁は 25 = 455mm 動く。流しは南へ 62 = 約 1,130mm 出る。
  // 値が変わった時だけ書き換える(毎コマの書き換えを減らす)
  function sty(el, prop, v) { if (el['_' + prop] !== v) { el.style[prop] = v; el['_' + prop] = v; } }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function drawSvg(P, p) {
    var a = r3(seg(p, .10, .26)), b = r3(seg(p, .26, .42)), c = r3(seg(p, .40, .54)), m = r3(seg(p, .52, .66)), s = r3(seg(p, .62, .80)), l = r3(seg(p, .70, .88));
    sty(P.rmA, 'opacity', String(1 - a)); sty(P.rmA, 'transform', 'scaleX(' + r3(1 - a * .9) + ')');
    sty(P.gA, 'opacity', String(a)); sty(P.dA, 'opacity', String(1 - a));
    sty(P.rmB, 'opacity', String(1 - b)); sty(P.rmB, 'transform', 'scaleX(' + r3(1 - b * .9) + ')');
    sty(P.gB, 'opacity', String(b)); sty(P.dB, 'opacity', String(1 - b));
    sty(P.col, 'opacity', String(c)); sty(P.col, 'transform', 'translateY(' + r3(-40 * (1 - c)) + 'px) scale(' + r3(1 + (1 - c) * 2) + ')');
    sty(P.hk, 'opacity', String(c));
    sty(P.note, 'opacity', String(r3(seg(p, .48, .58))));
    sty(P.mv, 'transform', 'translateX(' + r3(25 * m) + 'px)');
    sty(P.sink, 'transform', 'translate(' + r3(10 * s) + 'px,' + r3(62 * s) + 'px)');
    sty(P.tg, 'opacity', String(l));
    sty(P.labB, 'opacity', String(1 - l)); sty(P.labA, 'opacity', String(l));
    sty(P.flB, 'opacity', String(1 - l)); sty(P.flA, 'opacity', String(l));
    return { a: a, b: b, c: c, l: l };
  }
  function drawPlan(p) {
    var k = drawSvg(pl, p);
    sty(side.mwB, 'opacity', String(1 - k.l)); sty(side.mwA, 'opacity', String(k.l));
    txt(side.cWall, 'w', String((k.a > .5 ? 1 : 0) + (k.b > .5 ? 1 : 0)));
    txt(side.cCol, 'c', k.c > .5 ? '1' : '0');
    txt(side.cDay, 'd', String(Math.round(62 * clamp((p - .08) / .8, 0, 1))));
    for (var i = 0; i < side.steps.length; i++) {
      var on = p >= parseFloat(side.steps[i].getAttribute('data-at'));
      if (side.steps[i]._on !== on) { side.steps[i].classList.toggle('on', on); side.steps[i]._on = on; }
    }
  }
  // 動きを減らす設定の時は、直す前と直した後の 2 枚を並べる
  function staticPlans() {
    var fig = $('.madori-fig', madori);
    var after = mainSvg.cloneNode(true);
    $$('[id]', after).forEach(function (el) { el.id = el.id + '-2'; });
    after.setAttribute('aria-labelledby', 'plan-t-2 plan-d-2');
    $('.pl-floor-a path', after).setAttribute('fill', 'url(#ita-2)');
    $('title', mainSvg).textContent = '荒川区東尾久の平屋の間取り。直す前';
    $('title', after).textContent = '荒川区東尾久の平屋の間取り。直した後';
    [[mainSvg, '直す前 ・ 東尾久の平屋 58㎡', 0], [after, '直した後 ・ 2023年', 1]].forEach(function (it) {
      var f = document.createElement('figure'); f.className = 'plan-one' + (it[2] ? ' plan-one-a' : '');
      var cap = document.createElement('figcaption'); cap.textContent = it[1];
      f.appendChild(cap);
      fig.appendChild(f); f.appendChild(it[0]);
      drawSvg(planRefs(it[0]), it[2]);
    });
    madori.classList.add('is-static');
    side.steps.forEach(function (li) { li.classList.add('on'); });
    side.mwB.style.display = side.mwA.style.display = 'none';
  }

  var route = $('.route'), routeFill = $('.route-fill'), stations = $$('.st');
  var geo = { mTop: 0, mH: 0, rTop: 0, rH: 0, vh: 0, stTop: [] };
  function measure() {
    var sy = window.scrollY || window.pageYOffset;
    geo.vh = window.innerHeight;
    var mr = madori.getBoundingClientRect();
    geo.mTop = mr.top + sy; geo.mH = mr.height;
    var rr = route.getBoundingClientRect();
    geo.rTop = rr.top + sy; geo.rH = rr.height;
    geo.mobile = window.innerWidth <= 760;
    geo.stTop = stations.map(function (s) { return s.getBoundingClientRect().top + sy; });
    geo.stLeft = stations.map(function (s) { var r = s.getBoundingClientRect(); return (r.left - rr.left) / rr.width; });
  }
  var lastP = -1, lastR = -1, ticking = false;
  function onFrame() {
    ticking = false;
    var sy = window.scrollY || window.pageYOffset;
    // 間取り
    var span = geo.mH - geo.vh;
    var p = span > 0 ? clamp((sy - geo.mTop) / span, 0, 1) : 1;
    if (Math.abs(p - lastP) > .0005) { drawPlan(p); lastP = p; }
    // 流れの線
    var r = clamp((sy + geo.vh * .72 - geo.rTop) / (geo.rH * (geo.mobile ? 1 : .7)), 0, 1);
    if (Math.abs(r - lastR) > .001) {
      routeFill.style.transform = geo.mobile ? 'scaleY(' + r + ')' : 'scaleX(' + r + ')';
      for (var i = 0; i < stations.length; i++) {
        var reached = geo.mobile ? (sy + geo.vh * .72 >= geo.stTop[i] + 10) : (r >= geo.stLeft[i] - .002);
        if (stations[i]._on !== reached) { stations[i].classList.toggle('on', reached); stations[i]._on = reached; }
      }
      lastR = r;
    }
  }
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(onFrame); } }

  if (reduced) {
    staticPlans();
    routeFill.style.transform = 'none';
    stations.forEach(function (s) { s.classList.add('on'); });
  } else {
    measure(); drawPlan(0); onFrame();
    window.addEventListener('scroll', req, { passive: true });
    var rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { measure(); lastP = lastR = -1; req(); }, 120); });
    window.addEventListener('load', function () { measure(); lastP = lastR = -1; req(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); lastP = lastR = -1; req(); });
    if ('ResizeObserver' in window) { var ro = new ResizeObserver(function () { measure(); lastP = lastR = -1; req(); }); ro.observe(document.body); }
  }

  /* ---------- ③ 伝票と判子 ---------- */
  var denpyo = $('[data-denpyo]');
  var odos = $$('.odo', denpyo);
  function buildOdo(el) {
    var s = el.getAttribute('data-odo');
    el.textContent = '';
    el.setAttribute('aria-label', s);
    var cols = [];
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (/\d/.test(ch)) {
        var d = document.createElement('span'); d.className = 'odo-d'; d.setAttribute('aria-hidden', 'true');
        var c = document.createElement('span'); c.className = 'odo-c';
        for (var k = 0; k < 30; k++) { var n = document.createElement('span'); n.textContent = k % 10; c.appendChild(n); }
        d.appendChild(c); el.appendChild(d);
        cols.push({ c: c, d: +ch });
      } else {
        var sp = document.createElement('span'); sp.className = 'odo-s'; sp.setAttribute('aria-hidden', 'true'); sp.textContent = ch; el.appendChild(sp);
      }
    }
    el._cols = cols;
  }
  function rollOdo(el, delay) {
    var cols = el._cols, n = cols.length;
    cols.forEach(function (o, i) {
      var target = 20 + o.d; // 2 周回ってから止まる
      o.c.style.transition = 'transform ' + (1.1 + (n - i) * .08) + 's cubic-bezier(.15,.8,.2,1) ' + (delay + i * .05) + 's';
      o.c.style.transform = 'translateY(' + (-target / 30 * 100) + '%)';
    });
  }
  if (!reduced && 'IntersectionObserver' in window) {
    var rows = $$('tr[data-row]', denpyo);
    rows.forEach(function (tr) {
      $$('td', tr).forEach(function (td) { td._t = td.textContent; td.textContent = ''; });
    });
    odos.forEach(buildOdo);
    var started = false;
    var dio = new IntersectionObserver(function (ents) {
      if (started || !ents.some(function (e) { return e.isIntersecting; })) return;
      started = true; dio.disconnect();
      // 1 本の時間割で書く(画面の更新が遅れても、時間どおりに進む)
      var PER = window.innerWidth <= 760 ? 4 : 6, GAP = window.innerWidth <= 760 ? 30 : 60, t = 0;
      var plan = rows.map(function (tr) {
        var tds = $$('td', tr), total = 0;
        tds.forEach(function (td) { total += td._t.length; });
        var item = { tr: tr, tds: tds, total: total, start: t, state: 0 };
        t += total * PER + GAP;
        return item;
      });
      var endT = t, t0 = performance.now(), finished = false;
      function finish() {
        finished = true;
        denpyo.classList.add('totaled');
        rollOdo(odos[0], 0); rollOdo(odos[1], .25); rollOdo(odos[2], .5);
        setTimeout(function () { denpyo.classList.add("stamped"); }, 1700);
      }
      function tick() {
        var el = performance.now() - t0;
        plan.forEach(function (it) {
          if (it.state === 2) return;
          var shown = Math.floor((el - it.start) / PER);
          if (shown < 0) return;
          if (it.state === 0) { it.tr.classList.add('typing'); it.state = 1; }
          var left = shown;
          it.tds.forEach(function (td) {
            var take = clamp(left, 0, td._t.length);
            if (td._n !== take) { td.textContent = td._t.slice(0, take); td._n = take; }
            left -= td._t.length;
          });
          if (shown >= it.total) { it.tr.classList.remove('typing'); it.tr.classList.add('typed'); it.state = 2; }
        });
        if (el < endT) requestAnimationFrame(tick); else if (!finished) finish();
      }
      requestAnimationFrame(tick);
    }, { threshold: 0, rootMargin: '0px 0px -25% 0px' });
    dio.observe(denpyo);
  }
  if (reduced || !('IntersectionObserver' in window)) { denpyo.classList.add('totaled'); }

  /* ---------- 地図 ---------- */
  var map = $('.map');
  // .rv の仕組みで .in が付く(円の線が描かれる)

  /* ---------- 施工例の詳しい説明 ---------- */
  var dlg = $('#dlg'), dlgBody = $('#dlg-body'), dlgMedia = $('#dlg-media'), dlgX = $('#dlg-x');
  var lastFocus = null, savedY = 0;
  function openWork(id, opener) {
    var src = document.getElementById(id);
    if (!src) return;
    var art = src.closest('.work');
    dlgBody.innerHTML = src.innerHTML;
    var h = $('h3', dlgBody); if (h) h.id = 'dlg-title';
    dlgMedia.innerHTML = '';
    var imgs = $$('img', art);
    var pairs = art.classList.contains('work-cmp') ? [[$('.cmp-b', art), '直す前', 'bf'], [$('.cmp-a', art), '直した後', 'af']] : [[imgs[0], '直した後', 'af']];
    pairs.forEach(function (p) {
      var fig = document.createElement('figure'); fig.className = p[2] + (pairs.length === 1 ? ' p43' : '');
      var im = document.createElement('img'); im.src = p[0].getAttribute('src'); im.alt = p[0].alt; im.width = 1536; im.height = pairs.length === 1 ? 1152 : 1024;
      var cap = document.createElement('figcaption'); cap.textContent = p[1];
      fig.appendChild(im); fig.appendChild(cap); dlgMedia.appendChild(fig);
    });
    lastFocus = opener; savedY = window.scrollY;
    root.classList.add('dlg-open');
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    dlg.scrollTop = 0;
    dlgX.focus();
  }
  function closeWork() { if (dlg.open) dlg.close(); }
  dlg.addEventListener('close', function () {
    root.classList.remove('dlg-open');
    if (Math.abs(window.scrollY - savedY) > 2) window.scrollTo({ top: savedY, behavior: 'instant' });
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  });
  dlgX.addEventListener('click', closeWork);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) closeWork(); });
  $$('[data-open]').forEach(function (b) {
    b.addEventListener('click', function () { openWork(b.getAttribute('data-open'), b); });
  });

  /* ---------- 問い合わせ ---------- */
  var form = $('#form'), done = $('#done'), sum = $('#f-sum');
  var fields = {
    name: { el: $('#f-name'), err: $('#e-name'), check: function (v) { return v ? '' : 'お名前が空です。名字だけでも構いません。'; } },
    tel: { el: $('#f-tel'), err: $('#e-tel'), check: function (v) {
      if (!v) return '電話番号かメールアドレスが空です。お返事の先が分かりません。';
      var digits = v.replace(/[\s\-ー－()()]/g, '');
      var isTel = /^[0-9０-９]{10,11}$/.test(digits);
      var isMail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
      return isTel || isMail ? '' : '電話番号(10〜11 桁の数字)か、メールアドレスの形で書いてください。';
    } },
    msg: { el: $('#f-msg'), err: $('#e-msg'), check: function (v) { return v ? '' : '相談の内容が空です。どこを直したいか、一言で構いません。'; } }
  };
  var labels = { name: 'お名前', tel: '電話かメール', msg: '相談の内容' };
  function validate(key) {
    var f = fields[key], m = f.check(f.el.value.trim());
    f.err.textContent = m;
    if (m) f.el.setAttribute('aria-invalid', 'true'); else f.el.removeAttribute('aria-invalid');
    return m;
  }
  Object.keys(fields).forEach(function (k) {
    fields[k].el.addEventListener('blur', function () { if (fields[k].el.hasAttribute('aria-invalid')) validate(k); });
    fields[k].el.addEventListener('input', function () { if (fields[k].el.hasAttribute('aria-invalid')) validate(k); });
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = Object.keys(fields).filter(function (k) { return validate(k); });
    if (bad.length) {
      sum.textContent = '足りない所が ' + bad.length + ' つあります:' + bad.map(function (k) { return labels[k]; }).join('、') + '。';
      fields[bad[0]].el.focus();
      return;
    }
    sum.textContent = '';
    var name = fields.name.el.value.trim();
    var where = $$('input[name=where]:checked', form).map(function (i) { return i.value; });
    $('#done-p').textContent = name + ' 様の票を預かりました。' + (where.length ? '(' + where.join('・') + ')' : '') + '三日以内に、まるや工務店からお返事します。';
    form.hidden = true; done.hidden = false;
    $('#done-h').focus();
  });
  $('#again').addEventListener('click', function () {
    form.reset();
    Object.keys(fields).forEach(function (k) { fields[k].err.textContent = ''; fields[k].el.removeAttribute('aria-invalid'); });
    done.hidden = true; form.hidden = false; fields.name.el.focus();
  });
})();
