/* ═══════════════════════════════════════════════════════════
   TawjihiLavenderInvitation — منطق الصفحة:
   قفل التمرير، تفاعل شاشة الافتتاح، حركات دخول السكاشن،
   زر الخريطة، وتهيئة العدّاد. كل القيم من event-data.js.
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var CFG = window.TAWJIHI_LAVENDER_EVENT || {};
  var docEl = document.documentElement;
  var reduceMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var opened = false;

  /* ─── شاشة الافتتاح (عناصر مشتركة) ─── */
  var openingSection = document.getElementById('opening');
  var openBtn = document.getElementById('open-invitation');
  var nextSection = document.getElementById('graduate');

  /* السكاشن اللاحقة تُعطَّل (inert) أثناء القفل كي لا يصلها التركيز
     بلوحة المفاتيح ولا قارئ الشاشة قبل فتح الدعوة. تُعاد في unlockScroll. */
  var supportsInert = 'inert' in HTMLElement.prototype;
  var lockedSections = ['graduate', 'event-details', 'countdown', 'location', 'closing']
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);
  var mapLink = document.getElementById('map-link');

  function setSectionsInert(on) {
    lockedSections.forEach(function (s) {
      if (supportsInert) { s.inert = on; }
      else if (on) { s.setAttribute('aria-hidden', 'true'); }
      else { s.removeAttribute('aria-hidden'); }
    });
    /* بديل للمتصفحات القديمة التي تتجاهل inert: أخرِج رابط الخريطة من
       ترتيب التركيز أثناء القفل */
    if (!supportsInert && mapLink) {
      if (on) { mapLink.setAttribute('tabindex', '-1'); }
      else { mapLink.removeAttribute('tabindex'); }
    }
  }
  setSectionsInert(true);

  /* ─── قفل التمرير قبل فتح الدعوة ───
     الصنف is-locked موجود على <html> منذ البداية (بدون وميض)،
     وهنا نمنع أيضًا العجلة واللمس ومفاتيح التمرير احتياطًا. */
  if ('scrollRestoration' in history) { history.scrollRestoration = 'manual'; }
  window.scrollTo(0, 0);

  function preventWhileLocked(e) {
    if (opened) { return; }
    /* لا نمنع إيماءات التكبير: قرصة بإصبعين، أو Ctrl+عجلة (تكبير المتصفح) —
       وصولية WCAG 1.4.4. القفل الأساسي CSS overflow:clip يبقى قائمًا. */
    if (e.type === 'touchmove' && e.touches && e.touches.length > 1) { return; }
    if (e.type === 'wheel' && e.ctrlKey) { return; }
    e.preventDefault();
  }
  function preventScrollKeys(e) {
    if (opened) { return; }
    /* الأزرار/الروابط المُركَّزة: المسافة وEnter تعنيان تفعيلًا لا تمريرًا،
       فلا نمنعهما (التمرير محجوب أصلًا بـ overflow:clip) */
    if (e.target && e.target.closest && e.target.closest('button, a')) { return; }
    var keys = [' ', 'Spacebar', 'PageDown', 'PageUp',
                'ArrowDown', 'ArrowUp', 'End', 'Home'];
    if (keys.indexOf(e.key) !== -1) { e.preventDefault(); }
  }
  window.addEventListener('wheel', preventWhileLocked, { passive: false });
  window.addEventListener('touchmove', preventWhileLocked, { passive: false });
  window.addEventListener('keydown', preventScrollKeys);

  function unlockScroll() {
    docEl.classList.remove('is-locked');
    setSectionsInert(false);
    window.removeEventListener('wheel', preventWhileLocked);
    window.removeEventListener('touchmove', preventWhileLocked);
    window.removeEventListener('keydown', preventScrollKeys);
  }

  /* ─── تفاعل زر الفتح ─── */
  /* is-armed = مظهر فقط (توهّج/تكبير) عند المرور أو التركيز.
     pressArmed = ضغطة فعلية بدأت على الزر — هي وحدها تفتح عبر الحارس. */
  var pressArmed = false;

  function arm() {
    if (!opened) { openingSection.classList.add('is-armed'); }
  }
  function disarm() {
    openingSection.classList.remove('is-armed');
  }
  openBtn.addEventListener('pointerenter', arm);
  openBtn.addEventListener('pointerdown', function () { arm(); pressArmed = true; });
  openBtn.addEventListener('pointerleave', function () { disarm(); pressArmed = false; });
  openBtn.addEventListener('pointercancel', function () { pressArmed = false; });
  openBtn.addEventListener('focus', arm);
  openBtn.addEventListener('blur', function () { disarm(); pressArmed = false; });

  /* تشغيل الصوت فقط إن وُجد ملف مرفق في event-data.js */
  function playOpeningAudio() {
    if (!CFG.audioSrc) { return; }
    try {
      var audio = new Audio(CFG.audioSrc);
      audio.play().catch(function () { /* تجاهل رفض التشغيل */ });
    } catch (e) { /* لا شيء */ }
  }

  /* فتح الدعوة: انيميشن ≈ 0.95ث + تمرير سلس ≈ 0.6ث ⇒ 1.4–1.8ث */
  function openInvitation() {
    if (opened) { return; }
    opened = true;
    pressArmed = false;

    playOpeningAudio();
    disarm();
    openingSection.classList.add('is-opening');
    openBtn.disabled = true;   /* يخرجه من ترتيب التركيز تلقائيًا */

    var delay = reduceMotion ? 50 : 900;

    /* حارس التمرير: إن لم يحدث أي تمرير (فعلي أو برمجي) قبل انتهاء المهلة
       فالمتصفح المضمّن كسر التمرير الناعم ⇒ ننتقل فورًا. أي حدث scroll
       يثبت أن التمرير يعمل، فلا نفرض القفزة فوق تمرير المستخدم. */
    var scrolled = false;
    function onFirstScroll() {
      scrolled = true;
      window.removeEventListener('scroll', onFirstScroll);
    }

    setTimeout(function () {
      unlockScroll();
      openingSection.classList.add('is-open');

      /* انقل التركيز إلى المحتوى المكشوف (بعد رفع inert) كي لا يعود
         مستخدم لوحة المفاتيح/قارئ الشاشة إلى أعلى الصفحة */
      nextSection.setAttribute('tabindex', '-1');
      try { nextSection.focus({ preventScroll: true }); } catch (e) { nextSection.focus(); }

      /* فرض إعادة حساب التخطيط بعد إزالة القفل، ثم التمرير */
      void document.body.offsetHeight;
      window.addEventListener('scroll', onFirstScroll, { passive: true });
      setTimeout(function () {
        nextSection.scrollIntoView({
          behavior: reduceMotion ? 'auto' : 'smooth',
          block: 'start'
        });
      }, 30);

      /* اكشف السكشن الثاني بعد استقرار التمرير — لا ننتظر
         IntersectionObserver ولا حدث scroll، فبعض المتصفحات المضمّنة
         لا تُطلقهما على التمرير البرمجي */
      setTimeout(revealFallback, 450);
      setTimeout(revealFallback, 900);

      /* حارس المتصفحات المضمّنة: إن لم يتقدّم التمرير أبدًا ننتقل فورًا */
      setTimeout(function () {
        window.removeEventListener('scroll', onFirstScroll);
        if (!scrolled && window.scrollY < 100) {
          var y = nextSection.getBoundingClientRect().top + window.scrollY;
          try {
            window.scrollTo({ top: y, behavior: 'instant' });
          } catch (e) {
            window.scrollTo(0, y);
          }
        }
        revealFallback();
      }, 1200);
    }, delay);
  }
  /* click يغطي لوحة المفاتيح (Enter/Space) والنقر والّلمس العادي */
  openBtn.addEventListener('click', openInvitation);

  /* حركة «الاستعداد» تكبّر اللوحة قليلًا فيتزحزح الزر بين الضغط والإفلات،
     وقد يسقط click عند لمس حافة الزر — لذلك إفلات بعد ضغطة بدأت على الزر
     (pressArmed) يفتح الدعوة أيضًا. لا نعتمد على is-armed لأنها تُضبط أيضًا
     بالمرور/التركيز، فلا تميّز الضغطة من مجرّد التحويم. */
  openingSection.addEventListener('pointerup', function () {
    if (pressArmed) { pressArmed = false; openInvitation(); }
  });
  openingSection.addEventListener('pointercancel', function () { pressArmed = false; });

  /* ─── حارس فشل تحميل صورة الافتتاح ───
     منطقة الفتح شفافة فوق الصورة؛ إن فشلت الصورة يصبح الزر غير مرئي والصفحة
     مقفولة ⇒ نُظهر زرًا مرئيًا بديلًا (الصنف is-imgless). */
  var openingImg = openingSection.querySelector('.scene__layer--base');
  function markImgless() { openingSection.classList.add('is-imgless'); }
  if (openingImg) {
    openingImg.addEventListener('error', markImgless);
    if (openingImg.complete && openingImg.naturalWidth === 0) { markImgless(); }
  }

  /* ─── حركات دخول السكاشن (مرة واحدة لكل سكشن) ───
     IntersectionObserver أساسًا، مع فحص احتياطي خفيف على حدث
     التمرير يضمن الظهور حتى لو عطّل متصفح مضمّن غريب الـ IO. */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('.reveal'));

  function isInView(el) {
    var r = el.getBoundingClientRect();
    return r.top < window.innerHeight * 0.85 && r.bottom > 0;
  }

  var pendingReveals = revealEls.slice();
  function revealFallback() {
    pendingReveals = pendingReveals.filter(function (el) {
      if (el.classList.contains('is-visible')) { return false; }
      if (isInView(el)) { el.classList.add('is-visible'); return false; }
      return true;
    });
    if (!pendingReveals.length) {
      window.removeEventListener('scroll', revealFallback);
      window.removeEventListener('resize', revealFallback);
    }
  }
  window.addEventListener('scroll', revealFallback, { passive: true });
  window.addEventListener('resize', revealFallback);

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }
  /* فحص فوري لأي سكشن ظاهر أصلًا — يضمن الظهور حتى في المتصفحات المضمّنة
     التي لا تُطلق IntersectionObserver على التمرير البرمجي (openInvitation
     يستدعي revealFallback أيضًا بعد اكتمال التمرير للسكشن الثاني) */
  revealFallback();

  /* ─── نص بديل للمحتوى المخبوز في الصور (وصولية 1.1.1) ───
     الاسم والتاريخ والمكان موجودة كبكسل داخل الصور فقط؛ نحقن جُملًا مخفية
     بصريًا (sr-only) من مصدر البيانات الوحيد كي يسمعها قارئ الشاشة. */
  function srPara(text) {
    var p = document.createElement('p');
    p.className = 'sr-only';
    p.textContent = text;
    return p;
  }
  var AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
                   'يوليو', 'آب', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function injectSrText() {
    try {
      var gradCanvas = document.querySelector('#graduate .scene__canvas');
      if (gradCanvas && CFG.name) {
        gradCanvas.appendChild(srPara(
          (CFG.eventType ? CFG.eventType + ' — ' : '') + 'الخرّيجة ' + CFG.name));
      }
      var d = CFG.date, t = CFG.time;
      if (d && t) {
        var mo = AR_MONTHS[(d.month || 1) - 1] || '';
        var hr12 = ((t.hour + 11) % 12) + 1;
        var mm = (t.minute < 10 ? '0' : '') + t.minute;
        var mer = t.hour >= 12 ? 'مساءً' : 'صباحًا';
        var when = d.day + ' ' + mo + ' ' + d.year + '، الساعة ' + hr12 + ':' + mm + ' ' + mer;
        var where = (CFG.venue || '') + (CFG.city ? '، ' + CFG.city : '');
        var detCanvas = document.querySelector('#event-details .scene__canvas');
        if (detCanvas) { detCanvas.appendChild(srPara('موعد المناسبة: ' + when + ' — ' + where)); }
        var cdCanvas = document.querySelector('#countdown .scene__canvas');
        if (cdCanvas) { cdCanvas.appendChild(srPara('العد التنازلي حتى ' + when)); }
      }
    } catch (e) { /* النص البديل تحسين إضافي، لا يكسر الصفحة */ }
  }
  injectSrText();

  /* ─── زر الخريطة: الرابط والنص من مصدر البيانات الوحيد ─── */
  if (mapLink && CFG.mapUrl) {
    mapLink.href = CFG.mapUrl;
    mapLink.setAttribute(
      'aria-label',
      CFG.mapAriaLabel || (CFG.venue + ' — ' + CFG.city)
    );
  }

  /* ─── العدّاد التنازلي ─── */
  if (window.TawjihiCountdown) {
    try { window.TawjihiCountdown.init(CFG); }
    catch (e) { /* العدّاد يجب ألا يكسر بقية منطق الصفحة */ }
  }

  /* ─── أدوات معاينة للتطوير فقط ───
     ?debug=1        إظهار حدود النقاط التفاعلية
     ?open=1         فتح الدعوة مباشرة بدون انيميشن (للاختبار)
     ?goto=<id>      الانتقال الفوري لسكشن معيّن بعد الفتح
     ?flat=1         شاشة الافتتاح بارتفاعها الطبيعي (لالتقاط الصفحة)   */
  var search = window.location.search;
  if (/[?&]debug=1/.test(search)) {
    docEl.classList.add('debug-hotspots');
  }
  if (/[?&]flat=1/.test(search)) {
    docEl.classList.add('capture-flat');
  }
  if (/[?&]open=1/.test(search)) {
    opened = true;
    unlockScroll();
    openingSection.classList.add('is-open');
    var gotoMatch = search.match(/[?&]goto=([\w-]+)/);
    var gotoEl = gotoMatch && document.getElementById(gotoMatch[1]);
    if (gotoEl) {
      try {
        gotoEl.scrollIntoView({ behavior: 'instant', block: 'start' });
      } catch (e) {
        window.scrollTo(0, gotoEl.getBoundingClientRect().top + window.scrollY);
      }
    }
  }
})();
