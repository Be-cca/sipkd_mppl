/* core.js: sesi login persisten, konfigurasi dinamis Admin & WR 1, logo WhatsApp SVG, Tahap 1-5 (Eligibilitas JAD/Serdos terpisah, filter pengumuman, & hasil pengurusan) */

const LOGO = document.querySelector('img').src;
const $ = s => document.querySelector(s);
const SK = 'sipkd_sesi_v1';

let _savedS = {};
try { _savedS = JSON.parse(localStorage.getItem(SK)) || {}; } catch (e) {}
const S = {
  role: _savedS.role || null,
  pg:   _savedS.pg   || null,
  me:   _savedS.me   || null,
  tab:  {},
  sel:  0
};

const saveS = () => {
  try {
    localStorage.setItem(SK, JSON.stringify({ role: S.role, pg: S.pg, me: S.me }));
  } catch (e) {}
};

// --- KONFIGURASI DINAMIS AKUN ADMIN BAAD & WR 1 ---
const ensureCfg = () => {
  if (typeof D === 'undefined') return;
  if (!D.cfg) D.cfg = {};
  if (!D.cfg.admin) {
    D.cfg.admin = {
      nama: 'Sir',
      id: 'admin.baad',
      pw: 'demo1234',
      wa: '081200000000',
      jam: 'Senin-Jumat · 08.00-16.00'
    };
  }
  if (!D.cfg.wr) {
    D.cfg.wr = {
      nama: 'WR 1',
      id: 'wr1.unika',
      pw: 'demo1234'
    };
  }
};

// --- HELPER TAHAP 1-5: ELIGIBILITAS TERPISAH, STATUS PENGUMUMAN, & HASIL ---
const ensureTahap13 = () => {
  if (typeof D === 'undefined') return;
  if (!D.cfg) D.cfg = {};
  if (!D.cfg.buka) {
    D.cfg.buka = { j: true, s: true };
  }
  if (!Array.isArray(D.hasil)) {
    D.hasil = []; // Tahap 5: [{ id, d, jenis: 'JAD'|'Serdos', hasil, ket, tg }]
  }
  if (!Array.isArray(D.mut)) {
    D.mut = []; // Disiapkan untuk Tahap 6-7
  }
  if (Array.isArray(D.dos)) {
    D.dos.forEach(d => {
      const defElig = typeof d.elig === 'boolean' ? d.elig : d.jab !== 'Tenaga Pengajar';
      if (typeof d.eligJ !== 'boolean') d.eligJ = defElig;
      if (typeof d.eligS !== 'boolean') d.eligS = defElig;
      if (typeof d.kum === 'undefined') d.kum = 0;
      if (typeof d.noSk === 'undefined') d.noSk = '';
      if (typeof d.profilLengkap === 'undefined') d.profilLengkap = false;
    });
  }
};

const isElig = (d, k) => {
  if (!d) return false;
  if (k === 'j') return typeof d.eligJ === 'boolean' ? d.eligJ : (d.elig !== false);
  if (k === 's') return typeof d.eligS === 'boolean' ? d.eligS : (d.elig !== false);
  return false;
};

// Format nomor WA menjadi tautan https://wa.me/62...
const formatWaLink = num => {
  let clean = String(num || '').replace(/\D/g, '');
  if (clean.startsWith('0')) clean = '62' + clean.slice(1);
  return 'https://wa.me/' + clean;
};

// Logo WhatsApp SVG (anti gambar rusak)
const WA_ICON = `<svg width="16" height="16" viewBox="0 0 32 32" style="vertical-align:-3px;margin-right:5px;flex-shrink:0;display:inline-block" aria-hidden="true"><path fill="#25D366" d="M16 3C8.82 3 3 8.82 3 16c0 2.31.6 4.55 1.75 6.53L3 29l6.68-1.73A12.94 12.94 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3z"/><path fill="#FFFFFF" d="M22.25 19.35c-.3-.15-1.78-.88-2.05-.98-.28-.1-.48-.15-.68.15-.2.3-.78.98-.95 1.18-.18.2-.35.22-.65.07-.3-.15-1.27-.47-2.42-1.49-.9-.8-1.5-1.79-1.68-2.09-.18-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.68-1.63-.93-2.23-.24-.58-.49-.5-.68-.51h-.58c-.2 0-.52.08-.8.37-.27.3-1.05 1.02-1.05 2.5s1.07 2.9 1.22 3.1c.15.2 2.11 3.22 5.12 4.52.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.78-.73 2.03-1.43.25-.7.25-1.3.18-1.43-.08-.13-.28-.2-.58-.35z"/></svg>`;

