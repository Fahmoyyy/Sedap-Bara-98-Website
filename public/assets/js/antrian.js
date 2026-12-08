import { STATUS, rupiah } from './menu.js';

const KUNCI = 'sb98_admin';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let token = localStorage.getItem(KUNCI);
let data = [];
let filter = 'aktif';
let hariIni = '';
let idTerakhir = null;
let suara = false;
let timer;

/* ---------- Login ---------- */
$('formLogin').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('loginErr');
  err.classList.add('hidden');
  const btn = e.target.querySelector('button');
  btn.disabled = true; btn.textContent = 'Memeriksa...';
  try {
    const r = await fetch('/api/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: $('pw').value }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Gagal masuk.');
    token = d.token;
    localStorage.setItem(KUNCI, token);
    $('pw').value = '';
    masuk();
  } catch (ex) {
    err.textContent = ex.message; err.classList.remove('hidden');
  } finally {
    btn.disabled = false; btn.textContent = 'Masuk';
  }
});

function keluar(pesan) {
  token = null; localStorage.removeItem(KUNCI);
  clearTimeout(timer);
  $('dashView').classList.add('hidden');
  $('loginView').classList.remove('hidden');
  if (pesan) { $('loginErr').textContent = pesan; $('loginErr').classList.remove('hidden'); }
}
$('btnKeluar').addEventListener('click', () => keluar());

function masuk() {
  $('loginView').classList.add('hidden');
  $('dashView').classList.remove('hidden');
  muat();
}

async function api(url, opt = {}) {
  const r = await fetch(url, { ...opt, cache: 'no-store', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(opt.headers || {}) } });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401) { keluar(d.error); throw new Error(d.error); }
  if (!r.ok) throw new Error(d.error || 'Gagal memuat.');
  return d;
}

/* ---------- Muat data ---------- */
async function muat() {
  clearTimeout(timer);
  try {
    const tgl = $('tanggal').value;
    const d = await api(`/api/admin${tgl ? `?tanggal=${tgl}` : ''}`);
    hariIni = d.hari_ini;
    if (!tgl) $('tanggal').value = hariIni;
    const maxId = d.pesanan.reduce((a, p) => Math.max(a, p.id), 0);
    if (idTerakhir !== null && maxId > idTerakhir) { bunyi(); toast('Ada pesanan baru!'); }
    idTerakhir = Math.max(idTerakhir ?? 0, maxId);
    data = d.pesanan;
    render();
    $('info').textContent = `Diperbarui ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}, otomatis tiap 10 detik`;
  } catch (ex) {
    if (token) $('info').textContent = `Gagal memuat: ${ex.message}`;
  }
  if (token) timer = setTimeout(muat, 10000);
}

$('btnMuat').addEventListener('click', muat);
$('tanggal').addEventListener('change', () => { idTerakhir = null; muat(); });
document.querySelectorAll('.filter').forEach((b) => b.addEventListener('click', () => {
  filter = b.dataset.f;
  document.querySelectorAll('.filter').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
  render();
}));

/* ---------- Tampilan ---------- */
const LANJUT = {
  menunggu: [['diproses', 'Mulai bakar'], ['batal', 'Batalkan']],
  diproses: [['siap', 'Siap diambil'], ['menunggu', 'Kembalikan']],
  siap: [['selesai', 'Sudah diambil'], ['diproses', 'Kembalikan']],
  selesai: [['siap', 'Kembalikan']],
  batal: [['menunggu', 'Aktifkan lagi']],
};

function render() {
  const hitung = (s) => data.filter((p) => p.status === s).length;
  const omzet = data.filter((p) => p.status !== 'batal').reduce((a, p) => a + p.total, 0);
  const tusuk = data.filter((p) => p.status !== 'batal').reduce((a, p) => a + p.items.reduce((x, i) => x + i.qty, 0), 0);
  const kotak = [
    ['Total pesanan', data.length], ['Menunggu', hitung('menunggu')], ['Sedang dibakar', hitung('diproses')],
    ['Siap diambil', hitung('siap')], ['Selesai', hitung('selesai')], ['Omzet (tanpa batal)', rupiah(omzet)],
  ];
  $('ringkas').innerHTML = kotak.map(([k, v]) => `<div class="rounded-2xl bg-arang2 p-4"><p class="text-xs font-semibold uppercase tracking-wider text-krem/60">${k}</p><p class="mt-1 font-display text-3xl">${v}</p></div>`).join('')
    + `<p class="col-span-full text-sm text-krem/60">${tusuk} item terjual (tanpa pesanan batal)</p>`;

  const saring = {
    aktif: (p) => ['menunggu', 'diproses', 'siap'].includes(p.status),
    siap: (p) => p.status === 'siap',
    selesai: (p) => p.status === 'selesai' || p.status === 'batal',
    semua: () => true,
  }[filter];
  const list = data.filter(saring);
  $('daftar').innerHTML = list.length ? list.map(kartu).join('')
    : `<p class="col-span-full rounded-2xl border border-dashed border-krem/25 p-8 text-center text-krem/60">${data.length ? 'Tidak ada pesanan di saringan ini.' : 'Belum ada pesanan di tanggal ini.'}</p>`;
}

