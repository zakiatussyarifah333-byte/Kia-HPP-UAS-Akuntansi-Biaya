/* =========================================================
   app.js — Logika Utama & Renderer KIA HPP (Final Lengkap)
   UMKM Ayam Goreng Mas Anang
   - 46 Menu UMKM dipulihkan lengkap
   - Fokus HPP: Ayam Kremes + Nasi & Ayam Bakar + Nasi
   - Tema Navy Blue & Putih dipertahankan
   ========================================================= */

let state = loadState();
let currentPage = 'dashboard';
let menuCatFilter = 'all';
let menuSearch = '';
let bbbProdukFilter = 'all';
let bbbGroupFilter = 'all';
let bbbSearch = '';

const PAGE_META = {
  dashboard: { title: 'Dashboard', subtitle: 'Ringkasan HPP Ayam Goreng Mas Anang, 46 menu & 2 produk fokus' },
  profil: { title: 'Profil UMKM', subtitle: 'Identitas Warung Makan Mas Anang & harga jual 2 produk fokus' },
  'daftar-menu': { title: 'Daftar Menu UMKM', subtitle: 'Seluruh 46 menu resmi UMKM (fokus HPP hanya 2 produk)' },
  bbb: { title: 'Data Bahan Baku', subtitle: 'Rincian lengkap pembelian, pemakaian & konversi satuan BBB' },
  btkl: { title: 'Data Tenaga Kerja', subtitle: '3 kategori: Karyawan Produksi (BTKL), TK Tidak Langsung (BOP) & TK Nonproduksi' },
  bop: { title: 'Biaya Overhead Pabrik', subtitle: 'LPG, Air, Listrik, TK Tidak Langsung (BOP) & alokasi biaya bersama' },
  produksi: { title: 'Data Produksi', subtitle: '40 porsi Ayam Kremes & 40 porsi Ayam Bakar (dapat diubah)' },
  hpp: { title: 'Perhitungan HPP', subtitle: 'Rincian otomatis HPP Ayam Kremes + Nasi & Ayam Bakar + Nasi' },
  laporan: { title: 'Hasil Perhitungan & Laporan', subtitle: 'Dokumentasi tugas UAS Akuntansi Biaya siap cetak PDF' }
};

// ============ Auth Guard & Role Helpers ============
function requireAdminAction() {
  if (!isAuthenticated()) {
    showLoginScreen();
    return false;
  }
  if (!canEditData()) {
    showToast('Akses terbatas: akun Pemilik hanya dapat melihat data dan mencetak laporan.', 'warn');
    return false;
  }
  return true;
}

function renderReadOnlyBanner() {
  if (canEditData()) return '';
  return `
    <div class="callout readonly-banner">
      ${icon('shield')}
      <div class="callout-body">
        <strong>Mode Lihat Saja (Pemilik):</strong> Anda dapat meninjau dashboard, rincian biaya produksi, hasil perhitungan HPP, serta mencetak laporan PDF/CSV. Perubahan data hanya dapat dilakukan oleh akun <strong>Admin</strong>.
      </div>
    </div>
  `;
}

function showLoginScreen() {
  document.body.classList.add('auth-locked');
  const loginScreen = document.getElementById('loginScreen');
  const appShell = document.getElementById('appShell');
  if (loginScreen) loginScreen.hidden = false;
  if (appShell) appShell.hidden = true;
  closeModal();
  closeConfirm();
  closeSidebar();

  const errEl = document.getElementById('loginError');
  if (errEl) errEl.hidden = true;

  const passInput = document.getElementById('loginPassword');
  const toggleBtn = document.getElementById('togglePasswordBtn');
  const toggleIcon = document.getElementById('togglePasswordIcon');
  if (passInput) {
    passInput.value = '';
    passInput.type = 'password';
  }
  if (toggleBtn) {
    toggleBtn.setAttribute('aria-pressed', 'false');
    toggleBtn.setAttribute('aria-label', 'Tampilkan password');
  }
  if (toggleIcon) toggleIcon.innerHTML = icon('eye');

  const userInput = document.getElementById('loginUsername');
  if (userInput) {
    setTimeout(() => userInput.focus(), 60);
  }
}

function enterAuthenticatedApp() {
  const session = getAuthSession();
  if (!session) {
    showLoginScreen();
    return;
  }
  document.body.classList.remove('auth-locked');
  const loginScreen = document.getElementById('loginScreen');
  const appShell = document.getElementById('appShell');
  if (loginScreen) loginScreen.hidden = true;
  if (appShell) appShell.hidden = false;

  const nameEl = document.getElementById('userSessionName');
  const roleEl = document.getElementById('userSessionRole');
  const dotEl = document.getElementById('userRoleDot');
  const adminActions = document.getElementById('sidebarAdminActions');
  if (nameEl) nameEl.textContent = session.displayName;
  if (roleEl) roleEl.textContent = session.role === 'admin' ? 'Admin • Kelola' : 'Pemilik • Lihat';
  if (dotEl) dotEl.className = `user-role-dot ${session.role}`;
  if (adminActions) adminActions.hidden = !canEditData();

  if (!canViewPage(currentPage)) currentPage = 'dashboard';
  renderApp();
}

function handleLogoutRequest() {
  const session = getAuthSession();
  const who = session ? `${session.displayName} (${session.roleLabel})` : 'akun ini';
  openConfirm({
    title: 'Konfirmasi Logout',
    message: `Keluar dari ${who}? Semua data usaha yang sudah tersimpan akan tetap aman.`,
    okLabel: 'Ya, Logout',
    okClass: 'btn-primary',
    onConfirm: () => {
      clearAuthSession();
      currentPage = 'dashboard';
      showLoginScreen();
      showToast('Anda berhasil keluar dari aplikasi.', 'info');
    }
  });
}

function laborCatBadge(kat) {
  const norm = normalizeLaborCategory(kat);
  if (norm === 'langsung') return '<span class="labor-badge labor-btkl">BTKL</span>';
  if (norm === 'tidak_langsung_bop') return '<span class="labor-badge labor-bop">BOP</span>';
  return '<span class="labor-badge labor-non">Nonproduksi</span>';
}

function srcBadge(status) {
  const s = status || 'belum_diketahui';
  return `<span class="src-badge src-${escapeHtml(s)}">${escapeHtml(statusDataLabel(s))}</span>`;
}

function prodBadge(code) {
  const cls = code === 'kremes' ? 'prod-kremes' : (code === 'bakar' ? 'prod-bakar' : 'prod-keduanya');
  const lbl = code === 'kremes' ? 'Ayam Kremes + Nasi' : (code === 'bakar' ? 'Ayam Bakar + Nasi' : 'Keduanya');
  return `<span class="prod-badge ${cls}">${lbl}</span>`;
}

function catBadgeClass(kat) {
  if (kat === 'Minuman') return 'cat-minuman';
  if (kat === 'Makanan Tambahan') return 'cat-tambahan';
  return 'cat-utama';
}

function renderStatusOptions(selected) {
  return STATUS_DATA_OPTIONS.map(o =>
    `<option value="${o.value}" ${selected === o.value ? 'selected' : ''}>${escapeHtml(o.label)}</option>`
  ).join('');
}

function renderUnitDatalist() {
  return `<datalist id="unitList">${getAllUnits(state).map(u => `<option value="${escapeHtml(u)}"></option>`).join('')}</datalist>`;
}

// ============ Navigation & Chrome ============
function navigate(page) {
  if (!isAuthenticated()) {
    showLoginScreen();
    return;
  }
  if (!PAGE_META[page] || !canViewPage(page)) page = 'dashboard';
  currentPage = page;
  closeSidebar();
  renderApp();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateChrome(hpp) {
  const meta = PAGE_META[currentPage];
  document.getElementById('topbarTitle').textContent = meta.title;
  document.getElementById('topbarSubtitle').textContent = meta.subtitle;

  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.page === currentPage);
  });

  const menuBadge = document.getElementById('badge-menu');
  if (menuBadge) {
    menuBadge.textContent = `${(state.daftarMenu || []).length}`;
    menuBadge.className = 'nav-badge complete';
  }

  const bbbBadge = document.getElementById('badge-bbb');
  bbbBadge.textContent = `${hpp.bbb.completeCount}/${hpp.bbb.totalCount}`;
  bbbBadge.className = `nav-badge ${hpp.bbb.kremesComplete && hpp.bbb.bakarComplete ? 'complete' : 'missing'}`;

  const btklBadge = document.getElementById('badge-btkl');
  btklBadge.textContent = hpp.btkl.allFilled ? `${hpp.btkl.rows.length}` : '!';
  btklBadge.className = `nav-badge ${hpp.btkl.allFilled ? 'complete' : 'missing'}`;

  const bopBadge = document.getElementById('badge-bop');
  bopBadge.textContent = `${hpp.bop.wajibFilledCount}/${hpp.bop.wajibCount}`;
  bopBadge.className = `nav-badge ${hpp.bop.dataComplete && hpp.bop.allocReady ? 'complete' : 'missing'}`;

  const prodBadge = document.getElementById('badge-produksi');
  const prodOkCount = (hpp.produksi.unitLayakKremes ? 1 : 0) + (hpp.produksi.unitLayakBakar ? 1 : 0);
  prodBadge.textContent = `${prodOkCount}/2`;
  prodBadge.className = `nav-badge ${prodOkCount === 2 ? 'complete' : 'missing'}`;

  const pct = (hpp.completedSteps / 4) * 100;
  document.getElementById('sidebarProgressText').textContent = `${hpp.completedSteps}/4`;
  const fill = document.getElementById('sidebarProgressFill');
  fill.style.width = `${pct}%`;
  fill.classList.toggle('done', hpp.bothComplete);
  document.getElementById('sidebarProgressNote').textContent = hpp.bothComplete
    ? 'Data lengkap! HPP Kremes & Bakar siap dicetak.'
    : 'Lengkapi BBB, BTKL, BOP & Data Produksi.';

  document.getElementById('topbarPeriodText').textContent = `Basis: ${periodeLabel(hpp.basis)}`;
  const statusPill = document.getElementById('topbarStatusPill');
  statusPill.className = `status-pill ${hpp.bothComplete ? 'ready' : 'pending'}`;
  document.getElementById('topbarStatusText').textContent = hpp.bothComplete ? 'HPP 2 Produk Siap' : 'Data Belum Lengkap';

  const subEl = document.querySelector('.brand-subtitle');
  if (subEl) subEl.textContent = state.profil.namaUsaha || 'Mas Anang';
}

function renderApp() {
  if (!isAuthenticated()) {
    showLoginScreen();
    return;
  }
  const hpp = calculateHPP(state);
  updateChrome(hpp);
  const main = document.getElementById('mainContent');

  switch (currentPage) {
    case 'dashboard': renderDashboard(main, hpp); break;
    case 'profil': renderProfil(main, hpp); break;
    case 'daftar-menu': renderDaftarMenu(main, hpp); break;
    case 'bbb': renderBBB(main, hpp); break;
    case 'btkl': renderBTKL(main, hpp); break;
    case 'bop': renderBOP(main, hpp); break;
    case 'produksi': renderProduksi(main, hpp); break;
    case 'hpp': renderHPP(main, hpp); break;
    case 'laporan': renderLaporan(main, hpp); break;
  }
}

// ============ Donut Helper ============
function renderDonutSVG(vBBB, vBTKL, vBOP) {
  const r = 56, c = 2 * Math.PI * r;
  const total = vBBB + vBTKL + vBOP;
  if (total <= 0) {
    return `<svg class="donut-svg" viewBox="0 0 140 140"><circle cx="70" cy="70" r="${r}" fill="none" stroke="#E2ECF9" stroke-width="18"></circle></svg>`;
  }
  const l1 = (vBBB / total) * c;
  const l2 = (vBTKL / total) * c;
  const l3 = (vBOP / total) * c;
  return `<svg class="donut-svg" viewBox="0 0 140 140" aria-label="Komposisi biaya 2 produk fokus">
    <circle cx="70" cy="70" r="${r}" fill="none" stroke="#EDF2F9" stroke-width="18"></circle>
    <circle cx="70" cy="70" r="${r}" fill="none" stroke="#0B1F3A" stroke-width="18" stroke-dasharray="${l1} ${c}" stroke-dashoffset="0" transform="rotate(-90 70 70)"></circle>
    <circle cx="70" cy="70" r="${r}" fill="none" stroke="#2966B3" stroke-width="18" stroke-dasharray="${l2} ${c}" stroke-dashoffset="${-l1}" transform="rotate(-90 70 70)"></circle>
    <circle cx="70" cy="70" r="${r}" fill="none" stroke="#7AA9E3" stroke-width="18" stroke-dasharray="${l3} ${c}" stroke-dashoffset="${-(l1 + l2)}" transform="rotate(-90 70 70)"></circle>
    <text x="70" y="66" text-anchor="middle" font-size="10" font-weight="600" fill="#5B7190">Struktur</text>
    <text x="70" y="81" text-anchor="middle" font-size="12" font-weight="800" fill="#0B1F3A">100%</text>
  </svg>`;
}