// --- TAHAP 1: Syarat Eligible (Untuk Dosen Belum Eligible) ---
const SYARAT_ELIGIBLE = {
  s: [
    { t: 'Status Kepegawaian: Dosen Tetap & NUPTK aktif di SISTER', j: 'SK Dosen Tetap & Kartu NUPTK' },
    { t: 'Jabatan Akademik & Masa Kerja: Min. Asisten Ahli dengan masa kerja 2 tahun', j: 'SK Jabatan Akademik & TMT Pertama' },
    { t: 'Pemenuhan BKD / LKD 4 semester berturut-turut di SISTER', j: 'Rekap LKD/BKD 4 Semester' },
    { t: 'Sertifikat Pelatihan PEKERTI atau Applied Approach (AA)', j: 'Sertifikat PEKERTI / AA' },
    { t: 'Karya Ilmiah minimal pada Jurnal Nasional Terakreditasi (SINTA 1-6) / Internasional / Karya Seni', j: 'Bukti Publikasi Karya Ilmiah Awal' }
  ],
  j: [
    { t: 'Ikatan Kerja & Keaktifan: Dosen Tetap Aktif Tridharma (tidak cuti/tubel meninggalkan tugas)', j: 'Surat Keterangan Aktif Tridharma' },
    { t: 'Masa Kerja Jabatan: Min. 2 tahun sejak TMT SK Jabatan terakhir (atau 1 tahun pengangkatan pertama)', j: 'SK Jabatan Akademik Terakhir' },
    { t: 'Pemenuhan BKD / LKD 4 semester terakhir berturut-turut di SISTER BKD', j: 'Rekap LKD/BKD 4 Semester' },
    { t: 'Kualifikasi Pendidikan Minimal sesuai jenjang tujuan (S2 untuk AA/Lektor, S3 untuk LK/GB)', j: 'Copy Ijazah Terakhir' }
  ]
};

// --- TAHAP 2: Syarat Pengurusan Serdos & Kenaikan JAD (Untuk Dosen Sudah Eligible) ---
const SYARAT_PENGURUSAN = {
  s: [
    { t: 'Input & Verifikasi Karya Ilmiah pada SISTER-Layanan Serdos', j: 'Bukti Input Karya Ilmiah SISTER' },
    { t: 'Penyusunan Dokumen Portofolio & PDD-UKTPT Dosen', j: 'Dokumen Portofolio & PDD-UKTPT' },
    { t: 'Kelengkapan Penilaian Persepsional (Dekan, 3 Dosen Sejawat, 5 Mahasiswa)', j: 'Rekap Penilaian Persepsional' }
  ],
  j: [
    { t: 'Copy Ijazah dan transkrip yang dilegalisir (SK penyetaraan DIKTI bagi lulusan luar negeri)', j: 'Copy Ijazah & Transkrip Legalisir' },
    { t: 'Copy SK Dosen Tetap', j: 'Copy SK Dosen Tetap' },
    { t: 'Laporan BKD 2 Semester (Asisten Ahli) / 4 Semester (Lektor, Lektor Kepala, Guru Besar)', j: 'Laporan BKD (2 atau 4 Semester)' },
    { t: 'Formulir DUPAK (hasil konsultasi dengan BAAD)', j: 'Formulir DUPAK' },
    { t: 'Sasaran Kinerja Pegawai (SKP) 2 tahun terakhir', j: 'SKP 2 Tahun Terakhir' },
    { t: 'Surat Pernyataan Keabsahan Karya Ilmiah', j: 'Surat Pernyataan Keabsahan Karya Ilmiah' },
    { t: 'Dokumen Uji Similarity karya ilmiah', j: 'Dokumen Uji Similarity' },
    { t: 'Dokumen Bukti Korespondensi jurnal', j: 'Dokumen Bukti Korespondensi' },
    { t: 'Surat Rekomendasi Senat (Fakultas/Universitas) & Tim KIA', j: 'Surat Rekomendasi Senat & Tim KIA' }
  ]
};

