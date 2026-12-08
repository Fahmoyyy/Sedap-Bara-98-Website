import { STATUS } from '../public/assets/js/menu.js';
import { sql, pastikanTabel, bacaBody, kirim, cekToken, KOLOM } from './_lib.js';

export default async function handler(req, res) {
  if (!cekToken(req)) return kirim(res, 401, { error: 'Sesi habis, silakan login lagi.' });
  try {
    await pastikanTabel();

    if (req.method === 'GET') {
      const t = String(req.query.tanggal || '');
      const tanggal = /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : null;
      const pesanan = await sql.query(
        `SELECT ${KOLOM} FROM pesanan
         WHERE tanggal = COALESCE($1::date, (now() AT TIME ZONE 'Asia/Jakarta')::date)
         ORDER BY no_antrian`,
        [tanggal]);
      const [h] = await sql.query(`SELECT (now() AT TIME ZONE 'Asia/Jakarta')::date::text AS hari_ini`);
      return kirim(res, 200, { pesanan, hari_ini: h.hari_ini });
    }

    if (req.method === 'PATCH') {
      const { id, status } = await bacaBody(req);
      if (!Number.isInteger(id) || !STATUS[status]) return kirim(res, 400, { error: 'Data tidak valid.' });
      const rows = await sql.query(
        `UPDATE pesanan SET status = $2, diubah = now() WHERE id = $1 RETURNING ${KOLOM}`, [id, status]);
      if (!rows.length) return kirim(res, 404, { error: 'Pesanan tidak ditemukan.' });
      return kirim(res, 200, { pesanan: rows[0] });
    }

    return kirim(res, 405, { error: 'Metode tidak didukung.' });
  } catch (e) {
    console.error(e);
    return kirim(res, 500, { error: 'Server sedang bermasalah.' });
  }
}
