/* =========================================================
   data.js — Penyimpanan Data (localStorage) & Data Lengkap UAS
   KIA HPP — Ayam Goreng Mas Anang
   - 46 Daftar Menu Resmi UMKM dipulihkan lengkap
   - Fokus HPP: 2 Produk (Ayam Kremes + Nasi & Ayam Bakar + Nasi)
   - Data BBB, BTKL, BOP & Produksi terisi lengkap & dapat diedit
   ========================================================= */

const STORAGE_KEY = 'kia_hpp_mas_anang_uas_v4';

const MENU_CATEGORIES = [
  'Minuman',
  'Makanan dan Menu Utama',
  'Makanan Tambahan'
];

const STATUS_DATA_OPTIONS = [
  { value: 'wawancara', label: 'Hasil Wawancara' },
  { value: 'konfirmasi', label: 'Hasil Konfirmasi' },
  { value: 'asumsi', label: 'Asumsi / Simulasi' },
  { value: 'belum_diketahui', label: 'Belum Diketahui' }
];

const STANDARD_UNITS = [
  'kg', 'gram', 'liter', 'ml', 'ekor', 'potong', 'buah', 'butir', 'botol', 'bungkus', 'sachet', 'tabung', 'porsi', 'paket'
];

const UNIT_CONVERSION_MAP = {
  'kg->gram': 1000,
  'gram->kg': 0.001,
  'liter->ml': 1000,
  'ml->liter': 0.001
};

const BBB_GROUPS = [
  'Ayam & Nasi',
  'Bumbu Ungkep',
  'Bahan Kremesan',
  'Bumbu Ayam Bakar',
  'Pelengkap',
  'Minyak Goreng',
  'Lainnya'
];

const LABOR_CATEGORIES = [
  {
    value: 'langsung',
    label: 'Tenaga Kerja Langsung (BTKL) – Karyawan Produksi',
    shortLabel: 'BTKL',
    masukHPP: true,
    masukKe: 'BTKL',
    desc: 'Mengolah ayam, menggoreng, membakar, memasak nasi, membuat sambal, serta menyiapkan lalapan dan pelengkap.'
  },
  {
    value: 'tidak_langsung_bop',
    label: 'Tenaga Kerja Tidak Langsung (BOP)',
    shortLabel: 'BOP',
    masukHPP: true,
    masukKe: 'BOP',
    desc: 'Membantu kegiatan pendukung proses produksi, seperti membersihkan area dapur produksi dan mencuci peralatan masak.'
  },
  {
    value: 'pelayanan',
    label: 'Tenaga Kerja Nonproduksi',
    shortLabel: 'Nonproduksi',
    masukHPP: false,
    masukKe: 'Non-HPP',
    desc: 'Kasir, pelayanan pelanggan, menerima pesanan, mengantar pesanan, dan membersihkan meja pelanggan. Tidak masuk HPP produksi.'
  }
];

function getLaborCategoryMeta(val) {
  const norm = normalizeLaborCategory(val);
  return LABOR_CATEGORIES.find(c => c.value === norm) || LABOR_CATEGORIES[2];
}

function normalizeLaborCategory(val) {
  if (val === 'langsung' || val === 'btkl') return 'langsung';
  if (val === 'tidak_langsung_bop' || val === 'bop') return 'tidak_langsung_bop';
  if (val === 'pelayanan' || val === 'tidak_langsung') return 'pelayanan';
  return 'pelayanan';
}

function createDefaultLaborJobs() {
  return [
    // 1. Tenaga Kerja Langsung (BTKL) – Karyawan Produksi (1 kategori gabungan)
    {
      id: 'tk-produksi',
      pekerjaan: 'Karyawan Produksi',
      rincianTugas: 'Mengolah ayam, menggoreng ayam kremes, membakar ayam, memasak nasi, membuat sambal, serta menyiapkan lalapan dan pelengkap makanan.',
      kategori: 'langsung',
      jumlah: 1,
      upah: 60000,
      periode: 'harian',
      waktuKerja: '1 hari operasional',
      produk: 'keduanya',
      persenKremes: 50,
      persenWaktuProduksi: 100,
      persenWaktuPelayanan: 0,
      dihitungDiBiaya: true,
      indukGabungan: '',
      statusData: 'konfirmasi',
      catatan: 'Seluruh pekerjaan memasak dan menyiapkan makanan digabung dalam satu kategori. Alokasi 40% untuk 2 produk fokus = Rp24.000/hari (Rp300/porsi).'
    },

    // 2. Tenaga Kerja Tidak Langsung (BOP) – Pendukung Produksi
    {
      id: 'tk-bop',
      pekerjaan: 'Karyawan Pendukung Produksi',
      rincianTugas: 'Membersihkan area dapur produksi, mencuci peralatan masak, dan membantu kegiatan pendukung proses produksi.',
      kategori: 'tidak_langsung_bop',
      jumlah: 1,
      upah: 60000,
      periode: 'harian',
      waktuKerja: '1 hari operasional',
      produk: 'keduanya',
      persenKremes: 50,
      persenWaktuProduksi: 100,
      persenWaktuPelayanan: 0,
      dihitungDiBiaya: true,
      indukGabungan: '',
      statusData: 'konfirmasi',
      catatan: '1 orang × Rp60.000/hari. Otomatis masuk ke komponen BOP produksi.'
    },

    // 3. Tenaga Kerja Nonproduksi – Kasir & Pelayanan (Tidak Masuk HPP Produksi)
    {
      id: 'tk-nonproduksi',
      pekerjaan: 'Karyawan Nonproduksi (Kasir & Pelayanan)',
      rincianTugas: 'Kasir, pelayanan pelanggan, menerima pesanan, mengantar pesanan, dan membersihkan meja pelanggan.',
      kategori: 'pelayanan',
      jumlah: 2,
      upah: 60000,
      periode: 'harian',
      waktuKerja: '1 hari operasional',
      produk: 'keduanya',
      persenKremes: 50,
      persenWaktuProduksi: 0,
      persenWaktuPelayanan: 100,
      dihitungDiBiaya: false,
      indukGabungan: '',
      statusData: 'konfirmasi',
      catatan: 'Dicatat sebagai tenaga kerja nonproduksi (TIDAK masuk BTKL maupun BOP). Mohon konfirmasi: Rp60.000 per orang atau total untuk 2 orang.'
    }
  ];
}