const getSyaratDosen = (id, k) => {
  const d = (typeof D !== 'undefined' && Array.isArray(D.dos)) ? D.dos.find(x => String(x.id) === String(id)) : null;
  const elig = d ? isElig(d, k) : true;
  if (!elig) return SYARAT_ELIGIBLE[k] || [];
  return (D.sy && D.sy[k] && D.sy[k].length) ? D.sy[k] : (SYARAT_PENGURUSAN[k] || []);
};

const ensureDemoDosen = () => {
  if (typeof D === 'undefined' || !Array.isArray(D.dos)) return;
  if (typeof migrasiDosen === 'function') migrasiDosen();
  ensureCfg();

  if (!D.sy) D.sy = { s: [], j: [] };
  if (D.sy.s.length === 0) D.sy.s = SYARAT_PENGURUSAN.s.map(x => ({ ...x }));
  if (D.sy.j.length === 0) D.sy.j = SYARAT_PENGURUSAN.j.map(x => ({ ...x }));

  let dElig = D.dos.find(x => String(x.id) === '0412038801');
  if (dElig) {
    dElig.elig = true;
    dElig.fk = dElig.fk || 'Fakultas Teknik';
    dElig.gol = dElig.gol || 'III/c';
    dElig.tmt = dElig.tmt || '2022-03-01';
  } else {
    D.dos.unshift({
      id: '0412038801',
      n: 'Dr. Ratna Wulandari, M.Si.',
      fk: 'Fakultas Teknik',
      pr: 'Teknik Sipil',
      jab: 'Lektor',
      gol: 'III/c',
      tmt: '2022-03-01',
      hp: '081234567890',
      elig: true,
      eligJ: true,
      eligS: true,
      kum: 200,
      noSk: '',
      profilLengkap: true
    });
  }

  let dNonElig = D.dos.find(x => String(x.id) === '0419089202' || x.n.toLowerCase().includes('maria lumentut'));
  if (dNonElig) {
    dNonElig.id = '0419089202';
    dNonElig.jab = 'Tenaga Pengajar';
    dNonElig.fk = dNonElig.fk || 'Fakultas Keguruan dan Ilmu Pendidikan';
    dNonElig.gol = dNonElig.gol || 'III/a';
    dNonElig.tmt = dNonElig.tmt || '2024-09-01';
    if (typeof dNonElig.elig !== 'boolean') dNonElig.elig = false;
  } else {
    D.dos.push({
      id: '0419089202',
      n: 'Maria Lumentut, S.Pd., M.Pd.',
      fk: 'Fakultas Keguruan dan Ilmu Pendidikan',
      pr: 'Pendidikan Guru',
      jab: 'Tenaga Pengajar',
      gol: 'III/a',
      tmt: '2024-09-01',
      hp: '081298765432',
      elig: false,
      eligJ: false,
      eligS: false,
      kum: 0,
      noSk: '',
      profilLengkap: false
    });
  }

  ensureTahap13();
};

// Ikon SVG
const IC = {
  home: '<path d="M3 11l9-8 9 8v9h-6v-6H9v6H3z"/>',
  ok:   '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
  dir:  '<path d="M3 6h7l2 2h9v11H3z"/>',
  usr:  '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 15-5 16 0"/>',
  bel:  '<path d="M6 17v-6a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"/>',
  lst:  '<path d="M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1"/>',
  cht:  '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  out:  '<path d="M9 4H4v16h5M16 8l4 4-4 4M20 12H9"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>'
};
const ic = n => `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC[n]}</svg>`;

