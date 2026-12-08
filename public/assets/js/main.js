/* ---------- Data ---------- */
const SAMBAL = [
  {
    nama: 'Bara Asap BBQ',
    tag: 'Gurih Smokey',
    desc: 'Saus barbekyu dengan aroma bakaran khas, cocok untuk tingkat pedas sedang.',
    img: 'assets/img/sambal-bbq.jpg',
    alt: 'Sate bakar berlumur saus mengilap',
  },
  {
    nama: 'Sambal Garlic Pedas Bikin Nagih',
    tag: 'Spicy Garlic',
    desc: 'Sambal pedas dengan rasa bawang putih yang gurih dan pekat.',
    img: 'assets/img/sambal-garlic.jpg',
    alt: 'Sambal bawang dalam mangkuk kayu',
  },
  {
    nama: 'Sambal Korek Daun Jeruk',
    tag: 'Pedas Segar',
    desc: 'Sambal ulek cabai rawit asli dengan aroma daun jeruk segar yang menggugah selera.',
    img: 'assets/img/sambal-korek.jpg',
    alt: 'Cabai diulek di atas cobek',
  },
];

const CREDITS = window.PHOTO_CREDITS || [];

/* ---------- Navigasi ---------- */
const nav = document.getElementById('nav');
const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 40);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

const menuBtn = document.getElementById('menuBtn');
const mobileNav = document.getElementById('mobileNav');
const setMenu = (open) => {
  mobileNav.classList.toggle('hidden', !open);
  menuBtn.setAttribute('aria-expanded', String(open));
};
menuBtn.addEventListener('click', () => setMenu(mobileNav.classList.contains('hidden')));
mobileNav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });

/* ---------- Animasi muncul saat di-scroll ---------- */
const reveals = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -5% 0px' });
  reveals.forEach((el) => io.observe(el));
} else {
  reveals.forEach((el) => el.classList.add('in'));
}

/* ---------- Tab sambal ---------- */
const tabs = document.querySelectorAll('.sambal-tab');
const sambalImg = document.getElementById('sambalImg');
const showSambal = (i) => {
  const s = SAMBAL[i];
  tabs.forEach((t, k) => t.setAttribute('aria-selected', String(k === i)));
  document.getElementById('sambalTag').textContent = s.tag;
  document.getElementById('sambalDesc').textContent = s.desc;
  sambalImg.style.opacity = 0;
  setTimeout(() => {
    sambalImg.src = s.img;
    sambalImg.alt = s.alt;
    sambalImg.style.opacity = 1;
  }, 180);
};
tabs.forEach((t) => t.addEventListener('click', () => showSambal(Number(t.dataset.sambal))));
showSambal(0);
SAMBAL.forEach((s) => { new Image().src = s.img; });

/* ---------- Salin kode warna ---------- */
const toast = document.getElementById('toast');
let toastTimer;
document.querySelectorAll('.swatch').forEach((b) => b.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(b.dataset.hex);
    toast.textContent = `${b.dataset.hex} disalin`;
  } catch {
    toast.textContent = b.dataset.hex;
  }
  toast.style.opacity = 1;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.style.opacity = 0; }, 1500);
}));

/* ---------- Kredit foto ---------- */
document.getElementById('credits').innerHTML = CREDITS.map((c) =>
  `<li><a class="underline underline-offset-2 hover:text-api" href="${c.url}" target="_blank" rel="noopener">${c.judul}</a>: ${c.oleh}, ${c.lisensi}</li>`).join('');

/* ---------- Percikan bara di hero ---------- */
(function embers() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.getElementById('embers');
  if (reduce || !cv) return;
  const ctx = cv.getContext('2d');
  let w, h, dpr, parts = [], running = true;
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = cv.clientWidth; h = cv.clientHeight;
    cv.width = w * dpr; cv.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(70, w / 16));
    parts = Array.from({ length: n }, () => make(true));
  };
  const make = (any) => ({
    x: Math.random() * w,
    y: any ? Math.random() * h : h + 10,
    r: 0.8 + Math.random() * 2.2,
    v: 0.4 + Math.random() * 1.3,
    s: Math.random() * 6.28,
    l: 0.4 + Math.random() * 0.6,
  });
  const tick = () => {
    if (running) {
      ctx.clearRect(0, 0, w, h);
      parts.forEach((p, i) => {
        p.y -= p.v; p.s += 0.03; p.x += Math.sin(p.s) * 0.5; p.l -= 0.0016;
        if (p.y < -10 || p.l <= 0) { parts[i] = make(false); return; }
        ctx.beginPath();
        ctx.fillStyle = `rgba(255,${120 + Math.round(p.l * 110)},0,${Math.min(1, p.l)})`;
        ctx.shadowBlur = 10; ctx.shadowColor = '#E62E00';
        ctx.arc(p.x, p.y, p.r, 0, 6.28);
        ctx.fill();
      });
    }
    requestAnimationFrame(tick);
  };
  new IntersectionObserver(([e]) => { running = e.isIntersecting; }).observe(cv);
  window.addEventListener('resize', resize);
  resize();
  tick();
})();