function normalizeLaborRow(raw) {
  const kat = normalizeLaborCategory(raw.kategori);
  const isPelayanan = kat === 'pelayanan';
  const defaultProdPct = isPelayanan ? 0 : 100;
  const persenWaktuProduksi = isFilled(raw.persenWaktuProduksi)
    ? Math.min(100, Math.max(0, Number(raw.persenWaktuProduksi)))
    : defaultProdPct;
  const persenWaktuPelayanan = isFilled(raw.persenWaktuPelayanan)
    ? Math.min(100, Math.max(0, Number(raw.persenWaktuPelayanan)))
    : Math.max(0, 100 - persenWaktuProduksi);

  return {
    id: raw.id || generateId('tk'),
    pekerjaan: raw.pekerjaan || '',
    rincianTugas: raw.rincianTugas || '',
    kategori: kat,
    jumlah: parseNullableNumber(raw.jumlah),
    upah: parseNullableNumber(raw.upah),
    periode: raw.periode || 'harian',
    waktuKerja: raw.waktuKerja || '',
    produk: raw.produk || 'keduanya',
    persenKremes: isFilled(raw.persenKremes) ? Number(raw.persenKremes) : 50,
    persenWaktuProduksi,
    persenWaktuPelayanan,
    dihitungDiBiaya: raw.dihitungDiBiaya !== undefined ? Boolean(raw.dihitungDiBiaya) : !isPelayanan,
    indukGabungan: raw.indukGabungan || '',
    statusData: raw.statusData || (isFilled(raw.jumlah) && isFilled(raw.upah) ? 'konfirmasi' : 'belum_diketahui'),
    catatan: raw.catatan || ''
  };
}

function migrateLaborRows(savedBtkl, alreadyMigratedV6) {
  if (!Array.isArray(savedBtkl) || savedBtkl.length === 0) {
    return createDefaultLaborJobs();
  }
  if (alreadyMigratedV6) {
    return savedBtkl.map(normalizeLaborRow);
  }

  // Migrasi mulus dari struktur v4 (tk-1, tk-2) maupun v5 (14 baris) ke 3 kategori sederhana v6
  const defaults = createDefaultLaborJobs();
  const byId = new Map(defaults.map(item => [item.id, { ...item }]));
  const extras = [];

  const legacyBtklIds = new Set(['tk-1', 'tk-btkl-1', 'tk-btkl-2', 'tk-btkl-3', 'tk-btkl-4', 'tk-btkl-5', 'tk-btkl-6']);
  const legacyBopIds = new Set(['tk-bop-1', 'tk-bop-2', 'tk-bop-3']);
  const legacyNonIds = new Set(['tk-2', 'tk-ply-1', 'tk-ply-2', 'tk-ply-3', 'tk-ply-4', 'tk-ply-5']);

  let btklMainApplied = false;

  savedBtkl.forEach(oldRow => {
    const r = normalizeLaborRow(oldRow);
    if (byId.has(r.id)) {
      const base = byId.get(r.id);
      byId.set(r.id, { ...base, ...r, rincianTugas: r.rincianTugas || base.rincianTugas });
    } else if (r.id === 'tk-1' || r.id === 'tk-btkl-1') {
      const target = byId.get('tk-produksi');
      if (target) {
        target.jumlah = r.jumlah;
        target.upah = r.upah;
        target.periode = r.periode;
        target.waktuKerja = r.waktuKerja || target.waktuKerja;
        target.produk = r.produk || 'keduanya';
        target.persenKremes = r.persenKremes;
        target.persenWaktuProduksi = r.persenWaktuProduksi;
        target.persenWaktuPelayanan = r.persenWaktuPelayanan;
        target.statusData = r.statusData;
        if (r.catatan) target.catatan = r.catatan;
        btklMainApplied = true;
      }
    } else if (legacyBtklIds.has(r.id)) {
      // Baris sub-aktivitas memasak lama yang kosong digabung ke Karyawan Produksi;
      // jika sudah pernah diisi nominal oleh pengguna, tetap pertahankan agar tidak hilang.
      if (isFilled(r.jumlah) || isFilled(r.upah)) {
        if (!btklMainApplied && !isFilled(byId.get('tk-produksi').upah)) {
          const target = byId.get('tk-produksi');
          target.jumlah = r.jumlah;
          target.upah = r.upah;
          target.statusData = r.statusData;
          btklMainApplied = true;
        } else {
          extras.push(r);
        }
      }
    } else if (legacyBopIds.has(r.id)) {
      if (isFilled(r.jumlah) || isFilled(r.upah)) {
        const target = byId.get('tk-bop');
        if (!isFilled(target.jumlah) && !isFilled(target.upah)) {
          target.jumlah = r.jumlah;
          target.upah = r.upah;
          target.periode = r.periode;
          target.persenWaktuProduksi = r.persenWaktuProduksi;
          target.persenWaktuPelayanan = r.persenWaktuPelayanan;
          target.statusData = r.statusData;
          if (r.catatan) target.catatan = r.catatan;
        } else {
          extras.push(r);
        }
      }
    } else if (legacyNonIds.has(r.id)) {
      if (isFilled(r.jumlah) || isFilled(r.upah)) {
        const target = byId.get('tk-nonproduksi');
        if (!isFilled(target.jumlah) && !isFilled(target.upah)) {
          target.jumlah = r.jumlah;
          target.upah = r.upah;
          target.periode = r.periode;
          target.statusData = r.statusData;
          if (r.catatan) target.catatan = r.catatan;
        } else {
          extras.push(r);
        }
      }
    } else {
      extras.push(r);
    }
  });

  return [...byId.values(), ...extras];
}