const NAV = {
  dosen: [
    ['beranda', 'Beranda', 'home'],
    ['syarat',  'Persyaratan', 'ok'],
    ['berkas',  'Berkas', 'dir'],
    ['notif',   'Notifikasi', 'bel'],
    ['pindah',  'Pindah Tempat', 'out'],
    ['profil',  'Profil', 'usr']
  ],
  admin: [
    ['beranda',      'Beranda', 'home'],
    ['dosen',        'Data Dosen', 'usr'],
    ['syarat',       'Persyaratan', 'lst'],
    ['batas',        'Pengumuman', 'bel'],
    ['verif_jad',    'JAD', 'ok'],
    ['verif_serdos', 'Serdos', 'ok'],
    ['reg',          'Registrasi dan Keluar', 'out'],
    ['lap',          'Laporan', 'cht'],
    ['akun',         'Akun Saya', 'usr']
  ],
  wr: [
    ['beranda', 'Monitoring', 'cht'],
    ['lap',     'Laporan', 'lst'],
    ['akun',    'Akun Saya', 'usr']
  ]
};

const U = {
  dosen: ['Dr. Ratna Wulandari, M.Si.', 'Dosen · Teknik Sipil'],
  admin: ['Sir', 'Admin BAAD · Verifikator'],
  wr:    ['WR 1', 'Wakil Rektor 1 · Mode Pantau']
};

const togNav = open => {
  const sb = $('aside');
  if (!sb) return;
  let ov = $('#ov');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'ov';
    ov.onclick = () => togNav(false);
    document.body.appendChild(ov);
  }
  const show = typeof open === 'boolean' ? open : !sb.classList.contains('open');
  sb.classList.toggle('open', show);
  ov.classList.toggle('on', show);
};

// Komponen UI Bersama
const DOT = { g: '✓', y: '…', r: '!' };
const c = (t, b, x = '') => `<section class="c ${x}">${t ? `<h3>${t}</h3>` : ''}${b}</section>`;
const bd = (t, k = '') => `<span class="bd ${k}">${t}</span>`;
const bar = (p, col) => `<div class="bar"><i style="width:${p}%${col ? ';background:' + col : ''}"></i></div>`;
const li = (k, t, s, r = '') => `<div class="li"><span class="dot ${k}">${DOT[k] || '•'}</span><div><b>${t}</b><small>${s}</small></div>${r}</div>`;
const st = a => `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr))">${a.map(([l, v]) => c('', `<div class="st"><span>${l}</span><b>${v}</b></div>`)).join('')}</div>`;
const tabs = (a, k) => `<div class="tabs">${a.map(([v, l]) => `<button class="${(S.tab[k] || a[0][0]) == v ? 'on' : ''}" onclick="S.tab['${k}']='${v}';draw()">${l}</button>`).join('')}</div>`;
const fd = (l, ph, t = 'text') => `<label>${l}</label><input type="${t}" placeholder="${ph}">`;
const sel = (l, a) => `<label>${l}</label><select>${a.map(o => `<option>${o}</option>`).join('')}</select>`;
const fi = (l, id, ph, t = 'text', v = '') => `<label>${l}</label><input id="${id}" type="${t}" placeholder="${ph}" value="${v}">`;
const sl = (l, id, a, v) => `<label>${l}</label><select id="${id}">${a.map(o => `<option${o == v ? ' selected' : ''}>${o}</option>`).join('')}</select>`;

const toast = m => {
  const t = $('#t');
  t.textContent = m;
  t.style.display = 'block';
  clearTimeout(toast.h);
  toast.h = setTimeout(() => (t.style.display = 'none'), 2200);
};

const modal = h => {
  $('#m>div').innerHTML = h;
  $('#m').classList.add('on');
};
const cl = () => $('#m').classList.remove('on');

const doLogout = () => {
  cl();
  S.role = null;
  S.me = null;
  S.pg = null;
  saveS();
  draw();
};

