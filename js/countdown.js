/* ═══════════════════════════════════════════════════════════
   CountdownSection — عدّاد تنازلي حقيقي (يعمل بالكامل على
   المتصفح بعد تحميل الصفحة؛ لا يوجد أي Server Rendering،
   فلا مجال لأي Hydration Mismatch).
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* تحويل موعد محلي في منطقة زمنية معيّنة إلى لحظة UTC صحيحة
     (يراعي التوقيت الصيفي عبر Intl، مع بديل ثابت عند التعذّر) */
  function zonedTimeToUtcMs(y, mo, d, h, mi, timeZone, fallbackOffset) {
    try {
      var dtf = new Intl.DateTimeFormat('en-US', {
        timeZone: timeZone,
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit',
        hour12: false
      });
      var asTz = function (ms) {
        var p = {};
        dtf.formatToParts(ms).forEach(function (part) { p[part.type] = part.value; });
        return Date.UTC(
          +p.year, +p.month - 1, +p.day,
          p.hour === '24' ? 0 : +p.hour, +p.minute, +p.second
        );
      };
      var wanted = Date.UTC(y, mo - 1, d, h, mi, 0);
      var ms = wanted - (asTz(wanted) - wanted);
      ms -= (asTz(ms) - wanted);
      return ms;
    } catch (e) {
      var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
      return new Date(
        y + '-' + pad2(mo) + '-' + pad2(d) + 'T' +
        pad2(h) + ':' + pad2(mi) + ':00' + (fallbackOffset || '+03:00')
      ).getTime();
    }
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function init(cfg) {
    var root = document.getElementById('countdown-timer');
    var doneEl = document.getElementById('countdown-done');
    if (!root || !cfg || !cfg.date || !cfg.time) { return; }

    var els = {
      days: root.querySelector('[data-unit="days"]'),
      hours: root.querySelector('[data-unit="hours"]'),
      minutes: root.querySelector('[data-unit="minutes"]'),
      seconds: root.querySelector('[data-unit="seconds"]')
    };

    var target = zonedTimeToUtcMs(
      cfg.date.year, cfg.date.month, cfg.date.day,
      cfg.time.hour, cfg.time.minute,
      cfg.timeZone, cfg.utcOffsetFallback
    );

    var doneText = cfg.countdownDoneText || 'بدأت فرحتنا';
    var last = {};
    var timerId = null;

    function render() {
      var diff = target - Date.now();

      if (diff <= 0) {
        if (timerId) { clearInterval(timerId); timerId = null; }
        root.hidden = true;
        /* نكتب النص عند الانتهاء (لا عند التهيئة) داخل منطقة aria-live
           موجودة أصلًا في الشجرة، كي يُعلَن «بدأت فرحتنا» فعليًا لقارئ الشاشة */
        if (doneEl && doneEl.textContent !== doneText) { doneEl.textContent = doneText; }
        return;
      }

      var s = Math.floor(diff / 1000);
      var vals = {
        days: pad(Math.floor(s / 86400)),
        hours: pad(Math.floor(s / 3600) % 24),
        minutes: pad(Math.floor(s / 60) % 60),
        seconds: pad(s % 60)
      };
      for (var k in vals) {
        if (els[k] && last[k] !== vals[k]) {
          els[k].textContent = vals[k];
          last[k] = vals[k];
        }
      }
    }

    render();
    timerId = setInterval(render, 1000);

    /* عند العودة للتبويب بعد غياب: حدّث فورًا بدل انتظار الثانية التالية */
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) { render(); }
    });
  }

  window.TawjihiCountdown = { init: init };
})();