function kartu(p) {
  const wa = p.wa ? p.wa.replace(/\D/g, '').replace(/^0/, '62') : '';
  return `
  <article class="order" data-status="${p.status}">
    <div class="flex items-start justify-between gap-3">
      <div class="flex items-center gap-3">
        <span class="order-no">${p.no_antrian}</span>
        <div>
          <p class="text-lg font-bold leading-tight">${esc(p.nama)}</p>
          <p class="text-sm opacity-70">Pukul ${p.jam}${wa ? ` &middot; <a class="underline" href="https://wa.me/${wa}" target="_blank" rel="noopener">${esc(p.wa)}</a>` : ''}</p>
        </div>
      </div>
      <span class="status-pill" data-status="${p.status}">${STATUS[p.status]}</span>
    </div>
    <ul class="mt-4 space-y-1 border-t border-dashed border-arang/25 pt-3 text-[.95rem]">
      ${p.items.map((i) => `<li class="flex justify-between gap-2"><span><b>${i.qty}x</b> ${esc(i.nama)}${i.opsi ? ` <span class="opacity-75">(${esc(i.opsi)})</span>` : ''}</span><span class="whitespace-nowrap opacity-80">${rupiah(i.subtotal)}</span></li>`).join('')}
    </ul>
    <p class="mt-2 text-sm"><b>Sambal:</b> ${esc(p.sambal)}</p>
    ${p.catatan ? `<p class="mt-1 rounded-lg bg-api/90 px-2 py-1 text-sm font-semibold text-arang">Catatan: ${esc(p.catatan)}</p>` : ''}
    <div class="mt-3 flex items-end justify-between border-t border-dashed border-arang/25 pt-3">
      <span class="text-sm font-bold">Total</span><span class="font-display text-2xl">${rupiah(p.total)}</span>
    </div>
    <div class="mt-4 flex flex-wrap gap-2">
      ${(LANJUT[p.status] || []).map(([s, label], k) => `<button type="button" class="aksi ${k === 0 ? 'utama' : ''}" data-id="${p.id}" data-s="${s}">${label}</button>`).join('')}
    </div>
  </article>`;
}

$('daftar').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-s]');
  if (!b) return;
  if (b.dataset.s === 'batal' && !window.confirm('Batalkan pesanan ini?')) return;
  b.disabled = true;
  try {
    const { pesanan } = await api('/api/admin', { method: 'PATCH', body: JSON.stringify({ id: Number(b.dataset.id), status: b.dataset.s }) });
    data = data.map((p) => (p.id === pesanan.id ? pesanan : p));
    render();
    toast(`No. ${pesanan.no_antrian}: ${STATUS[pesanan.status]}`);
  } catch (ex) {
    toast(ex.message); b.disabled = false;
  }
});

/* ---------- Bunyi & toast ---------- */
let ctx;
$('btnSuara').addEventListener('click', () => {
  suara = !suara;
  $('btnSuara').textContent = `Bunyi: ${suara ? 'nyala' : 'mati'}`;
  $('btnSuara').setAttribute('aria-pressed', String(suara));
  if (suara) { ctx = ctx || new AudioContext(); bunyi(); }
});
function bunyi() {
  if (!suara || !ctx) return;
  [0, 0.18].forEach((t) => {
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
    g.gain.setValueAtTime(0.25, ctx.currentTime + t);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.15);
    o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.16);
  });
}
let tt;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.style.opacity = 1;
  clearTimeout(tt); tt = setTimeout(() => { t.style.opacity = 0; }, 1800);
}

if (token) masuk();