const bye = () => modal(`
  <h3 style="margin-bottom:8px">Keluar dari akun?</h3>
  <p class="note">Anda akan kembali ke halaman masuk dan perlu memasukkan NIDN atau NUPTK dan kata sandi lagi.</p>
  <div style="margin-top:16px">
    <button class="btn rd" onclick="doLogout()">Ya, Keluar</button>
    <button class="btn w" onclick="cl()">Batal</button>
  </div>
`);

const getContactHtml = () => {
  ensureCfg();
  const adm = D.cfg.admin;
  return c('Hubungi admin BAAD', `
    <p style="margin:0;line-height:1.6">
      <b>${adm.nama}</b><br>
      <a href="${formatWaLink(adm.wa)}" target="_blank" style="color:var(--g);font-weight:700;text-decoration:none;display:inline-flex;align-items:center">
        ${WA_ICON}${adm.wa} (WhatsApp)
      </a><br>
      <small class="note">${adm.jam}</small>
    </p>
  `);
};
const contact = { toString: () => getContactHtml() };

// Helper Data, Sinkronisasi Cloud, Log, & Perhitungan
const save = () => {
  try { localStorage.setItem(K, JSON.stringify(D)); } catch (e) {}
  if (typeof pushCloud === 'function') pushCloud();
};

const resetD = () => {
  try { localStorage.removeItem(K); } catch (e) {}
  D = seed();
  ensureDemoDosen();
  save();
  S.role = null;
  S.me = null;
  S.pg = null;
  saveS();
  toast('Data direset & disinkronkan');
  draw();
};

const L = (k, t, s) => { D.lg = [[k, t, s + ' · ' + now()], ...D.lg].slice(0, 30); };

const N = (id, k, t, s, jenis = 'Umum') => {
  D.nt[id] = [[k, t, s + ' · ' + now(), jenis], ...(D.nt[id] || [])];
};
const NJ = (id, tp, jenis, judul, isi) => N(id, tp, '[' + jenis + '] ' + judul, isi, jenis);

const dn = id => (D.dos.find(d => d.id == id) || { n: '(dihapus)' }).n;
const me = () => D.dos.find(d => d.id == S.me) || D.dos[0];
const fb = (id, t) => D.ber.filter(b => b.d == id && b.t == t).pop();

const SYs = (id, k) => getSyaratDosen(id, k).map(x => {
  if (!x.j) return ['g', x.t, 'Terverifikasi'];
  const b = fb(id, x.j);
  if (!b) return ['r', x.t, 'Belum diunggah (' + x.j + ')'];
  if (b.s == 'Terverifikasi') return ['g', x.t, 'Terverifikasi · ' + b.f];
  if (b.s == 'Menunggu') return ['y', x.t, 'Menunggu verifikasi · ' + b.f];
  return ['r', x.t, 'Perbaikan: ' + (b.c || 'unggah ulang')];
});

const pr = (id, k) => SYs(id, k).filter(x => x[0] == 'g').length;
const el = (id, k) => {
  const list = getSyaratDosen(id, k);
  return list.length > 0 && pr(id, k) === list.length;
};
const es = (id, k) => {
  const d = D.dos.find(x => x.id == id);
  if (d && !isElig(d, k)) {
    return el(id, k) ? 'Siap Periode Berikutnya' : (pr(id, k) > 0 ? 'Melengkapi Syarat Eligible' : 'Belum Eligible');
  }
  return el(id, k) ? 'Lengkap' : pr(id, k) ? 'Proses' : 'Belum';
};
const pct = id => {
  const tot = getSyaratDosen(id, 's').length + getSyaratDosen(id, 'j').length || 1;
  return Math.round((pr(id, 's') + pr(id, 'j')) / tot * 100);
};

const isDosenEligible = m => {
  if (!m) return false;
  if (typeof m.eligJ === 'boolean' || typeof m.eligS === 'boolean') return !!(m.eligJ || m.eligS);
  if (typeof m.elig === 'boolean') return m.elig;
  return m.jab !== 'Tenaga Pengajar';
};

