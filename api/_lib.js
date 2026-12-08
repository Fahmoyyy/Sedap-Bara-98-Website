import { neon } from '@neondatabase/serverless';
import crypto from 'node:crypto';

export const sql = neon(process.env.DATABASE_URL || process.env.POSTGRES_URL);

let siap;
// Buat tabel otomatis saat pertama kali dipakai.
export function pastikanTabel() {
  if (!siap) {
    siap = (async () => {
      await sql`CREATE TABLE IF NOT EXISTS antrian_hari (
        tanggal date PRIMARY KEY,
        terakhir integer NOT NULL
      )`;
      await sql`CREATE TABLE IF NOT EXISTS pesanan (
        id serial PRIMARY KEY,
        kode text NOT NULL UNIQUE,
        tanggal date NOT NULL,
        no_antrian integer NOT NULL,
        nama text NOT NULL,
        wa text,
        catatan text,
        sambal text NOT NULL,
        items jsonb NOT NULL,
        total integer NOT NULL,
        status text NOT NULL DEFAULT 'menunggu',
        dibuat timestamptz NOT NULL DEFAULT now(),
        diubah timestamptz NOT NULL DEFAULT now(),
        UNIQUE (tanggal, no_antrian)
      )`;
    })().catch((e) => { siap = null; throw e; });
  }
  return siap;
}

export async function bacaBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return {}; } }
  return {};
}

export function kirim(res, status, data) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).json(data);
}

const rahasia = () => process.env.TOKEN_SECRET || process.env.ADMIN_PASSWORD || '';
const tanda = (s) => crypto.createHmac('sha256', rahasia()).update(s).digest('base64url');

export function buatToken(jam = 12) {
  const exp = String(Date.now() + jam * 3600 * 1000);
  return `${exp}.${tanda(exp)}`;
}

export function cekToken(req) {
  const h = req.headers.authorization || '';
  const t = h.startsWith('Bearer ') ? h.slice(7) : '';
  const [exp, sig] = t.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const a = Buffer.from(sig);
  const b = Buffer.from(tanda(exp));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function samaAman(a, b) {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}

export const kodeAcak = () => crypto.randomBytes(9).toString('base64url');

// Kolom yang dikirim ke halaman
export const KOLOM = 'id, kode, tanggal::text AS tanggal, no_antrian, nama, wa, catatan, sambal, items, total, status, '
  + "to_char(dibuat AT TIME ZONE 'Asia/Jakarta', 'HH24:MI') AS jam";
