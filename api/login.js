import { bacaBody, kirim, buatToken, samaAman } from './_lib.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return kirim(res, 405, { error: 'Metode tidak didukung.' });
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return kirim(res, 500, { error: 'Password admin belum diatur di server.' });
  const { password } = await bacaBody(req);
  if (!password || !samaAman(password, pw)) {
    await new Promise((r) => setTimeout(r, 700)); // perlambat tebak-tebakan password
    return kirim(res, 401, { error: 'Password salah.' });
  }
  return kirim(res, 200, { token: buatToken(12) });
}