const cekPelengkapanDosen = id => {
  const sySList = getSyaratDosen(id, 's');
  const syJList = getSyaratDosen(id, 'j');

  const B = D.ber.filter(b => b.d == id);
  const jenisSerdos = new Set(sySList.map(x => x.j).filter(Boolean));
  const jenisJad    = new Set(syJList.map(x => x.j).filter(Boolean));

  const berkasSerdos = B.filter(b => jenisSerdos.has(b.t));
  const berkasJad    = B.filter(b => jenisJad.has(b.t));

  const totalS = sySList.length || 1;
  const totalJ = syJList.length || 1;

  const verifS = berkasSerdos.filter(b => b.s === 'Terverifikasi').length;
  const waitS  = berkasSerdos.filter(b => b.s === 'Menunggu').length;
  const verifJ = berkasJad.filter(b => b.s === 'Terverifikasi').length;
  const waitJ  = berkasJad.filter(b => b.s === 'Menunggu').length;

  const terunggahS = Math.min(totalS, verifS + waitS);
  const terunggahJ = Math.min(totalJ, verifJ + waitJ);

  return {
    sySList, syJList, berkasSerdos, berkasJad,
    totalS, totalJ, verifS, waitS,
    remS: Math.max(0, totalS - verifS - waitS),
    verifJ, waitJ,
    remJ: Math.max(0, totalJ - verifJ - waitJ),
    terunggahS, terunggahJ,
    semuaVerif: verifS >= totalS && verifJ >= totalJ,
    semuaTerunggah: terunggahS >= totalS && terunggahJ >= totalJ,
    sVerifLengkap: verifS >= totalS,
    jVerifLengkap: verifJ >= totalJ
  };
};

const jadSelesai = m => cekPelengkapanDosen(m.id).jVerifLengkap;
const serdosTerbuka = m => isElig(m, 's') && jadSelesai(m);
const terisiSerdos = () => D.dos.filter(d => isElig(d, 's') && cekPelengkapanDosen(d.id).sVerifLengkap).length;
const jenisBerkas = b => {
  const s = getSyaratDosen(b.d, 's').some(x => x.j === b.t);
  const j = getSyaratDosen(b.d, 'j').some(x => x.j === b.t);
  return s && j ? 'Umum' : s ? 'Serdos' : j ? 'JAD' : 'Umum';
};

const dl = k => Math.ceil((new Date(D.dl[k] + 'T23:59:59') - Date.now()) / 864e5);
const dlb = k => {
  const n = dl(k);
  return bd(n < 0 ? 'Ditutup' : n + ' hari lagi', n < 0 ? 'r' : '');
};

const kb = v => (v == 'Eligible' || v == 'Lengkap' || v == 'Siap Periode Berikutnya') ? 'g' : (v == 'Belum Eligible' || v == 'Belum') ? 'r' : '';
const VT = {
  m: ['Menunggu', ['Menunggu']],
  d: ['Disetujui', ['Terverifikasi']],
  t: ['Perbaikan', ['Perbaikan', 'Ditolak']]
};
const PRODI = Object.values(FAK).flat();

const togPw = showForce => {
  const inp = $('#p');
  const icn = $('#eye-ic');
  if (!inp) return;
  const show = typeof showForce === 'boolean' ? showForce : inp.type === 'password';
  inp.type = show ? 'text' : 'password';
  if (icn) {
    icn.innerHTML = show
      ? '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>'
      : '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';
  }
};

const lgin = e => {
  e.preventDefault();
  ensureDemoDosen();
  ensureCfg();
  const u = $('#u').value.trim();
  const p = $('#p').value;
  if (!u || !p) return toast('Isi NIDN/NUPTK dan kata sandi');

  if (u.toLowerCase() === D.cfg.admin.id.toLowerCase() || u.toLowerCase() === 'admin.baad') {
    if (p !== D.cfg.admin.pw) return toast('Kata sandi Admin salah');
    S.role = 'admin'; S.me = null; S.pg = null; saveS(); draw(); return;
  }

  if (u.toLowerCase() === D.cfg.wr.id.toLowerCase() || u.toLowerCase() === 'wr1.unika') {
    if (p !== D.cfg.wr.pw) return toast('Kata sandi WR 1 salah');
    S.role = 'wr'; S.me = null; S.pg = null; saveS(); draw(); return;
  }

  const d = D.dos.find(x => String(x.id).toLowerCase() === u.toLowerCase());
  if (d) {
    const sandiDosen = d.pw || d.p || 'demo1234';
    if (p !== sandiDosen && p !== String(d.id)) {
      return toast('Kata sandi dosen salah');
    }
    S.role = 'dosen'; S.me = d.id; S.pg = null; saveS(); draw(); return;
  }

  toast('NIDN / NUPTK tidak terdaftar');
};

