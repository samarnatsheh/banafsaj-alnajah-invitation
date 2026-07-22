/* ═══════════════════════════════════════════════════════════
   بيانات المناسبة — المصدر الوحيد لكل بيانات الدعوة.
   عدّلي هنا فقط؛ الصفحة تقرأ كل شيء من هذا الكائن.
   ═══════════════════════════════════════════════════════════ */
window.TAWJIHI_LAVENDER_EVENT = {
  templateName: 'بنفسج النجاح',
  templateSlug: 'tawjihi-lavender',

  name: 'كايلا',
  eventType: 'تخرج توجيهي',

  /* موعد المناسبة (تاريخ تجريبي مؤقت) */
  date: { year: 2026, month: 8, day: 20 },   /* 20 آب 2026 */
  time: { hour: 18, minute: 0 },             /* 6:00 مساءً */
  timeZone: 'Asia/Hebron',
  utcOffsetFallback: '+03:00',               /* يُستخدم فقط إن تعذّرت Intl */

  venue: 'قاعة لافندر',
  city: 'الخليل',
  mapUrl: 'https://maps.google.com/?q=Hebron',   /* رابط تجريبي مؤقت */
  mapAriaLabel: 'فتح موقع قاعة لافندر — الخليل على خرائط جوجل (يفتح في نافذة جديدة)',

  countdownDoneText: 'بدأت فرحتنا',

  /* لا توجد موسيقى مرفقة حاليًا.
     عند توفّر ملف صوت ضعيه في assets/audio/ واكتبي مساره هنا،
     مثال: 'assets/audio/opening.mp3' — سيُشغَّل عند فتح الدعوة. */
  audioSrc: null
};
