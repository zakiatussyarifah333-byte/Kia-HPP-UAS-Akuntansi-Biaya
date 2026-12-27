/* =========================================================
   calc.js — Mesin Konversi Satuan, Alokasi & HPP Otomatis
   KIA HPP — Ayam Goreng Mas Anang (2 Produk Fokus)
   ========================================================= */

function convertPeriodeAmount(amount, fromPeriode, toPeriode, hariKerjaBulan = 30) {
  if (!isFilled(amount)) return null;
  const workDays = Number(hariKerjaBulan) > 0 ? Number(hariKerjaBulan) : 30;
  const daysMap = { harian: 1, mingguan: 7, bulanan: workDays };
  return (Number(amount) / (daysMap[fromPeriode] || 1)) * (daysMap[toPeriode] || 1);
}

function getUnitConversionFactor(satuanBeli, satuanPakai, customFactor = null) {
  const from = String(satuanBeli || '').trim().toLowerCase();
  const to = String(satuanPakai || '').trim().toLowerCase();
  if (!from || !to) return { factor: 1, source: 'same', needsCustom: false };
  if (from === to) return { factor: 1, source: 'same', needsCustom: false };
  const key = `${from}->${to}`;
  if (UNIT_CONVERSION_MAP[key] !== undefined) {
    return { factor: UNIT_CONVERSION_MAP[key], source: 'auto', needsCustom: false };
  }
  if (isPositive(customFactor)) {
    return { factor: Number(customFactor), source: 'custom', needsCustom: false };
  }
  return { factor: null, source: 'missing', needsCustom: true };
}

function calculateBBBLine(item) {
  const buyOk = isPositive(item.qtyBeli) && isFilled(item.hargaBeli);
  const useOk = isFilled(item.qtyPakai);
  const conv = getUnitConversionFactor(item.satuanBeli, item.satuanPakai, item.faktorKonversi);

  const hargaPerSatuanBeli = buyOk ? Number(item.hargaBeli) / Number(item.qtyBeli) : null;
  const hargaPerSatuanPakai = (buyOk && conv.factor !== null && conv.factor > 0)
    ? hargaPerSatuanBeli / conv.factor
    : null;
  const biayaPemakaian = (hargaPerSatuanPakai !== null && useOk)
    ? hargaPerSatuanPakai * Number(item.qtyPakai)
    : null;

  const sisaDalamSatuanBeli = (buyOk && useOk && conv.factor !== null && conv.factor > 0)
    ? Number(item.qtyBeli) - (Number(item.qtyPakai) / conv.factor)
    : null;

  const complete = biayaPemakaian !== null;
  return {
    ...item,
    buyOk,
    useOk,
    conv,
    hargaPerSatuanBeli,
    hargaPerSatuanPakai,
    biayaPemakaian,
    sisaDalamSatuanBeli,
    complete
  };
}

function getActiveProduksiFor(state, produkId) {
  const list = (state.produksi || []).filter(p => p.produkId === produkId);
  if (list.length === 0) return null;
  const selectedId = produkId === 'kremes' ? state.selectedProduksiKremesId : state.selectedProduksiBakarId;
  if (selectedId) {
    const found = list.find(p => p.id === selectedId);
    if (found) return found;
  }
  const sorted = [...list].sort((a, b) => String(b.tanggal || '').localeCompare(String(a.tanggal || '')));
  return sorted[0];
}