const stt = () => st([
  ['Total Dosen', D.dos.length],
  ['Eligible JAD', D.dos.filter(d => isElig(d, 'j')).length],
  ['Eligible Serdos', D.dos.filter(d => isElig(d, 's')).length],
  ['Berkas Menunggu', D.ber.filter(b => b.s == 'Menunggu').length]
]);

const rep = () => {
  const PR = [...new Set(D.dos.map(d => d.pr))];
  return ['Laporan', 'Pantau dan cetak', `
    <div class="grid">
      ${c('Kelengkapan Persyaratan per Prodi', PR.map(n => {
        const a = D.dos.filter(d => d.pr == n);
        const p = Math.round(a.reduce((s, d) => s + pct(d.id), 0) / a.length);
        return `<p style="margin-top:10px"><b>${n}</b><span style="float:right">${p}%</span></p>${bar(p, p < 65 ? '#C2570C' : '')}`;
      }).join('') || '<p class="note">Belum ada data.</p>')}
      ${c('Cetak dan Ekspor', `
        <p class="note" style="margin:0 0 8px">Rekap eligibilitas dan kelengkapan berkas.</p>
        <button class="btn" onclick="print()">Cetak / PDF</button>
        <button class="btn w" onclick="ex()">Ekspor Excel (CSV)</button>
      `)}
    </div>
  `];
};

const akunBox = (n, s, b) => c('', `
  <div class="li">
    <span class="dot g" style="width:54px;height:54px;background:var(--g);color:#fff">${n[0]}</span>
    <div><b>${n}</b><small>${s}</small></div>
    ${bd(b, 'g')}
  </div>
`);

// Render Utama
const P = {};

function draw(keepScroll = false) {
  ensureDemoDosen();
  ensureCfg();
  ensureTahap13();
  const r = S.role;
  $('#lg').style.display = r ? 'none' : 'grid';
  $('#app').style.display = r ? 'grid' : 'none';

  if (!r) {
    togNav(false);
    togPw(false);
    if ($('#u') && !$('#u').value) $('#p').value = '';
    return;
  }

  const n = NAV[r];
  const m = me();
  const u = r == 'dosen'
    ? [m.n, 'Dosen · ' + (m.fk || fakOf(m.pr) || '-') + ' · ' + m.pr]
    : r == 'admin'
      ? [D.cfg.admin.nama, 'Admin BAAD · Verifikator']
      : [D.cfg.wr.nama, 'Wakil Rektor 1 · Mode Pantau'];
  if (!n.some(x => x[0] == S.pg)) S.pg = n[0][0];
  saveS();

  const [a, b, h] = P[r][S.pg]();

  $('#nv').innerHTML = n.map(([k, l, i]) =>
    `<button class="${k == S.pg ? 'on' : ''}" onclick="S.pg='${k}';S.sel=0;togNav(false);draw()">${ic(i)}${l}</button>`
  ).join('');

  $('#me').innerHTML = `<b>${u[0]}</b><br>${u[1]}`;

  $('#hd').innerHTML = `
    <div class="hd-l">
      <button type="button" class="mbtn" aria-label="Buka Menu" onclick="togNav()">${ic('menu')}</button>
      <div><small>${a}</small><h1>${b}</h1></div>
    </div>
    <img src="${LOGO}" alt="Logo">
  `;

  $('#bd').innerHTML = h;
  if (!keepScroll) scrollTo(0, 0);
}

ensureDemoDosen();
if (typeof pullCloud === 'function') {
  pullCloud();
  setInterval(pullCloud, 2000);
}
