/* =========================================================
   auth.js — Autentikasi & Hak Akses KIA HPP
   Peran: Admin (kelola penuh) & Pemilik (lihat & cetak laporan)
   Menggunakan SHA-256 (pure JS agar berjalan di file:// maupun http://)
   ========================================================= */

const AUTH_SESSION_KEY = 'kia_hpp_auth_session_v1';
const AUTH_SALT = 'kia-hpp-mas-anang::';

const AUTH_ACCOUNTS = [
  {
    username: 'admin',
    passwordHash: '1c6f2cd8c2e6abe6df7745f534ad9fff6420de1e60988be5779e6a5f3bc95888',
    role: 'admin',
    displayName: 'Admin',
    roleLabel: 'Admin',
    subtitle: 'Kelola Data & Perhitungan HPP'
  },
  {
    username: 'pemilik',
    passwordHash: 'a171bdbe4548eb0c288ece51a998d47bf8b5e6ec435819916dd695a64d0be4d0',
    role: 'pemilik',
    displayName: 'Vera Adriani',
    roleLabel: 'Pemilik',
    subtitle: 'Lihat Dashboard & Cetak Laporan'
  }
];

function utf8ToBytes(str) {
  if (typeof TextEncoder !== 'undefined') {
    return Array.from(new TextEncoder().encode(str));
  }
  const utf8 = unescape(encodeURIComponent(str));
  const bytes = [];
  for (let i = 0; i < utf8.length; i++) {
    bytes.push(utf8.charCodeAt(i));
  }
  return bytes;
}

function sha256Hex(message) {
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  const H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ];
  const rotr = (n, x) => (x >>> n) | (x << (32 - n));

  const bytes = utf8ToBytes(message);
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while ((bytes.length % 64) !== 56) bytes.push(0);

  const highBits = Math.floor(bitLen / 0x100000000);
  const lowBits = bitLen >>> 0;
  bytes.push(
    (highBits >>> 24) & 0xff, (highBits >>> 16) & 0xff, (highBits >>> 8) & 0xff, highBits & 0xff,
    (lowBits >>> 24) & 0xff, (lowBits >>> 16) & 0xff, (lowBits >>> 8) & 0xff, lowBits & 0xff
  );

  const W = new Array(64);
  for (let offset = 0; offset < bytes.length; offset += 64) {
    for (let i = 0; i < 16; i++) {
      const j = offset + i * 4;
      W[i] = ((bytes[j] << 24) | (bytes[j + 1] << 16) | (bytes[j + 2] << 8) | bytes[j + 3]) >>> 0;
    }
    for (let i = 16; i < 64; i++) {
      const s0 = (rotr(7, W[i - 15]) ^ rotr(18, W[i - 15]) ^ (W[i - 15] >>> 3)) >>> 0;
      const s1 = (rotr(17, W[i - 2]) ^ rotr(19, W[i - 2]) ^ (W[i - 2] >>> 10)) >>> 0;
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = (rotr(6, e) ^ rotr(11, e) ^ rotr(25, e)) >>> 0;
      const ch = ((e & f) ^ ((~e) & g)) >>> 0;
      const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
      const S0 = (rotr(2, a) ^ rotr(13, a) ^ rotr(22, a)) >>> 0;
      const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
      const temp2 = (S0 + maj) >>> 0;

      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }

    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
  }

  return H.map(v => v.toString(16).padStart(8, '0')).join('');
}

function hashPassword(password) {
  return sha256Hex(AUTH_SALT + String(password));
}

function createSessionToken(username) {
  const rand = Math.random().toString(36).slice(2) + Date.now().toString(36);
  return sha256Hex(`${AUTH_SALT}${username}::${rand}`);
}

function getAuthSession() {
  try {
    const raw = sessionStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.username || !parsed.role || !parsed.token) return null;
    const acct = AUTH_ACCOUNTS.find(a => a.username === parsed.username && a.role === parsed.role);
    if (!acct) return null;
    return {
      username: acct.username,
      role: acct.role,
      displayName: acct.displayName,
      roleLabel: acct.roleLabel,
      subtitle: acct.subtitle,
      loginAt: parsed.loginAt,
      token: parsed.token
    };
  } catch {
    return null;
  }
}

function isAuthenticated() {
  return getAuthSession() !== null;
}

function isAdmin() {
  const s = getAuthSession();
  return Boolean(s && s.role === 'admin');
}

function isPemilik() {
  const s = getAuthSession();
  return Boolean(s && s.role === 'pemilik');
}

function canEditData() {
  return isAdmin();
}

function canViewPage(page) {
  if (!isAuthenticated()) return false;
  // Admin dan Pemilik dapat melihat seluruh halaman rincian biaya & laporan,
  // namun Pemilik berada dalam mode lihat saja (read-only).
  const allowed = ['dashboard', 'profil', 'daftar-menu', 'bbb', 'btkl', 'bop', 'produksi', 'hpp', 'laporan'];
  return allowed.includes(page);
}

function authenticateUser(username, password) {
  const uname = String(username || '').trim().toLowerCase();
  const pass = String(password || '');

  if (!uname || !pass) {
    return { ok: false, message: 'Username dan password wajib diisi.' };
  }

  const acct = AUTH_ACCOUNTS.find(a => a.username === uname);
  const inputHash = hashPassword(pass);

  if (!acct || inputHash !== acct.passwordHash) {
    return { ok: false, message: 'Username atau password salah. Silakan periksa kembali.' };
  }

  const session = {
    username: acct.username,
    role: acct.role,
    displayName: acct.displayName,
    roleLabel: acct.roleLabel,
    subtitle: acct.subtitle,
    loginAt: new Date().toISOString(),
    token: createSessionToken(acct.username)
  };

  try {
    sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
  } catch (err) {
    console.error('Gagal menyimpan sesi login:', err);
    return { ok: false, message: 'Gagal membuat sesi login di browser ini.' };
  }

  return { ok: true, session };
}

function clearAuthSession() {
  try {
    sessionStorage.removeItem(AUTH_SESSION_KEY);
  } catch (err) {
    console.error('Gagal menghapus sesi login:', err);
  }
}