function getSharedSplit(state, unitKremes, unitBakar) {
  const al = state.alokasi || {};
  if (al.metodeBersama === 'persen_manual') {
    const pk = isFilled(al.sharedPersenKremes) ? Number(al.sharedPersenKremes) : 50;
    const pb = isFilled(al.sharedPersenBakar) ? Number(al.sharedPersenBakar) : (100 - pk);
    const total = pk + pb;
    if (total > 0) return { kremes: pk / total, bakar: pb / total, label: `Manual ${formatNumber(pk, 1)}% / ${formatNumber(pb, 1)}%` };
  }
  const uk = unitKremes || 0;
  const ub = unitBakar || 0;
  const tot = uk + ub;
  if (tot > 0) {
    return {
      kremes: uk / tot,
      bakar: ub / tot,
      label: `Proporsi layak jual (${formatNumber((uk / tot) * 100, 1)}% / ${formatNumber((ub / tot) * 100, 1)}%)`
    };
  }
  return { kremes: null, bakar: null, label: 'Menunggu jumlah layak jual kedua produk' };
}

function calculateHPP(state) {
  const basis = state.profil.basisPeriode || 'harian';
  const workDays = Number(state.profil.hariKerjaBulan) || 30;
  const al = state.alokasi || {};

  // 1. Produksi aktif per produk (pakai jumlahLayakJual sebagai pembagi HPP!)
  const prodKremes = getActiveProduksiFor(state, 'kremes');
  const prodBakar = getActiveProduksiFor(state, 'bakar');

  const unitLayakKremes = prodKremes && isPositive(prodKremes.jumlahLayakJual) ? Number(prodKremes.jumlahLayakJual) : null;
  const unitLayakBakar = prodBakar && isPositive(prodBakar.jumlahLayakJual) ? Number(prodBakar.jumlahLayakJual) : null;
  const totalUnitLayak = (unitLayakKremes || 0) + (unitLayakBakar || 0);

  const sharedSplit = getSharedSplit(state, unitLayakKremes, unitLayakBakar);

  // 2. Data Bahan Baku (BBB)
  const bbbRows = (state.bbb || []).map(raw => {
    const calc = calculateBBBLine(raw);
    let shareK = 0;
    let shareB = 0;
    let allocReady = true;

    if (calc.produk === 'kremes') {
      shareK = 1; shareB = 0;
    } else if (calc.produk === 'bakar') {
      shareK = 0; shareB = 1;
    } else {
      if (calc.alokasiMode === 'manual' && isFilled(calc.persenKremes)) {
        const pk = Math.min(100, Math.max(0, Number(calc.persenKremes))) / 100;
        shareK = pk;
        shareB = 1 - pk;
      } else if (sharedSplit.kremes !== null) {
        shareK = sharedSplit.kremes;
        shareB = sharedSplit.bakar;
      } else {
        shareK = null; shareB = null; allocReady = false;
      }
    }

    const biayaKremes = (calc.complete && shareK !== null) ? calc.biayaPemakaian * shareK : (shareK === 0 ? 0 : null);
    const biayaBakar = (calc.complete && shareB !== null) ? calc.biayaPemakaian * shareB : (shareB === 0 ? 0 : null);

    return { ...calc, shareK, shareB, allocReady, biayaKremes, biayaBakar };
  });

  const bbbTotalPembelian = bbbRows.reduce((s, r) => s + (isFilled(r.hargaBeli) ? Number(r.hargaBeli) : 0), 0);
  const bbbTotalPemakaian = bbbRows.reduce((s, r) => s + (r.biayaPemakaian || 0), 0);
  const bbbCompleteCount = bbbRows.filter(r => r.complete).length;

  const bbbRowsKremes = bbbRows.filter(r => r.produk === 'kremes' || r.produk === 'keduanya');
  const bbbRowsBakar = bbbRows.filter(r => r.produk === 'bakar' || r.produk === 'keduanya');

  const bbbMissingKremes = bbbRowsKremes.filter(r => !r.complete || !r.allocReady);
  const bbbMissingBakar = bbbRowsBakar.filter(r => !r.complete || !r.allocReady);

  const bbbKremesComplete = bbbRowsKremes.length > 0 && bbbMissingKremes.length === 0;
  const bbbBakarComplete = bbbRowsBakar.length > 0 && bbbMissingBakar.length === 0;

  const bbbTotalKremes = bbbRowsKremes.reduce((s, r) => s + (r.biayaKremes || 0), 0);
  const bbbTotalBakar = bbbRowsBakar.reduce((s, r) => s + (r.biayaBakar || 0), 0);

  // Ringkasan BBB per sub-kelompok untuk tampilan breakdown rapi
  const groupSum = (rows, key, predicate) => rows.filter(predicate).reduce((s, r) => s + (r[key] || 0), 0);
  const breakdownKremesBBB = {
    ayam: groupSum(bbbRowsKremes, 'biayaKremes', r => r.nama.toLowerCase() === 'ayam'),
    beras: groupSum(bbbRowsKremes, 'biayaKremes', r => r.nama.toLowerCase().includes('beras') && r.kelompok === 'Ayam & Nasi'),
    pelengkap: groupSum(bbbRowsKremes, 'biayaKremes', r => r.kelompok === 'Pelengkap'),
    kremesan: groupSum(bbbRowsKremes, 'biayaKremes', r => r.kelompok === 'Bahan Kremesan'),
    bumbuUngkep: groupSum(bbbRowsKremes, 'biayaKremes', r => r.kelompok === 'Bumbu Ungkep'),
    minyak: groupSum(bbbRowsKremes, 'biayaKremes', r => r.kelompok === 'Minyak Goreng'),
    lainnya: groupSum(bbbRowsKremes, 'biayaKremes', r => r.kelompok === 'Lainnya')
  };
  const breakdownBakarBBB = {
    ayam: groupSum(bbbRowsBakar, 'biayaBakar', r => r.nama.toLowerCase() === 'ayam'),
    beras: groupSum(bbbRowsBakar, 'biayaBakar', r => r.nama.toLowerCase().includes('beras') && r.kelompok === 'Ayam & Nasi'),
    pelengkap: groupSum(bbbRowsBakar, 'biayaBakar', r => r.kelompok === 'Pelengkap'),
    bumbuBakar: groupSum(bbbRowsBakar, 'biayaBakar', r => r.kelompok === 'Bumbu Ayam Bakar'),
    bumbuUngkep: groupSum(bbbRowsBakar, 'biayaBakar', r => r.kelompok === 'Bumbu Ungkep'),
    minyak: groupSum(bbbRowsBakar, 'biayaBakar', r => r.kelompok === 'Minyak Goreng'),
    lainnya: groupSum(bbbRowsBakar, 'biayaBakar', r => r.kelompok === 'Lainnya')
  };

  // 3. Data Tenaga Kerja — 3 Klasifikasi:
  //    A. 'langsung'           -> BTKL (masuk HPP sesuai % waktu produksi & alokasi produk)
  //    B. 'tidak_langsung_bop' -> BOP (masuk BOP sesuai % waktu produksi)
  //    C. 'pelayanan'          -> Non-HPP (TIDAK masuk BTKL maupun BOP produksi)
  const porsiBtklDua = isFilled(al.porsiBtklKeDuaProduk) ? Number(al.porsiBtklKeDuaProduk) : 100;
  const ratioBtklDua = Math.min(100, Math.max(0, porsiBtklDua)) / 100;

  const btklRows = (state.btkl || []).map(rawRow => {
    const row = normalizeLaborRow(rawRow);
    const catMeta = getLaborCategoryMeta(row.kategori);
    const filled = isFilled(row.jumlah) && isFilled(row.upah);
    const totalAsli = filled ? Number(row.jumlah) * Number(row.upah) : null;
    const totalBasis = filled ? convertPeriodeAmount(totalAsli, row.periode, basis, workDays) : null;
    const isDuplicate = !row.dihitungDiBiaya && row.kategori !== 'pelayanan';

    // Alokasi waktu kerja: untuk 'pelayanan' dikunci 0% produksi / 100% pelayanan
    const prodPct = row.kategori === 'pelayanan' ? 0 : row.persenWaktuProduksi;
    const plyPct = row.kategori === 'pelayanan' ? 100 : Math.max(0, 100 - prodPct);

    const masukBTKL = (row.kategori === 'langsung' && filled && row.dihitungDiBiaya)
      ? totalBasis * (prodPct / 100)
      : 0;
    const masukBOP = (row.kategori === 'tidak_langsung_bop' && filled && row.dihitungDiBiaya)
      ? totalBasis * (prodPct / 100)
      : 0;
    const masukPelayanan = (filled && (row.kategori === 'pelayanan' || row.dihitungDiBiaya))
      ? totalBasis * (plyPct / 100)
      : 0;

    let shareK = 0;
    let shareB = 0;
    let allocReady = true;
    if (row.kategori === 'langsung') {
      if (row.produk === 'kremes') {
        shareK = ratioBtklDua; shareB = 0;
      } else if (row.produk === 'bakar') {
        shareK = 0; shareB = ratioBtklDua;
      } else if (isFilled(row.persenKremes) && al.metodeBersama === 'persen_manual') {
        const pk = Math.min(100, Math.max(0, Number(row.persenKremes))) / 100;
        shareK = ratioBtklDua * pk; shareB = ratioBtklDua * (1 - pk);
      } else if (sharedSplit.kremes !== null) {
        shareK = ratioBtklDua * sharedSplit.kremes;
        shareB = ratioBtklDua * sharedSplit.bakar;
      } else {
        shareK = null; shareB = null; allocReady = false;
      }
    }

    const biayaKremes = (row.kategori === 'langsung' && filled && row.dihitungDiBiaya && shareK !== null)
      ? masukBTKL * shareK
      : 0;
    const biayaBakar = (row.kategori === 'langsung' && filled && row.dihitungDiBiaya && shareB !== null)
      ? masukBTKL * shareB
      : 0;

    return {
      ...row,
      catMeta,
      filled,
      isDuplicate,
      prodPct,
      plyPct,
      totalAsli,
      totalBasis,
      masukBTKL,
      masukBOP,
      masukPelayanan,
      shareK,
      shareB,
      allocReady,
      biayaKremes,
      biayaBakar
    };
  });

  const tkLangsung = btklRows.filter(r => r.kategori === 'langsung');
  const tkTidakLangsungBOP = btklRows.filter(r => r.kategori === 'tidak_langsung_bop');
  const tkPelayanan = btklRows.filter(r => r.kategori === 'pelayanan');
  // Compat alias for legacy consumers
  const tkTidakLangsung = [...tkTidakLangsungBOP, ...tkPelayanan];

  const tkLangsungCountedK = tkLangsung.filter(r => r.filled && r.dihitungDiBiaya && r.allocReady && (r.produk === 'kremes' || r.produk === 'keduanya'));
  const tkLangsungCountedB = tkLangsung.filter(r => r.filled && r.dihitungDiBiaya && r.allocReady && (r.produk === 'bakar' || r.produk === 'keduanya'));

  // Jika belum ada 1 pun BTKL terisi & dihitung untuk produk tersebut, status dianggap belum lengkap
  const btklMissingKremes = tkLangsungCountedK.length === 0 ? tkLangsung.filter(r => r.produk === 'kremes' || r.produk === 'keduanya') : [];
  const btklMissingBakar = tkLangsungCountedB.length === 0 ? tkLangsung.filter(r => r.produk === 'bakar' || r.produk === 'keduanya') : [];

  const btklAllFilled = tkLangsungCountedK.length > 0 && tkLangsungCountedB.length > 0;
  const btklKremesComplete = tkLangsungCountedK.length > 0;
  const btklBakarComplete = tkLangsungCountedB.length > 0;

  const totalBTKLPool = tkLangsung.reduce((s, r) => s + (r.masukBTKL || 0), 0);
  const totalBTKLAlokasiDua = tkLangsung.reduce((s, r) => s + (r.biayaKremes || 0) + (r.biayaBakar || 0), 0);
  const totalTKTLBOP = tkTidakLangsungBOP.reduce((s, r) => s + (r.masukBOP || 0), 0);
  const totalPelayanan = btklRows.reduce((s, r) => s + (r.masukPelayanan || 0), 0);
  const totalTKTLPool = totalTKTLBOP + totalPelayanan;

  const btklTotalKremes = tkLangsung.reduce((s, r) => s + (r.biayaKremes || 0), 0);
  const btklTotalBakar = tkLangsung.reduce((s, r) => s + (r.biayaBakar || 0), 0);

  // Jumlah karyawan yang dihitung (tidak menghitung ganda baris gabungan)
  const hcLangsung = tkLangsung.reduce((s, r) => s + (r.dihitungDiBiaya && isFilled(r.jumlah) ? Number(r.jumlah) : 0), 0);
  const hcBopIndirect = tkTidakLangsungBOP.reduce((s, r) => s + (r.dihitungDiBiaya && isFilled(r.jumlah) ? Number(r.jumlah) : 0), 0);
  const hcPelayanan = tkPelayanan.reduce((s, r) => s + (isFilled(r.jumlah) ? Number(r.jumlah) : 0), 0);
  const hcTidakLangsung = hcBopIndirect + hcPelayanan;

  // 4. Biaya Overhead Pabrik (BOP) — Otomatis menambahkan Tenaga Kerja Tidak Langsung (BOP) jika diisi
  const bopRows = (state.bop || []).map(row => {
    const filled = isFilled(row.nominal);
    const totalBasis = filled ? convertPeriodeAmount(row.nominal, row.periode, basis, workDays) : null;
    return { ...row, filled, totalBasis };
  });

  const bopWajib = bopRows.filter(r => r.wajib);
  const bopWajibMissing = bopWajib.filter(r => !r.filled);
  const bopFilledCount = bopRows.filter(r => r.filled).length;
  const totalBOPNonTK = bopRows.reduce((s, r) => s + (r.totalBasis || 0), 0);
  const totalBOPPool = totalBOPNonTK + totalTKTLBOP;
  const bopDataComplete = (bopFilledCount > 0 || totalTKTLBOP > 0) && bopWajibMissing.length === 0;

  let bopShareK = null;
  let bopShareB = null;
  let bopAllocReady = false;
  let bopAllocLabel = 'Belum ditetapkan';
  let totalBOPAlokasiDua = null;

  if (al.bopMetode === 'persen_manual') {
    const pk = isFilled(al.bopPersenKremes) ? Number(al.bopPersenKremes) : null;
    const pb = isFilled(al.bopPersenBakar) ? Number(al.bopPersenBakar) : null;
    if (pk !== null && pb !== null && (pk + pb) <= 100 && (pk + pb) >= 0) {
      bopShareK = pk / 100;
      bopShareB = pb / 100;
      bopAllocReady = true;
      totalBOPAlokasiDua = totalBOPPool * (bopShareK + bopShareB);
      bopAllocLabel = `Persentase manual: Kremes ${formatNumber(pk, 1)}%, Bakar ${formatNumber(pb, 1)}%`;
    } else {
      bopAllocLabel = 'Isi persentase BOP Kremes & Bakar (maks 100%)';
    }
  } else {
    const porsiDua = isFilled(al.porsiBopKeDuaProduk) ? Number(al.porsiBopKeDuaProduk) : null;
    if (porsiDua !== null && porsiDua >= 0 && porsiDua <= 100 && totalUnitLayak > 0) {
      const ratioDua = porsiDua / 100;
      bopShareK = ratioDua * ((unitLayakKremes || 0) / totalUnitLayak);
      bopShareB = ratioDua * ((unitLayakBakar || 0) / totalUnitLayak);
      totalBOPAlokasiDua = totalBOPPool * ratioDua;
      bopAllocReady = true;
      bopAllocLabel = `${formatNumber(porsiDua, 1)}% BOP UMKM (${formatRupiahExact(totalBOPAlokasiDua)}) dibagi proporsional unit layak jual`;
    } else if (porsiDua === null) {
      bopAllocLabel = 'Tetapkan porsi (%) BOP yang dibebankan ke 2 produk';
    } else {
      bopAllocLabel = 'Menunggu jumlah produk layak jual';
    }
  }

  const bopTotalKremes = (bopDataComplete && bopAllocReady) ? totalBOPPool * bopShareK : null;
  const bopTotalBakar = (bopDataComplete && bopAllocReady) ? totalBOPPool * bopShareB : null;
  const bopKremesComplete = bopDataComplete && bopAllocReady;
  const bopBakarComplete = bopDataComplete && bopAllocReady;

  // 5. Hasil Per Produk
  const pKremesObj = state.produk.find(p => p.id === 'kremes') || { id: 'kremes', nama: 'Ayam Kremes + Nasi', hargaJual: 17000 };
  const pBakarObj = state.produk.find(p => p.id === 'bakar') || { id: 'bakar', nama: 'Ayam Bakar + Nasi', hargaJual: 18000 };

  function buildProductResult(prodObj, prodRec, unitLayak, bbbOk, bbbTot, bbbMiss, bbbBreak, btklOk, btklTot, btklMiss, bopOk, bopTot) {
    const missing = [];
    if (!bbbOk) missing.push(`BBB belum lengkap (${bbbMiss.length} bahan)`);
    if (!btklOk) missing.push(`BTKL belum lengkap (${btklMiss.length} posisi)`);
    if (!bopDataComplete) missing.push(`BOP wajib belum lengkap (${bopWajibMissing.length} item)`);
    else if (!bopAllocReady) missing.push('Dasar alokasi BOP belum ditetapkan');
    if (unitLayak === null) missing.push('Jumlah produk layak jual belum diisi');

    const complete = bbbOk && btklOk && bopOk && unitLayak !== null;
    const totalBiayaProduksi = complete ? (bbbTot + btklTot + bopTot) : null;

    const hppExact = complete ? totalBiayaProduksi / unitLayak : null;
    const hppRupiah = hppExact !== null ? Math.round(hppExact) : null;
    const hppRound500 = hppExact !== null ? roundUpTo(hppExact, 500) : null;
    const hppRound1000 = hppExact !== null ? roundNearest(hppExact, 1000) : null;

    const hargaJual = isFilled(prodObj.hargaJual) ? Number(prodObj.hargaJual) : null;
    const labaKotor = (hppRupiah !== null && hargaJual !== null) ? (hargaJual - hppRupiah) : null;
    const labaExact = (hppExact !== null && hargaJual !== null) ? (hargaJual - hppExact) : null;
    const marginPersen = (labaExact !== null && hargaJual > 0) ? (labaExact / hargaJual) * 100 : null;

    // Uji manual dibandingkan dengan HPP rupiah bulat maupun eksak (toleransi < Rp1)
    const manualVal = isFilled((state.ujiManual || {})[prodObj.id]) ? Number(state.ujiManual[prodObj.id]) : null;
    const manualDiff = (hppRupiah !== null && manualVal !== null) ? (hppRupiah - manualVal) : null;
    const manualMatch = manualDiff !== null ? Math.abs(manualDiff) < 1 : null;

    return {
      ...prodObj,
      prodRec,
      unitLayak,
      bbbOk, bbbTot, bbbBreak,
      btklOk, btklTot,
      bopOk, bopTot,
      bbbPerPorsi: (bbbOk && unitLayak) ? bbbTot / unitLayak : null,
      btklPerPorsi: (btklOk && unitLayak) ? btklTot / unitLayak : null,
      bopPerPorsi: (bopOk && unitLayak) ? bopTot / unitLayak : null,
      missing,
      complete,
      totalBiayaProduksi,
      hppExact,
      hppRupiah,
      hppRound500,
      hppRound1000,
      hargaJual,
      labaKotor,
      labaExact,
      marginPersen,
      manualVal,
      manualDiff,
      manualMatch
    };
  }

  const kremes = buildProductResult(
    pKremesObj, prodKremes, unitLayakKremes,
    bbbKremesComplete, bbbTotalKremes, bbbMissingKremes, breakdownKremesBBB,
    btklKremesComplete, btklTotalKremes, btklMissingKremes,
    bopKremesComplete, bopTotalKremes
  );

  const bakar = buildProductResult(
    pBakarObj, prodBakar, unitLayakBakar,
    bbbBakarComplete, bbbTotalBakar, bbbMissingBakar, breakdownBakarBBB,
    btklBakarComplete, btklTotalBakar, btklMissingBakar,
    bopBakarComplete, bopTotalBakar
  );

  const bbbPilarComplete = bbbKremesComplete && bbbBakarComplete;
  const btklPilarComplete = btklKremesComplete && btklBakarComplete;
  const bopPilarComplete = bopDataComplete && bopAllocReady;
  const prodPilarComplete = unitLayakKremes !== null && unitLayakBakar !== null;

  const completedSteps = [bbbPilarComplete, btklPilarComplete, bopPilarComplete, prodPilarComplete].filter(Boolean).length;
  const bothComplete = kremes.complete && bakar.complete;
  const anyComplete = kremes.complete || bakar.complete;

  return {
    basis,
    workDays,
    sharedSplit,
    bbb: {
      rows: bbbRows,
      rowsKremes: bbbRowsKremes,
      rowsBakar: bbbRowsBakar,
      totalPembelian: bbbTotalPembelian,
      totalPemakaian: bbbTotalPemakaian,
      completeCount: bbbCompleteCount,
      totalCount: bbbRows.length,
      kremesComplete: bbbKremesComplete,
      bakarComplete: bbbBakarComplete
    },
    btkl: {
      rows: btklRows,
      langsung: tkLangsung,
      tidakLangsungBOP: tkTidakLangsungBOP,
      pelayanan: tkPelayanan,
      tidakLangsung: tkTidakLangsung,
      porsiDuaProduk: porsiBtklDua,
      totalPool: totalBTKLPool,
      totalAlokasiDua: totalBTKLAlokasiDua,
      totalTKTLBOP,
      totalPelayanan,
      totalTidakLangsung: totalTKTLPool,
      hcLangsung,
      hcBopIndirect,
      hcPelayanan,
      hcTidakLangsung,
      hcTotal: hcLangsung + hcBopIndirect + hcPelayanan,
      allFilled: btklAllFilled,
      kremesComplete: btklKremesComplete,
      bakarComplete: btklBakarComplete,
      filledLangsungCount: tkLangsung.filter(r => r.filled).length,
      filledBopCount: tkTidakLangsungBOP.filter(r => r.filled).length,
      filledPelayananCount: tkPelayanan.filter(r => r.filled).length
    },
    bop: {
      rows: bopRows,
      wajibCount: bopWajib.length,
      wajibFilledCount: bopWajib.length - bopWajibMissing.length,
      wajibMissing: bopWajibMissing,
      filledCount: bopFilledCount,
      totalCount: bopRows.length,
      totalNonTK: totalBOPNonTK,
      totalTKTL: totalTKTLBOP,
      totalPool: totalBOPPool,
      totalAlokasiDua: totalBOPAlokasiDua,
      dataComplete: bopDataComplete,
      allocReady: bopAllocReady,
      allocLabel: bopAllocLabel,
      shareK: bopShareK,
      shareB: bopShareB
    },
    produksi: {
      kremes: prodKremes,
      bakar: prodBakar,
      unitLayakKremes,
      unitLayakBakar,
      totalUnitLayak
    },
    kremes,
    bakar,
    completedSteps,
    bothComplete,
    anyComplete
  };
}
