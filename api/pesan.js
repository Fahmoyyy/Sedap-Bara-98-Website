import { MENU, SAMBAL, opsiValid } from '../public/assets/js/menu.js';
import { sql, pastikanTabel, bacaBody, kirim, kodeAcak, KOLOM } from './_lib.js';

const bersih = (s, maks) => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, maks);

export default async function handler(req, res) {
  try {
    await pastikanTabel();

    // Pembeli melihat status pesanannya sendiri lewat kode
    if (req.method === 'GET') {
      const kode = bersih(req.query.kode, 40);
      if (!kode) return kirim(res, 400, { error: 'Kode pesanan kosong.' });
      const [p] = await sql.query(`SELECT ${KOLOM} FROM pesanan WHERE kode = $1`, [kode]);
      if (!p) return kirim(res, 404, { error: 'Pesanan tidak ditemukan.' });
      const [d] = await sql.query(
        `SELECT count(*)::int AS n FROM pesanan
         WHERE tanggal = $1::date AND no_antrian < $2 AND status IN ('menunggu', 'diproses')`,
        [p.tanggal, p.no_antrian]);
      delete p.id;
      return kirim(res, 200, { pesanan: p, didepan: d.n });
    }

    if (req.method !== 'POST') return kirim(res, 405, { error: 'Metode tidak didukung.' });

    const body = await bacaBody(req);
    if (body.website) return kirim(res, 400, { error: 'Ditolak.' }); // jebakan bot

    const nama = bersih(body.nama, 40);
    const wa = bersih(body.wa, 20).replace(/[^\d+ -]/g, '');
    const catatan = bersih(body.catatan, 200);
    const sambal = SAMBAL.includes(body.sambal) ? body.sambal : null;
    if (nama.length < 2) return kirim(res, 400, { error: 'Isi nama pemesan dulu.' });
    if (!sambal) return kirim(res, 400, { error: 'Pilih sambal dulu.' });

    const masuk = Array.isArray(body.items) ? body.items.slice(0, 30) : [];
    const items = [];
    for (const it of masuk) {
      const m = MENU.find((x) => x.id === it?.id);
      const qty = Math.floor(Number(it?.qty));
      if (!m || !(qty >= 1 && qty <= 50)) return kirim(res, 400, { error: 'Isi pesanan tidak valid.' });
      const opsi = (m.pilih || m.tusuk) ? opsiValid(m, it.opsi) : null;
      if ((m.pilih || m.tusuk) && !opsi) return kirim(res, 400, { error: `Pilihan isi ${m.nama} tidak valid.` });
      const ada = items.find((x) => x.id === m.id && x.opsi === opsi);
      if (ada) { ada.qty += qty; ada.subtotal = ada.harga * ada.qty; continue; }
      items.push({ id: m.id, nama: m.nama, opsi, qty, harga: m.harga, subtotal: m.harga * qty });
    }
    if (!items.length) return kirim(res, 400, { error: 'Keranjang masih kosong.' });
    if (items.reduce((a, b) => a + b.qty, 0) > 100) return kirim(res, 400, { error: 'Pesanan terlalu banyak, hubungi WA kami.' });
    const total = items.reduce((a, b) => a + b.subtotal, 0);

    // Nomor antrian naik satu per pesanan, mulai lagi dari 1 setiap hari (WIB)
    const rows = await sql.query(
      `WITH n AS (
         INSERT INTO antrian_hari (tanggal, terakhir)
         VALUES ((now() AT TIME ZONE 'Asia/Jakarta')::date, 1)
         ON CONFLICT (tanggal) DO UPDATE SET terakhir = antrian_hari.terakhir + 1
         RETURNING tanggal, terakhir
       ), baru AS (
         INSERT INTO pesanan (kode, tanggal, no_antrian, nama, wa, catatan, sambal, items, total)
         SELECT $1, n.tanggal, n.terakhir, $2, $3, $4, $5, $6::jsonb, $7 FROM n
         RETURNING *
       )
       SELECT ${KOLOM} FROM baru`,
      [kodeAcak(), nama, wa || null, catatan || null, sambal, JSON.stringify(items), total]);
    const p = rows[0];
    delete p.id;
    const [d] = await sql.query(
      `SELECT count(*)::int AS n FROM pesanan
       WHERE tanggal = $1::date AND no_antrian < $2 AND status IN ('menunggu', 'diproses')`,
      [p.tanggal, p.no_antrian]);
    return kirim(res, 201, { pesanan: p, didepan: d.n });
  } catch (e) {
    console.error(e);
    return kirim(res, 500, { error: 'Server sedang bermasalah, coba lagi sebentar.' });
  }
}