function createDefaultAllMenus() {
  const raw = [
    // 1. Minuman (7)
    ['menu-mn-01', 'Teh Es/Panas', 'Minuman', 3000, false, null],
    ['menu-mn-02', 'Jeruk Es/Panas', 'Minuman', 6000, false, null],
    ['menu-mn-03', 'Sirup Es/Panas', 'Minuman', 4000, false, null],
    ['menu-mn-04', 'Susu Es/Panas', 'Minuman', 5000, false, null],
    ['menu-mn-05', 'Extra Joss/Kuku Bima', 'Minuman', 5000, false, null],
    ['menu-mn-06', 'Extra Joss Susu', 'Minuman', 9000, false, null],
    ['menu-mn-07', 'Sirup Susu Es', 'Minuman', 8000, false, null],

    // 2. Makanan dan Menu Utama (27)
    ['menu-mu-01', 'Bebek Bakar + Nasi', 'Makanan dan Menu Utama', 33000, false, null],
    ['menu-mu-02', 'Ayam Kremes + Nasi', 'Makanan dan Menu Utama', 17000, true, 'kremes'],
    ['menu-mu-03', 'Ayam Penyet + Nasi', 'Makanan dan Menu Utama', 17000, false, null],
    ['menu-mu-04', 'Ayam Geprek + Nasi', 'Makanan dan Menu Utama', 17000, false, null],
    ['menu-mu-05', 'Ayam Presto + Nasi', 'Makanan dan Menu Utama', 17000, false, null],
    ['menu-mu-06', 'Ayam Bakar + Nasi', 'Makanan dan Menu Utama', 18000, true, 'bakar'],
    ['menu-mu-07', 'Ayam Rica-Rica + Nasi', 'Makanan dan Menu Utama', 19000, false, null],
    ['menu-mu-08', 'Ayam Lada Hitam + Nasi', 'Makanan dan Menu Utama', 19000, false, null],
    ['menu-mu-09', 'Ayam Saos Tiram + Nasi', 'Makanan dan Menu Utama', 19000, false, null],
    ['menu-mu-10', 'Ayam Kecap + Nasi', 'Makanan dan Menu Utama', 19000, false, null],
    ['menu-mu-11', 'Nila Goreng + Nasi', 'Makanan dan Menu Utama', 21000, false, null],
    ['menu-mu-12', 'Patin Goreng + Nasi', 'Makanan dan Menu Utama', 19000, false, null],
    ['menu-mu-13', 'Lele Goreng + Nasi', 'Makanan dan Menu Utama', 18000, false, null],
    ['menu-mu-14', 'Nila Bakar + Nasi', 'Makanan dan Menu Utama', 26000, false, null],
    ['menu-mu-15', 'Patin Bakar + Nasi', 'Makanan dan Menu Utama', 26000, false, null],
    ['menu-mu-16', 'Nila Rica-Rica + Nasi', 'Makanan dan Menu Utama', 23000, false, null],
    ['menu-mu-17', 'Nasi Pecel Ayam Kremes', 'Makanan dan Menu Utama', 19000, false, null],
    ['menu-mu-18', 'Nasi Pecel Ayam Geprek', 'Makanan dan Menu Utama', 19000, false, null],
    ['menu-mu-19', 'Nasi Pecel Ayam Bakar', 'Makanan dan Menu Utama', 20000, false, null],
    ['menu-mu-20', 'Nasi Pecel Ayam Presto', 'Makanan dan Menu Utama', 19000, false, null],
    ['menu-mu-21', 'Nasi Pecel Nila', 'Makanan dan Menu Utama', 23000, false, null],
    ['menu-mu-22', 'Nasi Pecel Lele', 'Makanan dan Menu Utama', 20000, false, null],
    ['menu-mu-23', 'Nasi Pecel Patin', 'Makanan dan Menu Utama', 21000, false, null],
    ['menu-mu-24', 'Nasi Goreng Telur', 'Makanan dan Menu Utama', 14000, false, null],
    ['menu-mu-25', 'Nasi Goreng Ayam', 'Makanan dan Menu Utama', 16000, false, null],
    ['menu-mu-26', 'Nasi Goreng Spesial', 'Makanan dan Menu Utama', 21000, false, null],
    ['menu-mu-27', 'Mie Goreng Telur', 'Makanan dan Menu Utama', 14000, false, null],

    // 3. Makanan Tambahan (12)
    ['menu-mt-01', 'Pentol Bakar', 'Makanan Tambahan', 14000, false, null],
    ['menu-mt-02', 'Nugget', 'Makanan Tambahan', 12000, false, null],
    ['menu-mt-03', 'Cah Kangkung', 'Makanan Tambahan', 12000, false, null],
    ['menu-mt-04', 'Cah Taoge', 'Makanan Tambahan', 12000, false, null],
    ['menu-mt-05', 'Kentang Goreng', 'Makanan Tambahan', 10000, false, null],
    ['menu-mt-06', 'Tahu Krispi', 'Makanan Tambahan', 9000, false, null],
    ['menu-mt-07', 'Tempe Goreng', 'Makanan Tambahan', 9000, false, null],
    ['menu-mt-08', 'Terong Goreng', 'Makanan Tambahan', 8000, false, null],
    ['menu-mt-09', 'Kol Goreng', 'Makanan Tambahan', 5000, false, null],
    ['menu-mt-10', 'Nasi', 'Makanan Tambahan', 5000, false, null],
    ['menu-mt-11', 'Sambal Matah', 'Makanan Tambahan', 3000, false, null],
    ['menu-mt-12', 'Sambal Pedas', 'Makanan Tambahan', 3000, false, null]
  ];
  return raw.map(([id, nama, kategori, hargaJual, fokusHPP, produkKey]) => ({
    id, nama, kategori, hargaJual, fokusHPP, produkKey
  }));
}

