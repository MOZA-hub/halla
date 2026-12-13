/* حلّها — منطق التطبيق */
(function () {
  'use strict';

  var UNLOCK_URL = 'https://halla-codes.moza-moza11222.workers.dev/unlock';
  var BANK_KEY = 'halla.bank.v1';
  var CODE_KEY = 'halla.code';
  var WA = '201276840850';
  var FREE = ['l1e1'];               // تمرين مجاني للمعاينة

  /* بنك التمارين مش بيتحمّل غير بعد التفعيل */
  var EX = [];
  var LEVELS = [];
  var EXIDX = [];

  /* تمرين المعاينة المجاني — جوه التطبيق عشان يشتغل قبل التفعيل */
  var DEMO = [
    {id:'l1e1', level:1, title:'اطبع اسمك', q:'اكتب برنامج يطبع اسمك على الشاشة.',
     kw:['اطبع','طباعه','اسمي','اسمك','اسم','شاشه','print','console'],
     hint:'استخدم console.log وحط النص بين علامتي تنصيص.',
     code:'console.log("أنا محمد");',
     lines:[['console.log','أمر الطباعة: بيطبع اللي بين القوسين على الشاشة.'],
            ['"أنا محمد"','النص لازم يكون بين علامتي تنصيص " " أو \' \'.'],
            [';','الفاصلة المنقوطة بتقفل السطر (مش إجبارية، بس متعودة عليها).']]}
  ];

  /* ---------- أدوات ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
      .replace(/\D/g, '');
  }
  function phoneKey(p) {
    var d = digits(p);
    if (d.indexOf('0020') === 0) d = d.slice(4);
    if (d.indexOf('20') === 0 && d.length > 10) d = '0' + d.slice(2);
    if (d.length === 10 && d.charAt(0) === '1') d = '0' + d;
    return d;
  }
  /* ---------- التفعيل وبنك التمارين من السيرفر ---------- */
  function setBank(bank) {
    EX = (bank && bank.ex) || [];
    LEVELS = (bank && bank.levels) || [];
    EXIDX = EX.map(function (e) {
      return { ex: e, hay: norm(e.title + ' ' + e.q + ' ' + e.code + ' ' + e.kw.join(' ')) };
    });
  }
  function cachedBank() {
    try { var v = localStorage.getItem(BANK_KEY); return v ? JSON.parse(v) : null; } catch (e) { return null; }
  }
  function saveBank(bank) {
    try { localStorage.setItem(BANK_KEY, JSON.stringify(bank)); } catch (e) {}
  }
  function unlock(phone, code) {
    var payload = JSON.stringify({ phone: phoneKey(phone), code: String(code || '') });
    return fetch(UNLOCK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload
    }).then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.ok === true && j.bank) { saveBank(j.bank); return { ok: true }; }
        return { ok: false };
      })
      .catch(function () { return { ok: false, offline: true }; });
  }

  /* ---------- تطبيع عربي + بحث ---------- */
  function norm(s) {
    return String(s || '').toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[^\w\u0600-\u06FF%\s]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function scoreEx(item, q) {
    var nq = norm(q);
    if (!nq) return 0;
    var s = 0, k, i;
    for (i = 0; i < item.ex.kw.length; i++) {
      k = norm(item.ex.kw[i]);
      if (k && nq.indexOf(k) !== -1) s += k.indexOf(' ') !== -1 ? 4 : 2;
    }
    var toks = nq.split(' ').filter(function (t) { return t.length > 2; });
    for (i = 0; i < toks.length; i++) if (item.hay.indexOf(toks[i]) !== -1) s += 1;
    return s;
  }
  function search(q) {
    return EXIDX.map(function (it) { return { ex: it.ex, s: scoreEx(it, q) }; })
      .filter(function (r) { return r.s >= 3; })
      .sort(function (a, b) { return b.s - a.s; })
      .slice(0, 4);
  }

  /* ---------- حالة ---------- */
  var st = { profile: load('halla.profile', null), cur: null, demo: false, photo: null };

  function show(id) {
    var all = document.querySelectorAll('.screen');
    for (var i = 0; i < all.length; i++) all[i].classList.toggle('on', all[i].id === id);
    window.scrollTo(0, 0);
  }

  /* ---------- ترحيب / تسجيل ---------- */
  $('#btn-start').addEventListener('click', function () {
    if (st.profile && st.profile.active) { renderHome(); show('s-home'); }
    else if (st.profile) { renderActivate(); show('s-activate'); }
    else show('s-register');
  });

  var backBtns = document.querySelectorAll('[data-go]');
  for (var bi = 0; bi < backBtns.length; bi++) {
    backBtns[bi].addEventListener('click', function () { show(this.getAttribute('data-go')); });
  }

  $('#reg-form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var name = $('#f-name').value.trim();
    var phone = phoneKey($('#f-phone').value);
    var gmail = $('#f-gmail').value.trim();
    var err = $('#reg-err');
    if (name.length < 3) { err.textContent = 'اكتب اسمك كامل (3 حروف على الأقل).'; return; }
    if (phone.length !== 11 || phone.charAt(0) !== '0') { err.textContent = 'رقم الموبايل لازم 11 رقم زي 01012345678.'; return; }
    if (!/^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$/.test(gmail)) { err.textContent = 'اكتب جيميل صح، مثال: name@gmail.com'; return; }
    err.textContent = '';
    st.profile = { name: name, phone: phone, gmail: gmail, active: false, joined: Date.now() };
    save('halla.profile', st.profile);
    var regs = load('halla.regs', []);
    regs.push({ name: name, phone: phone, gmail: gmail, ts: Date.now() });
    save('halla.regs', regs);
    renderActivate();
    show('s-activate');
  });

  /* ---------- تفعيل ---------- */
  function waText() {
    var p = st.profile || {};
    return 'طلب تفعيل تطبيق حلّها\nالاسم: ' + (p.name || '') +
      '\nالموبايل: ' + (p.phone || '') + '\nالجيميل: ' + (p.gmail || '');
  }
  function renderActivate(needBank) {
    var p = st.profile || {};
    $('#act-hello').innerHTML = needBank
      ? 'أهلاً <b>' + esc(p.name || '') + '</b>، محتاجين ننزّل التمارين على الجهاز ده. اكتب كود التفعيل بتاعك مرة واحدة (نفس الكود اللي معاذة بعتته).'
      : 'أهلاً <b>' + esc(p.name || '') + '</b>، حسابك اتسجل. باقي خطوة واحدة عشان تفتح كل التمارين.';
    $('#btn-wa').href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(waText());
  }
  $('#btn-activate').addEventListener('click', function () {
    var code = $('#f-code').value;
    var err = $('#act-err');
    var btn = this;
    if (!st.profile) { err.textContent = 'سجّل بياناتك الأول.'; return; }
    if (code.replace(/[^A-Za-z0-9]/g, '').length < 6) {
      err.textContent = 'اكتب الكود كامل زي ما معاذة بعتته.'; return;
    }
    err.textContent = '';
    btn.disabled = true;
    var old = btn.textContent;
    btn.textContent = 'بنتحقق…';
    unlock(st.profile.phone, code).then(function (r) {
      btn.disabled = false;
      btn.textContent = old;
      if (!r.ok) {
        err.textContent = r.offline
          ? 'محتاج نت مرة واحدة عشان نتحقق من الكود وننزّل التمارين. اتأكد من الاتصال وجرب تاني.'
          : 'الكود مش صح. اتأكد إنك كتبته زي ما معاذة بعتته.';
        return;
      }
      st.profile.active = true;
      st.profile.activeAt = Date.now();
      save('halla.profile', st.profile);
      save(CODE_KEY, String(code).toUpperCase());
      setBank(cachedBank());
      renderHome();
      show('s-home');
    });
  });
  $('#btn-demo').addEventListener('click', function () { openEx(FREE[0], true); });

  /* ---------- الرئيسية ---------- */
  function renderHome() {
    var p = st.profile || {};
    $('#home-hi').textContent = p.active ? ('أهلاً ' + (p.name || '') + ' 👋') : 'حسابك مش متفعل';
    var lv = $('#levels');
    lv.innerHTML = LEVELS.map(function (l) {
      var n = EX.filter(function (e) { return e.level === l.id; }).length;
      return '<div class="lvl" data-level="' + l.id + '"><div class="ic">' + l.icon + '</div>' +
        '<b>' + esc(l.name) + '</b><span>' + esc(l.sub) + ' · ' + n + ' تمارين</span></div>';
    }).join('');
    var items = lv.querySelectorAll('[data-level]');
    for (var i = 0; i < items.length; i++) {
      items[i].addEventListener('click', function () { renderLevel(+this.getAttribute('data-level')); });
    }
    var log = load('halla.log', []).slice(-3).reverse();
    if (log.length) {
      $('#recent').innerHTML = '<h2 style="margin-top:18px">آخر تمارين فتحتها</h2><ul class="list">' +
        log.map(function (r) {
          var e = EX.filter(function (x) { return x.id === r.id; })[0];
          if (!e) return '';
          return '<li data-ex="' + e.id + '"><b>' + esc(e.title) + '</b><span class="chip">مستوى ' + e.level + '</span></li>';
        }).join('') + '</ul>';
      bindExLinks($('#recent'));
    } else { $('#recent').innerHTML = ''; }
    $('#search-results').innerHTML = '';
  }
  function bindExLinks(root) {
    var els = root.querySelectorAll('[data-ex]');
    for (var i = 0; i < els.length; i++) {
      els[i].addEventListener('click', function () { openEx(this.getAttribute('data-ex')); });
    }
  }

  /* ---------- البحث ---------- */
  function doSearch() {
    var q = $('#f-search').value.trim();
    var box = $('#search-results');
    if (!q) { box.innerHTML = '<div class="card muted">اكتب التمرين الأول، أو اختار مستوى من تحت.</div>'; return; }
    var res = search(q);
    if (!res.length) {
      box.innerHTML = '<div class="card"><b>مش لاقي التمرين ده في المكتبة.</b>' +
        '<p class="muted" style="margin:8px 0 0">جرّب تكتب كلمات من التمرين نفسه (مثال: "مجموع"، "زوجي"، "حلقة"). ' +
        'أو ابعته لمعاذة على واتساب وهي تضيفه.</p>' +
        '<a class="btn wa sm" target="_blank" rel="noopener" href="https://wa.me/' + WA + '?text=' +
        encodeURIComponent('عندي تمرين مش موجود في تطبيق حلّها:\n' + q) + '">ابعت التمرين على واتساب</a></div>';
      return;
    }
    box.innerHTML = '<h2 style="margin-top:16px">التمارين اللي شبه سؤالك</h2><ul class="list">' +
      res.map(function (r) {
        return '<li data-ex="' + r.ex.id + '"><b>' + esc(r.ex.title) + '</b>' +
          '<span class="chip">مستوى ' + r.ex.level + '</span></li>';
      }).join('') + '</ul>';
    bindExLinks(box);
  }
  $('#btn-search').addEventListener('click', doSearch);
  $('#f-search').addEventListener('keydown', function (e) { if (e.key === 'Enter') doSearch(); });

  /* ---------- الصورة + OCR ---------- */
  $('#btn-photo').addEventListener('click', function () { $('#f-photo').click(); });
  $('#f-photo').addEventListener('change', function () {
    var f = this.files && this.files[0];
    if (!f) return;
    st.photo = f;
    var img = $('#thumb');
    img.src = URL.createObjectURL(f);
    img.style.display = 'block';
    $('#btn-ocr').classList.remove('hidden');
    $('#ocr-note').textContent = '';
  });
  $('#btn-ocr').addEventListener('click', function () {
    var f = st.photo, note = $('#ocr-note');
    if (!f) return;
    note.textContent = 'بقرا الصورة… أول مرة ممكن تاخد شوية ثواني.';
    loadTesseract().then(function (T) {
      return T.recognize(f, 'ara+eng', {
        logger: function (m) {
          if (m.status === 'recognizing text') note.textContent = 'بقرا الصورة… ' + Math.round(m.progress * 100) + '%';
        }
      });
    }).then(function (r) {
      var txt = (r && r.data && r.data.text || '').replace(/\s+/g, ' ').trim();
      if (txt.length < 4) {
        note.textContent = 'مش عرفت أقرا الصورة. اكتب التمرين بإيدك، أو ابعته لمعاذة على واتساب.';
        return;
      }
      $('#f-search').value = txt.slice(0, 300);
      note.textContent = 'دي قراءة الصورة — عدّلها لو فيها غلط وبعدين دوّر.';
      doSearch();
    }).catch(function () {
      note.textContent = 'قراءة الصور محتاجة نت ومكتبة خارجية مش متاحة دلوقتي. اكتب التمرين بإيدك.';
    });
  });
  var tesseractP = null;
  function loadTesseract() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    if (tesseractP) return tesseractP;
    tesseractP = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
      s.onload = function () { window.Tesseract ? res(window.Tesseract) : rej(new Error('no tesseract')); };
      s.onerror = function () { rej(new Error('cdn blocked')); };
      document.head.appendChild(s);
      setTimeout(function () { if (!window.Tesseract) rej(new Error('timeout')); }, 20000);
    });
    return tesseractP;
  }

  /* ---------- المستوى ---------- */
  function renderLevel(id) {
    var lv = LEVELS.filter(function (l) { return l.id === id; })[0];
    $('#lvl-title').textContent = lv ? lv.name + ' — ' + lv.sub : '';
    var list = EX.filter(function (e) { return e.level === id; });
    $('#lvl-list').innerHTML = list.map(function (e, i) {
      return '<li data-ex="' + e.id + '"><span class="n">' + (i + 1) + '</span><b>' + esc(e.title) + '</b></li>';
    }).join('');
    bindExLinks($('#lvl-list'));
    show('s-level');
  }

  /* ---------- التمرين ---------- */
  function openEx(id, demo) {
    var pool = demo ? DEMO : EX;
    var e = pool.filter(function (x) { return x.id === id; })[0];
    if (!e) return;
    st.cur = e; st.demo = !!demo;
    $('#ex-title').textContent = e.title;
    $('#ex-q').textContent = e.q;
    $('#ex-level').textContent = 'مستوى ' + e.level;
    $('#hint-box').classList.add('hidden');
    $('#hint-box').textContent = '';
    $('#sol-box').innerHTML = '';
    $('#btn-hint').classList.remove('hidden');
    $('#btn-sol').classList.remove('hidden');
    show('s-ex');
    $('#ex-back').onclick = function () {
      if (st.demo) { renderActivate(); show('s-activate'); }
      else { renderLevel(e.level); }
    };
  }
  $('#btn-hint').addEventListener('click', function () {
    var e = st.cur; if (!e) return;
    var box = $('#hint-box');
    box.textContent = '💡 ' + e.hint;
    box.classList.remove('hidden');
  });
  $('#btn-sol').addEventListener('click', function () {
    var e = st.cur; if (!e) return;
    var active = st.profile && st.profile.active;
    var allowed = active || st.demo || FREE.indexOf(e.id) !== -1;
    var box = $('#sol-box');
    if (!allowed) {
      box.innerHTML = '<div class="card" style="margin-top:14px;background:#fff8e6;border-color:#ffe6a3">' +
        '<b>الحل الكامل متاح بعد التفعيل.</b>' +
        '<p class="muted" style="margin:6px 0 10px">فعّل حسابك بـ 50 جنيه وافتح كل المستويات والتمارين.</p>' +
        '<button class="btn" id="btn-goto-act">فعّل حسابي</button></div>';
      $('#btn-goto-act').addEventListener('click', function () { renderActivate(); show('s-activate'); });
      return;
    }
    var code = esc(e.code);
    box.innerHTML = '<div class="code" dir="ltr">' + code + '</div>' +
      '<button class="btn ghost sm" id="btn-copy">انسخ الكود</button>' +
      '<h2 style="margin-top:16px">شرح سطر بسطر</h2>' +
      '<ul class="expl">' + e.lines.map(function (l) {
        return '<li><code>' + esc(l[0]) + '</code><span>' + esc(l[1]) + '</span></li>';
      }).join('') + '</ul>';
    var cp = $('#btn-copy');
    if (cp) cp.addEventListener('click', function () {
      navigator.clipboard.writeText(e.code).then(function () {
        cp.textContent = 'اتنسخ ✓';
      }, function () { cp.textContent = 'مش قادر أنسخ، حدد الكود بإيدك'; });
    });
    var log = load('halla.log', []);
    log.push({ id: e.id, ts: Date.now() });
    save('halla.log', log.slice(-60));
  });

  /* ---------- إقلاع ---------- */
  function boot() {
    if (st.profile && st.profile.active) {
      var bank = cachedBank();
      if (bank) { setBank(bank); renderHome(); show('s-home'); return; }
      var saved = load(CODE_KEY, '');
      show('s-home');
      $('#home-hi').textContent = 'أهلاً ' + (st.profile.name || '') + ' 👋';
      $('#levels').innerHTML = '<div class="card muted">بننزّل التمارين…</div>';
      var p = saved ? unlock(st.profile.phone, saved) : Promise.resolve({ ok: false });
      p.then(function (r) {
        var b2 = r.ok ? cachedBank() : null;
        if (b2) { setBank(b2); renderHome(); return; }
        renderActivate(true);
        show('s-activate');
      });
    } else if (st.profile) { renderActivate(); show('s-activate'); }
    else show('s-welcome');
  }
  boot();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();

