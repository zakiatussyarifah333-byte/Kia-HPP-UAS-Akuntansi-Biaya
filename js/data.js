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
      jumlah: null,
      upah: null,
      periode: 'harian',
      waktuKerja: '',
      produk: 'keduanya',
      persenKremes: 50,
      persenWaktuProduksi: 100,
      persenWaktuPelayanan: 0,
      dihitungDiBiaya: true,
      indukGabungan: '',
      statusData: 'belum_diketahui',
      catatan: 'Biaya otomatis masuk ke komponen BOP produksi apabila jumlah karyawan dan upah sudah diisi.'
    },

    // 3. Tenaga Kerja Nonproduksi – Kasir & Pelayanan (Tidak Masuk HPP Produksi)
    {
      id: 'tk-nonproduksi',
      pekerjaan: 'Karyawan Nonproduksi (Kasir & Pelayanan)',
      rincianTugas: 'Kasir, pelayanan pelanggan, menerima pesanan, mengantar pesanan, dan membersihkan meja pelanggan.',
      kategori: 'pelayanan',
      jumlah: null,
      upah: null,
      periode: 'harian',
      waktuKerja: '',
      produk: 'keduanya',
      persenKremes: 50,
      persenWaktuProduksi: 0,
      persenWaktuPelayanan: 100,
      dihitungDiBiaya: false,
      indukGabungan: '',
      statusData: 'belum_diketahui',
      catatan: 'Ditampilkan sebagai data terpisah dan tidak dimasukkan ke BTKL maupun BOP produksi.'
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
    version: 4,
    updatedAt: null,
    profil: {
      namaUsaha: 'Ayam Goreng Mas Anang',
      pemilik: 'Vera Adriani',
      alamat: 'Gang Sari Bunga No. 1, Kota Banjarmasin, Kalimantan Selatan 70236',
      tahunBerdiri: 2020,
      jumlahKaryawan: 9,
      jenisUsaha: 'Produksi makanan atau kuliner',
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
      porsiBopKeDuaProduk: 40,  // 40% x Rp180.000 = Rp72.000/hari -> Rp900/porsi
      bopMetode: 'proporsi_layak',
      bopPersenKremes: 20,
      bopPersenBakar: 20,
      catatanAlokasiBop: '80 porsi (40 kremes + 40 bakar) dari total estimasi 200 porsi/hari = 40%.',
      sharedPersenKremes: 50,
      sharedPersenBakar: 50
    },
    // DATA BBB LENGKAP (Seluruh harga pembelian & pemakaian dipisah dengan tepat!)
    bbb: [
      // Bahan Ayam & Nasi (keduanya, 80 porsi)
      { id: 'bbb-ayam', kelompok: 'Ayam & Nasi', nama: 'Ayam', qtyBeli: 1, satuanBeli: 'ekor', hargaBeli: 35000, qtyPakai: 80, satuanPakai: 'potong', faktorKonversi: 4, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Rp35.000/ekor menghasilkan 4 potong (Rp8.750/potong). 80 porsi = 20 ekor.' },
      { id: 'bbb-beras', kelompok: 'Ayam & Nasi', nama: 'Beras', qtyBeli: 1, satuanBeli: 'kg', hargaBeli: 20000, qtyPakai: 4800, satuanPakai: 'gram', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Rp20.000/kg, pemakaian 60 gram/porsi × 80 porsi = 4.800 gram (4,8 kg) → Rp1.200/porsi.' },

      // Bumbu Ungkep (total Rp38.000 untuk 80 porsi -> Rp475/porsi)
      { id: 'bbb-bu-bamer', kelompok: 'Bumbu Ungkep', nama: 'Bawang merah (ungkep)', qtyBeli: 250, satuanBeli: 'gram', hargaBeli: 9000, qtyPakai: 250, satuanPakai: 'gram', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Untuk 80 porsi bumbu ungkep.' },
      { id: 'bbb-bu-baput', kelompok: 'Bumbu Ungkep', nama: 'Bawang putih (ungkep)', qtyBeli: 200, satuanBeli: 'gram', hargaBeli: 10000, qtyPakai: 200, satuanPakai: 'gram', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Untuk 80 porsi bumbu ungkep.' },
      { id: 'bbb-bu-kunyit', kelompok: 'Bumbu Ungkep', nama: 'Kunyit (ungkep)', qtyBeli: 100, satuanBeli: 'gram', hargaBeli: 3000, qtyPakai: 100, satuanPakai: 'gram', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Untuk 80 porsi bumbu ungkep.' },
      { id: 'bbb-bu-ketumbar', kelompok: 'Bumbu Ungkep', nama: 'Ketumbar (ungkep)', qtyBeli: 50, satuanBeli: 'gram', hargaBeli: 2000, qtyPakai: 50, satuanPakai: 'gram', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Untuk 80 porsi bumbu ungkep.' },
      { id: 'bbb-bu-garam', kelompok: 'Bumbu Ungkep', nama: 'Garam (ungkep)', qtyBeli: 1, satuanBeli: 'paket', hargaBeli: 2000, qtyPakai: 1, satuanPakai: 'paket', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Untuk 80 porsi bumbu ungkep.' },
      { id: 'bbb-bu-msg', kelompok: 'Bumbu Ungkep', nama: 'MSG (ungkep)', qtyBeli: 1, satuanBeli: 'paket', hargaBeli: 2000, qtyPakai: 1, satuanPakai: 'paket', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Untuk 80 porsi bumbu ungkep.' },
      { id: 'bbb-bu-soda', kelompok: 'Bumbu Ungkep', nama: 'Baking soda (ungkep)', qtyBeli: 1, satuanBeli: 'paket', hargaBeli: 1000, qtyPakai: 1, satuanPakai: 'paket', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Untuk 80 porsi bumbu ungkep.' },
      { id: 'bbb-bu-kuning', kelompok: 'Bumbu Ungkep', nama: 'Bumbu kuning (ungkep)', qtyBeli: 1, satuanBeli: 'paket', hargaBeli: 3000, qtyPakai: 1, satuanPakai: 'paket', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Untuk 80 porsi bumbu ungkep.' },
      { id: 'bbb-bu-instan', kelompok: 'Bumbu Ungkep', nama: 'Bumbu instan (ungkep)', qtyBeli: 2, satuanBeli: 'sachet', hargaBeli: 6000, qtyPakai: 2, satuanPakai: 'sachet', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: '2 sachet @ Rp3.000 = Rp6.000 untuk 80 porsi.' },

      // Bahan Kremesan (Khusus Ayam Kremes + Nasi, 40 porsi, total Rp11.500 -> Rp287,50 ≈ Rp288/porsi)
      { id: 'bbb-kr-tapioka', kelompok: 'Bahan Kremesan', nama: 'Tepung tapioka', qtyBeli: 500, satuanBeli: 'gram', hargaBeli: 7500, qtyPakai: 500, satuanPakai: 'gram', faktorKonversi: null, produk: 'kremes', alokasiMode: 'auto', persenKremes: 100, statusData: 'konfirmasi', catatan: 'Khusus 40 porsi Ayam Kremes + Nasi.' },
      { id: 'bbb-kr-beras', kelompok: 'Bahan Kremesan', nama: 'Tepung beras', qtyBeli: 100, satuanBeli: 'gram', hargaBeli: 4000, qtyPakai: 100, satuanPakai: 'gram', faktorKonversi: null, produk: 'kremes', alokasiMode: 'auto', persenKremes: 100, statusData: 'konfirmasi', catatan: 'Khusus 40 porsi Ayam Kremes + Nasi.' },

      // Bumbu Ayam Bakar (Khusus Ayam Bakar + Nasi, 40 porsi, total Rp34.000 -> Rp850/porsi)
      { id: 'bbb-bk-bamer', kelompok: 'Bumbu Ayam Bakar', nama: 'Bawang merah (bakar)', qtyBeli: 1, satuanBeli: 'paket', hargaBeli: 9000, qtyPakai: 1, satuanPakai: 'paket', faktorKonversi: null, produk: 'bakar', alokasiMode: 'auto', persenKremes: 0, statusData: 'konfirmasi', catatan: 'Khusus 40 porsi Ayam Bakar.' },
      { id: 'bbb-bk-baput', kelompok: 'Bumbu Ayam Bakar', nama: 'Bawang putih (bakar)', qtyBeli: 1, satuanBeli: 'paket', hargaBeli: 5000, qtyPakai: 1, satuanPakai: 'paket', faktorKonversi: null, produk: 'bakar', alokasiMode: 'auto', persenKremes: 0, statusData: 'konfirmasi', catatan: 'Khusus 40 porsi Ayam Bakar.' },
      { id: 'bbb-bk-kemiri', kelompok: 'Bumbu Ayam Bakar', nama: 'Kemiri', qtyBeli: 1, satuanBeli: 'paket', hargaBeli: 2000, qtyPakai: 1, satuanPakai: 'paket', faktorKonversi: null, produk: 'bakar', alokasiMode: 'auto', persenKremes: 0, statusData: 'konfirmasi', catatan: '' },
      { id: 'bbb-bk-ketumbar', kelompok: 'Bumbu Ayam Bakar', nama: 'Ketumbar (bakar)', qtyBeli: 1, satuanBeli: 'paket', hargaBeli: 1000, qtyPakai: 1, satuanPakai: 'paket', faktorKonversi: null, produk: 'bakar', alokasiMode: 'auto', persenKremes: 0, statusData: 'konfirmasi', catatan: '' },
      { id: 'bbb-bk-kunyit', kelompok: 'Bumbu Ayam Bakar', nama: 'Kunyit (bakar)', qtyBeli: 1, satuanBeli: 'paket', hargaBeli: 1000, qtyPakai: 1, satuanPakai: 'paket', faktorKonversi: null, produk: 'bakar', alokasiMode: 'auto', persenKremes: 0, statusData: 'konfirmasi', catatan: '' },
      { id: 'bbb-bk-jahe', kelompok: 'Bumbu Ayam Bakar', nama: 'Jahe', qtyBeli: 1, satuanBeli: 'paket', hargaBeli: 1000, qtyPakai: 1, satuanPakai: 'paket', faktorKonversi: null, produk: 'bakar', alokasiMode: 'auto', persenKremes: 0, statusData: 'konfirmasi', catatan: '' },
      { id: 'bbb-bk-lengkuas', kelompok: 'Bumbu Ayam Bakar', nama: 'Lengkuas', qtyBeli: 1, satuanBeli: 'paket', hargaBeli: 1000, qtyPakai: 1, satuanPakai: 'paket', faktorKonversi: null, produk: 'bakar', alokasiMode: 'auto', persenKremes: 0, statusData: 'konfirmasi', catatan: '' },
      { id: 'bbb-bk-kecap', kelompok: 'Bumbu Ayam Bakar', nama: 'Kecap', qtyBeli: 1, satuanBeli: 'botol', hargaBeli: 18000, qtyPakai: 0.5, satuanPakai: 'botol', faktorKonversi: null, produk: 'bakar', alokasiMode: 'auto', persenKremes: 0, statusData: 'konfirmasi', catatan: 'Beli 1 botol Rp18.000, pakai 0,5 botol (Rp9.000), sisa 0,5 botol.' },
      { id: 'bbb-bk-gula', kelompok: 'Bumbu Ayam Bakar', nama: 'Gula merah', qtyBeli: 1, satuanBeli: 'paket', hargaBeli: 2000, qtyPakai: 1, satuanPakai: 'paket', faktorKonversi: null, produk: 'bakar', alokasiMode: 'auto', persenKremes: 0, statusData: 'konfirmasi', catatan: '' },
      { id: 'bbb-bk-garam', kelompok: 'Bumbu Ayam Bakar', nama: 'Garam (bakar)', qtyBeli: 1, satuanBeli: 'paket', hargaBeli: 2000, qtyPakai: 1, satuanPakai: 'paket', faktorKonversi: null, produk: 'bakar', alokasiMode: 'auto', persenKremes: 0, statusData: 'konfirmasi', catatan: '' },
      { id: 'bbb-bk-penyedap', kelompok: 'Bumbu Ayam Bakar', nama: 'Penyedap (bakar)', qtyBeli: 1, satuanBeli: 'paket', hargaBeli: 1000, qtyPakai: 1, satuanPakai: 'paket', faktorKonversi: null, produk: 'bakar', alokasiMode: 'auto', persenKremes: 0, statusData: 'konfirmasi', catatan: '' },

      // Pelengkap per porsi (total Rp1.250/porsi × 80 porsi = Rp100.000)
      { id: 'bbb-pl-tahu', kelompok: 'Pelengkap', nama: 'Tahu pong', qtyBeli: 1, satuanBeli: 'porsi', hargaBeli: 250, qtyPakai: 80, satuanPakai: 'porsi', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Rp250/porsi.' },
      { id: 'bbb-pl-timun', kelompok: 'Pelengkap', nama: 'Timun', qtyBeli: 1, satuanBeli: 'porsi', hargaBeli: 300, qtyPakai: 80, satuanPakai: 'porsi', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Rp300/porsi.' },
      { id: 'bbb-pl-kol', kelompok: 'Pelengkap', nama: 'Kol', qtyBeli: 1, satuanBeli: 'porsi', hargaBeli: 200, qtyPakai: 80, satuanPakai: 'porsi', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Rp200/porsi.' },
      { id: 'bbb-pl-sambal', kelompok: 'Pelengkap', nama: 'Sambal', qtyBeli: 1, satuanBeli: 'porsi', hargaBeli: 500, qtyPakai: 80, satuanPakai: 'porsi', faktorKonversi: null, produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50, statusData: 'konfirmasi', catatan: 'Rp500/porsi.' },

      // Minyak Goreng (Rp18.000/liter)
      { id: 'bbb-my-kremes', kelompok: 'Minyak Goreng', nama: 'Minyak goreng (Ayam Kremes)', qtyBeli: 1, satuanBeli: 'liter', hargaBeli: 18000, qtyPakai: 1.5, satuanPakai: 'liter', faktorKonversi: null, produk: 'kremes', alokasiMode: 'auto', persenKremes: 100, statusData: 'konfirmasi', catatan: 'Rp18.000/liter × 1,5 liter = Rp27.000 untuk 40 porsi (Rp675/porsi).' },
      { id: 'bbb-my-bakar', kelompok: 'Minyak Goreng', nama: 'Minyak goreng (Ayam Bakar)', qtyBeli: 1, satuanBeli: 'liter', hargaBeli: 18000, qtyPakai: 10000 / 18000, satuanPakai: 'liter', faktorKonversi: null, produk: 'bakar', alokasiMode: 'auto', persenKremes: 0, statusData: 'konfirmasi', catatan: 'Setara Rp250/porsi × 40 porsi = Rp10.000 (~0,56 liter).' }
    ],
    // Tenaga Kerja — 3 Kategori Sederhana: BTKL (Karyawan Produksi), TK Tidak Langsung (BOP), & TK Nonproduksi
    // Hanya data terkonfirmasi (Karyawan Produksi: 1 orang × Rp60.000/hari) yang terisi; lainnya belum diketahui.
    laborMigratedV6: true,
    btkl: createDefaultLaborJobs(),
    // BOP — LPG 5×20.000 = 100.000, Air 50.000, Listrik 30.000 -> Total 180.000/hari, alokasi 40% = 72.000/hari -> Rp900/porsi
    bop: [
      { id: 'bop-lpg', nama: 'Gas LPG (5 tabung × Rp20.000)', nominal: 100000, periode: 'harian', wajib: true, statusData: 'konfirmasi', catatan: '5 tabung × Rp20.000 = Rp100.000/hari.' },
      { id: 'bop-air', nama: 'Air', nominal: 50000, periode: 'harian', wajib: true, statusData: 'konfirmasi', catatan: 'Rp50.000/hari.' },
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
    // Nilai acuan perhitungan manual untuk uji banding
    ujiManual: {
      kremes: 13838,
      bakar: 13975,
      catatan: 'Acuan perhitungan manual UAS Akuntansi Biaya (40 porsi Ayam Kremes & 40 porsi Ayam Bakar).'
    },
    customUnits: []
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    const def = createDefaultState();
    return {
      ...def,
      ...parsed,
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