function statusDataLabel(val) {
  const found = STATUS_DATA_OPTIONS.find(o => o.value === val);
  return found ? found.label : 'Belum Diketahui';
}

function produkLabel(code) {
  if (code === 'kremes') return 'Ayam Kremes + Nasi';
  if (code === 'bakar') return 'Ayam Bakar + Nasi';
  if (code === 'keduanya') return 'Keduanya (Bersama)';
  return '-';
}

function createDefaultState() {
  return {
    version: 7,
    dataRevisedV7: true,
    updatedAt: null,
    profil: {
      namaUsaha: 'Mas Anang',
      pemilik: 'Vera Adriani',
      alamat: 'Jalan Melati Indah, Pemurus Luar, Kecamatan Banjarmasin Timur, Kota Banjarmasin, Kalimantan Selatan, 70654',
      tahunBerdiri: 2020,
      jumlahKaryawan: 9,
      jenisUsaha: 'Warung Makan',
      statusProfil: 'wawancara',
      basisPeriode: 'harian',
      hariKerjaBulan: 30,
      catatanUsaha: 'Seluruh 46 menu UMKM ditampilkan sebagai referensi. Perhitungan HPP difokuskan pada Ayam Kremes + Nasi (40 porsi) dan Ayam Bakar + Nasi (40 porsi).'
    },
    // Seluruh 46 menu resmi UMKM (menu lainnya tetap tampil, tidak dihitung HPP)
    daftarMenu: createDefaultAllMenus(),
    // 2 Produk Fokus HPP
    produk: [
      {
        id: 'kremes',
        nama: 'Ayam Kremes + Nasi',
        hargaJual: 17000,
        statusHarga: 'wawancara',
        deskripsi: 'Ayam goreng kremes + nasi + tahu pong, timun, kol & sambal.'
      },
      {
        id: 'bakar',
        nama: 'Ayam Bakar + Nasi',
        hargaJual: 18000,
        statusHarga: 'wawancara',
        deskripsi: 'Ayam bakar bumbu kecap + nasi + tahu pong, timun, kol & sambal.'
      }
    ],
    // Pengaturan alokasi biaya bersama
    // 80 porsi fokus dari ±200 porsi/hari seluruh warung = 40%
    alokasi: {
      metodeBersama: 'proporsi_layak',
      porsiBtklKeDuaProduk: 40, // 40% x Rp60.000 = Rp24.000/hari -> Rp300/porsi
      porsiBopKeDuaProduk: 40,  // 40% x Rp160.000 (LPG 40rb + Air 30rb + Listrik 30rb + TK BOP 60rb) = Rp64.000 -> Rp800/porsi
      bopMetode: 'proporsi_layak',
      bopPersenKremes: 20,
      bopPersenBakar: 20,
      catatanAlokasiBop: '80 porsi (40 kremes + 40 bakar) dari total estimasi 200 porsi/hari = 40%.',
      sharedPersenKremes: 50,
      sharedPersenBakar: 50
    },
    // DATA BBB LENGKAP (Pembelian & pemakaian dipisah sesuai rumus akuntansi biaya)
    bbb: [
      // A. Bahan baku utama (keduanya, 80 porsi)
      { id: 'bbb-ayam', kelompok: 'Ayam & Nasi', nama: 'Ayam', qtyBeli: 20, satuanBeli: 'ekor', hargaBeli: 700000, qtyPakai: 80, satuanPakai: 'potong', faktorKonversi: 4, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Pembelian 20 ekor Rp700.000 (1 ekor = 4 potong = 80 potong), nilai pemakaian Rp700.000 (Rp8.750/porsi).' },
      { id: 'bbb-beras', kelompok: 'Ayam & Nasi', nama: 'Beras', qtyBeli: 6, satuanBeli: 'kg', hargaBeli: 95000, qtyPakai: 4800, satuanPakai: 'gram', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Pembelian 6 kg Rp95.000 (Rp15.833,33/kg). Pemakaian 4.800 gram (4,8 kg) = Rp76.000 (Rp950/porsi).' },

      // B. Bumbu dan bahan tambahan (ungkep, keduanya 80 porsi)
      { id: 'bbb-bu-bamer', kelompok: 'Bumbu Ungkep', nama: 'Bawang merah (ungkep)', qtyBeli: 1, satuanBeli: 'kg', hargaBeli: 35000, qtyPakai: 250, satuanPakai: 'gram', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Pembelian 1 kg Rp35.000, pemakaian 250 gram (Rp8.750), sisa 0,75 kg.' },
      { id: 'bbb-bu-baput', kelompok: 'Bumbu Ungkep', nama: 'Bawang putih (ungkep)', qtyBeli: 1, satuanBeli: 'kg', hargaBeli: 40000, qtyPakai: 100, satuanPakai: 'gram', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Pembelian 1 kg Rp40.000, pemakaian 100 gram (Rp4.000), sisa 0,9 kg.' },
      { id: 'bbb-bu-kunyit', kelompok: 'Bumbu Ungkep', nama: 'Bumbu kunyit (ungkep)', qtyBeli: 1, satuanBeli: 'bungkus', hargaBeli: 2000, qtyPakai: 1, satuanPakai: 'bungkus', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Pemakaian Rp2.000 untuk bumbu ungkep.' },
      { id: 'bbb-bu-ketumbar', kelompok: 'Bumbu Ungkep', nama: 'Ketumbar (ungkep)', qtyBeli: 50, satuanBeli: 'gram', hargaBeli: 2000, qtyPakai: 50, satuanPakai: 'gram', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Untuk 80 porsi bumbu ungkep.' },
      { id: 'bbb-bu-garam', kelompok: 'Bumbu Ungkep', nama: 'Garam (ungkep)', qtyBeli: 1, satuanBeli: 'bungkus', hargaBeli: 2000, qtyPakai: 1, satuanPakai: 'bungkus', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Satuan bungkus. Untuk 80 porsi bumbu ungkep.' },
      { id: 'bbb-bu-msg', kelompok: 'Bumbu Ungkep', nama: 'MSG (ungkep)', qtyBeli: 1, satuanBeli: 'bungkus', hargaBeli: 5000, qtyPakai: 1, satuanPakai: 'bungkus', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Pembelian 1 bungkus Rp5.000. Perlu konfirmasi jika pemakaian hanya sebagian bungkus.' },
      { id: 'bbb-bu-soda', kelompok: 'Bumbu Ungkep', nama: 'Baking soda (ungkep)', qtyBeli: 1, satuanBeli: 'paket', hargaBeli: 1000, qtyPakai: 1, satuanPakai: 'paket', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Untuk 80 porsi bumbu ungkep.' },
      { id: 'bbb-bu-kuning', kelompok: 'Bumbu Ungkep', nama: 'Bumbu kuning (ungkep)', qtyBeli: 12, satuanBeli: 'sachet', hargaBeli: 10000, qtyPakai: 2, satuanPakai: 'sachet', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Pembelian 12 sachet Rp10.000, pemakaian 2 sachet (Rp1.666,67), sisa 10 sachet.' },
      { id: 'bbb-bu-instan', kelompok: 'Bumbu Ungkep', nama: 'Bumbu instan (ungkep)', qtyBeli: 12, satuanBeli: 'sachet', hargaBeli: 30000, qtyPakai: 3, satuanPakai: 'sachet', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Pembelian 12 sachet Rp30.000, pemakaian 3 sachet (Rp7.500), sisa 9 sachet.' },

      // Bahan Kremesan (Khusus Ayam Kremes + Nasi, 40 porsi)
      { id: 'bbb-kr-tapioka', kelompok: 'Bahan Kremesan', nama: 'Tepung tapioka', qtyBeli: 1, satuanBeli: 'kg', hargaBeli: 12000, qtyPakai: 500, satuanPakai: 'gram', faktorKonversi: null, produk: 'kremes', alokasiMode: 'auto', persenKremes: 100, statusData: 'konfirmasi', catatan: 'Pembelian 1 kg Rp12.000, pemakaian 500 gram (Rp6.000), sisa 0,5 kg.' },
      { id: 'bbb-kr-beras', kelompok: 'Bahan Kremesan', nama: 'Tepung beras', qtyBeli: 1, satuanBeli: 'kg', hargaBeli: 12000, qtyPakai: 100, satuanPakai: 'gram', faktorKonversi: null, produk: 'kremes', alokasiMode: 'auto', persenKremes: 100, statusData: 'konfirmasi', catatan: 'Pembelian 1 kg Rp12.000, pemakaian 100 gram (Rp1.200), sisa 0,9 kg.' },
      { id: 'bbb-kr-terigu', kelompok: 'Bahan Kremesan', nama: 'Tepung terigu', qtyBeli: 1, satuanBeli: 'kg', hargaBeli: 10000, qtyPakai: 250, satuanPakai: 'gram', faktorKonversi: null, produk: 'kremes', alokasiMode: 'auto', persenKremes: 100, statusData: 'konfirmasi', catatan: 'Pembelian 1 kg Rp10.000, pemakaian 250 gram = Rp2.500 (sisa 0,75 kg). Mohon konfirmasi selisih Rp500 vs catatan Rp3.000.' },

      // C. Bumbu Ayam Bakar (Khusus Ayam Bakar + Nasi, 40 porsi)
      { id: 'bbb-bk-bamer', kelompok: 'Bumbu Ayam Bakar', nama: 'Bawang merah (bakar)', qtyBeli: 1, satuanBeli: 'kg', hargaBeli: 35000, qtyPakai: 250, satuanPakai: 'gram', faktorKonversi: null, produk: 'bakar', alokasiMode: 'auto', persenKremes: 0, statusData: 'konfirmasi', catatan: 'Pembelian 1 kg Rp35.000, pemakaian 250 gram (Rp8.750), sisa 0,75 kg.' },
      { id: 'bbb-bk-baput', kelompok: 'Bumbu Ayam Bakar', nama: 'Bawang putih (bakar)', qtyBeli: 1, satuanBeli: 'kg', hargaBeli: 40000, qtyPakai: 100, satuanPakai: 'gram', faktorKonversi: null, produk: 'bakar', alokasiMode: 'auto', persenKremes: 0, statusData: 'konfirmasi', catatan: 'Pembelian 1 kg Rp40.000, pemakaian 100 gram (Rp4.000), sisa 0,9 kg.' },
      { id: 'bbb-bk-kemiri', kelompok: 'Bumbu Ayam Bakar', nama: 'Kemiri', qtyBeli: 1, satuanBeli: 'paket', hargaBeli: 2000, qtyPakai: 1, satuanPakai: 'paket', faktorKonversi: null, produk: 'bakar', alokasiMode: 'auto', persenKremes: 0, statusData: 'konfirmasi', catatan: '' },
      { id: 'bbb-bk-ketumbar', kelompok: 'Bumbu Ayam Bakar', nama: 'Ketumbar (bakar)', qtyBeli: 1, satuanBeli: 'paket', hargaBeli: 1000, qtyPakai: 1, satuanPakai: 'paket', faktorKonversi: null, produk: 'bakar', alokasiMode: 'auto', persenKremes: 0, statusData: 'konfirmasi', catatan: '' },
      { id: 'bbb-bk-kunyit', kelompok: 'Bumbu Ayam Bakar', nama: 'Kunyit (bakar)', qtyBeli: 1, satuanBeli: 'paket', hargaBeli: 1000, qtyPakai: 1, satuanPakai: 'paket', faktorKonversi: null, produk: 'bakar', alokasiMode: 'auto', persenKremes: 0, statusData: 'konfirmasi', catatan: '' },
      { id: 'bbb-bk-jahe', kelompok: 'Bumbu Ayam Bakar', nama: 'Jahe', qtyBeli: 1, satuanBeli: 'paket', hargaBeli: 1000, qtyPakai: 1, satuanPakai: 'paket', faktorKonversi: null, produk: 'bakar', alokasiMode: 'auto', persenKremes: 0, statusData: 'konfirmasi', catatan: '' },
      { id: 'bbb-bk-lengkuas', kelompok: 'Bumbu Ayam Bakar', nama: 'Lengkuas', qtyBeli: 1, satuanBeli: 'paket', hargaBeli: 1000, qtyPakai: 1, satuanPakai: 'paket', faktorKonversi: null, produk: 'bakar', alokasiMode: 'auto', persenKremes: 0, statusData: 'konfirmasi', catatan: '' },
      { id: 'bbb-bk-kecap', kelompok: 'Bumbu Ayam Bakar', nama: 'Kecap', qtyBeli: 1, satuanBeli: 'botol', hargaBeli: 18000, qtyPakai: 0.5, satuanPakai: 'botol', faktorKonversi: null, produk: 'bakar', alokasiMode: 'auto', persenKremes: 0, statusData: 'konfirmasi', catatan: 'Beli 1 botol Rp18.000, pakai 0,5 botol (Rp9.000), sisa 0,5 botol.' },
      { id: 'bbb-bk-gula', kelompok: 'Bumbu Ayam Bakar', nama: 'Gula merah', qtyBeli: 1, satuanBeli: 'paket', hargaBeli: 2000, qtyPakai: 1, satuanPakai: 'paket', faktorKonversi: null, produk: 'bakar', alokasiMode: 'auto', persenKremes: 0, statusData: 'konfirmasi', catatan: '' },
      { id: 'bbb-bk-garam', kelompok: 'Bumbu Ayam Bakar', nama: 'Garam (bakar)', qtyBeli: 1, satuanBeli: 'bungkus', hargaBeli: 2000, qtyPakai: 1, satuanPakai: 'bungkus', faktorKonversi: null, produk: 'bakar', alokasiMode: 'auto', persenKremes: 0, statusData: 'konfirmasi', catatan: 'Satuan bungkus.' },
      { id: 'bbb-bk-penyedap', kelompok: 'Bumbu Ayam Bakar', nama: 'Penyedap (bakar)', qtyBeli: 1, satuanBeli: 'paket', hargaBeli: 1000, qtyPakai: 1, satuanPakai: 'paket', faktorKonversi: null, produk: 'bakar', alokasiMode: 'auto', persenKremes: 0, statusData: 'konfirmasi', catatan: '' },

      // Pelengkap per porsi (total Rp1.250/porsi × 80 porsi = Rp100.000)
      { id: 'bbb-pl-tahu', kelompok: 'Pelengkap', nama: 'Tahu pong', qtyBeli: 1, satuanBeli: 'porsi', hargaBeli: 250, qtyPakai: 80, satuanPakai: 'porsi', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Rp250/porsi.' },
      { id: 'bbb-pl-timun', kelompok: 'Pelengkap', nama: 'Timun', qtyBeli: 1, satuanBeli: 'porsi', hargaBeli: 300, qtyPakai: 80, satuanPakai: 'porsi', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Rp300/porsi.' },
      { id: 'bbb-pl-kol', kelompok: 'Pelengkap', nama: 'Kol', qtyBeli: 1, satuanBeli: 'porsi', hargaBeli: 200, qtyPakai: 80, satuanPakai: 'porsi', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Rp200/porsi.' },
      { id: 'bbb-pl-sambal', kelompok: 'Pelengkap', nama: 'Sambal', qtyBeli: 1, satuanBeli: 'porsi', hargaBeli: 500, qtyPakai: 80, satuanPakai: 'porsi', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Rp500/porsi.' },

      // D. Minyak Goreng (Terpisah per produk, Rp18.000/liter)
      { id: 'bbb-my-kremes', kelompok: 'Minyak Goreng', nama: 'Minyak goreng (Ayam Kremes)', qtyBeli: 4, satuanBeli: 'liter', hargaBeli: 72000, qtyPakai: 1, satuanPakai: 'liter', faktorKonversi: null, produk: 'kremes', alokasiMode: 'auto', persenKremes: 100, statusData: 'konfirmasi', catatan: 'Pembelian 4 liter × Rp18.000 = Rp72.000. Pemakaian 1 liter = Rp18.000 (sisa 3 liter).' },
      { id: 'bbb-my-bakar', kelompok: 'Minyak Goreng', nama: 'Minyak goreng (Ayam Bakar)', qtyBeli: 1, satuanBeli: 'liter', hargaBeli: 18000, qtyPakai: 0.5, satuanPakai: 'liter', faktorKonversi: null, produk: 'bakar', alokasiMode: 'auto', persenKremes: 0, statusData: 'konfirmasi', catatan: 'Pembelian 1 liter Rp18.000. Pemakaian 500 ml (0,5 liter) = Rp9.000 (sisa 0,5 liter).' }
    ],
    // Tenaga Kerja — 3 Kategori Sederhana: BTKL (Karyawan Produksi), TK Tidak Langsung (BOP), & TK Nonproduksi
    laborMigratedV6: true,
    btkl: createDefaultLaborJobs(),
    // BOP — LPG 2×20.000 = 40.000, Air 30.000, Listrik 30.000 (+ TK Tidak Langsung BOP 60.000) -> Total 160.000/hari, alokasi 40% = 64.000/hari -> Rp800/porsi
    bop: [
      { id: 'bop-lpg', nama: 'Gas LPG (2 tabung × Rp20.000)', nominal: 40000, periode: 'harian', wajib: true, statusData: 'konfirmasi', catatan: 'Pada operasional warung secara keseluruhan biasanya diperlukan sekitar 5 tabung, tetapi dalam perhitungan penelitian ini hanya dialokasikan 2 tabung karena hanya terdapat dua menu yang dihitung, yaitu ayam kremes dan ayam bakar.' },
      { id: 'bop-air', nama: 'Air', nominal: 30000, periode: 'harian', wajib: true, statusData: 'konfirmasi', catatan: 'Biaya air normal sehari diperkirakan Rp50.000. Karena perhitungan hanya mencakup dua menu (ayam kremes dan ayam bakar), dialokasikan Rp30.000/hari.' },
      { id: 'bop-listrik', nama: 'Listrik', nominal: 30000, periode: 'harian', wajib: true, statusData: 'konfirmasi', catatan: 'Rp30.000/hari.' },
      { id: 'bop-penolong', nama: 'Bahan penolong', nominal: null, periode: 'harian', wajib: false, statusData: 'belum_diketahui', catatan: 'Opsional — isi jika ada tambahan.' },
      { id: 'bop-tidak-langsung', nama: 'Biaya produksi tidak langsung', nominal: null, periode: 'harian', wajib: false, statusData: 'belum_diketahui', catatan: 'Opsional.' },
      { id: 'bop-pemeliharaan', nama: 'Pemeliharaan peralatan', nominal: null, periode: 'bulanan', wajib: false, statusData: 'belum_diketahui', catatan: 'Opsional.' },
      { id: 'bop-penyusutan', nama: 'Penyusutan peralatan', nominal: null, periode: 'bulanan', wajib: false, statusData: 'belum_diketahui', catatan: 'Opsional — tersedia kalkulator penyusutan.' }
    ],
    // Data produksi fokus: 40 porsi Ayam Kremes + 40 porsi Ayam Bakar = 80 porsi
    produksi: [
      { id: 'prod-kremes-awal', tanggal: '2026-12-27', produkId: 'kremes', jumlahProduksi: 40, jumlahLayakJual: 40, jumlahTerjual: null, jumlahTersisa: null, statusData: 'konfirmasi', catatan: 'Basis perhitungan HPP 40 porsi/hari.' },
      { id: 'prod-bakar-awal', tanggal: '2026-12-27', produkId: 'bakar', jumlahProduksi: 40, jumlahLayakJual: 40, jumlahTerjual: null, jumlahTersisa: null, statusData: 'konfirmasi', catatan: 'Basis perhitungan HPP 40 porsi/hari.' }
    ],
    selectedProduksiKremesId: 'prod-kremes-awal',
    selectedProduksiBakarId: 'prod-bakar-awal',
    // Kolom perhitungan manual dikosongkan secara default agar diisi sendiri oleh pengguna
    manualInputClearedV8: true,
    ujiManual: {
      kremes: null,
      bakar: null,
      catatan: ''
    },
    customUnits: []
  };
}

function applyDataRevisionV7(st, def) {
  if (st.dataRevisedV7) return st;

  // 1. Perbarui identitas UMKM
  st.profil = {
    ...st.profil,
    namaUsaha: def.profil.namaUsaha,
    alamat: def.profil.alamat,
    jenisUsaha: def.profil.jenisUsaha
  };

  // 2. Perbarui item BBB yang diminta tanpa menghapus item tambahan lain
  const defBbbMap = new Map(def.bbb.map(b => [b.id, b]));
  const revisedIds = new Set([
    'bbb-ayam', 'bbb-beras', 'bbb-bu-bamer', 'bbb-bu-baput', 'bbb-bu-kunyit',
    'bbb-bu-msg', 'bbb-bu-garam', 'bbb-bu-kuning', 'bbb-bu-instan',
    'bbb-kr-tapioka', 'bbb-kr-beras', 'bbb-kr-terigu',
    'bbb-bk-bamer', 'bbb-bk-baput', 'bbb-bk-garam',
    'bbb-my-kremes', 'bbb-my-bakar'
  ]);
  st.bbb = (st.bbb || []).map(row => (revisedIds.has(row.id) && defBbbMap.has(row.id))
    ? { ...row, ...defBbbMap.get(row.id) }
    : row
  );
  // Sisipkan Tepung terigu tepat setelah Tepung beras jika belum ada
  if (!st.bbb.some(b => b.id === 'bbb-kr-terigu') && defBbbMap.has('bbb-kr-terigu')) {
    const idx = st.bbb.findIndex(b => b.id === 'bbb-kr-beras');
    if (idx >= 0) st.bbb.splice(idx + 1, 0, { ...defBbbMap.get('bbb-kr-terigu') });
    else st.bbb.push({ ...defBbbMap.get('bbb-kr-terigu') });
  }

  // 3. Perbarui TK Tidak Langsung (BOP) & TK Nonproduksi; BTKL (tk-produksi) TETAP dipertahankan!
  const defTkMap = new Map(def.btkl.map(t => [t.id, t]));
  st.btkl = (st.btkl || []).map(row => {
    if ((row.id === 'tk-bop' || row.id === 'tk-nonproduksi') && defTkMap.has(row.id)) {
      return { ...row, ...defTkMap.get(row.id) };
    }
    return row;
  });

  // 4. Perbarui BOP Gas LPG & Air (Listrik & opsional lain tetap dipertahankan)
  const defBopMap = new Map(def.bop.map(b => [b.id, b]));
  st.bop = (st.bop || []).map(row => {
    if ((row.id === 'bop-lpg' || row.id === 'bop-air') && defBopMap.has(row.id)) {
      return { ...row, ...defBopMap.get(row.id) };
    }
    return row;
  });

  // 5. Biarkan kolom perhitungan manual dikosongkan secara default (tidak diisi otomatis)
  st.version = 7;
  st.dataRevisedV7 = true;
  return st;
}

function applyManualResetV8(st) {
  if (st.manualInputClearedV8) return st;
  st.ujiManual = { kremes: null, bakar: null, catatan: '' };
  st.manualInputClearedV8 = true;
  return st;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    const def = createDefaultState();
    const merged = {
      ...def,
      ...parsed,
      dataRevisedV7: Boolean(parsed.dataRevisedV7),
      manualInputClearedV8: Boolean(parsed.manualInputClearedV8),
      profil: { ...def.profil, ...(parsed.profil || {}) },
      alokasi: { ...def.alokasi, ...(parsed.alokasi || {}) },
      daftarMenu: Array.isArray(parsed.daftarMenu) && parsed.daftarMenu.length > 0 ? parsed.daftarMenu : def.daftarMenu,
      produk: Array.isArray(parsed.produk) && parsed.produk.length === 2 ? parsed.produk : def.produk,
      bbb: Array.isArray(parsed.bbb) ? parsed.bbb : def.bbb,
      btkl: migrateLaborRows(parsed.btkl, Boolean(parsed.laborMigratedV6)),
      laborMigratedV6: true,
      bop: Array.isArray(parsed.bop) ? parsed.bop : def.bop,
      produksi: Array.isArray(parsed.produksi) ? parsed.produksi : def.produksi,
      ujiManual: { ...def.ujiManual, ...(parsed.ujiManual || {}) },
      customUnits: Array.isArray(parsed.customUnits) ? parsed.customUnits : []
    };
    const needsSave = !parsed.dataRevisedV7 || !parsed.manualInputClearedV8;
    const result = applyManualResetV8(applyDataRevisionV7(merged, def));
    if (needsSave) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(result)); } catch {}
    }
    return result;
  } catch (err) {
    console.warn('Gagal membaca localStorage, menggunakan data awal:', err);
    return createDefaultState();
  }
}

function saveState(state) {
  state.updatedAt = new Date().toISOString();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Gagal menyimpan ke localStorage:', err);
  }
}

function resetStateStorage() {
  const fresh = createDefaultState();
  saveState(fresh);
  return fresh;
}

function getAllUnits(state) {
  const set = new Set(STANDARD_UNITS);
  (state.customUnits || []).forEach(u => { if (u) set.add(u); });
  (state.bbb || []).forEach(b => {
    if (b.satuanBeli) set.add(b.satuanBeli);
    if (b.satuanPakai) set.add(b.satuanPakai);
  });
  return Array.from(set);
}

function generateId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

// ============ Helper Cek Nilai & Format ============
function isFilled(val) {
  return val !== null && val !== undefined && val !== '' && Number.isFinite(Number(val));
}

function isPositive(val) {
  return isFilled(val) && Number(val) > 0;
}

function parseNullableNumber(val) {
  if (val === null || val === undefined || String(val).trim() === '') return null;
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

function formatRupiahExact(value) {
  if (!isFilled(value)) return 'Belum diketahui';
  const num = Number(value);
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  const hasFraction = Math.abs(abs - Math.round(abs)) > 0.005;
  return `${sign}Rp${abs.toLocaleString('id-ID', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0
  })}`;
}

function formatRupiah(value) {
  if (!isFilled(value)) return 'Belum diketahui';
  const num = Math.round(Number(value));
  const sign = num < 0 ? '-' : '';
  return `${sign}Rp${Math.abs(num).toLocaleString('id-ID')}`;
}

function roundUpTo(value, step = 500) {
  if (!isFilled(value)) return null;
  return Math.ceil(Number(value) / step) * step;
}

function roundNearest(value, step = 1000) {
  if (!isFilled(value)) return null;
  return Math.round(Number(value) / step) * step;
}

function formatNumber(value, maxDecimals = 2) {
  if (!isFilled(value)) return 'Belum diketahui';
  return Number(value).toLocaleString('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals
  });
}

function formatPercent(value) {
  if (!isFilled(value)) return '-';
  return `${Number(value).toLocaleString('id-ID', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  })}%`;
}

function formatDateID(isoDate) {
  if (!isoDate) return 'Belum diisi';
  const parts = String(isoDate).split('-');
  if (parts.length !== 3) return isoDate;
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  const mIdx = Number(parts[1]) - 1;
  return `${Number(parts[2])} ${months[mIdx] || parts[1]} ${parts[0]}`;
}

function periodeLabel(periode) {
  switch (periode) {
    case 'harian': return 'Harian';
    case 'mingguan': return 'Mingguan';
    case 'bulanan': return 'Bulanan';
    default: return 'Harian';
  }
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
