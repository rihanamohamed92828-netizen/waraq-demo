/* ورق — الأسانسير */
(function () {
  'use strict';
  const floors = [...document.querySelectorAll('.floor')];
  const root = document.documentElement;
  const lift = document.getElementById('lift');
  const tally = document.getElementById('tally');
  const upBtn = document.getElementById('up');
  const soundBtn = document.getElementById('sound');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- كل دور: لونه ---------- */
  floors.forEach((f) => {
    f.style.setProperty('--bg', f.dataset.bg);
    f.style.setProperty('--fg', f.dataset.ink);
  });

  /* ---------- شريط الأدوار ---------- */
  floors.forEach((f, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.n = i === 0 ? 'أ' : i === floors.length - 1 ? 'س' : ['١','٢','٣','٤','٥','٦'][i - 1];
    b.style.setProperty('--c', f.dataset.bg);
    b.setAttribute('aria-label', f.dataset.label);
    b.innerHTML = '<span class="lift-label">' + f.dataset.label + '</span>';
    b.addEventListener('click', () => go(i));
    lift.appendChild(b);
  });
  const liftBtns = [...lift.querySelectorAll('button')];

  let active = -1;
  function go(i) {
    i = Math.max(0, Math.min(floors.length - 1, i));
    floors[i].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }
  function setActive(i) {
    if (i === active) return;
    active = i;
    const f = floors[i];
    root.style.setProperty('--fg', f.dataset.ink);
    root.style.setProperty('--bg', f.dataset.bg);
    document.body.style.background = f.dataset.bg;
    liftBtns.forEach((b, k) => b.setAttribute('aria-current', k === i ? 'true' : 'false'));
    tally.textContent = f.dataset.label;
    ding(i);
  }

  /* ---------- ظهور الدور ---------- */
  const seen = new WeakSet();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting && e.intersectionRatio > 0.28) {
        if (!seen.has(e.target)) { seen.add(e.target); e.target.classList.add('in'); }
        setActive(floors.indexOf(e.target));
      }
    });
  }, { threshold: [0.28, 0.55, 0.8] });
  floors.forEach((f) => io.observe(f));

  /* ---------- زرار اطلع ---------- */
  upBtn.addEventListener('click', () => go(active + 1));
  addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); go(active + 1); }
    if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); go(active - 1); }
  });

  /* ---------- صوت ---------- */
  let ctx = null, soundOn = false;
  function ensureCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function ding(i) {
    if (!soundOn || reduce) return;
    const ac = ensureCtx();
    const t = ac.currentTime;
    const base = 520 + i * 34;
    [base, base * 1.5].forEach((f, k) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(k ? 0.035 : 0.06, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.95);
    });
  }
  soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    soundBtn.setAttribute('aria-pressed', String(soundOn));
    if (soundOn) { ensureCtx(); ding(Math.max(active, 0)); }
  });

  /* ---------- غبار الورق ---------- */
  const canvas = document.querySelector('.dust');
  if (canvas && !reduce) {
    const cx = canvas.getContext('2d');
    let w = 0, h = 0, dots = [], raf = null;
    const DPR = Math.min(devicePixelRatio || 1, 2);
    function size() {
      const r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      canvas.width = w * DPR; canvas.height = h * DPR;
      cx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    function build() {
      const n = Math.round(Math.min(150, (w * h) / 9000));
      dots = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        s: 0.6 + Math.random() * 1.9,
        vy: 0.12 + Math.random() * 0.5,
        vx: (Math.random() - 0.5) * 0.22,
        a: 0.15 + Math.random() * 0.5,
        l: 2 + Math.random() * 7
      }));
    }
    function frame() {
      cx.clearRect(0, 0, w, h);
      cx.lineCap = 'round';
      for (const d of dots) {
        d.y -= d.vy; d.x += d.vx;
        if (d.y < -12) { d.y = h + 10; d.x = Math.random() * w; }
        if (d.x < -12) d.x = w + 10; if (d.x > w + 12) d.x = -10;
        cx.strokeStyle = 'rgba(24,32,24,' + d.a + ')';
        cx.lineWidth = d.s;
        cx.beginPath(); cx.moveTo(d.x, d.y); cx.lineTo(d.x + d.vx * 6, d.y - d.l); cx.stroke();
      }
      raf = requestAnimationFrame(frame);
    }
    size(); build(); frame();
    addEventListener('resize', () => { size(); build(); }, { passive: true });
    new IntersectionObserver((e) => {
      if (e[0].isIntersecting) { if (!raf) frame(); }
      else if (raf) { cancelAnimationFrame(raf); raf = null; }
    }).observe(canvas);
  }

  /* ---------- ١ الجرس ---------- */
  const bellWrap = document.querySelector('.bell-wrap');
  const slot = document.querySelector('.slot');
  const bell = document.getElementById('bell');
  function ringBell() {
    if (!bellWrap) return;
    bellWrap.classList.add('ringing');
    setTimeout(() => slot.classList.add('out'), 260);
    setTimeout(() => bellWrap.classList.remove('ringing'), 950);
  }
  bell && bell.addEventListener('click', ringBell);

  /* ---------- ٢ الرف ---------- */
  const shelf = document.getElementById('shelf');
  const inner = document.getElementById('shelfInner');
  const BOOKS = [
    ['حاجة زي البيت', '#d9a63c'], ['الشارع الضيق', '#c0563a'], ['مذكرات موظف', '#7f9b74'],
    ['قهوة بلا سكر', '#cbb289'], ['آخر عربية', '#8a5a3b'], ['دليل الضياع', '#5b8394'],
    ['الحيطة اللي فاضلة', '#b9563f'], ['صيف ٢٠١١', '#e0cba4'], ['كلام على ورق', '#d8b45e'],
    ['اللي ما اتقالش', '#6f8f6a'], ['نص ساعة زيادة', '#a5674a'], ['حكاية من الشباك', '#9fb08a'],
    ['ورق مقصوص', '#c9a25c'], ['آخر الدور', '#7c6a58']
  ];
  if (inner) {
    inner.innerHTML = BOOKS.map(([t, c], i) =>
      '<div class="spine" style="background:' + c + ';height:' + (58 + ((i * 37) % 40)) + '%">' + t + '</div>'
    ).join('');
  }
  let drag = null;
  function clampX(x) {
    const over = Math.max(0, inner.scrollWidth - shelf.clientWidth + 28);
    return Math.max(0, Math.min(over, x));
  }
  shelf && shelf.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, base: parseFloat(shelf.dataset.x || '0') };
    shelf.setPointerCapture(e.pointerId);
    shelf.style.cursor = 'grabbing';
  });
  shelf && shelf.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = (e.clientX - drag.x);
    const v = clampX(drag.base - dx);
    shelf.dataset.x = v;
    inner.style.transform = 'translateX(' + v + 'px)';
  });
  shelf && shelf.addEventListener('pointerup', () => { drag = null; shelf.style.cursor = ''; });
  shelf && shelf.addEventListener('pointercancel', () => { drag = null; });
  function nudgeShelf() {
    if (!shelf || reduce) return;
    const over = Math.max(0, inner.scrollWidth - shelf.clientWidth + 28);
    const to = Math.min(over, 110);
    let t0 = null;
    function step(ts) {
      if (!t0) t0 = ts;
      const k = Math.min(1, (ts - t0) / 900);
      const e = 1 - Math.pow(1 - k, 3);
      inner.style.transform = 'translateX(' + (to * e) + 'px)';
      shelf.dataset.x = to * e;
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------- ٣ الكتاب ---------- */
  const book = document.getElementById('book');
  function flipBook() { book && book.classList.toggle('flipped'); }
  book && book.addEventListener('click', flipBook);
  book && book.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flipBook(); }
  });

  /* ---------- ٤ الفاتورة ---------- */
  const printer = document.querySelector('.printer');
  const holdFill = document.getElementById('holdFill');
  let holdRaf = null, holdT0 = 0;
  function printReceipt() {
    if (!printer) return;
    printer.classList.add('printed');
    if (holdFill) holdFill.style.width = '100%';
  }
  function holdStart(e) {
    if (!printer || printer.classList.contains('printed')) return;
    holdT0 = performance.now();
    const step = (ts) => {
      const k = Math.min(1, (ts - holdT0) / 700);
      if (holdFill) holdFill.style.width = (k * 100) + '%';
      if (k >= 1) { printReceipt(); return; }
      holdRaf = requestAnimationFrame(step);
    };
    holdRaf = requestAnimationFrame(step);
  }
  function holdEnd() {
    if (holdRaf && !(printer && printer.classList.contains('printed'))) {
      cancelAnimationFrame(holdRaf);
      if (holdFill) holdFill.style.width = '0%';
    }
    holdRaf = null;
  }
  const printBtn = document.querySelector('.printer-slot');
  [printer, printBtn].forEach((el) => {
    if (!el) return;
    el.style.cursor = 'pointer';
    el.addEventListener('pointerdown', holdStart);
    el.addEventListener('pointerup', holdEnd);
    el.addEventListener('pointerleave', holdEnd);
  });

  /* ---------- ٥ اللينك ---------- */
  const linkCard = document.querySelector('.linkcard');
  const copyBtn = document.getElementById('copyBtn');
  const copyNote = document.getElementById('copyNote');
  const clap = document.getElementById('clap');
  function doCopy() {
    const url = 'https://waraq.eg';
    const done = () => {
      linkCard && linkCard.classList.add('copied');
      if (copyBtn) copyBtn.textContent = 'اتنسخ ✓';
      if (copyNote) copyNote.textContent = 'اتبعت لواحد. كفاية.';
      clap && clap.classList.add('go');
      if (soundOn) ding(active);
    };
    if (navigator.share) {
      navigator.share({ title: 'ورق', text: 'مكتبة في الدور التالت', url }).then(done).catch(() => {
        navigator.clipboard && navigator.clipboard.writeText(url).then(done).catch(done);
      });
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(done).catch(done);
    } else done();
  }
  copyBtn && copyBtn.addEventListener('click', doCopy);

  /* ---------- ٦ الساعة ---------- */
  const clock = document.getElementById('clock');
  const needle = document.getElementById('needle');
  const clockRead = document.getElementById('clockRead');
  const dateCard = document.getElementById('dateCard');
  const ticks = [...document.querySelectorAll('.tick')];
  const HOURS = [5, 6, 7, 8, 9, 10];
  ticks.forEach((t, i) => {
    const h = HOURS[i];
    const th = (h * 30) * Math.PI / 180;
    t.style.left = (50 + 41 * Math.sin(th)) + '%';
    t.style.top = (50 - 41 * Math.cos(th)) + '%';
    t.style.right = 'auto';
    t.style.transform = 'translate(-50%,-50%)';
    t.dataset.h = h;
    t.addEventListener('click', () => setHour(h));
  });
  function setHour(h) {
    ticks.forEach((t) => t.classList.toggle('sel', +t.dataset.h === h));
    if (needle) needle.style.transform = 'translate(-50%,-100%) rotate(' + (h * 30) + 'deg)';
    if (clockRead) clockRead.textContent = h + ' بالليل';
    if (dateCard) dateCard.classList.toggle('show', h === 9);
  }

  /* ---------- السطح ---------- */
  const sheet = document.getElementById('sheet');
  const sheetForm = document.getElementById('sheetForm');
  const sheetNote = document.getElementById('sheetNote');
  function openSheet() {
    if (!sheet) return;
    if (typeof sheet.showModal === 'function') sheet.showModal();
  }
  sheetForm && sheetForm.addEventListener('submit', () => {
    if (sheetForm.returnValue !== 'cancel' && sheetNote) {
      setTimeout(() => { if (sheetNote) sheetNote.textContent = 'اتسجلت في العرض التجريبي ✓'; }, 120);
    }
  });

  function saveCard() {
    const c = document.createElement('canvas');
    c.width = 1000; c.height = 640;
    const g = c.getContext('2d');
    g.fillStyle = '#dd6327'; g.fillRect(0, 0, 1000, 640);
    g.fillStyle = '#f7efe0';
    g.fillRect(56, 56, 888, 528);
    g.fillStyle = '#182018';
    g.font = '800 132px Alex, sans-serif';
    g.textAlign = 'right';
    g.fillText('ورق', 890, 250);
    g.font = '400 40px Plex, sans-serif';
    g.fillText('مكتبة في الدور التالت', 890, 320);
    g.fillStyle = '#7a2f2b';
    g.font = '800 52px Alex, sans-serif';
    g.fillText('السبت ٩ يناير', 890, 410);
    g.fillStyle = '#182018';
    g.font = '400 34px Plex, sans-serif';
    g.fillText('من ٥ لـ ١٠ بالليل · ٣ شارع سعد زغلول', 890, 470);
    g.fillText('الأسانسير بيوصّلك', 890, 520);
    const a = document.createElement('a');
    a.download = 'waraq-opening.png';
    a.href = c.toDataURL('image/png');
    a.click();
  }

  /* ---------- الأفعال ---------- */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'up') go(active + 1);
    if (act === 'ground') go(0);
    if (act === 'bell') { ringBell(); b.textContent = 'تاني؟'; }
    if (act === 'shelf') nudgeShelf();
    if (act === 'book') flipBook();
    if (act === 'receipt') printReceipt();
    if (act === 'copy') doCopy();
    if (act === 'clock') setHour(9);
    if (act === 'book-seat') openSheet();
    if (act === 'save-card') saveCard();
  });

  /* ---------- أول دور ---------- */
  floors[0].classList.add('in');
  setActive(0);
})();
