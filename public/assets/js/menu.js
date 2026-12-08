// Data menu Sedap Bara 98 (Revisi 7). Dipakai bersama oleh halaman web dan server (api/).
// Ubah harga atau isi menu cukup di file ini.

export const SAMBAL = ['Saus Barbeque', 'Sambal Chili Oil Daun Jeruk', 'Sambal Bara'];

// Isian yang bisa dipilih untuk setiap tusuk
export const ISIAN = ['Bakso', 'Sosis', 'Jamur Kuping', 'Jamur Kancing', 'Dumpling'];

// pilih: pilih satu dari daftar | tusuk: jumlah tusuk yang isiannya bebas dipilih (boleh sama)
export const MENU = [
  {
    id: 'satuan', nama: 'Satuan', harga: 5000,
    isi: ['1 tusuk, pilih isian'],
    pilih: ISIAN,
  },
  {
    id: 'p1', nama: 'Paket 1', harga: 10000,
    isi: ['2 tusuk, isian bebas pilih (boleh sama)'],
    tusuk: 2, awal: ['Bakso', 'Sosis'],
  },
  {
    id: 'p2', nama: 'Paket 2', harga: 15000,
    isi: ['3 tusuk, isian bebas pilih (boleh sama)'],
    tusuk: 3, awal: ['Bakso', 'Sosis', 'Jamur Kuping'],
  },
  {
    id: 'p3', nama: 'Paket 3', harga: 20000, rec: true,
    isi: ['4 tusuk, isian bebas pilih (boleh sama)', 'Gratis 1 Es Teh'],
    tusuk: 4, awal: ['Bakso', 'Sosis', 'Jamur Kuping', 'Jamur Kancing'],
  },
];

// Susun isian paket jadi teks baku, diurutkan sesuai ISIAN, mis. "Bakso + Bakso + Sosis"
export const susunIsian = (arr) =>
  [...arr].sort((a, b) => ISIAN.indexOf(a) - ISIAN.indexOf(b)).join(' + ');

// Kembalikan opsi baku bila valid, atau null bila tidak
export function opsiValid(m, opsi) {
  if (m.pilih) return m.pilih.includes(opsi) ? opsi : null;
  if (m.tusuk) {
    const bagian = String(opsi ?? '').split(' + ');
    if (bagian.length !== m.tusuk || !bagian.every((x) => ISIAN.includes(x))) return null;
    return susunIsian(bagian);
  }
  return null;
}

export const STATUS = {
  menunggu: 'Menunggu',
  diproses: 'Sedang Dibakar',
  siap: 'Siap Diambil',
  selesai: 'Selesai',
  batal: 'Dibatalkan',
};

export const rupiah = (n) => 'Rp ' + Number(n).toLocaleString('id-ID');
