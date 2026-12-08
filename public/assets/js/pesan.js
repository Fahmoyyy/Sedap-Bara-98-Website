import { MENU, SAMBAL, STATUS, ISIAN, susunIsian, rupiah } from './menu.js';

const WA_NUMBER = '6281223378422';
const SIMPAN = 'sb98_pesanan'; // kode pesanan terakhir di HP ini
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- Keranjang ---------- */
const pilihan = Object.fromEntries(MENU.map((m) => [m.id, m.pilih ? m.pilih[0] : m.tusuk ? [...m.awal] : null]));
const opsiSekarang = (id) => (Array.isArray(pilihan[id]) ? susunIsian(pilihan[id]) : pilihan[id] ?? '');
const keranjang = new Map(); // key "id|opsi" -> {id, opsi, qty}

$('menuList').innerHTML = MENU.map((m) => `
  <article class="paket ${m.rec ? 'rec' : ''}" data-id="${m.id}">
    <div class="flex items-start justify-between gap-3">
      <div>
        ${m.rec ? '<span class="mb-2 inline-block rounded-full bg-api px-3 py-0.5 text-xs font-bold uppercase tracking-wide text-arang">Favorit</span>' : ''}
        <h3>${m.nama}</h3>
      </div>
      <span class="harga">${m.harga / 1000}K</span>
    </div>
    <ul>${m.isi.map((x) => `<li>${x}</li>`).join('')}</ul>
    ${m.pilih ? `<div class="flex flex-wrap gap-2" role="group" aria-label="Pilihan ${m.nama}">
      ${m.pilih.map((o) => `<button type="button" class="chip" data-opsi="${o}" aria-pressed="${o === pilihan[m.id]}">${o}</button>`).join('')}
    </div>` : ''}
    ${m.tusuk ? `<div class="grid grid-cols-2 gap-2" role="group" aria-label="Isi ${m.nama}">
      ${m.awal.map((v, i) => `<label class="tusuk"><span>Tusuk ${i + 1}</span>
        <select data-tusuk="${i}" aria-label="${m.nama} tusuk ${i + 1}">${ISIAN.map((o) => `<option ${o === v ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`).join('')}
    </div>
    <p class="combo text-sm font-semibold opacity-90" aria-live="polite">Isi: ${susunIsian(m.awal)}</p>` : ''}
    <button type="button" class="tambah" data-tambah>+ Tambah</button>
  </article>`).join('');

$('sambalPick').innerHTML = SAMBAL.map((s, i) => `
  <label class="sbm"><input type="radio" name="sambal" value="${s}" ${i === 0 ? 'checked' : ''}> ${s}</label>`).join('');

$('menuList').addEventListener('click', (e) => {
  const card = e.target.closest('.paket');
  if (!card) return;
  const id = card.dataset.id;
  const chip = e.target.closest('[data-opsi]');
  if (chip) {
    pilihan[id] = chip.dataset.opsi;
    card.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
  } else if (e.target.closest('[data-tambah]')) {
    ubah(`${id}|${opsiSekarang(id)}`, 1);
    const b = e.target.closest('[data-tambah]');
    b.classList.add('pop'); setTimeout(() => b.classList.remove('pop'), 250);
  }
});

$('menuList').addEventListener('change', (e) => {
  const sel = e.target.closest('[data-tusuk]');
  if (!sel) return;
  const card = sel.closest('.paket');
  pilihan[card.dataset.id][Number(sel.dataset.tusuk)] = sel.value;
  card.querySelector('.combo').textContent = `Isi: ${opsiSekarang(card.dataset.id)}`;
});

$('cartLines').addEventListener('click', (e) => {
  const b = e.target.closest('[data-key]');
  if (b) ubah(b.dataset.key, Number(b.dataset.step));
});

function ubah(key, step) {
  const [id, opsi] = key.split('|');
  const l = keranjang.get(key) || { id, opsi: opsi || null, qty: 0 };
  l.qty = Math.max(0, Math.min(50, l.qty + step));
  if (l.qty) keranjang.set(key, l); else keranjang.delete(key);
  render();
}

function baris() {
  return [...keranjang.entries()].map(([key, l]) => {
    const m = MENU.find((x) => x.id === l.id);
    return { key, ...l, nama: m.nama, sub: m.harga * l.qty };
  });
}

function render() {
  const ls = baris();
  const total = ls.reduce((a, l) => a + l.sub, 0);
  const jumlah = ls.reduce((a, l) => a + l.qty, 0);
  $('cartLines').innerHTML = ls.length
    ? ls.map((l) => `
      <li class="flex items-center justify-between gap-2">
        <span class="min-w-0"><b>${l.nama}</b>${l.opsi ? `<br><span class="opacity-70">${l.opsi}</span>` : ''}</span>
        <span class="flex shrink-0 items-center gap-1">
          <button type="button" class="qbtn" data-key="${l.key}" data-step="-1" aria-label="Kurangi ${l.nama}">&minus;</button>
          <b class="w-6 text-center">${l.qty}</b>
          <button type="button" class="qbtn" data-key="${l.key}" data-step="1" aria-label="Tambah ${l.nama}">+</button>
          <b class="w-[5.5rem] text-right">${rupiah(l.sub)}</b>
        </span>
      </li>`).join('')
    : '<li class="opacity-60">Belum ada menu yang dipilih. Tekan "+ Tambah" pada menu.</li>';
  $('cartTotal').textContent = rupiah(total);
  const btn = $('btnPesan');
  btn.disabled = !ls.length;
  btn.textContent = ls.length ? `Pesan & Ambil Nomor Antrian` : 'Pilih menu dulu';
  barState.ada = jumlah > 0; syncBar();
  $('mobileBarText').textContent = `${jumlah} item, ${rupiah(total)}`;
}

/* Bar total di HP */
const barState = { ada: false, diKeranjang: false };
function syncBar() {
  const show = barState.ada && !barState.diKeranjang && !$('formView').classList.contains('hidden');
  $('mobileBar').classList.toggle('hidden', !show);
  $('mobileBar').classList.toggle('flex', show);
}
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([e]) => { barState.diKeranjang = e.isIntersecting; syncBar(); }, { threshold: 0.15 }).observe($('keranjang'));
}

/* ---------- Kirim pesanan ---------- */
const err = (msg) => { $('formErr').textContent = msg; $('formErr').classList.toggle('hidden', !msg); };

$('formPesan').addEventListener('submit', async (e) => {
  e.preventDefault();
  err('');
  const f = e.target;
  const nama = f.nama.value.trim();
  if (nama.length < 2) { err('Isi nama pemesan dulu.'); f.nama.focus(); return; }
  const btn = $('btnPesan');
  btn.disabled = true; btn.textContent = 'Mengirim pesanan...';
  try {
    const r = await fetch('/api/pesan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nama, wa: f.wa.value, catatan: f.catatan.value, website: f.website.value,
        sambal: f.querySelector('input[name="sambal"]:checked').value,
        items: baris().map(({ id, opsi, qty }) => ({ id, opsi, qty })),
      }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || 'Gagal mengirim pesanan.');
    localStorage.setItem(SIMPAN, data.pesanan.kode);
    keranjang.clear(); render(); f.reset();
    history.pushState(null, '', `/pesan?kode=${encodeURIComponent(data.pesanan.kode)}`);
    tampilTiket(data);
  } catch (ex) {
    err(ex.message);
    render();
  }
});

/* ---------- Tiket antrian ---------- */
let timer;
const fmtTanggal = (t) => new Date(`${t}T00:00:00`).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

function tampilTiket({ pesanan: p, didepan }) {
  $('formView').classList.add('hidden');
  $('aktifBanner').classList.add('hidden');
  $('aktifBanner').classList.remove('flex');
  $('tiketView').classList.remove('hidden');
  syncBar();
  $('tNo').textContent = p.no_antrian;
  $('tTanggal').textContent = `${fmtTanggal(p.tanggal)}, pukul ${p.jam} WIB`;
  $('tNama').textContent = p.nama;
  const st = $('tStatus');
  st.textContent = STATUS[p.status] || p.status;
  st.dataset.status = p.status;
  const info = {
    menunggu: didepan ? `${didepan} antrian lagi sebelum pesananmu dibakar` : 'Pesananmu berikutnya dibakar!',
    diproses: 'Pesananmu sedang dibakar, tunggu sebentar ya.',
    siap: 'Pesananmu sudah siap! Silakan ambil dan tunjukkan nomormu.',
    selesai: 'Pesanan sudah diambil. Terima kasih, sampai jumpa lagi!',
    batal: 'Pesanan ini dibatalkan. Hubungi WA kami kalau ada pertanyaan.',
  };
  $('tDidepan').textContent = info[p.status] || '';
  $('tItems').innerHTML = p.items.map((i) => `
    <li class="flex justify-between gap-3"><span>${i.qty}x ${esc(i.nama)}${i.opsi ? ` (${esc(i.opsi)})` : ''}</span><b class="whitespace-nowrap">${rupiah(i.subtotal)}</b></li>`).join('');
  $('tSambal').innerHTML = `<b>Sambal:</b> ${esc(p.sambal)}`;
  $('tCatatan').innerHTML = p.catatan ? `<b>Catatan:</b> ${esc(p.catatan)}` : '';
  $('tTotal').textContent = rupiah(p.total);
  const msg = [`Halo Sedap Bara 98, saya sudah pesan online.`, `No. antrian: ${p.no_antrian} (${fmtTanggal(p.tanggal)})`, `Atas nama: ${p.nama}`,
    ...p.items.map((i) => `- ${i.qty}x ${i.nama}${i.opsi ? ` (${i.opsi})` : ''}`), `Sambal: ${p.sambal}`, `Total: ${rupiah(p.total)}`].join('\n');
  $('tWa').href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;

  clearTimeout(timer);
  if (!['selesai', 'batal'].includes(p.status)) timer = setTimeout(() => muatTiket(p.kode, true), 15000);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function ambil(kode) {
  const r = await fetch(`/api/pesan?kode=${encodeURIComponent(kode)}`, { cache: 'no-store' });
  if (!r.ok) throw Object.assign(new Error('gagal'), { status: r.status });
  return r.json();
}

async function muatTiket(kode, diam) {
  try {
    const data = await ambil(kode);
    const lama = $('tStatus').dataset.status;
    tampilTiket(data);
    if (diam && lama && lama !== data.pesanan.status && data.pesanan.status === 'siap') {
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    }
  } catch (ex) {
    if (ex.status === 404) { localStorage.removeItem(SIMPAN); location.replace('/pesan'); return; }
    timer = setTimeout(() => muatTiket(kode, true), 20000); // coba lagi nanti
  }
}

/* ---------- Saat halaman dibuka ---------- */
const kodeUrl = new URLSearchParams(location.search).get('kode');
render();
if (kodeUrl) {
  muatTiket(kodeUrl);
} else {
  const kode = localStorage.getItem(SIMPAN);
  if (kode) {
    ambil(kode).then(({ pesanan: p }) => {
      const hariIni = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' });
      if (p.tanggal !== hariIni || ['selesai', 'batal'].includes(p.status)) return;
      const b = $('aktifBanner');
      $('aktifText').textContent = `Pesanan aktifmu: No. ${p.no_antrian} (${STATUS[p.status]})`;
      b.href = `/pesan?kode=${encodeURIComponent(p.kode)}`;
      b.classList.remove('hidden'); b.classList.add('flex');
    }).catch(() => {});
  }
}
window.addEventListener('popstate', () => location.reload());