// ============ 1. DASHBOARD ============
function renderDashboard(container, hpp) {
  const p = state.profil;
  const k = hpp.kremes, b = hpp.bakar;
  const totBBB = (k.bbbTot || 0) + (b.bbbTot || 0);
  const totBTKL = (k.btklTot || 0) + (b.btklTot || 0);
  const totBOP = (k.bopTot || 0) + (b.bopTot || 0);
  const totAll = totBBB + totBTKL + totBOP;
  const pctBBB = totAll > 0 ? (totBBB / totAll) * 100 : 0;
  const pctBTKL = totAll > 0 ? (totBTKL / totAll) * 100 : 0;
  const pctBOP = totAll > 0 ? (totBOP / totAll) * 100 : 0;

  const isEditable = canEditData();
  container.innerHTML = `
    ${renderReadOnlyBanner()}
    <section class="hero-banner">
      <div class="hero-info">
        <div class="hero-eyebrow">${icon('store')} UAS Akuntansi Biaya • Berdiri ${escapeHtml(p.tahunBerdiri)}</div>
        <h2 class="hero-title">${escapeHtml(p.namaUsaha)}</h2>
        <p class="hero-meta">
          <span>${icon('user')} Pemilik: <strong>${escapeHtml(p.pemilik)}</strong></span>
          <span>${icon('users')} ${formatNumber(p.jumlahKaryawan, 0)} Karyawan</span>
          <span>${icon('utensils')} ${(state.daftarMenu || []).length} Menu (2 Fokus HPP)</span>
        </p>
      </div>
      <div class="hero-actions">
        <button class="btn btn-light" type="button" onclick="navigate('hpp')">${icon('calculator')} Rincian HPP</button>
        <button class="btn btn-glass" type="button" onclick="navigate('laporan')">${icon('fileText')} Laporan PDF</button>
      </div>
    </section>

    <div class="callout ${hpp.bothComplete ? 'success' : 'warn'}">
      ${icon(hpp.bothComplete ? 'check' : 'alert')}
      <div class="callout-body">
        ${hpp.bothComplete
          ? `<strong>Perhitungan HPP 2 Produk Fokus Lengkap &amp; Aktif!</strong>
             Ayam Kremes + Nasi: <strong>${formatRupiah(k.hppRupiah)}/porsi</strong> (${formatNumber(k.unitLayak, 0)} porsi) &bull;
             Ayam Bakar + Nasi: <strong>${formatRupiah(b.hppRupiah)}/porsi</strong> (${formatNumber(b.unitLayak, 0)} porsi).
             Seluruh ${(state.daftarMenu || []).length} menu UMKM tetap tersimpan di menu <strong>Daftar Menu UMKM</strong>.`
          : `<strong>Data biaya belum lengkap (${hpp.completedSteps}/4 siap).</strong> Lengkapi BBB, BTKL, BOP &amp; Data Produksi.`}
      </div>
    </div>

    <section class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Menu UMKM / Fokus HPP</span><span class="kpi-icon">${icon('utensils')}</span></div>
        <div class="kpi-value">${(state.daftarMenu || []).length} / 2 Menu</div>
        <div class="kpi-sub">44 menu lainnya tetap tampil tanpa HPP</div>
      </div>
      <div class="kpi-card ${k.complete ? 'accent-success' : 'accent-warn'}">
        <div class="kpi-top"><span class="kpi-label">HPP Ayam Kremes + Nasi</span><span class="kpi-icon">${icon('calculator')}</span></div>
        <div class="kpi-value ${!k.complete ? 'muted-value' : ''}">${k.complete ? formatRupiah(k.hppRupiah) : 'Belum lengkap'}</div>
        <div class="kpi-sub">Jual ${formatRupiah(k.hargaJual)}${k.labaKotor !== null ? ` • Laba <strong>${formatRupiah(k.labaKotor)}</strong>` : ''}</div>
      </div>
      <div class="kpi-card ${b.complete ? 'accent-success' : 'accent-warn'}">
        <div class="kpi-top"><span class="kpi-label">HPP Ayam Bakar + Nasi</span><span class="kpi-icon">${icon('calculator')}</span></div>
        <div class="kpi-value ${!b.complete ? 'muted-value' : ''}">${b.complete ? formatRupiah(b.hppRupiah) : 'Belum lengkap'}</div>
        <div class="kpi-sub">Jual ${formatRupiah(b.hargaJual)}${b.labaKotor !== null ? ` • Laba <strong>${formatRupiah(b.labaKotor)}</strong>` : ''}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Total Biaya 2 Produk (${formatNumber(hpp.produksi.totalUnitLayak, 0)} porsi)</span><span class="kpi-icon">${icon('wallet')}</span></div>
        <div class="kpi-value">${totAll > 0 ? formatRupiah(totAll) : 'Belum diisi'}</div>
        <div class="kpi-sub">BBB + BTKL (${formatNumber(hpp.btkl.porsiDuaProduk, 0)}%) + BOP alokasi</div>
      </div>
    </section>

    <section class="two-col-grid">
      <div class="card no-margin">
        <div class="card-header">
          <div>
            <h3 class="card-title">${icon('trending')} Struktur Biaya Produksi (80 Porsi Fokus)</h3>
            <p class="card-subtitle">Total BBB Rp${Math.round(totBBB).toLocaleString('id-ID')} • BTKL Rp${Math.round(totBTKL).toLocaleString('id-ID')} • BOP Rp${Math.round(totBOP).toLocaleString('id-ID')}</p>
          </div>
          <span class="badge ${hpp.bothComplete ? 'badge-ok' : 'badge-empty'}">${hpp.bothComplete ? 'Final' : 'Proses'}</span>
        </div>
        <div class="card-body">
          <div class="donut-wrap">
            ${renderDonutSVG(totBBB, totBTKL, totBOP)}
            <div class="donut-legend">
              <div class="legend-item"><span class="legend-label"><span class="color-dot" style="background:#0B1F3A"></span>BBB (2 Produk)</span><strong>${formatRupiah(totBBB)}</strong></div>
              <div class="legend-item"><span class="legend-label"><span class="color-dot" style="background:#2966B3"></span>BTKL (Alokasi)</span><strong>${formatRupiah(totBTKL)}</strong></div>
              <div class="legend-item"><span class="legend-label"><span class="color-dot" style="background:#7AA9E3"></span>BOP (Alokasi)</span><strong>${formatRupiah(totBOP)}</strong></div>
            </div>
          </div>
          <div class="cost-bar-list" style="margin-top:18px;">
            <div class="cost-bar-row"><div class="cost-bar-head"><span>BBB</span><span>${formatPercent(pctBBB)}</span></div><div class="cost-bar-track"><div class="cost-bar-fill" style="width:${pctBBB}%; background:#0B1F3A"></div></div></div>
            <div class="cost-bar-row"><div class="cost-bar-head"><span>BTKL</span><span>${formatPercent(pctBTKL)}</span></div><div class="cost-bar-track"><div class="cost-bar-fill" style="width:${pctBTKL}%; background:#2966B3"></div></div></div>
            <div class="cost-bar-row"><div class="cost-bar-head"><span>BOP</span><span>${formatPercent(pctBOP)}</span></div><div class="cost-bar-track"><div class="cost-bar-fill" style="width:${pctBOP}%; background:#7AA9E3"></div></div></div>
          </div>
        </div>
      </div>

      <div class="card no-margin">
        <div class="card-header">
          <div>
            <h3 class="card-title">${icon('check')} Kelengkapan Data &amp; Akses Cepat</h3>
            <p class="card-subtitle">${hpp.completedSteps}/4 pilar biaya lengkap</p>
          </div>
        </div>
        <div class="card-body">
          <div class="checklist-list">
            <div class="checklist-item">
              <div class="checklist-left"><div class="check-circle done">${icon('utensils')}</div><div><div class="checklist-title">Daftar Menu UMKM</div><div class="checklist-desc">${(state.daftarMenu || []).length} menu tersimpan (2 fokus HPP)</div></div></div>
              <button class="btn btn-sm btn-soft" type="button" onclick="navigate('daftar-menu')">Lihat ${icon('arrowRight')}</button>
            </div>
            <div class="checklist-item">
              <div class="checklist-left"><div class="check-circle ${hpp.bbb.kremesComplete && hpp.bbb.bakarComplete ? 'done' : 'todo'}">${icon('check')}</div><div><div class="checklist-title">Data Bahan Baku (BBB)</div><div class="checklist-desc">${hpp.bbb.completeCount}/${hpp.bbb.totalCount} bahan terisi lengkap</div></div></div>
              <button class="btn btn-sm btn-soft" type="button" onclick="navigate('bbb')">${isEditable ? 'Kelola' : 'Lihat'} ${icon('arrowRight')}</button>
            </div>
            <div class="checklist-item">
              <div class="checklist-left"><div class="check-circle ${hpp.btkl.allFilled ? 'done' : 'todo'}">${icon('check')}</div><div><div class="checklist-title">Tenaga Kerja &amp; BTKL (${formatNumber(hpp.btkl.porsiDuaProduk, 0)}%)</div><div class="checklist-desc">${formatRupiah(hpp.btkl.totalAlokasiDua)}/hari → ${k.btklPerPorsi !== null ? `${formatRupiah(k.btklPerPorsi)}/porsi` : '-'}</div></div></div>
              <button class="btn btn-sm btn-soft" type="button" onclick="navigate('btkl')">${isEditable ? 'Kelola' : 'Lihat'} ${icon('arrowRight')}</button>
            </div>
            <div class="checklist-item">
              <div class="checklist-left"><div class="check-circle ${hpp.bop.dataComplete && hpp.bop.allocReady ? 'done' : 'todo'}">${icon('check')}</div><div><div class="checklist-title">BOP (Total ${formatRupiah(hpp.bop.totalPool)}/hari)</div><div class="checklist-desc">Alokasi ${formatRupiah(hpp.bop.totalAlokasiDua)}/hari → ${k.bopPerPorsi !== null ? `${formatRupiah(k.bopPerPorsi)}/porsi` : '-'}</div></div></div>
              <button class="btn btn-sm btn-soft" type="button" onclick="navigate('bop')">${isEditable ? 'Kelola' : 'Lihat'} ${icon('arrowRight')}</button>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}

// ============ 2. PROFIL UMKM ============
function renderProfil(container) {
  const p = state.profil;
  const pK = state.produk.find(x => x.id === 'kremes');
  const pB = state.produk.find(x => x.id === 'bakar');
  const isEditable = canEditData();
  const roAttr = isEditable ? '' : 'disabled';

  container.innerHTML = `
    ${renderReadOnlyBanner()}
    <div class="card">
      <div class="card-header navy-header">
        <div>
          <h3 class="card-title">${icon('store')} Profil Singkat UMKM &amp; Harga 2 Produk Fokus</h3>
          <p class="card-subtitle">${isEditable ? 'Dapat diubah kapan saja apabila terdapat pembaruan data' : 'Tampilan informasi profil UMKM (hanya baca)'}</p>
        </div>
        ${srcBadge(p.statusProfil)}
      </div>
      <div class="card-body">
        <form id="profilForm">
          <div class="form-section-box" style="margin-bottom:18px;">
            <h4 class="form-section-title">${icon('store')} Identitas UMKM</h4>
            <div class="form-grid">
              <div class="form-group"><label class="form-label" for="profNama">Nama UMKM <span class="req">*</span></label><input class="form-control" id="profNama" type="text" value="${escapeHtml(p.namaUsaha)}" required ${roAttr} /></div>
              <div class="form-group"><label class="form-label" for="profPemilik">Pemilik <span class="req">*</span></label><input class="form-control" id="profPemilik" type="text" value="${escapeHtml(p.pemilik)}" required ${roAttr} /></div>
              <div class="form-group span-2"><label class="form-label" for="profAlamat">Alamat</label><textarea class="form-control" id="profAlamat" rows="2" ${roAttr}>${escapeHtml(p.alamat)}</textarea></div>
              <div class="form-group"><label class="form-label" for="profTahun">Tahun Berdiri</label><input class="form-control" id="profTahun" type="number" value="${escapeHtml(p.tahunBerdiri ?? '')}" ${roAttr} /></div>
              <div class="form-group"><label class="form-label" for="profKaryawan">Jumlah Karyawan</label><input class="form-control" id="profKaryawan" type="number" value="${escapeHtml(p.jumlahKaryawan ?? '')}" ${roAttr} /></div>
              <div class="form-group"><label class="form-label" for="profJenis">Jenis Usaha</label><input class="form-control" id="profJenis" type="text" value="${escapeHtml(p.jenisUsaha)}" ${roAttr} /></div>
              <div class="form-group"><label class="form-label" for="profStatus">Status Data Profil</label><select class="form-control" id="profStatus" ${roAttr}>${renderStatusOptions(p.statusProfil)}</select></div>
              <div class="form-group span-2"><label class="form-label" for="profCatatan">Catatan</label><textarea class="form-control" id="profCatatan" rows="2" ${roAttr}>${escapeHtml(p.catatanUsaha || '')}</textarea></div>
            </div>
          </div>
          <div class="form-section-box" style="margin-bottom:18px;">
            <h4 class="form-section-title">${icon('utensils')} Harga Jual 2 Produk Fokus HPP</h4>
            <div class="form-grid">
              <div class="form-group"><label class="form-label" for="hargaKremes">Ayam Kremes + Nasi (Rp)</label><input class="form-control" id="hargaKremes" type="number" min="0" step="100" value="${isFilled(pK.hargaJual) ? pK.hargaJual : ''}" ${roAttr} /></div>
              <div class="form-group"><label class="form-label" for="hargaBakar">Ayam Bakar + Nasi (Rp)</label><input class="form-control" id="hargaBakar" type="number" min="0" step="100" value="${isFilled(pB.hargaJual) ? pB.hargaJual : ''}" ${roAttr} /></div>
            </div>
          </div>
          <div class="form-actions">
            <button class="btn btn-outline" type="button" onclick="navigate('daftar-menu')">${icon('utensils')} Lihat 46 Menu UMKM</button>
            ${isEditable ? `<button class="btn btn-primary" type="submit">${icon('save')} Simpan Profil</button>` : ''}
          </div>
        </form>
      </div>
    </div>
  `;

  document.getElementById('profilForm').addEventListener('submit', e => {
    e.preventDefault();
    if (!requireAdminAction()) return;
    state.profil = {
      ...state.profil,
      namaUsaha: document.getElementById('profNama').value.trim(),
      pemilik: document.getElementById('profPemilik').value.trim(),
      alamat: document.getElementById('profAlamat').value.trim(),
      tahunBerdiri: parseNullableNumber(document.getElementById('profTahun').value) ?? '',
      jumlahKaryawan: parseNullableNumber(document.getElementById('profKaryawan').value),
      jenisUsaha: document.getElementById('profJenis').value.trim(),
      statusProfil: document.getElementById('profStatus').value,
      catatanUsaha: document.getElementById('profCatatan').value.trim()
    };
    const pk = state.produk.find(x => x.id === 'kremes');
    const pb = state.produk.find(x => x.id === 'bakar');
    const hk = parseNullableNumber(document.getElementById('hargaKremes').value);
    const hb = parseNullableNumber(document.getElementById('hargaBakar').value);
    if (pk) pk.hargaJual = hk;
    if (pb) pb.hargaJual = hb;
    // Sinkronkan juga ke daftarMenu UMKM
    const mk = (state.daftarMenu || []).find(m => m.produkKey === 'kremes');
    const mb = (state.daftarMenu || []).find(m => m.produkKey === 'bakar');
    if (mk && hk !== null) mk.hargaJual = hk;
    if (mb && hb !== null) mb.hargaJual = hb;
    saveState(state);
    showToast('Profil UMKM & harga jual berhasil diperbarui.', 'success');
    renderApp();
  });
}

// ============ 3. DAFTAR MENU UMKM (46 MENU RESTORED) ============
function renderDaftarMenu(container, hpp) {
  const menus = state.daftarMenu || [];
  const filtered = menus.filter(m => {
    const ms = !menuSearch || m.nama.toLowerCase().includes(menuSearch.toLowerCase());
    if (!ms) return false;
    if (menuCatFilter !== 'all' && m.kategori !== menuCatFilter) return false;
    return true;
  });

  const cMin = menus.filter(m => m.kategori === 'Minuman').length;
  const cUtm = menus.filter(m => m.kategori === 'Makanan dan Menu Utama').length;
  const cTmb = menus.filter(m => m.kategori === 'Makanan Tambahan').length;
  const isEditable = canEditData();

  container.innerHTML = `
    ${renderReadOnlyBanner()}
    <div class="kpi-grid">
      <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Total Menu UMKM</span><span class="kpi-icon">${icon('utensils')}</span></div><div class="kpi-value">${menus.length} Menu</div><div class="kpi-sub">Seluruh menu asli dipulihkan</div></div>
      <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Minuman</span><span class="kpi-icon">${icon('layers')}</span></div><div class="kpi-value">${cMin}</div><div class="kpi-sub">Daftar menu minuman</div></div>
      <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Makanan &amp; Menu Utama</span><span class="kpi-icon">${icon('package')}</span></div><div class="kpi-value">${cUtm}</div><div class="kpi-sub">Termasuk 2 produk fokus HPP</div></div>
      <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">Makanan Tambahan</span><span class="kpi-icon">${icon('clipboard')}</span></div><div class="kpi-value">${cTmb}</div><div class="kpi-sub">Pelengkap &amp; sambal</div></div>
    </div>

    <div class="callout">
      ${icon('info')}
      <div class="callout-body">
        Sesuai fokus tugas UAS, <strong>seluruh ${menus.length} menu UMKM ditampilkan</strong> sebagai referensi usaha,
        tetapi perhitungan HPP difokuskan hanya pada <strong>Ayam Kremes + Nasi (Rp17.000)</strong> dan <strong>Ayam Bakar + Nasi (Rp18.000)</strong>.
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">${icon('utensils')} Seluruh Daftar Menu ${escapeHtml(state.profil.namaUsaha)}</h3>
          <p class="card-subtitle">Menampilkan ${filtered.length} dari ${menus.length} menu</p>
        </div>
        ${isEditable ? `<button class="btn btn-primary btn-sm" type="button" onclick="openDaftarMenuModal(null)">${icon('plus')} Tambah Menu</button>` : ''}
      </div>
      <div class="card-body">
        <div class="toolbar">
          <div class="toolbar-left">
            <div class="search-box">${icon('search')}<input type="text" id="dmSearch" placeholder="Cari menu UMKM..." value="${escapeHtml(menuSearch)}" /></div>
            <div class="filter-tabs">
              <button class="filter-tab ${menuCatFilter === 'all' ? 'active' : ''}" data-dmcat="all" type="button">Semua (${menus.length})</button>
              <button class="filter-tab ${menuCatFilter === 'Minuman' ? 'active' : ''}" data-dmcat="Minuman" type="button">Minuman (${cMin})</button>
              <button class="filter-tab ${menuCatFilter === 'Makanan dan Menu Utama' ? 'active' : ''}" data-dmcat="Makanan dan Menu Utama" type="button">Menu Utama (${cUtm})</button>
              <button class="filter-tab ${menuCatFilter === 'Makanan Tambahan' ? 'active' : ''}" data-dmcat="Makanan Tambahan" type="button">Tambahan (${cTmb})</button>
            </div>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>No</th><th>Nama Menu</th><th>Kategori</th><th class="num">Harga Jual</th><th>Status HPP</th>${isEditable ? '<th class="center">Aksi</th>' : ''}</tr></thead>
            <tbody>
              ${filtered.map((m, idx) => {
                const isK = m.produkKey === 'kremes';
                const isB = m.produkKey === 'bakar';
                const hppVal = isK ? (hpp.kremes.complete ? formatRupiah(hpp.kremes.hppRupiah) : 'Belum lengkap')
                  : (isB ? (hpp.bakar.complete ? formatRupiah(hpp.bakar.hppRupiah) : 'Belum lengkap') : null);
                return `<tr class="${m.fokusHPP ? 'selected-row' : ''}">
                  <td>${idx + 1}</td>
                  <td><strong>${escapeHtml(m.nama)}</strong></td>
                  <td><span class="cat-badge ${catBadgeClass(m.kategori)}">${escapeHtml(m.kategori)}</span></td>
                  <td class="num"><strong>${formatRupiah(m.hargaJual)}</strong></td>
                  <td>
                    ${m.fokusHPP
                      ? `<span class="badge badge-ok">Fokus HPP: ${hppVal}</span>`
                      : '<span class="badge badge-neutral">Menu UMKM (Tidak dihitung HPP)</span>'}
                  </td>
                  ${isEditable ? `<td class="center"><div class="row-actions">
                    <button class="btn-icon" type="button" title="Edit" onclick="openDaftarMenuModal('${m.id}')">${icon('edit')}</button>
                    ${!m.fokusHPP ? `<button class="btn-icon delete" type="button" title="Hapus" onclick="deleteDaftarMenu('${m.id}')">${icon('trash')}</button>` : ''}
                  </div></td>` : ''}
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  document.getElementById('dmSearch').addEventListener('input', e => {
    menuSearch = e.target.value;
    renderDaftarMenu(container, calculateHPP(state));
    const el = document.getElementById('dmSearch');
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  });
  document.querySelectorAll('[data-dmcat]').forEach(btn => {
    btn.addEventListener('click', () => {
      menuCatFilter = btn.dataset.dmcat;
      renderDaftarMenu(container, calculateHPP(state));
    });
  });
}

function openDaftarMenuModal(id) {
  if (!requireAdminAction()) return;
  const existing = id ? (state.daftarMenu || []).find(m => m.id === id) : null;
  const isEdit = Boolean(existing);
  const item = existing || { nama: '', kategori: 'Makanan dan Menu Utama', hargaJual: null, fokusHPP: false, produkKey: null };

  openModal({
    title: isEdit ? 'Edit Menu UMKM' : 'Tambah Menu UMKM',
    subtitle: 'Perubahan harga pada 2 produk fokus otomatis disinkronkan ke perhitungan HPP.',
    bodyHtml: `
      <form id="dmForm">
        <div class="form-grid">
          <div class="form-group span-2"><label class="form-label" for="dmNama">Nama Menu <span class="req">*</span></label><input class="form-control" id="dmNama" type="text" value="${escapeHtml(item.nama)}" required /></div>
          <div class="form-group"><label class="form-label" for="dmKat">Kategori</label><select class="form-control" id="dmKat">${MENU_CATEGORIES.map(k => `<option value="${k}" ${item.kategori === k ? 'selected' : ''}>${k}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label" for="dmHarga">Harga Jual (Rp) <span class="req">*</span></label><input class="form-control" id="dmHarga" type="number" min="0" step="500" value="${isFilled(item.hargaJual) ? item.hargaJual : ''}" required /></div>
        </div>
      </form>
    `,
    footerHtml: `<button class="btn btn-outline" type="button" onclick="closeModal()">Batal</button><button class="btn btn-primary" type="button" id="btnSaveDM">${icon('save')} Simpan Menu</button>`,
    onReady: () => {
      document.getElementById('btnSaveDM').addEventListener('click', () => {
        const nama = document.getElementById('dmNama').value.trim();
        const harga = parseNullableNumber(document.getElementById('dmHarga').value);
        if (!nama || harga === null) { showToast('Nama menu dan harga jual wajib diisi.', 'warn'); return; }
        const payload = { ...item, id: isEdit ? item.id : generateId('menu'), nama, kategori: document.getElementById('dmKat').value, hargaJual: harga };
        if (isEdit) {
          const idx = state.daftarMenu.findIndex(x => x.id === item.id);
          if (idx > -1) state.daftarMenu[idx] = payload;
          if (item.produkKey) {
            const pObj = state.produk.find(p => p.id === item.produkKey);
            if (pObj) pObj.hargaJual = harga;
          }
        } else {
          state.daftarMenu.push(payload);
        }
        saveState(state);
        closeModal();
        showToast('Daftar menu diperbarui.', 'success');
        renderApp();
      });
    }
  });
}

function deleteDaftarMenu(id) {
  if (!requireAdminAction()) return;
  const t = (state.daftarMenu || []).find(m => m.id === id);
  if (!t) return;
  openConfirm({
    title: 'Hapus Menu?',
    message: `Hapus "${t.nama}" dari daftar menu UMKM?`,
    okLabel: 'Ya, Hapus',
    onConfirm: () => {
      state.daftarMenu = state.daftarMenu.filter(m => m.id !== id);
      saveState(state);
      renderApp();
    }
  });
}

// ============ 4. DATA BAHAN BAKU (BBB) ============
function renderBBB(container, hpp) {
  const bbb = hpp.bbb;
  const isEditable = canEditData();
  const filtered = bbb.rows.filter(r => {
    const ms = !bbbSearch || r.nama.toLowerCase().includes(bbbSearch.toLowerCase()) || (r.kelompok || '').toLowerCase().includes(bbbSearch.toLowerCase());
    if (!ms) return false;
    if (bbbProdukFilter !== 'all' && r.produk !== bbbProdukFilter) return false;
    if (bbbGroupFilter !== 'all' && (r.kelompok || 'Lainnya') !== bbbGroupFilter) return false;
    return true;
  });

  container.innerHTML = `
    ${renderReadOnlyBanner()}
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Total Biaya Pemakaian BBB</span><span class="kpi-icon">${icon('package')}</span></div>
        <div class="kpi-value">${formatRupiahExact(bbb.totalPemakaian)}</div>
        <div class="kpi-sub">${bbb.completeCount}/${bbb.totalCount} bahan lengkap</div>
      </div>
      <div class="kpi-card accent-success">
        <div class="kpi-top"><span class="kpi-label">BBB Ayam Kremes (40 porsi)</span><span class="kpi-icon">${icon('utensils')}</span></div>
        <div class="kpi-value">${formatRupiahExact(hpp.kremes.bbbTot)}</div>
        <div class="kpi-sub">${hpp.kremes.bbbPerPorsi !== null ? `${formatRupiahExact(hpp.kremes.bbbPerPorsi)} / porsi` : '-'}</div>
      </div>
      <div class="kpi-card accent-success">
        <div class="kpi-top"><span class="kpi-label">BBB Ayam Bakar (40 porsi)</span><span class="kpi-icon">${icon('utensils')}</span></div>
        <div class="kpi-value">${formatRupiahExact(hpp.bakar.bbbTot)}</div>
        <div class="kpi-sub">${hpp.bakar.bbbPerPorsi !== null ? `${formatRupiahExact(hpp.bakar.bbbPerPorsi)} / porsi` : '-'}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Nilai Pembelian (Stok)</span><span class="kpi-icon">${icon('wallet')}</span></div>
        <div class="kpi-value">${formatRupiah(bbb.totalPembelian)}</div>
        <div class="kpi-sub">Berbeda dari biaya pemakaian!</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">${icon('package')} Daftar Bahan Baku (Pembelian vs Pemakaian)</h3>
          <p class="card-subtitle">Pembagian bahan bersama: <strong>${escapeHtml(hpp.sharedSplit.label)}</strong></p>
        </div>
        ${isEditable ? `<button class="btn btn-primary" type="button" onclick="openBBBModal(null)">${icon('plus')} Tambah Bahan Baku</button>` : ''}
      </div>
      <div class="card-body">
        <div class="toolbar">
          <div class="toolbar-left">
            <div class="search-box">${icon('search')}<input type="text" id="bbbSearchInput" placeholder="Cari bahan baku..." value="${escapeHtml(bbbSearch)}" /></div>
            <select class="form-control" id="bbbGroupSel" style="width:auto; padding:7px 10px; font-size:0.8rem;">
              <option value="all" ${bbbGroupFilter === 'all' ? 'selected' : ''}>Semua Kelompok</option>
              ${BBB_GROUPS.map(g => `<option value="${g}" ${bbbGroupFilter === g ? 'selected' : ''}>${g}</option>`).join('')}
            </select>
            <div class="filter-tabs">
              <button class="filter-tab ${bbbProdukFilter === 'all' ? 'active' : ''}" data-bp="all" type="button">Semua</button>
              <button class="filter-tab ${bbbProdukFilter === 'kremes' ? 'active' : ''}" data-bp="kremes" type="button">Kremes</button>
              <button class="filter-tab ${bbbProdukFilter === 'bakar' ? 'active' : ''}" data-bp="bakar" type="button">Bakar</button>
              <button class="filter-tab ${bbbProdukFilter === 'keduanya' ? 'active' : ''}" data-bp="keduanya" type="button">Keduanya</button>
            </div>
          </div>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Nama Bahan &amp; Kelompok</th>
                <th class="num">Pembelian</th>
                <th class="num">Harga Beli</th>
                <th class="num">Pemakaian</th>
                <th class="num">Biaya Pemakaian</th>
                <th>Produk</th>
                ${isEditable ? '<th class="center">Aksi</th>' : ''}
              </tr>
            </thead>
            <tbody>
              ${filtered.map(r => `
                <tr>
                  <td>
                    <div class="item-title-cell">
                      <span class="item-name">${escapeHtml(r.nama)}</span>
                      <div class="item-meta">
                        <span class="badge badge-navy">${escapeHtml(r.kelompok || 'Lainnya')}</span>
                        ${srcBadge(r.statusData)}
                      </div>
                      ${r.catatan ? `<span class="item-note">${escapeHtml(r.catatan)}</span>` : ''}
                    </div>
                  </td>
                  <td class="num">${isFilled(r.qtyBeli) ? `${formatNumber(r.qtyBeli)} ${escapeHtml(r.satuanBeli)}` : '-'}</td>
                  <td class="num">${isFilled(r.hargaBeli) ? formatRupiah(r.hargaBeli) : '-'}</td>
                  <td class="num">
                    ${isFilled(r.qtyPakai) ? `${formatNumber(r.qtyPakai, 2)} ${escapeHtml(r.satuanPakai)}` : '-'}
                    ${r.sisaDalamSatuanBeli !== null && r.sisaDalamSatuanBeli > 0.005 ? `<div class="text-muted-sm">Sisa: ${formatNumber(r.sisaDalamSatuanBeli, 2)} ${escapeHtml(r.satuanBeli)}</div>` : ''}
                  </td>
                  <td class="num"><strong>${r.complete ? formatRupiahExact(r.biayaPemakaian) : '<span class="empty-cell">Belum lengkap</span>'}</strong></td>
                  <td>${prodBadge(r.produk)}</td>
                  ${isEditable ? `<td class="center"><div class="row-actions">
                    <button class="btn-icon" type="button" title="Edit" onclick="openBBBModal('${r.id}')">${icon('edit')}</button>
                    <button class="btn-icon delete" type="button" title="Hapus" onclick="deleteBBB('${r.id}')">${icon('trash')}</button>
                  </div></td>` : ''}
                </tr>
              `).join('')}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="4">Total Biaya Pemakaian Bahan Baku (Masuk Produksi)</td>
                <td class="num">${formatRupiahExact(bbb.totalPemakaian)}</td>
                <td colspan="${isEditable ? 2 : 1}"></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  `;

  document.getElementById('bbbSearchInput').addEventListener('input', e => {
    bbbSearch = e.target.value;
    renderBBB(container, calculateHPP(state));
    const el = document.getElementById('bbbSearchInput');
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  });
  document.getElementById('bbbGroupSel').addEventListener('change', e => {
    bbbGroupFilter = e.target.value;
    renderBBB(container, calculateHPP(state));
  });
  document.querySelectorAll('[data-bp]').forEach(btn => {
    btn.addEventListener('click', () => {
      bbbProdukFilter = btn.dataset.bp;
      renderBBB(container, calculateHPP(state));
    });
  });
}

function openBBBModal(id) {
  if (!requireAdminAction()) return;
  const existing = id ? state.bbb.find(i => i.id === id) : null;
  const isEdit = Boolean(existing);
  const item = existing || {
    kelompok: 'Lainnya', nama: '', qtyBeli: null, satuanBeli: 'kg', hargaBeli: null,
    qtyPakai: null, satuanPakai: 'gram', faktorKonversi: null,
    produk: 'keduanya', alokasiMode: 'auto', persenKremes: 50,
    statusData: 'konfirmasi', catatan: ''
  };

  openModal({
    title: isEdit ? 'Edit Data Bahan Baku' : 'Tambah Data Bahan Baku',
    subtitle: 'Biaya pemakaian dihitung otomatis berdasarkan harga per satuan dasar × jumlah pakai.',
    size: 'lg',
    bodyHtml: `
      ${renderUnitDatalist()}
      <form id="bbbForm">
        <div class="form-grid-3" style="margin-bottom:14px;">
          <div class="form-group"><label class="form-label" for="bbbNama">Nama Bahan <span class="req">*</span></label><input class="form-control" id="bbbNama" type="text" value="${escapeHtml(item.nama)}" required /></div>
          <div class="form-group"><label class="form-label" for="bbbKelompok">Kelompok</label><select class="form-control" id="bbbKelompok">${BBB_GROUPS.map(g => `<option value="${g}" ${item.kelompok === g ? 'selected' : ''}>${g}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label" for="bbbStatus">Sumber Data</label><select class="form-control" id="bbbStatus">${renderStatusOptions(item.statusData)}</select></div>
        </div>
        <div class="form-section-box" style="margin-bottom:14px;">
          <h4 class="form-section-title">${icon('wallet')} Data Pembelian</h4>
          <div class="form-grid-3">
            <div class="form-group"><label class="form-label" for="bbbQtyBeli">Jumlah Beli</label><input class="form-control" id="bbbQtyBeli" type="number" min="0" step="any" value="${isFilled(item.qtyBeli) ? item.qtyBeli : ''}" /></div>
            <div class="form-group"><label class="form-label" for="bbbSatBeli">Satuan Beli</label><input class="form-control" id="bbbSatBeli" list="unitList" value="${escapeHtml(item.satuanBeli)}" /></div>
            <div class="form-group"><label class="form-label" for="bbbHargaBeli">Harga Beli (Rp)</label><input class="form-control" id="bbbHargaBeli" type="number" min="0" step="any" value="${isFilled(item.hargaBeli) ? item.hargaBeli : ''}" /></div>
          </div>
        </div>
        <div class="form-section-box" style="margin-bottom:14px;">
          <h4 class="form-section-title">${icon('package')} Data Pemakaian Produksi</h4>
          <div class="form-grid-3">
            <div class="form-group"><label class="form-label" for="bbbQtyPakai">Jumlah Pakai</label><input class="form-control" id="bbbQtyPakai" type="number" min="0" step="any" value="${isFilled(item.qtyPakai) ? item.qtyPakai : ''}" /></div>
            <div class="form-group"><label class="form-label" for="bbbSatPakai">Satuan Pakai</label><input class="form-control" id="bbbSatPakai" list="unitList" value="${escapeHtml(item.satuanPakai)}" /></div>
            <div class="form-group"><label class="form-label" for="bbbFaktor">Rasio Konversi</label><input class="form-control" id="bbbFaktor" type="number" min="0" step="any" value="${isFilled(item.faktorKonversi) ? item.faktorKonversi : ''}" placeholder="Auto kg↔g, L↔ml" /></div>
          </div>
          <div class="conv-hint-box" id="bbbConvHint"></div>
        </div>
        <div class="form-section-box">
          <div class="form-grid">
            <div class="form-group"><label class="form-label" for="bbbProduk">Produk Pengguna</label><select class="form-control" id="bbbProduk"><option value="keduanya" ${item.produk === 'keduanya' ? 'selected' : ''}>Keduanya (Kremes &amp; Bakar)</option><option value="kremes" ${item.produk === 'kremes' ? 'selected' : ''}>Khusus Ayam Kremes + Nasi</option><option value="bakar" ${item.produk === 'bakar' ? 'selected' : ''}>Khusus Ayam Bakar + Nasi</option></select></div>
            <div class="form-group"><label class="form-label" for="bbbCatatan">Catatan</label><input class="form-control" id="bbbCatatan" type="text" value="${escapeHtml(item.catatan || '')}" /></div>
          </div>
        </div>
        <div class="live-preview-box"><span>Biaya Pemakaian Otomatis</span><strong id="bbbLiveBiaya">Belum lengkap</strong></div>
      </form>
    `,
    footerHtml: `<button class="btn btn-outline" type="button" onclick="closeModal()">Batal</button><button class="btn btn-primary" type="button" id="btnSaveBBB">${icon('save')} Simpan Bahan</button>`,
    onReady: () => {
      const upd = () => {
        const d = {
          qtyBeli: parseNullableNumber(document.getElementById('bbbQtyBeli').value),
          satuanBeli: document.getElementById('bbbSatBeli').value.trim(),
          hargaBeli: parseNullableNumber(document.getElementById('bbbHargaBeli').value),
          qtyPakai: parseNullableNumber(document.getElementById('bbbQtyPakai').value),
          satuanPakai: document.getElementById('bbbSatPakai').value.trim(),
          faktorKonversi: parseNullableNumber(document.getElementById('bbbFaktor').value)
        };
        const r = calculateBBBLine(d);
        const h = document.getElementById('bbbConvHint');
        if (r.conv.source === 'same') h.innerHTML = `Satuan sama (<strong>${escapeHtml(d.satuanBeli)}</strong>).`;
        else if (r.conv.source === 'auto' || r.conv.source === 'custom') h.innerHTML = `Konversi: <strong>1 ${escapeHtml(d.satuanBeli)} = ${formatNumber(r.conv.factor, 4)} ${escapeHtml(d.satuanPakai)}</strong>.`;
        else h.innerHTML = `<strong>Isi Rasio Konversi</strong>: 1 ${escapeHtml(d.satuanBeli)} = berapa ${escapeHtml(d.satuanPakai)}.`;
        if (r.hargaPerSatuanPakai !== null) h.innerHTML += ` • Harga dasar: <strong>${formatRupiahExact(r.hargaPerSatuanPakai)}/${escapeHtml(d.satuanPakai)}</strong>`;
        document.getElementById('bbbLiveBiaya').textContent = r.complete ? formatRupiahExact(r.biayaPemakaian) : 'Belum lengkap';
      };
      ['bbbQtyBeli', 'bbbSatBeli', 'bbbHargaBeli', 'bbbQtyPakai', 'bbbSatPakai', 'bbbFaktor'].forEach(k => document.getElementById(k).addEventListener('input', upd));
      upd();
      document.getElementById('btnSaveBBB').addEventListener('click', () => {
        const nama = document.getElementById('bbbNama').value.trim();
        if (!nama) { showToast('Nama bahan wajib diisi.', 'warn'); return; }
        const satB = document.getElementById('bbbSatBeli').value.trim() || 'unit';
        const satP = document.getElementById('bbbSatPakai').value.trim() || satB;
        const payload = {
          id: isEdit ? item.id : generateId('bbb'),
          kelompok: document.getElementById('bbbKelompok').value,
          nama,
          qtyBeli: parseNullableNumber(document.getElementById('bbbQtyBeli').value),
          satuanBeli: satB,
          hargaBeli: parseNullableNumber(document.getElementById('bbbHargaBeli').value),
          qtyPakai: parseNullableNumber(document.getElementById('bbbQtyPakai').value),
          satuanPakai: satP,
          faktorKonversi: parseNullableNumber(document.getElementById('bbbFaktor').value),
          produk: document.getElementById('bbbProduk').value,
          alokasiMode: item.alokasiMode || 'auto',
          persenKremes: item.persenKremes ?? 50,
          statusData: document.getElementById('bbbStatus').value,
          catatan: document.getElementById('bbbCatatan').value.trim()
        };
        if (isEdit) {
          const idx = state.bbb.findIndex(x => x.id === item.id);
          if (idx > -1) state.bbb[idx] = payload;
        } else {
          state.bbb.push(payload);
        }
        saveState(state);
        closeModal();
        showToast('Data bahan baku disimpan & HPP diperbarui.', 'success');
        renderApp();
      });
    }
  });
}

function deleteBBB(id) {
  if (!requireAdminAction()) return;
  const t = state.bbb.find(i => i.id === id);
  if (!t) return;
  openConfirm({
    title: 'Hapus Bahan Baku?',
    message: `Hapus "${t.nama}"?`,
    okLabel: 'Ya, Hapus',
    onConfirm: () => {
      state.bbb = state.bbb.filter(i => i.id !== id);
      saveState(state);
      renderApp();
    }
  });
}

// ============ 5. DATA TENAGA KERJA (3 KATEGORI SEDERHANA) ============
function renderBTKL(container, hpp) {
  const btkl = hpp.btkl;
  const isEditable = canEditData();

  const renderLaborTableRows = (rows, groupKey) => {
    if (!rows.length) {
      return `<tr><td colspan="${isEditable ? 7 : 6}" class="center" style="padding:20px; color:var(--text-500);">Belum ada data karyawan pada kategori ini.</td></tr>`;
    }
    return rows.map((r, idx) => {
      const isMixed = r.kategori !== 'pelayanan' && r.prodPct < 100 && r.prodPct > 0;
      const contribHtml = (() => {
        if (!r.filled) return '<span class="empty-cell">Belum diketahui</span>';
        if (r.isDuplicate) return '<span class="badge badge-neutral" title="Sudah terhitung di upah karyawan lain">Tidak Dihitung 2×</span>';
        if (groupKey === 'langsung') {
          const splitText = isMixed ? `<div class="text-muted-sm">Nonprod: ${formatRupiah(r.masukPelayanan)} (Non-HPP)</div>` : '';
          return `<div><strong>${formatRupiah(r.masukBTKL)}</strong></div><div class="text-muted-sm">K: ${formatRupiah(r.biayaKremes)} &bull; B: ${formatRupiah(r.biayaBakar)}</div>${splitText}`;
        }
        if (groupKey === 'tidak_langsung_bop') {
          const splitText = isMixed ? `<div class="text-muted-sm">Nonprod: ${formatRupiah(r.masukPelayanan)} (Non-HPP)</div>` : '';
          return `<div><strong>${formatRupiah(r.masukBOP)}</strong></div><div class="text-muted-sm">Masuk ke BOP</div>${splitText}`;
        }
        return '<span class="badge badge-neutral">Tidak Masuk HPP</span>';
      })();

      return `
        <tr class="${r.isDuplicate ? 'duplicate-row' : ''}">
          <td>
            <div class="item-title-cell">
              <span class="item-name">${escapeHtml(r.pekerjaan)}</span>
              ${r.rincianTugas ? `<span class="item-note" style="color:var(--text-700);"><strong>Cakupan tugas:</strong> ${escapeHtml(r.rincianTugas)}</span>` : ''}
              <div class="item-meta">
                ${srcBadge(r.statusData)}
                ${groupKey === 'langsung' ? prodBadge(r.produk) : ''}
                ${r.isDuplicate ? `<span class="badge badge-warn-soft">Gabungan${r.indukGabungan ? `: ${escapeHtml(r.indukGabungan)}` : ''}</span>` : ''}
                ${isMixed ? `<span class="time-split-pill">${icon('clock')} ${formatNumber(r.prodPct, 0)}% Prod / ${formatNumber(r.plyPct, 0)}% Nonprod</span>` : ''}
              </div>
              ${r.catatan ? `<span class="item-note">${escapeHtml(r.catatan)}</span>` : ''}
            </div>
          </td>
          <td class="num">${isFilled(r.jumlah) ? `${formatNumber(r.jumlah, 0)} org` : '<span class="empty-cell">Belum diketahui</span>'}</td>
          <td class="num">
            ${isFilled(r.upah) ? `<strong>${formatRupiah(r.upah)}</strong><div class="text-muted-sm">/${escapeHtml(r.periode === 'harian' ? 'hari' : (r.periode === 'mingguan' ? 'minggu' : 'bulan'))}</div>` : '<span class="empty-cell">Belum diketahui</span>'}
          </td>
          <td class="num">
            ${r.filled ? `<strong>${formatRupiah(r.totalBasis)}</strong><div class="text-muted-sm">/${periodeLabel(hpp.basis).toLowerCase()}</div>` : '<span class="empty-cell">Belum diketahui</span>'}
          </td>
          <td class="center">${laborCatBadge(r.kategori)}</td>
          <td class="num">${contribHtml}</td>
          ${isEditable ? `<td class="center"><div class="row-actions">
            <button class="btn-icon" type="button" title="Edit" onclick="openBTKLModal('${r.id}')">${icon('edit')}</button>
            <button class="btn-icon delete" type="button" title="Hapus" onclick="deleteBTKL('${r.id}')">${icon('trash')}</button>
          </div></td>` : ''}
        </tr>
      `;
    }).join('');
  };

  container.innerHTML = `
    ${renderReadOnlyBanner()}
    <div class="kpi-grid">
      <div class="kpi-card accent-success">
        <div class="kpi-top"><span class="kpi-label">1. BTKL – Karyawan Produksi</span><span class="kpi-icon">${icon('users')}</span></div>
        <div class="kpi-value">${formatRupiah(btkl.totalPool)}/hari</div>
        <div class="kpi-sub">Alokasi ${formatNumber(btkl.porsiDuaProduk, 0)}% = <strong>${formatRupiah(btkl.totalAlokasiDua)}</strong> (${hpp.kremes.btklPerPorsi !== null ? `${formatRupiah(hpp.kremes.btklPerPorsi)}/porsi` : '-'})</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">2. TK Tidak Langsung (BOP)</span><span class="kpi-icon">${icon('bolt')}</span></div>
        <div class="kpi-value">${btkl.totalTKTLBOP > 0 ? `${formatRupiah(btkl.totalTKTLBOP)}/hari` : 'Rp0'}</div>
        <div class="kpi-sub">${btkl.filledBopCount}/${btkl.tidakLangsungBOP.length} data terisi &bull; Masuk BOP</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">3. TK Nonproduksi (Non-HPP)</span><span class="kpi-icon">${icon('briefcase')}</span></div>
        <div class="kpi-value">${btkl.totalPelayanan > 0 ? `${formatRupiah(btkl.totalPelayanan)}/hari` : 'Rp0'}</div>
        <div class="kpi-sub">${btkl.filledPelayananCount}/${btkl.pelayanan.length} data terisi &bull; <strong>Tidak masuk HPP</strong></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Karyawan Terhitung (Unik)</span><span class="kpi-icon">${icon('user')}</span></div>
        <div class="kpi-value">${btkl.hcTotal} Orang</div>
        <div class="kpi-sub">Profil UMKM: ${formatNumber(state.profil.jumlahKaryawan, 0)} org &bull; Bebas hitung ganda</div>
      </div>
    </div>

    <div class="callout">
      ${icon('info')}
      <div class="callout-body">
        <strong>Pengelompokan Sederhana (3 Kategori):</strong>
        Seluruh pekerjaan memasak dan menyiapkan makanan digabung dalam satu kategori <strong>Karyawan Produksi (BTKL)</strong>.
        Jumlah karyawan dan upah yang belum diketahui dibiarkan kosong (<strong>tidak dikarang</strong>).
        Hanya <strong>BTKL</strong> dan <strong>TK Tidak Langsung (BOP)</strong> yang masuk ke HPP produksi; <strong>Tenaga Kerja Nonproduksi</strong> dipisahkan dan tidak masuk HPP.
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div><h3 class="card-title">${icon('layers')} Pengaturan Alokasi BTKL ke 2 Produk Fokus</h3><p class="card-subtitle">Default 40% (80 porsi dari ±200 porsi/hari seluruh warung) &bull; Kremes: ${formatRupiah(hpp.kremes.btklTot)} &bull; Bakar: ${formatRupiah(hpp.bakar.btklTot)}</p></div>
      </div>
      <div class="card-body">
        <form id="btklAllocForm" class="split-inline">
          <label class="form-label" for="btklPorsiDua">Porsi BTKL untuk 2 Produk (%):</label>
          <input class="form-control" id="btklPorsiDua" type="number" min="0" max="100" step="1" value="${btkl.porsiDuaProduk}" style="width:120px;" ${isEditable ? '' : 'disabled'} />
          ${isEditable ? `<button class="btn btn-primary btn-sm" type="submit">${icon('save')} Simpan Alokasi BTKL</button>` : ''}
          <span class="form-hint">= <strong>${formatRupiah(btkl.totalAlokasiDua)}/hari</strong> masuk ke HPP 2 produk fokus</span>
        </form>
      </div>
    </div>

    <!-- 1. Tenaga Kerja Langsung (BTKL) – Karyawan Produksi -->
    <div class="card">
      <div class="card-header navy-header">
        <div>
          <h3 class="card-title">${icon('users')} 1. Tenaga Kerja Langsung (BTKL) – Karyawan Produksi</h3>
          <p class="card-subtitle">Gabungan seluruh pekerjaan memasak &amp; menyiapkan makanan: mengolah ayam, menggoreng, membakar, memasak nasi, membuat sambal, lalapan &amp; pelengkap</p>
        </div>
        ${isEditable ? `<button class="btn btn-light btn-sm" type="button" onclick="openBTKLModal(null, 'langsung')">${icon('plus')} Tambah</button>` : ''}
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Kategori / Karyawan &amp; Cakupan Tugas</th>
              <th class="num">Jumlah Karyawan</th>
              <th class="num">Upah per Hari</th>
              <th class="num">Total Upah</th>
              <th class="center">Kategori</th>
              <th class="num">Masuk BTKL (K / B)</th>
              ${isEditable ? '<th class="center">Aksi</th>' : ''}
            </tr>
          </thead>
          <tbody>${renderLaborTableRows(btkl.langsung, 'langsung')}</tbody>
          <tfoot>
            <tr>
              <td colspan="3">Total Upah BTKL (${periodeLabel(hpp.basis)})</td>
              <td class="num">${formatRupiah(btkl.totalPool)}</td>
              <td class="center"><span class="labor-badge labor-btkl">BTKL</span></td>
              <td class="num">Alokasi 2 Produk: ${formatRupiah(btkl.totalAlokasiDua)}</td>
              ${isEditable ? '<td></td>' : ''}
            </tr>
          </tfoot>
        </table>
      </div>
    </div>

    <!-- 2. Tenaga Kerja Tidak Langsung (BOP) -->
    <div class="card">
      <div class="card-header bop-header">
        <div>
          <h3 class="card-title">${icon('bolt')} 2. Tenaga Kerja Tidak Langsung (BOP)</h3>
          <p class="card-subtitle">Pendukung proses produksi seperti membersihkan area dapur produksi dan mencuci peralatan masak — otomatis masuk BOP</p>
        </div>
        ${isEditable ? `<button class="btn btn-soft btn-sm" type="button" onclick="openBTKLModal(null, 'tidak_langsung_bop')">${icon('plus')} Tambah</button>` : ''}
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Kategori / Karyawan &amp; Cakupan Tugas</th>
              <th class="num">Jumlah Karyawan</th>
              <th class="num">Upah per Hari</th>
              <th class="num">Total Upah</th>
              <th class="center">Kategori</th>
              <th class="num">Masuk BOP</th>
              ${isEditable ? '<th class="center">Aksi</th>' : ''}
            </tr>
          </thead>
          <tbody>${renderLaborTableRows(btkl.tidakLangsungBOP, 'tidak_langsung_bop')}</tbody>
          <tfoot>
            <tr>
              <td colspan="3">Total Tenaga Kerja Tidak Langsung → Masuk BOP</td>
              <td class="num">${formatRupiah(btkl.totalTKTLBOP)}</td>
              <td class="center"><span class="labor-badge labor-bop">BOP</span></td>
              <td class="num">${formatRupiah(btkl.totalTKTLBOP)}</td>
              ${isEditable ? '<td></td>' : ''}
            </tr>
          </tfoot>
        </table>
      </div>
    </div>

    <!-- 3. Tenaga Kerja Nonproduksi -->
    <div class="card">
      <div class="card-header slate-header">
        <div>
          <h3 class="card-title">${icon('briefcase')} 3. Tenaga Kerja Nonproduksi (Tidak Masuk HPP Produksi)</h3>
          <p class="card-subtitle">Kasir, pelayanan pelanggan, menerima pesanan, mengantar pesanan, dan membersihkan meja pelanggan — ditampilkan terpisah</p>
        </div>
        ${isEditable ? `<button class="btn btn-outline btn-sm" type="button" onclick="openBTKLModal(null, 'pelayanan')">${icon('plus')} Tambah</button>` : ''}
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Kategori / Karyawan &amp; Cakupan Tugas</th>
              <th class="num">Jumlah Karyawan</th>
              <th class="num">Upah per Hari</th>
              <th class="num">Total Upah</th>
              <th class="center">Kategori</th>
              <th class="num">Status HPP</th>
              ${isEditable ? '<th class="center">Aksi</th>' : ''}
            </tr>
          </thead>
          <tbody>${renderLaborTableRows(btkl.pelayanan, 'pelayanan')}</tbody>
          <tfoot>
            <tr>
              <td colspan="3">Total Upah Nonproduksi (Terpisah — Tidak Masuk HPP)</td>
              <td class="num">${formatRupiah(btkl.totalPelayanan)}</td>
              <td class="center"><span class="labor-badge labor-non">Nonproduksi</span></td>
              <td class="num">Rp0 masuk HPP</td>
              ${isEditable ? '<td></td>' : ''}
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  `;

  document.getElementById('btklAllocForm').addEventListener('submit', e => {
    e.preventDefault();
    if (!requireAdminAction()) return;
    const val = parseNullableNumber(document.getElementById('btklPorsiDua').value);
    if (val === null || val > 100) { showToast('Masukkan persentase 0–100%.', 'warn'); return; }
    state.alokasi.porsiBtklKeDuaProduk = val;
    saveState(state);
    showToast('Alokasi BTKL diperbarui & HPP dihitung ulang.', 'success');
    renderApp();
  });
}

function openBTKLModal(id, defaultKat = 'langsung') {
  if (!requireAdminAction()) return;
  const existing = id ? state.btkl.find(r => r.id === id) : null;
  const isEdit = Boolean(existing);
  const normDef = normalizeLaborCategory(defaultKat);
  const row = existing
    ? normalizeLaborRow(existing)
    : normalizeLaborRow({
        pekerjaan: '',
        kategori: normDef,
        jumlah: null,
        upah: null,
        periode: 'harian',
        waktuKerja: '',
        produk: 'keduanya',
        persenKremes: 50,
        persenWaktuProduksi: normDef === 'pelayanan' ? 0 : 100,
        persenWaktuPelayanan: normDef === 'pelayanan' ? 100 : 0,
        dihitungDiBiaya: normDef !== 'pelayanan',
        indukGabungan: '',
        statusData: 'belum_diketahui',
        catatan: ''
      });

  openModal({
    title: isEdit ? 'Edit Data Tenaga Kerja' : 'Tambah Data Tenaga Kerja',
    subtitle: 'Biaya hanya masuk ke HPP sesuai klasifikasi, tanpa hitung ganda & sesuai alokasi waktu kerja.',
    size: 'lg',
    bodyHtml: `
      <form id="btklForm">
        <div class="form-grid">
          <div class="form-group span-2">
            <label class="form-label" for="tkPekerjaan">Nama Kategori / Karyawan <span class="req">*</span></label>
            <input class="form-control" id="tkPekerjaan" type="text" value="${escapeHtml(row.pekerjaan)}" placeholder="Misal: Karyawan Produksi" required />
          </div>
          <div class="form-group span-2">
            <label class="form-label" for="tkRincian">Cakupan Tugas</label>
            <textarea class="form-control" id="tkRincian" rows="2" placeholder="Ringkasan pekerjaan dalam kategori ini">${escapeHtml(row.rincianTugas || '')}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label" for="tkKategori">Kategori Tenaga Kerja</label>
            <select class="form-control" id="tkKategori">
              <option value="langsung" ${row.kategori === 'langsung' ? 'selected' : ''}>1. Tenaga Kerja Langsung (BTKL) – Karyawan Produksi</option>
              <option value="tidak_langsung_bop" ${row.kategori === 'tidak_langsung_bop' ? 'selected' : ''}>2. Tenaga Kerja Tidak Langsung (BOP)</option>
              <option value="pelayanan" ${row.kategori === 'pelayanan' ? 'selected' : ''}>3. Tenaga Kerja Nonproduksi</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="tkStatus">Sumber Data</label>
            <select class="form-control" id="tkStatus">${renderStatusOptions(row.statusData)}</select>
          </div>
          <div class="form-group">
            <label class="form-label" for="tkJumlah">Jumlah Karyawan</label>
            <input class="form-control" id="tkJumlah" type="number" min="0" step="1" placeholder="Kosongkan jika belum diketahui" value="${isFilled(row.jumlah) ? row.jumlah : ''}" />
          </div>
          <div class="form-group">
            <label class="form-label" id="tkUpahLabel" for="tkUpah">Upah per Hari (Rp)</label>
            <input class="form-control" id="tkUpah" type="number" min="0" step="500" placeholder="Kosongkan jika belum diketahui" value="${isFilled(row.upah) ? row.upah : ''}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="tkPeriode">Periode Upah</label>
            <select class="form-control" id="tkPeriode">
              <option value="harian" ${row.periode === 'harian' ? 'selected' : ''}>Harian (per hari)</option>
              <option value="mingguan" ${row.periode === 'mingguan' ? 'selected' : ''}>Mingguan (÷ 7 hari)</option>
              <option value="bulanan" ${row.periode === 'bulanan' ? 'selected' : ''}>Bulanan (÷ hari kerja)</option>
            </select>
          </div>
          <div class="form-group" id="tkProdukWrap">
            <label class="form-label" for="tkProduk">Produk Pengguna (BTKL)</label>
            <select class="form-control" id="tkProduk">
              <option value="keduanya" ${row.produk === 'keduanya' ? 'selected' : ''}>Keduanya (Kremes &amp; Bakar)</option>
              <option value="kremes" ${row.produk === 'kremes' ? 'selected' : ''}>Khusus Ayam Kremes + Nasi</option>
              <option value="bakar" ${row.produk === 'bakar' ? 'selected' : ''}>Khusus Ayam Bakar + Nasi</option>
            </select>
          </div>
        </div>

        <div class="form-section-box" style="margin-top:14px;" id="tkTimeSplitBox">
          <h4 class="form-section-title">${icon('clock')} Alokasi Waktu Kerja (Produksi vs Nonproduksi)</h4>
          <p class="form-hint" id="tkTimeSplitHint" style="margin:0 0 10px;"></p>
          <div class="form-grid" id="tkTimeSplitFields">
            <div class="form-group">
              <label class="form-label" for="tkProdPct">Porsi Waktu Produksi (%)</label>
              <input class="form-control" id="tkProdPct" type="number" min="0" max="100" step="5" value="${row.persenWaktuProduksi}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="tkPlyPct">Porsi Waktu Nonproduksi (%)</label>
              <input class="form-control" id="tkPlyPct" type="number" value="${row.persenWaktuPelayanan}" readonly />
            </div>
          </div>
        </div>

        <div class="form-section-box" style="margin-top:14px;" id="tkDupBox">
          <label class="checkbox-row">
            <input type="checkbox" id="tkIsDuplicate" ${!row.dihitungDiBiaya && row.kategori !== 'pelayanan' ? 'checked' : ''} />
            <span><strong>Jangan hitung upah dua kali</strong> — karyawan ini sudah terhitung di upah pekerjaan lain</span>
          </label>
          <div class="form-group" id="tkIndukWrap" style="margin-top:10px;">
            <label class="form-label" for="tkInduk">Keterangan Pekerjaan Utama (opsional)</label>
            <input class="form-control" id="tkInduk" type="text" placeholder="Contoh: Termasuk di upah Mengolah & memasak ayam" value="${escapeHtml(row.indukGabungan || '')}" />
          </div>
        </div>

        <div class="form-group" style="margin-top:14px;">
          <label class="form-label" for="tkCatatan">Catatan</label>
          <input class="form-control" id="tkCatatan" type="text" value="${escapeHtml(row.catatan || '')}" placeholder="Catatan tambahan (opsional)" />
        </div>

        <div class="live-preview-box" id="tkLivePreview">
          <span id="tkPreviewLabel">Estimasi Total Upah &amp; Dampak HPP</span>
          <strong id="tkPreviewValue">Belum diketahui</strong>
        </div>
      </form>
    `,
    footerHtml: `<button class="btn btn-outline" type="button" onclick="closeModal()">Batal</button><button class="btn btn-primary" type="button" id="btnSaveBTKL">${icon('save')} Simpan Data</button>`,
    onReady: () => {
      const katEl = document.getElementById('tkKategori');
      const perEl = document.getElementById('tkPeriode');
      const jmlEl = document.getElementById('tkJumlah');
      const upahEl = document.getElementById('tkUpah');
      const prodPctEl = document.getElementById('tkProdPct');
      const plyPctEl = document.getElementById('tkPlyPct');
      const dupEl = document.getElementById('tkIsDuplicate');

      const syncUI = () => {
        const kat = katEl.value;
        const per = perEl.value;
        const upahLbl = document.getElementById('tkUpahLabel');
        upahLbl.textContent = per === 'harian' ? 'Upah per Hari (Rp)' : (per === 'mingguan' ? 'Upah per Minggu (Rp)' : 'Upah per Bulan (Rp)');

        document.getElementById('tkProdukWrap').style.display = kat === 'langsung' ? 'flex' : 'none';
        document.getElementById('tkDupBox').style.display = kat === 'pelayanan' ? 'none' : 'block';
        document.getElementById('tkIndukWrap').style.display = dupEl.checked ? 'flex' : 'none';

        const hintEl = document.getElementById('tkTimeSplitHint');
        if (kat === 'pelayanan') {
          prodPctEl.value = 0;
          plyPctEl.value = 100;
          prodPctEl.disabled = true;
          hintEl.innerHTML = 'Kategori <strong>Tenaga Kerja Nonproduksi</strong> dikunci 0% produksi / 100% nonproduksi agar tidak masuk BTKL maupun BOP. Jika karyawan juga mengerjakan tugas produksi, pilih kategori <strong>BTKL</strong> atau <strong>BOP</strong> lalu atur porsi waktunya.';
        } else {
          prodPctEl.disabled = false;
          const pVal = Math.min(100, Math.max(0, Number(prodPctEl.value || 0)));
          plyPctEl.value = Math.max(0, 100 - pVal);
          hintEl.innerHTML = kat === 'langsung'
            ? 'Jika karyawan juga mengerjakan tugas nonproduksi, atur porsi waktu produksi. Porsi nonproduksi otomatis dipisahkan ke Non-HPP.'
            : 'Jika karyawan juga mengerjakan tugas nonproduksi, hanya porsi waktu produksi yang dimasukkan ke BOP.';
        }

        const jml = parseNullableNumber(jmlEl.value);
        const upah = parseNullableNumber(upahEl.value);
        const pvLabel = document.getElementById('tkPreviewLabel');
        const pvVal = document.getElementById('tkPreviewValue');
        if (jml === null || upah === null) {
          pvLabel.textContent = 'Total Upah (kosong = tidak dikarang)';
          pvVal.textContent = 'Belum diketahui';
          return;
        }
        const totalAsli = jml * upah;
        const workDays = Number(state.profil.hariKerjaBulan) || 30;
        const totalHari = convertPeriodeAmount(totalAsli, per, state.profil.basisPeriode || 'harian', workDays);
        if (kat === 'pelayanan') {
          pvLabel.textContent = `Total Upah Nonproduksi: ${formatRupiah(totalHari)}/hari`;
          pvVal.textContent = 'Rp0 masuk HPP';
        } else if (dupEl.checked) {
          pvLabel.textContent = `Total Upah Referensi: ${formatRupiah(totalHari)}/hari (gabungan)`;
          pvVal.textContent = 'Tidak dihitung ganda';
        } else {
          const pVal = Math.min(100, Math.max(0, Number(prodPctEl.value || 0)));
          const masuk = totalHari * (pVal / 100);
          pvLabel.textContent = `Total ${formatRupiah(totalHari)} • ${kat === 'langsung' ? 'Masuk BTKL' : 'Masuk BOP'} (${pVal}%)`;
          pvVal.textContent = `${formatRupiah(masuk)}/hari`;
        }
      };

      [katEl, perEl, jmlEl, upahEl, prodPctEl, dupEl].forEach(el => {
        el.addEventListener('input', syncUI);
        el.addEventListener('change', syncUI);
      });
      syncUI();

      document.getElementById('btnSaveBTKL').addEventListener('click', () => {
        const pekerjaan = document.getElementById('tkPekerjaan').value.trim();
        if (!pekerjaan) { showToast('Nama / jenis pekerjaan wajib diisi.', 'warn'); return; }
        const kat = katEl.value;
        const jml = parseNullableNumber(jmlEl.value);
        const upah = parseNullableNumber(upahEl.value);
        const prodPct = kat === 'pelayanan' ? 0 : Math.min(100, Math.max(0, Number(prodPctEl.value || 0)));
        const plyPct = kat === 'pelayanan' ? 100 : Math.max(0, 100 - prodPct);
        const isDup = kat !== 'pelayanan' && dupEl.checked;
        let statusData = document.getElementById('tkStatus').value;
        if (jml !== null && upah !== null && statusData === 'belum_diketahui') {
          statusData = 'konfirmasi';
        }

        const payload = {
          id: isEdit ? row.id : generateId('tk'),
          pekerjaan,
          rincianTugas: document.getElementById('tkRincian').value.trim(),
          kategori: kat,
          statusData,
          jumlah: jml,
          upah,
          periode: perEl.value,
          waktuKerja: row.waktuKerja || '',
          produk: document.getElementById('tkProduk').value,
          persenKremes: row.persenKremes ?? 50,
          persenWaktuProduksi: prodPct,
          persenWaktuPelayanan: plyPct,
          dihitungDiBiaya: kat === 'pelayanan' ? false : !isDup,
          indukGabungan: isDup ? document.getElementById('tkInduk').value.trim() : '',
          catatan: document.getElementById('tkCatatan').value.trim()
        };

        if (isEdit) {
          const i = state.btkl.findIndex(x => x.id === row.id);
          if (i > -1) state.btkl[i] = payload;
        } else {
          state.btkl.push(payload);
        }
        state.laborMigratedV6 = true;
        saveState(state);
        closeModal();
        showToast('Data tenaga kerja disimpan & HPP diperbarui otomatis.', 'success');
        renderApp();
      });
    }
  });
}

function deleteBTKL(id) {
  if (!requireAdminAction()) return;
  const target = state.btkl.find(r => r.id === id);
  openConfirm({
    title: 'Hapus Data Tenaga Kerja?',
    message: `Hapus "${target ? target.pekerjaan : 'baris ini'}" dari data tenaga kerja?`,
    okLabel: 'Ya, Hapus',
    onConfirm: () => {
      state.btkl = state.btkl.filter(r => r.id !== id);
      state.laborMigratedV6 = true;
      saveState(state);
      showToast('Data tenaga kerja dihapus & HPP diperbarui.', 'info');
      renderApp();
    }
  });
}

// ============ 6. BOP ============
function renderBOP(container, hpp) {
  const bop = hpp.bop;
  const al = state.alokasi;
  const isEditable = canEditData();

  container.innerHTML = `
    ${renderReadOnlyBanner()}
    <div class="kpi-grid-3">
      <div class="kpi-card accent-success">
        <div class="kpi-top"><span class="kpi-label">Total BOP UMKM / Hari</span><span class="kpi-icon">${icon('bolt')}</span></div>
        <div class="kpi-value">${formatRupiah(bop.totalPool)}</div>
        <div class="kpi-sub">Komponen BOP ${formatRupiah(bop.totalNonTK)} + TK Tidak Langsung ${formatRupiah(bop.totalTKTL)}</div>
      </div>
      <div class="kpi-card accent-success">
        <div class="kpi-top"><span class="kpi-label">Alokasi 2 Produk (${al.porsiBopKeDuaProduk ?? 0}%)</span><span class="kpi-icon">${icon('wallet')}</span></div>
        <div class="kpi-value">${bop.totalAlokasiDua !== null ? formatRupiah(bop.totalAlokasiDua) : '-'}</div>
        <div class="kpi-sub">Kremes: ${formatRupiah(hpp.kremes.bopTot)} • Bakar: ${formatRupiah(hpp.bakar.bopTot)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">BOP per Porsi</span><span class="kpi-icon">${icon('calculator')}</span></div>
        <div class="kpi-value">${hpp.kremes.bopPerPorsi !== null ? formatRupiah(hpp.kremes.bopPerPorsi) : '-'}</div>
        <div class="kpi-sub">Dibagi ${formatNumber(hpp.produksi.totalUnitLayak, 0)} porsi</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header navy-header">
        <div><h3 class="card-title">${icon('layers')} Kebijakan Alokasi BOP Bersama</h3><p class="card-subtitle">${escapeHtml(bop.allocLabel)}</p></div>
      </div>
      <div class="card-body">
        <form id="bopAllocForm" class="split-inline">
          <label class="form-label" for="bopPorsiDua">Porsi BOP untuk 2 Produk (%):</label>
          <input class="form-control" id="bopPorsiDua" type="number" min="0" max="100" step="0.5" value="${isFilled(al.porsiBopKeDuaProduk) ? al.porsiBopKeDuaProduk : ''}" style="width:120px;" ${isEditable ? '' : 'disabled'} />
          <input class="form-control" id="bopCatatanAlloc" type="text" value="${escapeHtml(al.catatanAlokasiBop || '')}" placeholder="Dasar alokasi" style="flex:1; min-width:220px;" ${isEditable ? '' : 'disabled'} />
          ${isEditable ? `<button class="btn btn-primary btn-sm" type="submit">${icon('save')} Simpan Alokasi</button>` : ''}
        </form>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div><h3 class="card-title">${icon('bolt')} Komponen Biaya Overhead Pabrik (BOP)</h3></div>
        ${isEditable ? `<button class="btn btn-primary" type="button" onclick="openBOPModal(null)">${icon('plus')} Tambah BOP</button>` : ''}
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Nama Komponen BOP</th><th class="num">Nominal Asli</th><th>Periode</th><th class="num">Setara ${periodeLabel(hpp.basis)}</th>${isEditable ? '<th class="center">Aksi</th>' : ''}</tr></thead>
          <tbody>
            ${bop.rows.map(r => `
              <tr>
                <td><div class="item-title-cell"><span class="item-name">${escapeHtml(r.nama)}</span><div class="item-meta">${r.wajib ? `<span class="badge ${r.filled ? 'badge-ok' : 'badge-empty'}">Wajib</span>` : '<span class="badge badge-neutral">Opsional</span>'}${srcBadge(r.statusData)}</div>${r.catatan ? `<span class="item-note">${escapeHtml(r.catatan)}</span>` : ''}</div></td>
                <td class="num">${r.filled ? formatRupiah(r.nominal) : '<span class="empty-cell">Belum diisi</span>'}</td>
                <td><span class="badge badge-navy">${periodeLabel(r.periode)}</span></td>
                <td class="num"><strong>${r.filled ? formatRupiah(r.totalBasis) : '-'}</strong></td>
                ${isEditable ? `<td class="center"><div class="row-actions">
                  <button class="btn-icon" type="button" onclick="openBOPModal('${r.id}')">${icon('edit')}</button>
                  <button class="btn-icon delete" type="button" onclick="deleteBOP('${r.id}')">${icon('trash')}</button>
                </div></td>` : ''}
              </tr>
            `).join('')}
            <tr class="selected-row">
              <td>
                <div class="item-title-cell">
                  <span class="item-name">Tenaga Kerja Tidak Langsung (Otomatis dari Data Tenaga Kerja)</span>
                  <div class="item-meta"><span class="labor-badge labor-bop">BOP</span><span class="badge badge-navy">Terhubung Otomatis</span></div>
                  <span class="item-note">Mencuci peralatan masak produksi, membersihkan area dapur produksi &amp; kegiatan pendukung produksi lainnya.</span>
                </div>
              </td>
              <td class="num">${bop.totalTKTL > 0 ? formatRupiah(bop.totalTKTL) : '<span class="empty-cell">Belum diisi</span>'}</td>
              <td><span class="badge badge-navy">${periodeLabel(hpp.basis)}</span></td>
              <td class="num"><strong>${bop.totalTKTL > 0 ? formatRupiah(bop.totalTKTL) : 'Rp0'}</strong></td>
              ${isEditable ? `<td class="center"><button class="btn btn-soft btn-sm" type="button" onclick="navigate('btkl')">Atur ${icon('arrowRight')}</button></td>` : ''}
            </tr>
          </tbody>
          <tfoot><tr><td colspan="3">Total BOP (${periodeLabel(hpp.basis)})</td><td class="num">${formatRupiah(bop.totalPool)}</td>${isEditable ? '<td></td>' : ''}</tr></tfoot>
        </table>
      </div>
    </div>
  `;

  document.getElementById('bopAllocForm').addEventListener('submit', e => {
    e.preventDefault();
    if (!requireAdminAction()) return;
    const p2 = parseNullableNumber(document.getElementById('bopPorsiDua').value);
    if (p2 === null || p2 > 100) { showToast('Masukkan persentase 0–100%.', 'warn'); return; }
    state.alokasi.bopMetode = 'proporsi_layak';
    state.alokasi.porsiBopKeDuaProduk = p2;
    state.alokasi.catatanAlokasiBop = document.getElementById('bopCatatanAlloc').value.trim();
    saveState(state);
    showToast('Alokasi BOP disimpan & HPP diperbarui.', 'success');
    renderApp();
  });
}

function openBOPModal(id) {
  if (!requireAdminAction()) return;
  const existing = id ? state.bop.find(r => r.id === id) : null;
  const isEdit = Boolean(existing);
  const row = existing || { nama: '', nominal: null, periode: 'harian', wajib: false, statusData: 'konfirmasi', catatan: '' };

  openModal({
    title: isEdit ? 'Edit Komponen BOP' : 'Tambah Komponen BOP',
    bodyHtml: `
      <form id="bopForm">
        <div class="form-grid">
          <div class="form-group span-2"><label class="form-label" for="bopNama">Nama BOP *</label><input class="form-control" id="bopNama" type="text" value="${escapeHtml(row.nama)}" required /></div>
          <div class="form-group"><label class="form-label" for="bopNominal">Nominal (Rp)</label><input class="form-control" id="bopNominal" type="number" min="0" step="100" value="${isFilled(row.nominal) ? row.nominal : ''}" /></div>
          <div class="form-group"><label class="form-label" for="bopPeriode">Periode</label><select class="form-control" id="bopPeriode"><option value="harian" ${row.periode === 'harian' ? 'selected' : ''}>Harian</option><option value="mingguan" ${row.periode === 'mingguan' ? 'selected' : ''}>Mingguan</option><option value="bulanan" ${row.periode === 'bulanan' ? 'selected' : ''}>Bulanan</option></select></div>
          <div class="form-group"><label class="form-label" for="bopWajib">Status</label><select class="form-control" id="bopWajib"><option value="true" ${row.wajib ? 'selected' : ''}>Wajib</option><option value="false" ${!row.wajib ? 'selected' : ''}>Opsional</option></select></div>
          <div class="form-group"><label class="form-label" for="bopStatus">Sumber Data</label><select class="form-control" id="bopStatus">${renderStatusOptions(row.statusData)}</select></div>
          <div class="form-group span-2"><label class="form-label" for="bopCatatan">Catatan</label><input class="form-control" id="bopCatatan" type="text" value="${escapeHtml(row.catatan || '')}" /></div>
        </div>
      </form>
    `,
    footerHtml: `<button class="btn btn-outline" type="button" onclick="closeModal()">Batal</button><button class="btn btn-primary" type="button" id="btnSaveBOP">${icon('save')} Simpan</button>`,
    onReady: () => {
      document.getElementById('btnSaveBOP').addEventListener('click', () => {
        const nama = document.getElementById('bopNama').value.trim();
        if (!nama) return;
        const payload = {
          id: isEdit ? row.id : generateId('bop'),
          nama, nominal: parseNullableNumber(document.getElementById('bopNominal').value),
          periode: document.getElementById('bopPeriode').value,
          wajib: document.getElementById('bopWajib').value === 'true',
          statusData: document.getElementById('bopStatus').value,
          catatan: document.getElementById('bopCatatan').value.trim()
        };
        if (isEdit) {
          const i = state.bop.findIndex(x => x.id === row.id);
          if (i > -1) state.bop[i] = payload;
        } else {
          state.bop.push(payload);
        }
        saveState(state);
        closeModal();
        renderApp();
      });
    }
  });
}

function deleteBOP(id) {
  if (!requireAdminAction()) return;
  openConfirm({
    title: 'Hapus Komponen BOP?',
    message: 'Hapus komponen BOP ini?',
    okLabel: 'Ya, Hapus',
    onConfirm: () => {
      state.bop = state.bop.filter(r => r.id !== id);
      saveState(state);
      renderApp();
    }
  });
}

// ============ 7. DATA PRODUKSI ============
function renderProduksi(container, hpp) {
  const list = [...(state.produksi || [])].sort((a, b) => String(b.tanggal || '').localeCompare(String(a.tanggal || '')));
  const isEditable = canEditData();

  container.innerHTML = `
    ${renderReadOnlyBanner()}
    <div class="equal-grid">
      <div class="card no-margin"><div class="card-header"><h3 class="card-title">${prodBadge('kremes')} Aktif</h3></div><div class="card-body"><div style="font-size:1.35rem; font-weight:800; color:var(--navy-900);">${hpp.produksi.unitLayakKremes ?? 0} Porsi Layak Jual</div><div class="text-muted-sm">Basis pembagi HPP Ayam Kremes + Nasi</div></div></div>
      <div class="card no-margin"><div class="card-header"><h3 class="card-title">${prodBadge('bakar')} Aktif</h3></div><div class="card-body"><div style="font-size:1.35rem; font-weight:800; color:var(--navy-900);">${hpp.produksi.unitLayakBakar ?? 0} Porsi Layak Jual</div><div class="text-muted-sm">Basis pembagi HPP Ayam Bakar + Nasi</div></div></div>
    </div>

    <div class="card">
      <div class="card-header">
        <div><h3 class="card-title">${icon('clipboard')} Data Produksi &amp; Penjualan</h3><p class="card-subtitle">Ubah jumlah produksi kapan saja — HPP otomatis dihitung ulang</p></div>
        ${isEditable ? `<button class="btn btn-primary" type="button" onclick="openProduksiModal(null)">${icon('plus')} Tambah Produksi</button>` : ''}
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Tanggal</th><th>Produk</th><th class="num">Produksi</th><th class="num">Layak Jual</th><th class="num">Terjual</th><th class="num">Tersisa</th><th class="center">Status</th>${isEditable ? '<th class="center">Aksi</th>' : ''}</tr></thead>
          <tbody>
            ${list.map(r => {
              const active = (r.produkId === 'kremes' && hpp.produksi.kremes && hpp.produksi.kremes.id === r.id)
                || (r.produkId === 'bakar' && hpp.produksi.bakar && hpp.produksi.bakar.id === r.id);
              return `<tr class="${active ? 'selected-row' : ''}">
                <td><strong>${formatDateID(r.tanggal)}</strong></td>
                <td>${prodBadge(r.produkId)}</td>
                <td class="num">${isFilled(r.jumlahProduksi) ? formatNumber(r.jumlahProduksi, 0) : '-'}</td>
                <td class="num"><strong>${formatNumber(r.jumlahLayakJual, 0)}</strong></td>
                <td class="num">${isFilled(r.jumlahTerjual) ? formatNumber(r.jumlahTerjual, 0) : '-'}</td>
                <td class="num">${isFilled(r.jumlahTersisa) ? formatNumber(r.jumlahTersisa, 0) : '-'}</td>
                <td class="center">${active ? '<span class="badge badge-ok">Aktif</span>' : (isEditable ? `<button class="btn btn-soft btn-sm" type="button" onclick="selectProduksi('${r.id}','${r.produkId}')">Pilih</button>` : '<span class="badge badge-neutral">Arsip</span>')}</td>
                ${isEditable ? `<td class="center"><div class="row-actions">
                  <button class="btn-icon" type="button" onclick="openProduksiModal('${r.id}')">${icon('edit')}</button>
                  <button class="btn-icon delete" type="button" onclick="deleteProduksi('${r.id}')">${icon('trash')}</button>
                </div></td>` : ''}
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function selectProduksi(id, produkId) {
  if (!requireAdminAction()) return;
  if (produkId === 'kremes') state.selectedProduksiKremesId = id;
  else state.selectedProduksiBakarId = id;
  saveState(state);
  renderApp();
}

function openProduksiModal(id) {
  if (!requireAdminAction()) return;
  const existing = id ? state.produksi.find(r => r.id === id) : null;
  const isEdit = Boolean(existing);
  const today = new Date().toISOString().slice(0, 10);
  const row = existing || { tanggal: today, produkId: 'kremes', jumlahProduksi: 40, jumlahLayakJual: 40, jumlahTerjual: null, jumlahTersisa: null, statusData: 'konfirmasi' };

  openModal({
    title: isEdit ? 'Edit Data Produksi' : 'Tambah Data Produksi',
    bodyHtml: `
      <form id="prodForm">
        <div class="form-grid">
          <div class="form-group"><label class="form-label" for="prTanggal">Tanggal *</label><input class="form-control" id="prTanggal" type="date" value="${escapeHtml(row.tanggal)}" required /></div>
          <div class="form-group"><label class="form-label" for="prProduk">Produk</label><select class="form-control" id="prProduk"><option value="kremes" ${row.produkId === 'kremes' ? 'selected' : ''}>Ayam Kremes + Nasi</option><option value="bakar" ${row.produkId === 'bakar' ? 'selected' : ''}>Ayam Bakar + Nasi</option></select></div>
          <div class="form-group"><label class="form-label" for="prJumlah">Jumlah Produksi</label><input class="form-control" id="prJumlah" type="number" min="0" value="${isFilled(row.jumlahProduksi) ? row.jumlahProduksi : ''}" /></div>
          <div class="form-group"><label class="form-label" for="prLayak">Jumlah Layak Jual *</label><input class="form-control" id="prLayak" type="number" min="1" value="${isFilled(row.jumlahLayakJual) ? row.jumlahLayakJual : ''}" required /></div>
          <div class="form-group"><label class="form-label" for="prTerjual">Jumlah Terjual</label><input class="form-control" id="prTerjual" type="number" min="0" value="${isFilled(row.jumlahTerjual) ? row.jumlahTerjual : ''}" /></div>
          <div class="form-group"><label class="form-label" for="prTersisa">Produk Tersisa</label><input class="form-control" id="prTersisa" type="number" min="0" value="${isFilled(row.jumlahTersisa) ? row.jumlahTersisa : ''}" /></div>
          <div class="form-group span-2"><label class="form-label" for="prStatus">Sumber Data</label><select class="form-control" id="prStatus">${renderStatusOptions(row.statusData)}</select></div>
        </div>
      </form>
    `,
    footerHtml: `<button class="btn btn-outline" type="button" onclick="closeModal()">Batal</button><button class="btn btn-primary" type="button" id="btnSaveProd">${icon('save')} Simpan</button>`,
    onReady: () => {
      document.getElementById('btnSaveProd').addEventListener('click', () => {
        const layak = parseNullableNumber(document.getElementById('prLayak').value);
        if (!layak || layak <= 0) { showToast('Jumlah layak jual wajib > 0.', 'warn'); return; }
        const terjual = parseNullableNumber(document.getElementById('prTerjual').value);
        const sisaIn = parseNullableNumber(document.getElementById('prTersisa').value);
        const prodId = document.getElementById('prProduk').value;
        const payload = {
          id: isEdit ? row.id : generateId('prod'),
          tanggal: document.getElementById('prTanggal').value,
          produkId: prodId,
          jumlahProduksi: parseNullableNumber(document.getElementById('prJumlah').value) ?? layak,
          jumlahLayakJual: layak,
          jumlahTerjual: terjual,
          jumlahTersisa: sisaIn !== null ? sisaIn : (terjual !== null ? Math.max(0, layak - terjual) : null),
          statusData: document.getElementById('prStatus').value
        };
        if (isEdit) {
          const i = state.produksi.findIndex(x => x.id === row.id);
          if (i > -1) state.produksi[i] = payload;
        } else {
          state.produksi.push(payload);
          if (prodId === 'kremes') state.selectedProduksiKremesId = payload.id;
          else state.selectedProduksiBakarId = payload.id;
        }
        saveState(state);
        closeModal();
        showToast('Data produksi diperbarui & HPP dihitung ulang.', 'success');
        renderApp();
      });
    }
  });
}

function deleteProduksi(id) {
  if (!requireAdminAction()) return;
  openConfirm({
    title: 'Hapus Data Produksi?',
    message: 'Hapus catatan produksi ini?',
    okLabel: 'Ya, Hapus',
    onConfirm: () => {
      state.produksi = state.produksi.filter(r => r.id !== id);
      saveState(state);
      renderApp();
    }
  });
}

// ============ 8. PERHITUNGAN HPP ============
const hppBbbExpanded = { kremes: false, bakar: false };

function toggleHPPBbb(produkId) {
  hppBbbExpanded[produkId] = !hppBbbExpanded[produkId];
  const panel = document.getElementById(`hpp-bbb-panel-${produkId}`);
  const btn = document.getElementById(`hpp-bbb-toggle-${produkId}`);
  if (panel && btn) {
    const isOpen = hppBbbExpanded[produkId];
    panel.hidden = !isOpen;
    btn.setAttribute('aria-expanded', String(isOpen));
    btn.classList.toggle('open', isOpen);
    const lbl = btn.querySelector('.hpp-bbb-toggle-hint');
    if (lbl) lbl.textContent = isOpen ? 'Sembunyikan rincian' : 'Lihat rincian';
  } else {
    renderApp();
  }
}

function renderHPPCardWithLines(res, bbbRows, isBakar = false) {
  const produkKey = isBakar ? 'bakar' : 'kremes';
  const costKey = isBakar ? 'biayaBakar' : 'biayaKremes';
  const u = res.unitLayak || 0;
  const isOpen = Boolean(hppBbbExpanded[produkKey]);

  const chevronSvg = '<svg class="hpp-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>';

  // Kelompokkan seluruh rincian bahan baku milik produk ini sesuai urutan kelompok resep
  const groupOrder = isBakar
    ? ['Ayam & Nasi', 'Bumbu Ungkep', 'Bumbu Ayam Bakar', 'Pelengkap', 'Minyak Goreng', 'Lainnya']
    : ['Ayam & Nasi', 'Bumbu Ungkep', 'Bahan Kremesan', 'Pelengkap', 'Minyak Goreng', 'Lainnya'];

  const grouped = new Map();
  (bbbRows || []).forEach(row => {
    const g = row.kelompok || 'Lainnya';
    if (!grouped.has(g)) grouped.set(g, []);
    grouped.get(g).push(row);
  });

  // Sertakan kelompok custom jika ada yang di luar groupOrder
  const orderedGroups = [
    ...groupOrder.filter(g => grouped.has(g)),
    ...[...grouped.keys()].filter(g => !groupOrder.includes(g))
  ];

  const bbbRowsHtml = orderedGroups.map(groupName => {
    const items = grouped.get(groupName) || [];
    const groupHeader = `<tr class="hpp-bbb-group-row"><td colspan="3">${escapeHtml(groupName)}</td></tr>`;
    const itemRows = items.map(row => {
      const totalBiaya = isFilled(row[costKey]) ? Number(row[costKey]) : null;
      const perPorsi = (totalBiaya !== null && u > 0) ? (totalBiaya / u) : null;
      const cleanName = escapeHtml(row.nama);
      const qtyNote = (row.produk === 'keduanya' && isFilled(row.shareK))
        ? `<span class="hpp-bbb-subnote">Alokasi ${formatNumber((isBakar ? row.shareB : row.shareK) * 100, 0)}%</span>`
        : '';
      return `
        <tr class="hpp-bbb-item-row">
          <td><span class="hpp-bbb-item-name">${cleanName}</span>${qtyNote}</td>
          <td class="num">${perPorsi !== null ? formatRupiahExact(perPorsi) : '<span class="empty-cell">-</span>'}</td>
          <td class="num">${totalBiaya !== null ? formatRupiahExact(totalBiaya) : '<span class="empty-cell">-</span>'}</td>
        </tr>
      `;
    }).join('');
    return groupHeader + itemRows;
  }).join('');

  const itemCount = (bbbRows || []).length;

  return `
    <div class="hpp-result-card">
      <div class="hpp-result-head ${isBakar ? 'alt' : ''}">
        <h3>${escapeHtml(res.nama)}</h3>
        <p>Produksi: ${res.unitLayak !== null ? `${formatNumber(res.unitLayak, 0)} porsi` : 'Belum diisi'} &bull; Rumus: (BBB + BTKL + BOP) ÷ Porsi Layak</p>
      </div>
      <div class="hpp-result-body">
        <div class="hpp-big-value ${!res.complete ? 'locked' : ''}">
          ${res.complete ? `${formatRupiah(res.hppRupiah)} <span style="font-size:0.9rem; font-weight:600; color:var(--text-500);">/ porsi</span>` : 'Belum lengkap'}
        </div>
        ${res.complete ? `<div class="round-ref">Nilai eksak: <strong>${formatRupiahExact(res.hppExact)}</strong> • Total ${formatNumber(res.unitLayak, 0)} porsi: <strong>${formatRupiah(res.totalBiayaProduksi)}</strong></div>` : ''}

        <div class="hpp-detail-list hpp-summary-list">
          <!-- 1. BBB (Ringkasan + Dropdown Rincian Seluruh Bahan Baku) -->
          <div class="hpp-bbb-block">
            <button
              type="button"
              class="hpp-detail-row hpp-bbb-toggle ${isOpen ? 'open' : ''}"
              id="hpp-bbb-toggle-${produkKey}"
              aria-expanded="${isOpen}"
              aria-controls="hpp-bbb-panel-${produkKey}"
              onclick="toggleHPPBbb('${produkKey}')"
            >
              <span class="hpp-bbb-toggle-label">
                ${chevronSvg}
                <span class="hpp-bbb-title-wrap">
                  <span class="hpp-comp-name">BBB (Biaya Bahan Baku)</span>
                  <span class="hpp-bbb-meta">${itemCount} bahan &bull; <span class="hpp-bbb-toggle-hint">${isOpen ? 'Sembunyikan rincian' : 'Lihat rincian'}</span></span>
                </span>
              </span>
              <strong>${res.bbbOk && isFilled(res.bbbPerPorsi) ? formatRupiahExact(res.bbbPerPorsi) : '-'}</strong>
            </button>

            <div class="hpp-bbb-panel" id="hpp-bbb-panel-${produkKey}" ${isOpen ? '' : 'hidden'}>
              ${itemCount > 0 ? `
                <div class="hpp-bbb-table-wrap">
                  <table class="hpp-bbb-table">
                    <thead>
                      <tr>
                        <th>Bahan Baku</th>
                        <th class="num">/ Porsi</th>
                        <th class="num">Total (${u > 0 ? formatNumber(u, 0) : 0} porsi)</th>
                      </tr>
                    </thead>
                    <tbody>${bbbRowsHtml}</tbody>
                    <tfoot>
                      <tr>
                        <td>Total BBB</td>
                        <td class="num">${res.bbbOk && isFilled(res.bbbPerPorsi) ? formatRupiahExact(res.bbbPerPorsi) : '-'}</td>
                        <td class="num">${res.bbbOk ? formatRupiahExact(res.bbbTot) : '-'}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              ` : `<div class="hpp-bbb-empty">Belum ada data bahan baku untuk produk ini.</div>`}
            </div>
          </div>

          <!-- 2. BTKL (Satu baris ringkas) -->
          <div class="hpp-detail-row hpp-comp-row">
            <span class="hpp-comp-name">BTKL (Biaya Tenaga Kerja Langsung)</span>
            <strong>${res.btklOk && isFilled(res.btklPerPorsi) ? formatRupiahExact(res.btklPerPorsi) : '-'}</strong>
          </div>

          <!-- 3. BOP (Satu baris ringkas) -->
          <div class="hpp-detail-row hpp-comp-row">
            <span class="hpp-comp-name">BOP (Biaya Overhead Pabrik)</span>
            <strong>${res.bopOk && isFilled(res.bopPerPorsi) ? formatRupiahExact(res.bopPerPorsi) : '-'}</strong>
          </div>

          <!-- 4. Total HPP per Porsi -->
          <div class="hpp-detail-row hpp-total-row">
            <span><strong>Total HPP per Porsi</strong></span>
            <strong>${res.complete ? formatRupiah(res.hppRupiah) : 'Belum lengkap'}</strong>
          </div>

          <!-- 5. Harga Jual per Porsi -->
          <div class="hpp-detail-row">
            <span>Harga Jual per Porsi</span>
            <strong>${formatRupiah(res.hargaJual)}</strong>
          </div>

          <!-- 6. Selisih / Laba Kotor -->
          <div class="hpp-detail-row profit">
            <span>Selisih / Laba Kotor</span>
            <strong class="${res.labaKotor >= 0 ? 'pos' : 'neg'}">${res.labaKotor !== null ? `${formatRupiah(res.labaKotor)} (${formatPercent(res.marginPersen)})` : '-'}</strong>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderHPP(container, hpp) {
  const k = hpp.kremes, b = hpp.bakar;
  const isEditable = canEditData();
  container.innerHTML = `
    ${renderReadOnlyBanner()}
    <div class="callout">
      ${icon('calculator')}
      <div class="callout-body">
        <strong>Rumus Perhitungan HPP:</strong>
        <code>HPP Total = BBB + BTKL + BOP</code> &nbsp;&bull;&nbsp;
        <code>HPP per Unit = Total Biaya Produksi ÷ Jumlah Unit Produksi</code>
        <div class="text-muted-sm" style="margin-top:3px;">Klik baris <strong>BBB (Biaya Bahan Baku)</strong> pada masing-masing kartu produk untuk membuka atau menutup rincian seluruh bahan baku sesuai resepnya.</div>
      </div>
    </div>

    <section class="hpp-compare-grid">
      ${renderHPPCardWithLines(k, hpp.bbb.rowsKremes, false)}
      ${renderHPPCardWithLines(b, hpp.bbb.rowsBakar, true)}
    </section>

    <div class="card">
      <div class="card-header navy-header">
        <div><h3 class="card-title">${icon('check')} Uji Banding: Hasil Aplikasi vs Perhitungan Manual</h3><p class="card-subtitle">Masukkan hasil perhitungan manual Anda sendiri untuk membandingkan otomatis dengan hasil sistem</p></div>
      </div>
      <div class="card-body">
        <div class="manual-check-grid">
          <div class="manual-card ${k.manualMatch === true ? 'match' : (k.manualMatch === false ? 'diff' : '')}" id="manualCardKremes">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
              <strong>${escapeHtml(k.nama)}</strong>
              <span id="manStatusKremes" class="badge ${k.manualMatch === true ? 'badge-ok' : (k.manualMatch === false ? 'badge-danger' : 'badge-neutral')}">${k.manualMatch === true ? 'SAMA / SESUAI' : (k.manualMatch === false ? 'BERBEDA' : 'Belum diisi')}</span>
            </div>
            <div class="form-group" style="margin-bottom:10px;">
              <label class="form-label" for="manAppKremes">Hasil Perhitungan Aplikasi (Otomatis)</label>
              <input class="form-control" id="manAppKremes" type="text" value="${k.complete ? formatRupiah(k.hppRupiah) : 'Belum lengkap'}" readonly />
            </div>
            <div class="form-group" style="margin-bottom:8px;">
              <label class="form-label" for="manKremes">Hasil Perhitungan Manual (Rp)</label>
              <input class="form-control" id="manKremes" type="number" min="0" step="1" placeholder="Masukkan hasil perhitungan manual" value="${isFilled(state.ujiManual.kremes) ? state.ujiManual.kremes : ''}" ${isEditable ? '' : 'disabled'} />
            </div>
            <div class="text-muted-sm">Selisih (Aplikasi − Manual): <strong id="manDiffKremes">${k.manualDiff !== null ? formatRupiah(k.manualDiff) : '-'}</strong></div>
          </div>
          <div class="manual-card ${b.manualMatch === true ? 'match' : (b.manualMatch === false ? 'diff' : '')}" id="manualCardBakar">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
              <strong>${escapeHtml(b.nama)}</strong>
              <span id="manStatusBakar" class="badge ${b.manualMatch === true ? 'badge-ok' : (b.manualMatch === false ? 'badge-danger' : 'badge-neutral')}">${b.manualMatch === true ? 'SAMA / SESUAI' : (b.manualMatch === false ? 'BERBEDA' : 'Belum diisi')}</span>
            </div>
            <div class="form-group" style="margin-bottom:10px;">
              <label class="form-label" for="manAppBakar">Hasil Perhitungan Aplikasi (Otomatis)</label>
              <input class="form-control" id="manAppBakar" type="text" value="${b.complete ? formatRupiah(b.hppRupiah) : 'Belum lengkap'}" readonly />
            </div>
            <div class="form-group" style="margin-bottom:8px;">
              <label class="form-label" for="manBakar">Hasil Perhitungan Manual (Rp)</label>
              <input class="form-control" id="manBakar" type="number" min="0" step="1" placeholder="Masukkan hasil perhitungan manual" value="${isFilled(state.ujiManual.bakar) ? state.ujiManual.bakar : ''}" ${isEditable ? '' : 'disabled'} />
            </div>
            <div class="text-muted-sm">Selisih (Aplikasi − Manual): <strong id="manDiffBakar">${b.manualDiff !== null ? formatRupiah(b.manualDiff) : '-'}</strong></div>
          </div>
        </div>
        ${isEditable ? `<div class="form-actions" style="margin-top:12px; padding-top:12px;">
          <button class="btn btn-outline btn-sm" type="button" id="btnClearManual">Kosongkan Input Manual</button>
          <button class="btn btn-primary btn-sm" type="button" id="btnSaveManual">${icon('save')} Simpan Uji Manual</button>
        </div>` : ''}
      </div>
    </div>
  `;

  const updateManualComparisonUI = (key, appRes) => {
    const isK = key === 'kremes';
    const inputEl = document.getElementById(isK ? 'manKremes' : 'manBakar');
    const cardEl = document.getElementById(isK ? 'manualCardKremes' : 'manualCardBakar');
    const statusEl = document.getElementById(isK ? 'manStatusKremes' : 'manStatusBakar');
    const diffEl = document.getElementById(isK ? 'manDiffKremes' : 'manDiffBakar');
    if (!inputEl || !cardEl || !statusEl || !diffEl) return;

    const manualVal = parseNullableNumber(inputEl.value);
    const hasBoth = appRes.complete && manualVal !== null;
    const diff = hasBoth ? (appRes.hppRupiah - manualVal) : null;
    const isMatch = diff !== null ? Math.abs(diff) < 1 : null;

    cardEl.className = `manual-card ${isMatch === true ? 'match' : (isMatch === false ? 'diff' : '')}`;
    statusEl.className = `badge ${isMatch === true ? 'badge-ok' : (isMatch === false ? 'badge-danger' : 'badge-neutral')}`;
    statusEl.textContent = isMatch === true ? 'SAMA / SESUAI' : (isMatch === false ? 'BERBEDA' : 'Belum diisi');
    diffEl.textContent = diff !== null ? formatRupiah(diff) : '-';
  };

  const manKremesEl = document.getElementById('manKremes');
  const manBakarEl = document.getElementById('manBakar');
  if (manKremesEl) {
    manKremesEl.addEventListener('input', () => updateManualComparisonUI('kremes', k));
  }
  if (manBakarEl) {
    manBakarEl.addEventListener('input', () => updateManualComparisonUI('bakar', b));
  }

  const btnClearManual = document.getElementById('btnClearManual');
  if (btnClearManual) {
    btnClearManual.addEventListener('click', () => {
      if (!requireAdminAction()) return;
      state.ujiManual.kremes = null;
      state.ujiManual.bakar = null;
      saveState(state);
      showToast('Kolom perhitungan manual dikosongkan.', 'info');
      renderApp();
    });
  }

  const btnSaveManual = document.getElementById('btnSaveManual');
  if (btnSaveManual) {
    btnSaveManual.addEventListener('click', () => {
      if (!requireAdminAction()) return;
      state.ujiManual.kremes = parseNullableNumber(document.getElementById('manKremes').value);
      state.ujiManual.bakar = parseNullableNumber(document.getElementById('manBakar').value);
      saveState(state);
      showToast('Perbandingan hasil manual diperbarui.', 'success');
      renderApp();
    });
  }
}

// ============ 9. LAPORAN & CETAK PDF ============
function renderLaporan(container, hpp) {
  const p = state.profil;
  const k = hpp.kremes, b = hpp.bakar;
  const todayFormatted = formatDateID(new Date().toISOString().slice(0, 10));

  const renderSumRows = (res, isBakar) => {
    const u = res.unitLayak || 1;
    const br = res.bbbBreak || {};
    const rows = isBakar
      ? [
          ['Ayam', br.ayam / u, br.ayam],
          ['Beras', br.beras / u, br.beras],
          ['Pelengkap (Tahu, Timun, Kol, Sambal)', br.pelengkap / u, br.pelengkap],
          ['Bumbu bakar', br.bumbuBakar / u, br.bumbuBakar],
          ['Bumbu ungkep', br.bumbuUngkep / u, br.bumbuUngkep],
          ['Minyak goreng', br.minyak / u, br.minyak],
          ['BTKL (Alokasi ' + formatNumber(hpp.btkl.porsiDuaProduk, 0) + '%)', res.btklPerPorsi, res.btklTot],
          ['BOP (Alokasi ' + formatNumber(state.alokasi.porsiBopKeDuaProduk || 0, 0) + '%)', res.bopPerPorsi, res.bopTot]
        ]
      : [
          ['Ayam', br.ayam / u, br.ayam],
          ['Beras', br.beras / u, br.beras],
          ['Pelengkap (Tahu, Timun, Kol, Sambal)', br.pelengkap / u, br.pelengkap],
          ['Tepung kremesan', br.kremesan / u, br.kremesan],
          ['Bumbu ungkep', br.bumbuUngkep / u, br.bumbuUngkep],
          ['Minyak goreng', br.minyak / u, br.minyak],
          ['BTKL (Alokasi ' + formatNumber(hpp.btkl.porsiDuaProduk, 0) + '%)', res.btklPerPorsi, res.btklTot],
          ['BOP (Alokasi ' + formatNumber(state.alokasi.porsiBopKeDuaProduk || 0, 0) + '%)', res.bopPerPorsi, res.bopTot]
        ];
    return `
      <section class="report-section">
        <h3 class="report-section-title">Rincian HPP — ${escapeHtml(res.nama)} (${formatNumber(res.unitLayak, 0)} Porsi)</h3>
        <table class="report-table">
          <thead><tr><th>Komponen Biaya</th><th class="num">Biaya / Porsi</th><th class="num">Total (${formatNumber(res.unitLayak, 0)} Porsi)</th></tr></thead>
          <tbody>
            ${rows.map(([n, per, tot]) => `<tr><td>${escapeHtml(n)}</td><td class="num">${formatRupiah(per)}</td><td class="num">${formatRupiah(tot)}</td></tr>`).join('')}
            <tr class="grand-row"><td>TOTAL HPP</td><td class="num">${formatRupiah(res.hppRupiah)}</td><td class="num">${formatRupiah(res.totalBiayaProduksi)}</td></tr>
            <tr><td>Harga Jual</td><td class="num">${formatRupiah(res.hargaJual)}</td><td class="num">${formatRupiah(res.hargaJual * res.unitLayak)}</td></tr>
            <tr class="total-row"><td>Laba Kotor / Selisih (Margin ${formatPercent(res.marginPersen)})</td><td class="num">${formatRupiah(res.labaKotor)}</td><td class="num">${formatRupiah(res.labaKotor * res.unitLayak)}</td></tr>
          </tbody>
        </table>
      </section>
    `;
  };

  container.innerHTML = `
    <div class="report-toolbar no-print">
      <div class="form-hint" style="font-size:0.84rem;">${icon('info')} Klik <strong>Simpan PDF</strong> lalu pilih <em>"Save as PDF"</em>.</div>
      <div style="display:flex; gap:10px;">
        <button class="btn btn-outline" type="button" id="btnExportCsv">${icon('sheet')} Unduh CSV</button>
        <button class="btn btn-soft" type="button" id="btnPrintReport">${icon('printer')} Cetak</button>
        <button class="btn btn-primary" type="button" id="btnSavePdf">${icon('pdf')} Simpan PDF</button>
      </div>
    </div>

    <article class="report-paper">
      <header class="report-header">
        <div class="report-brand">
          <div class="report-logo">${icon('calculator')}</div>
          <div>
            <h2>${escapeHtml(p.namaUsaha)}</h2>
            <p>${escapeHtml(p.alamat)}</p>
            <p>Pemilik: <strong>${escapeHtml(p.pemilik)}</strong> • Berdiri ${escapeHtml(p.tahunBerdiri)} • Karyawan: ${formatNumber(p.jumlahKaryawan, 0)} orang</p>
          </div>
        </div>
        <div class="report-meta">
          <div><strong>LAPORAN HPP — UAS AKUNTANSI BIAYA</strong></div>
          <div>HPP Ayam Goreng Mas Anang • Basis: ${periodeLabel(hpp.basis)}</div>
          <div>Tanggal Cetak: ${todayFormatted}</div>
        </div>
      </header>

      ${renderSumRows(k, false)}
      ${renderSumRows(b, true)}

      <section class="report-section">
        <h3 class="report-section-title">Ringkasan Klasifikasi Tenaga Kerja</h3>
        <table class="report-table">
          <thead><tr><th>Kategori Tenaga Kerja</th><th class="num">Total Upah / ${periodeLabel(hpp.basis)}</th><th>Perlakuan HPP</th></tr></thead>
          <tbody>
            <tr><td>1. Tenaga Kerja Langsung (BTKL) – Karyawan Produksi</td><td class="num">${formatRupiah(hpp.btkl.totalPool)}</td><td>Masuk BTKL (alokasi ${formatNumber(hpp.btkl.porsiDuaProduk, 0)}% = ${formatRupiah(hpp.btkl.totalAlokasiDua)})</td></tr>
            <tr><td>2. Tenaga Kerja Tidak Langsung (BOP)</td><td class="num">${formatRupiah(hpp.btkl.totalTKTLBOP)}</td><td>Masuk ke komponen BOP produksi</td></tr>
            <tr><td>3. Tenaga Kerja Nonproduksi (Kasir &amp; Pelayanan)</td><td class="num">${formatRupiah(hpp.btkl.totalPelayanan)}</td><td>Terpisah — tidak masuk HPP produksi</td></tr>
          </tbody>
        </table>
      </section>

      <section class="report-section">
        <h3 class="report-section-title">Perbandingan Aplikasi vs Perhitungan Manual</h3>
        <table class="report-table">
          <thead><tr><th>Produk</th><th class="num">HPP Aplikasi</th><th class="num">HPP Manual</th><th class="num">Selisih</th><th>Status</th></tr></thead>
          <tbody>
            <tr><td>${escapeHtml(k.nama)}</td><td class="num">${formatRupiah(k.hppRupiah)}</td><td class="num">${formatRupiah(k.manualVal)}</td><td class="num">${k.manualDiff !== null ? formatRupiah(k.manualDiff) : '-'}</td><td>${k.manualMatch === true ? 'SAMA / SESUAI' : (k.manualMatch === false ? 'BERBEDA' : 'Belum diisi')}</td></tr>
            <tr><td>${escapeHtml(b.nama)}</td><td class="num">${formatRupiah(b.hppRupiah)}</td><td class="num">${formatRupiah(b.manualVal)}</td><td class="num">${b.manualDiff !== null ? formatRupiah(b.manualDiff) : '-'}</td><td>${b.manualMatch === true ? 'SAMA / SESUAI' : (b.manualMatch === false ? 'BERBEDA' : 'Belum diisi')}</td></tr>
          </tbody>
        </table>
      </section>

      <div class="report-sign-grid">
        <div><div>Mengetahui,</div><div>Pemilik ${escapeHtml(p.namaUsaha)}</div><div class="sign-space"></div><div class="sign-name">${escapeHtml(p.pemilik)}</div></div>
        <div><div>Banjarmasin, ${todayFormatted}</div><div>Penyusun Laporan UAS</div><div class="sign-space"></div><div class="sign-name">( .................................. )</div></div>
      </div>
    </article>
  `;

  document.getElementById('btnPrintReport').addEventListener('click', () => window.print());
  document.getElementById('btnSavePdf').addEventListener('click', () => setTimeout(() => window.print(), 250));
  document.getElementById('btnExportCsv').addEventListener('click', () => exportReportCSV(hpp));
}

function exportReportCSV(hpp) {
  const rows = [
    ['LAPORAN HPP UAS - ' + state.profil.namaUsaha],
    ['Produk', 'BBB/Porsi', 'BTKL/Porsi', 'BOP/Porsi', 'HPP/Porsi', 'Harga Jual', 'Laba Kotor', 'Margin (%)']
  ];
  [hpp.kremes, hpp.bakar].forEach(r => {
    rows.push([r.nama, Math.round(r.bbbPerPorsi), Math.round(r.btklPerPorsi), Math.round(r.bopPerPorsi), r.hppRupiah, r.hargaJual, r.labaKotor, r.marginPersen.toFixed(1)]);
  });
  const csv = '\uFEFF' + rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `Laporan-HPP-Mas-Anang-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  showToast('CSV berhasil diunduh.', 'success');
}

// ============ Backup / Restore / Reset ============
function exportBackupJSON() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `backup-kia-hpp-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
}

function handleImportJSON(file) {
  if (!requireAdminAction()) return;
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const p = JSON.parse(String(r.result));
      const def = createDefaultState();
      state = {
        ...def,
        ...p,
        profil: { ...def.profil, ...(p.profil || {}) },
        alokasi: { ...def.alokasi, ...(p.alokasi || {}) },
        btkl: migrateLaborRows(p.btkl, Boolean(p.laborMigratedV6)),
        laborMigratedV6: true
      };
      saveState(state);
      showToast('Data berhasil dipulihkan.', 'success');
      renderApp();
    } catch {
      showToast('Format JSON tidak valid.', 'error');
    }
  };
  r.readAsText(file);
}

// ============ Init ============
document.addEventListener('DOMContentLoaded', () => {
  hydrateStaticIcons();
  initModalBindings();

  // --- Login Form & Password Toggle ---
  const loginForm = document.getElementById('loginForm');
  const loginUsername = document.getElementById('loginUsername');
  const loginPassword = document.getElementById('loginPassword');
  const loginError = document.getElementById('loginError');
  const loginErrorText = document.getElementById('loginErrorText');
  const togglePassBtn = document.getElementById('togglePasswordBtn');
  const togglePassIcon = document.getElementById('togglePasswordIcon');

  togglePassBtn.addEventListener('click', () => {
    const isHidden = loginPassword.type === 'password';
    loginPassword.type = isHidden ? 'text' : 'password';
    togglePassBtn.setAttribute('aria-pressed', String(isHidden));
    togglePassBtn.setAttribute('aria-label', isHidden ? 'Sembunyikan password' : 'Tampilkan password');
    togglePassIcon.innerHTML = icon(isHidden ? 'eyeOff' : 'eye');
    loginPassword.focus();
  });

  document.querySelectorAll('[data-quick-user]').forEach(btn => {
    btn.addEventListener('click', () => {
      loginUsername.value = btn.dataset.quickUser;
      loginError.hidden = true;
      loginPassword.focus();
    });
  });

  loginForm.addEventListener('submit', e => {
    e.preventDefault();
    const res = authenticateUser(loginUsername.value, loginPassword.value);
    if (!res.ok) {
      loginErrorText.textContent = res.message;
      loginError.hidden = false;
      loginPassword.select();
      loginPassword.focus();
      const card = document.querySelector('.login-card');
      if (card) {
        card.classList.remove('shake');
        void card.offsetWidth;
        card.classList.add('shake');
      }
      return;
    }
    loginError.hidden = true;
    showToast(`Selamat datang, ${res.session.displayName} (${res.session.roleLabel}).`, 'success');
    enterAuthenticatedApp();
  });

  [loginUsername, loginPassword].forEach(inp => {
    inp.addEventListener('input', () => { loginError.hidden = true; });
  });

  // --- Logout ---
  document.getElementById('topbarLogoutBtn').addEventListener('click', handleLogoutRequest);
  document.getElementById('sidebarLogoutBtn').addEventListener('click', handleLogoutRequest);

  // --- Navigation & Sidebar Actions ---
  document.querySelectorAll('.nav-item').forEach(btn => btn.addEventListener('click', () => navigate(btn.dataset.page)));
  document.getElementById('menuToggleBtn').addEventListener('click', openSidebar);
  document.getElementById('sidebarCloseBtn').addEventListener('click', closeSidebar);
  document.getElementById('sidebarBackdrop').addEventListener('click', closeSidebar);
  document.getElementById('btnExportJson').addEventListener('click', () => {
    if (!requireAdminAction()) return;
    exportBackupJSON();
  });
  document.getElementById('btnImportJson').addEventListener('click', () => {
    if (!requireAdminAction()) return;
    document.getElementById('importFileInput').click();
  });
  document.getElementById('importFileInput').addEventListener('change', e => {
    handleImportJSON(e.target.files[0]);
    e.target.value = '';
  });
  document.getElementById('btnResetData').addEventListener('click', () => {
    if (!requireAdminAction()) return;
    openConfirm({
      title: 'Reset ke Data Awal Lengkap?',
      message: 'Semua perubahan akan dikembalikan ke data awal HPP Ayam Goreng Mas Anang (46 menu, klasifikasi tenaga kerja lengkap, dan data BBB/BOP terbaru).',
      okLabel: 'Ya, Reset',
      onConfirm: () => {
        state = resetStateStorage();
        showToast('Data dikembalikan ke awal.', 'info');
        renderApp();
      }
    });
  });

  // --- Cek Sesi Login ---
  if (isAuthenticated()) {
    enterAuthenticatedApp();
  } else {
    showLoginScreen();
  }
});
