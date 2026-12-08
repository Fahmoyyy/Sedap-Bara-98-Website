// Data menu Sedap Bara 98 (Revisi 7). Dipakai bersama oleh halaman web dan server (api/).
// Ubah harga atau isi menu cukup di file ini.

export const SAMBAL = ['Bara Asap BBQ', 'Sambal Garlic Pedas Bikin Nagih', 'Sambal Korek Daun Jeruk'];

export const MENU = [
  {
    id: 'satuan', nama: 'Satuan', harga: 5000,
    isi: ['1 tusuk, pilih isian'],
    pilih: ['Bakso', 'Sosis', 'Jamur Kuping', 'Jamur Kancing', 'Dumpling'],
  },
  {
    id: 'p1', nama: 'Paket 1', harga: 10000,
    isi: ['2 tusuk, pilih kombinasi'],
    pilih: ['Bakso + Sosis', 'Sosis + Jamur', 'Bakso + Jamur'],
  },
  {
    id: 'p2', nama: 'Paket 2', harga: 15000,
    isi: ['Bakso 1', 'Sosis 1', 'Jamur Kuping atau Kancing 1'],
    pilih: ['Jamur Kuping', 'Jamur Kancing'],
  },
  {
    id: 'p3', nama: 'Paket 3', harga: 20000, rec: true,
    isi: ['Bakso 1', 'Sosis 1', 'Jamur Kuping 1', 'Jamur Kancing atau Dumpling 1', 'Gratis 1 Es Teh'],
    pilih: ['Jamur Kancing', 'Dumpling'],
  },
];

export const STATUS = {
  menunggu: 'Menunggu',
  diproses: 'Sedang Dibakar',
  siap: 'Siap Diambil',
  selesai: 'Selesai',
  batal: 'Dibatalkan',
};

export const rupiah = (n) => 'Rp ' + Number(n).toLocaleString('id-ID');
