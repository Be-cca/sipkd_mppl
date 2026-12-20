/* admin.js: layar Admin BAAD (Tahap 1-5: Daftar Eligibilitas, Toggle Pengumuman, Daftar Dosen yang Sudah Memasukkan Berkas, & Pengumuman Hasil Naik JAD / Lulus Serdos) */
const act = (id, ok, katOverride) => {
  const b = D.ber.find(x => x.id == id);
  const ct = $('#ct').value.trim();
  if (!ok && !ct) return toast('Catatan wajib diisi jika meminta perbaikan');
  b.s = ok ? 'Terverifikasi' : 'Perbaikan';
  b.c = ct;
  const katLabel = katOverride || jenisBerkas(b);
  NJ(
    b.d,
    ok ? 'g' : 'r',
    katLabel === 'Umum' ? jenisBerkas(b) : katLabel,
    ok ? 'Berkas disetujui' : 'Berkas perlu perbaikan',
    b.t + (ct ? ' · ' + ct : '') + ' · oleh Admin BAAD'
  );
  L(ok ? 'g' : 'r', 'Admin ' + (ok ? 'menyetujui ' : 'meminta perbaikan ') + b.t, dn(b.d));
  save();
  S.sel = 0;
  draw(true);
  toast(ok ? 'Berkas disetujui' : 'Status berkas diubah menjadi Perbaikan');
};

// Tahap 2: Toggle Eligibilitas Terpisah (JAD / Serdos)
const setEligDosen = (id, jenis, val) => {
  const d = D.dos.find(x => String(x.id) === String(id));
  if (!d) return;
  if (jenis === 'j') d.eligJ = val;
  if (jenis === 's') d.eligS = val;
  d.elig = !!(d.eligJ || d.eligS);
  d.cekEligStatus = 'Sudah Dicek';

  const label = jenis === 'j' ? 'JAD' : 'Serdos';
  NJ(
    d.id,
    val ? 'g' : 'r',
    label,
    val ? `Masuk Daftar Eligibilitas ${label}` : `Belum Eligible ${label}`,
    val
      ? `Profil Anda telah diverifikasi Admin BAAD. Anda dinyatakan ELIGIBLE untuk pengurusan ${label}.`
      : `Berdasarkan pengecekan profil oleh Admin BAAD, Anda saat ini belum masuk daftar eligibilitas ${label}.`
  );
  L(val ? 'g' : 'y', `Eligibilitas ${label}`, `${d.n} → ${val ? 'Eligible' : 'Belum Eligible'}`);
  save();
  toast(`${d.n}: ${label} = ${val ? 'Eligible' : 'Belum Eligible'}`);
  draw(true);
};

const setElig = (id, statusElig) => {
  const d = D.dos.find(x => String(x.id) === String(id));
  if (!d) return;
  d.eligJ = statusElig;
  d.eligS = statusElig;
  d.elig = statusElig;
  d.cekEligStatus = 'Sudah Dicek';
  NJ(
    d.id,
    statusElig ? 'g' : 'y',
    'JAD',
    statusElig ? 'Status Ditetapkan Eligible' : 'Status Eligibilitas Diperbarui',
    statusElig
      ? 'Selamat! Akun Anda kini Eligible dan dapat melengkapi berkas pengurusan JAD & Serdos.'
      : 'Status diatur ke Belum Eligible (Tahap 1).'
  );
  L(statusElig ? 'g' : 'y', 'Admin mengubah status eligibilitas ' + d.n, statusElig ? 'Menjadi Eligible' : 'Belum Eligible');
  save();
  cl();
  draw(true);
  toast(statusElig ? 'Dosen ditetapkan Eligible!' : 'Status diubah menjadi Belum Eligible');
};

// Tahap 3: Toggle Buka / Tutup Pengumuman JAD & Serdos
const togBuka = k => {
  ensureTahap13();
  D.cfg.buka[k] = !D.cfg.buka[k];
  const nm = k === 'j' ? 'Kenaikan JAD' : 'Serdos';
  L(D.cfg.buka[k] ? 'g' : 'r', `Pengumuman ${nm}`, D.cfg.buka[k] ? 'Dibuka untuk dosen eligible' : 'Ditutup');
  save();
  toast(`Pengumuman ${nm} ${D.cfg.buka[k] ? 'dibuka' : 'ditutup'}`);
  draw(true);
};

// Tahap 5: Tetapkan & Umumkan Hasil Pengurusan (Naik JAD / Lulus Serdos)
const tambahHasil = () => {
  ensureTahap13();
  const dId   = $('#hs-dos').value;
  const jenis = $('#hs-jenis').value;
  const hasil = $('#hs-txt').value.trim();
  const ket   = $('#hs-ket').value.trim();

  if (!dId || !hasil) return toast('Pilih dosen dan isi hasil pengurusan (mis. Naik Lektor / Lulus Serdos)');

  const item = {
    id: Date.now(),
    d: dId,
    jenis,
    hasil,
    ket,
    tg: fmt(Date.now())
  };
  D.hasil.unshift(item);

  NJ(
    dId,
    'g',
    jenis,
    `Pengumuman Hasil: ${hasil}`,
    `Selamat! Anda dinyatakan ${hasil}${ket ? ' (' + ket + ')' : ''}. Silakan lakukan pemutakhiran data SK terbaru, TMT, dan KUM.`
  );
  L('g', `Pengumuman Hasil ${jenis}`, `${dn(dId)} → ${hasil}`);
  $('#hs-txt').value = '';
  $('#hs-ket').value = '';
  save();
  toast(`Hasil ${jenis} untuk ${dn(dId)} berhasil diumumkan!`);
  draw(true);
};

const hapusHasil = id => {
  ensureTahap13();
  if (!confirm('Hapus pengumuman hasil ini?')) return;
  D.hasil = D.hasil.filter(h => h.id !== id);
  save();
  toast('Pengumuman hasil dihapus');
  draw(true);
};

const renderTabEligibilitas = () => {
  ensureTahap13();
  const rows = D.dos.map(d => `
    <div class="li" style="align-items:center">
      <span class="dot ${isElig(d, 'j') || isElig(d, 's') ? 'g' : 'y'}">${isElig(d, 'j') || isElig(d, 's') ? '✓' : '…'}</span>
      <div>
        <b>${d.n}</b>
        <small>${d.id} · ${d.pr} · ${d.jab} (${d.gol || '-'}) · KUM: ${d.kum || 0} · TMT: ${d.tmt || '-'}</small>
        <div style="margin-top:4px;display:flex;flex-wrap:wrap;gap:4px">
          ${d.profilLengkap ? bd('Profil Diisi Dosen', 'g') : bd('Belum Update Profil', '')}
          ${isElig(d, 'j') ? bd('Eligible JAD', 'g') : bd('Belum JAD', 'r')}
          ${isElig(d, 's') ? bd('Eligible Serdos', 'g') : bd('Belum Serdos', 'r')}
        </div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">
        <button type="button" class="btn ${isElig(d, 'j') ? 'w d' : ''}" style="min-height:32px;padding:0 10px;font-size:12px"
          onclick="setEligDosen('${d.id}','j',${!isElig(d, 'j')})">
          ${isElig(d, 'j') ? 'Cabut JAD' : 'Eligible JAD'}
        </button>
        <button type="button" class="btn ${isElig(d, 's') ? 'w d' : ''}" style="min-height:32px;padding:0 10px;font-size:12px"
          onclick="setEligDosen('${d.id}','s',${!isElig(d, 's')})">
          ${isElig(d, 's') ? 'Cabut Serdos' : 'Eligible Serdos'}
        </button>
      </div>
    </div>
  `).join('');

  return c('Daftar Eligibilitas Dosen (JAD & Serdos)', rows || '<p class="note">Belum ada data dosen.</p>');
};

const out = id => {
  const n = dn(id);
  D.dos = D.dos.filter(d => d.id != id);
  D.ber = D.ber.filter(b => b.d != id);
  D.rq = D.rq.filter(r => r.d != id);
  L('r', 'Admin mengeluarkan ' + n, 'Dikeluarkan dari database');
  save();
  cl();
  draw(true);
  toast('Dosen dikeluarkan dari database');
};

const mk = (id, n, fk, p, j, gol, tmt, hp) => {
  id = id.trim();
  n = n.trim();
  if (!id || !n) return toast('NIDN dan nama wajib diisi');
  if (!fk || !p) return toast('Fakultas dan program studi wajib diisi');
  if (!gol) return toast('Golongan wajib diisi');
  if (D.dos.some(d => d.id == id)) return toast('NIDN sudah terdaftar');
  const defElig = j !== 'Tenaga Pengajar';
  D.dos.push({ id, n, fk, pr: p, jab: j, gol, tmt: tmt || '', hp: hp || '', elig: defElig, eligJ: defElig, eligS: defElig, kum: 0, noSk: '', profilLengkap: false });
  N(id, 'g', 'Akun dibuat', 'Selamat datang di SIPKD', 'Umum');
  L('g', 'Admin mendaftarkan ' + n, 'Registrasi ' + id + ' · ' + fk + ' / ' + p);
  save();
  cl();
  draw(true);
  toast('Dosen tersimpan');
};

const add = () => {
  modal(`
    <h3>Tambah Dosen</h3>
    ${fi('NIDN / NUPTK', 'a1', 'Nomor unik pendidik')}
    ${fi('Nama lengkap', 'a2', 'Nama dan gelar')}
    ${sl('Fakultas', 'a0', Object.keys(FAK))}
    ${sl('Program studi', 'a3', FAK[Object.keys(FAK)[0]])}
    ${sl('Jabatan', 'a4', ['Tenaga Pengajar', 'Asisten Ahli', 'Lektor', 'Lektor Kepala'])}
    ${sl('Golongan', 'a5', GOL)}
    ${fi('TMT (Terhitung Mulai Tanggal)', 'a7', '', 'date')}
    ${fi('No. HP', 'a6', '08xxxxxxxxxx')}
    <p class="note">Kata sandi awal sama dengan NIDN/NUPTK.</p>
    <button class="btn" onclick="mk($('#a1').value,$('#a2').value,$('#a0').value,$('#a3').value,$('#a4').value,$('#a5').value,$('#a7').value,$('#a6').value)">Simpan Dosen</button>
    <button class="btn w" onclick="cl()">Batal</button>
  `);
  setTimeout(() => {
    const f = $('#a0'), p = $('#a3');
    if (f && p) {
      const isi = () => { p.innerHTML = FAK[f.value].map(x => '<option>' + x + '</option>').join(''); };
      f.onchange = isi;
      isi();
    }
  }, 0);
};

const addS = () => modal(`
  <h3>Tambah Persyaratan Pengurusan</h3>
  ${fi('Nama persyaratan', 's1', 'Mis. Sertifikat bahasa')}
  ${fi('Jenis berkas yang diminta', 's2', 'Mis. Sertifikat Bahasa')}
  <button class="btn" style="margin-top:12px" onclick="adS()">Simpan</button>
  <button class="btn w" onclick="cl()">Batal</button>
`);

const adS = () => {
  const t = $('#s1').value.trim();
  const j = $('#s2').value.trim();
  const k = S.tab.as || 's';
  if (!t) return toast('Nama persyaratan wajib diisi');
  D.sy[k].push({ t, j: j || t });
  D.dos.forEach(d => NJ(d.id, 'y', k === 's' ? 'Serdos' : 'JAD', 'Persyaratan diperbarui', 'Admin menambah syarat: ' + t));
  L('y', 'Admin menambah persyaratan', t);
  save();
  cl();
  draw(true);
  toast('Persyaratan ditambahkan');
};

const delSy = (k, i) => {
  const x = D.sy[k][i];
  if (!x || !confirm('Hapus persyaratan "' + x.t + '"?')) return;
  D.sy[k].splice(i, 1);
  L('r', 'Admin menghapus persyaratan', x.t);
  save();
  draw(true);
  toast('Persyaratan dihapus');
};

const sd = () => {
  const a = $('#ds').value;
  const b = $('#dj').value;
  if (!a || !b) return toast('Isi kedua tanggal');
  D.dl = { s: a, j: b };
  D.dos.forEach(d => {
    NJ(d.id, 'y', 'Serdos', 'Batas unggah diperbarui', 'Batas Serdos ' + fmt(a));
    NJ(d.id, 'y', 'JAD', 'Batas unggah diperbarui', 'Batas JAD ' + fmt(b));
  });
  L('y', 'Admin mengatur batas unggah', 'Serdos ' + fmt(a) + ' · JAD ' + fmt(b));
  save();
  draw(true);
  toast('Batas waktu disimpan');
};

const simpanAdminBaru = () => {
  ensureCfg();
  const nama = $('#adm-nama').value.trim();
  const id   = $('#adm-id').value.trim();
  const pw   = $('#adm-pw').value.trim();
  const wa   = $('#adm-wa').value.trim();
  const jam  = $('#adm-jam').value.trim();

  if (!nama || !id || !pw || !wa) {
    return toast('Nama, Username/NIDN, Kata Sandi, dan Nomor WA wajib diisi');
  }

  D.cfg.admin = { nama, id, pw, wa, jam: jam || 'Senin-Jumat · 08.00-16.00' };
  L('g', 'Admin memperbarui data akun Admin BAAD', 'Admin aktif: ' + nama + ' · WA: ' + wa);
  save();
  draw(true);
  toast('Data & Nomor WA Admin BAAD baru berhasil disimpan!');
};

const simpanWrBaru = () => {
  ensureCfg();
  const nama = $('#wr-nama').value.trim();
  const id   = $('#wr-id').value.trim();
  const pw   = $('#wr-pw').value.trim();

  if (!nama || !id || !pw) {
    return toast('Nama, Username/NIDN, dan Kata Sandi WR 1 wajib diisi');
  }

  D.cfg.wr = { nama, id, pw };
  L('g', 'Admin mengganti akun Wakil Rektor 1', 'WR 1 aktif: ' + nama + ' (' + id + ')');
  save();
  draw(true);
  toast('Akun Wakil Rektor 1 (WR 1) berhasil diganti!');
};

const kirimPengumuman = () => {
  const tujuan = $('#pg-tujuan').value;
  const kat    = $('#pg-kat').value;
  const judul  = $('#pg-judul').value.trim();
  const isi    = $('#pg-isi').value.trim();

  if (!judul || !isi) return toast('Judul dan isi pengumuman wajib diisi');

  if (tujuan === 'ALL') {
    D.dos.forEach(d => {
      if (kat === 'Umum') N(d.id, 'y', judul, isi, 'Umum');
      else NJ(d.id, 'y', kat, judul, isi);
    });
    L('y', 'Admin mengirim pengumuman ke semua dosen', judul);
    toast('Pengumuman dikirim ke semua dosen (' + D.dos.length + ')');
  } else {
    if (kat === 'Umum') N(tujuan, 'y', judul, isi, 'Umum');
    else NJ(tujuan, 'y', kat, judul, isi);
    L('y', 'Admin mengirim pengumuman ke ' + dn(tujuan), judul);
    toast('Pengumuman dikirim ke ' + dn(tujuan));
  }

  $('#pg-judul').value = '';
  $('#pg-isi').value = '';
  save();
  draw(true);
};

const umumkanPeriodeMulai = () => {
  const kat   = $('#pg-kat').value;
  const label = kat === 'Umum' ? 'Serdos & Kenaikan JAD' : kat;
  const judul = 'Periode ' + label + ' Telah Dibuka';
  const isi   = 'Periode pengajuan ' + label + ' resmi dimulai. Segera lengkapi dan unggah berkas sebelum batas waktu (JAD: ' + fmt(D.dl.j) + ' · Serdos: ' + fmt(D.dl.s) + ').';

  D.dos.forEach(d => {
    if (kat === 'Umum') {
      if (isElig(d, 'j')) NJ(d.id, 'g', 'JAD', 'Periode Kenaikan JAD Telah Dibuka', 'Segera unggah berkas JAD sebelum ' + fmt(D.dl.j) + '.');
      if (isElig(d, 's')) NJ(d.id, 'g', 'Serdos', 'Periode Serdos Telah Dibuka', 'Segera lengkapi berkas JAD & Serdos sebelum ' + fmt(D.dl.s) + '.');
    } else {
      const k = kat === 'Serdos' ? 's' : 'j';
      if (isElig(d, k)) NJ(d.id, 'g', kat, judul, isi);
    }
  });

  L('g', 'Admin mengumumkan periode ' + label + ' mulai', 'Terkirim ke dosen eligible');
  save();
  draw(true);
  toast('Pengumuman dikirim hanya ke dosen yang Eligible!');
};

const umumkanDosenEligible = () => {
  const targetId = $('#pg-tujuan').value;
  if (targetId === 'ALL') {
    return toast('Pilih nama dosen tertentu terlebih dahulu pada kolom Tujuan Penerima');
  }
  const d = D.dos.find(x => String(x.id) === String(targetId));
  if (!d) return toast('Dosen tidak ditemukan');

  d.elig = true;
  d.eligJ = true;
  d.eligS = true;

  NJ(
    d.id,
    'g',
    'JAD',
    'Status Eligible Aktif — Bisa Mengurus Berkas',
    'Selamat! Anda dinyatakan Eligible dan sudah dapat mengurus serta mengunggah berkas Kenaikan JAD & Serdos (Tahap 2).'
  );
  L('g', 'Admin mengumumkan status Eligible ke ' + d.n, 'Akun diaktifkan ke Tahap 2');
  save();
  draw(true);
  toast('Status Eligible & pengumuman dikirim ke ' + d.n);
};

const modalBukaSerdos = () => modal(`
  <h3>Buka Periode Serdos</h3>
  ${fi('Kuota (jumlah dosen yang dibuka)', 'kq', 'Mis. 10', 'number')}
  <p class="note">Hanya dosen yang JAD-nya sudah terverifikasi yang dapat mengurus Serdos. Pengumuman kuota dikirim ke dosen eligible Serdos.</p>
  <button class="btn" onclick="bukaSerdos()">Buka dan Umumkan</button>
  <button class="btn w" onclick="cl()">Batal</button>
`);

const bukaSerdos = () => {
  const k = parseInt($('#kq').value, 10);
  if (!k || k < 1) return toast('Isi kuota minimal 1');
  D.srd = { buka: true, kuota: k };
  ensureTahap13();
  D.cfg.buka.s = true;
  const siap = D.dos.filter(d => isElig(d, 's') && cekPelengkapanDosen(d.id).jVerifLengkap).length;
  D.dos.filter(d => isElig(d, 's')).forEach(d => NJ(d.id, 'g', 'Serdos', 'Periode Serdos dibuka',
    'Kuota dibuka: ' + k + ' dosen. Batas ' + fmt(D.dl.s) + '. Syarat: JAD sudah terverifikasi.'));
  L('g', 'Admin membuka periode Serdos', 'Kuota ' + k + ' · ' + siap + ' dosen siap (JAD lengkap)');
  save();
  cl();
  draw(true);
  toast('Serdos dibuka, kuota ' + k + ' diumumkan ke dosen eligible');
};

const tutupSerdos = () => {
  D.srd = { buka: false, kuota: D.srd ? D.srd.kuota : 0 };
  ensureTahap13();
  D.cfg.buka.s = false;
  D.dos.forEach(d => NJ(d.id, 'y', 'Serdos', 'Periode Serdos ditutup', 'Pendaftaran Serdos telah ditutup.'));
  L('y', 'Admin menutup periode Serdos', '');
  save();
  draw(true);
  toast('Periode Serdos ditutup');
};

const filterBarHtml = () => `
  <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px">
    <select id="ff" onchange="filt()"><option value="">Semua fakultas</option>${Object.keys(FAK).map(f => '<option>' + f + '</option>').join('')}</select>
    <select id="fp" onchange="filt()"><option value="">Semua prodi</option>${PRODI.map(p => '<option>' + p + '</option>').join('')}</select>
    <select id="fg" onchange="filt()"><option value="">Semua golongan</option>${GOL.map(g => '<option>' + g + '</option>').join('')}</select>
  </div>`;

const filt = () => {
  const q = ($('#q') ? $('#q').value : '').toLowerCase();
  const ff = $('#ff') ? $('#ff').value : '';
  const fp = $('#fp') ? $('#fp').value : '';
  const fg = $('#fg') ? $('#fg').value : '';
  document.querySelectorAll('#tb tr').forEach(r => {
    const d = D.dos.find(x => r.textContent.includes(String(x.id)));
    const ok = r.textContent.toLowerCase().includes(q)
      && (!ff || (d && d.fk === ff))
      && (!fp || (d && d.pr === fp))
      && (!fg || (d && d.gol === fg));
    r.style.display = ok ? '' : 'none';
  });
};

const detail = id => {
  const d = D.dos.find(x => x.id == id);
  const B = D.ber.filter(b => b.d == id);
  const sySList = getSyaratDosen(id, 's');
  const syJList = getSyaratDosen(id, 'j');
  const isEligAll = isElig(d, 'j') || isElig(d, 's');

  const jenisSerdos = new Set(sySList.map(x => x.j).filter(Boolean));
  const jenisJad    = new Set(syJList.map(x => x.j).filter(Boolean));

  const berSerdos = B.filter(b => jenisSerdos.has(b.t));
  const berJad    = B.filter(b => jenisJad.has(b.t));

  const renderItemBerkas = b => {
    const ic = b.s == 'Terverifikasi' ? 'g' : (b.s == 'Ditolak' || b.s == 'Perbaikan') ? 'r' : 'y';
    return li(ic, b.t, b.f + ' · ' + b.s + (b.c ? ' (' + b.c + ')' : ''));
  };

  modal(`
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:4px">
      <h3 style="margin:0">${d.n}</h3>
      <div style="display:flex;gap:4px">
        ${bd(isElig(d, 'j') ? 'Eligible JAD' : 'Belum JAD', isElig(d, 'j') ? 'g' : 'r')}
        ${bd(isElig(d, 's') ? 'Eligible Serdos' : 'Belum Serdos', isElig(d, 's') ? 'g' : 'r')}
      </div>
    </div>
    <p class="note" style="margin:0 0 12px">NIDN ${d.id} · ${d.jab} · Gol. ${d.gol || '-'} · KUM ${d.kum || 0} · TMT ${d.tmt ? fmt(d.tmt) : '-'} · ${d.fk || '-'} / ${d.pr}${d.hp ? ' · ' + d.hp : ''}</p>

    <div style="border:1px solid var(--b);border-radius:12px;padding:12px 14px;margin-bottom:12px;background:rgba(128,128,128,0.04)">
      <p style="margin:0 0 6px"><b>${isElig(d, 'j') ? '1. Pengurusan Kenaikan JAD (Wajib Selesai Dulu)' : '1. Syarat Eligible JAD'}</b> <b style="float:right">${pr(id, 'j')} dari ${syJList.length}</b></p>
      ${bar(pr(id, 'j') / (syJList.length || 1) * 100, '#C2570C')}
      ${SYs(id, 'j').map(x => li(...x)).join('')}
      <p style="margin:10px 0 4px;font-size:12.5px"><b>Berkas JAD diunggah (${berJad.length})</b></p>
      ${berJad.map(renderItemBerkas).join('') || '<p class="note" style="margin:4px 0 0">Belum ada berkas JAD yang diunggah.</p>'}
    </div>

    <div style="border:1px solid var(--b);border-radius:12px;padding:12px 14px;margin-bottom:12px;background:rgba(128,128,128,0.04)">
      <p style="margin:0 0 6px"><b>${isElig(d, 's') ? '2. Pengurusan Serdos (Terbuka Setelah JAD Lengkap)' : '2. Syarat Eligible Serdos'}</b> <b style="float:right">${pr(id, 's')} dari ${sySList.length}</b></p>
      ${bar(pr(id, 's') / (sySList.length || 1) * 100)}
      ${SYs(id, 's').map(x => li(...x)).join('')}
      <p style="margin:10px 0 4px;font-size:12.5px"><b>Berkas Serdos diunggah (${berSerdos.length})</b></p>
      ${berSerdos.map(renderItemBerkas).join('') || '<p class="note" style="margin:4px 0 0">Belum ada berkas Serdos yang diunggah.</p>'}
    </div>

    <div style="margin-top:12px;display:flex;flex-wrap:wrap;gap:8px">
      ${!isEligAll
        ? `<button class="btn" onclick="setElig('${id}', true)">Tetapkan Eligible (JAD &amp; Serdos)</button>`
        : `<button class="btn w" onclick="setElig('${id}', false)">Set Belum Eligible</button>`}
      <button class="btn w" onclick="cl();L('y','Admin mereset sandi',dn('${id}'));save();toast('Sandi direset ke NIDN')">Reset Sandi Dosen</button>
      <button class="btn w d" onclick="out('${id}')">Keluarkan</button>
      <button class="btn w" onclick="cl()">Tutup</button>
    </div>
  `);
};

const _blobCache = {};
const getBlobUrl = v => {
  if (!v || !v.url) return '';
  if (_blobCache[v.id]) return _blobCache[v.id];
  try {
    const parts = v.url.split(',');
    const mime = (parts[0].match(/:(.*?);/) || [])[1] || 'application/octet-stream';
    const bin = atob(parts[1]);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    _blobCache[v.id] = URL.createObjectURL(new Blob([arr], { type: mime }));
    return _blobCache[v.id];
  } catch (e) {
    return v.url;
  }
};

const dataUrlToBlob = async dataUrl => {
  const res = await fetch(dataUrl);
  return await res.blob();
};

const isBerkasKategori = (b, kat) => {
  const kode = kat === 'Serdos' ? 's' : 'j';
  return getSyaratDosen(b.d, kode).some(x => x.j === b.t);
};

const dlToDosenFolder = async (id, katOverride) => {
  const v = D.ber.find(x => x.id == id);
  if (!v || !v.url) return toast('Berkas tidak memiliki lampiran fisik');
  const bersih    = s => String(s).replace(/[\\/:*?"<>|]/g, '_').trim();
  const namaDosen = bersih(v.d + '_' + dn(v.d));
  const sub       = katOverride || jenisBerkas(v);
  const namaFile  = bersih(v.f);
  const blob      = await dataUrlToBlob(v.url);

  if (typeof window.showDirectoryPicker === 'function') {
    try {
      const rootDir  = await window.showDirectoryPicker({ mode: 'readwrite' });
      const dosenDir = await rootDir.getDirectoryHandle(namaDosen, { create: true });
      const subDir   = await dosenDir.getDirectoryHandle(sub, { create: true });
      const fh       = await subDir.getFileHandle(namaFile, { create: true });
      const writable = await fh.createWritable();
      await writable.write(blob);
      await writable.close();
      toast('Tersimpan di ' + namaDosen + '/' + sub + '/' + namaFile);
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }

  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = namaDosen + ' - ' + sub + ' - ' + namaFile;
  document.body.appendChild(a);
  a.click();
  a.remove();
  toast('Mengunduh ' + a.download);
};

const dlAllKategoriDosen = async (dosenId, kat) => {
  const list = D.ber.filter(b => String(b.d) === String(dosenId) && isBerkasKategori(b, kat) && b.url);
  if (!list.length) return toast('Tidak ada lampiran fisik berkas ' + kat + ' untuk dosen ini');

  const bersih    = s => String(s).replace(/[\\/:*?"<>|]/g, '_').trim();
  const namaDosen = bersih(dosenId + '_' + dn(dosenId));

  if (typeof window.showDirectoryPicker === 'function') {
    try {
      const rootDir  = await window.showDirectoryPicker({ mode: 'readwrite' });
      const dosenDir = await rootDir.getDirectoryHandle(namaDosen, { create: true });
      const subDir   = await dosenDir.getDirectoryHandle(kat, { create: true });
      for (const item of list) {
        const blob = await dataUrlToBlob(item.url);
        const fh = await subDir.getFileHandle(bersih(item.f), { create: true });
        const writable = await fh.createWritable();
        await writable.write(blob);
        await writable.close();
      }
      toast(list.length + ' berkas ' + kat + ' tersimpan di ' + namaDosen + '/' + kat);
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }

  for (const item of list) {
    const blob = await dataUrlToBlob(item.url);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = namaDosen + ' - ' + kat + ' - ' + bersih(item.f);
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  toast('Mengunduh ' + list.length + ' berkas ' + kat + ' (' + dn(dosenId) + ')');
};

const _pdfState = {};
const _imgZoom  = {};

const renderPdfFitPage = async (id, pageNum, zoomDelta) => {
  const v = D.ber.find(x => x.id == id);
  const wrap = $('#pdf-box-' + id);
  const cvs  = $('#pdf-cvs-' + id);
  if (!v || !wrap || !cvs || !window.pdfjsLib) return;

  try {
    if (!_pdfState[id]) {
      const b64 = v.url.split(',')[1];
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const pdfDoc = await pdfjsLib.getDocument({ data: bytes }).promise;
      _pdfState[id] = { doc: pdfDoc, page: 1, zoom: 1 };
    }

    const st = _pdfState[id];
    if (pageNum !== null && pageNum !== undefined) {
      st.page = Math.max(1, Math.min(pageNum, st.doc.numPages));
    }
    if (zoomDelta === 0) {
      st.zoom = 1;
    } else if (zoomDelta !== null && zoomDelta !== undefined) {
      st.zoom = Math.max(0.5, Math.min(3, +(st.zoom + zoomDelta).toFixed(2)));
    }

    const page = await st.doc.getPage(st.page);
    const unscaledViewport = page.getViewport({ scale: 1 });
    const boxWidth  = Math.max(260, wrap.clientWidth - 24);
    const maxHeight = 520;
    const baseScale = Math.min(boxWidth / unscaledViewport.width, maxHeight / unscaledViewport.height);
    const scale     = baseScale * st.zoom;

    const dpr = window.devicePixelRatio || 1;
    const viewport = page.getViewport({ scale: scale * dpr });

    cvs.width  = Math.floor(viewport.width);
    cvs.height = Math.floor(viewport.height);
    cvs.style.width  = Math.floor(viewport.width / dpr) + 'px';
    cvs.style.height = Math.floor(viewport.height / dpr) + 'px';

    await page.render({ canvasContext: cvs.getContext('2d'), viewport: viewport }).promise;

    const infoEl = $('#pdf-pg-' + id);
    if (infoEl) infoEl.textContent = 'Hal ' + st.page + ' / ' + st.doc.numPages;
    const zmEl = $('#pdf-zm-' + id);
    if (zmEl) zmEl.textContent = Math.round(st.zoom * 100) + '%';
  } catch (err) {
    wrap.innerHTML = '<iframe src="' + getBlobUrl(v) + '#toolbar=0&navpanes=0&view=Fit" style="display:block;width:100%;height:500px;border:0;background:#fff"></iframe>';
  }
};

const navPdfPage = (id, delta) => {
  const cur = _pdfState[id] ? _pdfState[id].page : 1;
  renderPdfFitPage(id, cur + delta, null);
};

const zoomPdf = (id, delta) => {
  renderPdfFitPage(id, null, delta);
};

const zoomImg = (id, delta) => {
  const img = $('#img-prv-' + id);
  const lbl = $('#img-zm-' + id);
  if (!img) return;
  const cur = _imgZoom[id] || 1;
  const nxt = delta === 0 ? 1 : Math.max(0.5, Math.min(3, +(cur + delta).toFixed(2)));
  _imgZoom[id] = nxt;
  img.style.width = Math.round(nxt * 100) + '%';
  img.style.maxHeight = nxt === 1 ? '500px' : 'none';
  if (lbl) lbl.textContent = Math.round(nxt * 100) + '%';
};

const openDoc = id => {
  const b = D.ber.find(x => x.id == id);
  if (!b || !b.url) return toast('Berkas demo bawaan tidak memiliki file fisik');
  const blobUrl = getBlobUrl(b);
  const win = window.open();
  if (win) {
    win.document.write('<title>' + b.f + '</title><body style="margin:0;background:#18181b"><iframe src="' + blobUrl + '#view=Fit&navpanes=0" style="border:0;width:100vw;height:100vh"></iframe></body>');
  }
};

const renderPreview = (v, katOverride) => {
  const sub = katOverride || jenisBerkas(v);
  if (!v.url) {
    return '<div class="drop" style="border-style:solid;border-color:var(--b);text-align:center;padding:24px 14px"><b>' + v.f + '</b><small class="note" style="display:block;margin-top:4px">Berkas contoh bawaan sistem (belum ada lampiran fisik yang diunggah).</small></div>';
  }
  const isImg   = v.url.startsWith('data:image/');
  const isPdf   = v.url.startsWith('data:application/pdf');
  const blobUrl = getBlobUrl(v);

  if (isPdf) {
    _pdfState[v.id] = null;
    setTimeout(() => renderPdfFitPage(v.id, 1, 0), 30);
  } else if (isImg) {
    _imgZoom[v.id] = 1;
  }

  let viewerHtml = '<div style="padding:28px 16px;text-align:center;color:#fff"><b>' + v.f + '</b><p class="note">Pratinjau langsung tersedia untuk PDF dan gambar. Klik tombol di bawah untuk mengunduh berkas pengurusan ' + sub + '.</p></div>';

  if (isImg) {
    viewerHtml = '<div style="background:#1f1f23">' +
      '<div style="max-height:520px;overflow:auto;padding:12px;display:grid;place-items:center">' +
        '<img id="img-prv-' + v.id + '" src="' + blobUrl + '" alt="' + v.f + '" style="display:block;width:100%;max-height:500px;height:auto;border-radius:8px;padding:0;background:transparent;object-fit:contain;transition:width 0.15s ease">' +
      '</div>' +
      '<div style="display:flex;align-items:center;justify-content:center;gap:8px;padding:8px;background:#18181b;border-top:1px solid rgba(255,255,255,0.06)">' +
        '<button type="button" class="btn w" style="margin:0;padding:4px 10px;font-size:13px" onclick="zoomImg(' + v.id + ',-0.25)">−</button>' +
        '<small id="img-zm-' + v.id + '" style="color:#e4e4e7;font-size:12px;font-weight:700;min-width:44px;text-align:center">100%</small>' +
        '<button type="button" class="btn w" style="margin:0;padding:4px 10px;font-size:13px" onclick="zoomImg(' + v.id + ',0.25)">+</button>' +
        '<button type="button" class="btn w" style="margin:0;padding:4px 10px;font-size:11.5px" onclick="zoomImg(' + v.id + ',0)">Fit</button>' +
      '</div>' +
    '</div>';
  } else if (isPdf) {
    viewerHtml = '<div style="background:#27272a">' +
      '<div id="pdf-box-' + v.id + '" style="max-height:540px;overflow:auto;padding:12px;display:grid;place-items:center;min-height:360px">' +
        '<canvas id="pdf-cvs-' + v.id + '" style="display:block;background:#fff;border-radius:6px;box-shadow:0 4px 16px rgba(0,0,0,0.4)"></canvas>' +
      '</div>' +
      '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;padding:8px 10px;background:#18181b;border-top:1px solid rgba(255,255,255,0.06)">' +
        '<button type="button" class="btn w" style="margin:0;padding:4px 10px;font-size:12px" onclick="navPdfPage(' + v.id + ',-1)">‹</button>' +
        '<small id="pdf-pg-' + v.id + '" style="color:#e4e4e7;font-size:12px;font-weight:600">Memuat…</small>' +
        '<button type="button" class="btn w" style="margin:0;padding:4px 10px;font-size:12px" onclick="navPdfPage(' + v.id + ',1)">›</button>' +
        '<span style="width:1px;height:18px;background:rgba(255,255,255,0.18);margin:0 2px"></span>' +
        '<button type="button" class="btn w" style="margin:0;padding:4px 10px;font-size:13px" onclick="zoomPdf(' + v.id + ',-0.25)">−</button>' +
        '<small id="pdf-zm-' + v.id + '" style="color:#e4e4e7;font-size:12px;font-weight:700;min-width:44px;text-align:center">100%</small>' +
        '<button type="button" class="btn w" style="margin:0;padding:4px 10px;font-size:13px" onclick="zoomPdf(' + v.id + ',0.25)">+</button>' +
        '<button type="button" class="btn w" style="margin:0;padding:4px 10px;font-size:11.5px" onclick="zoomPdf(' + v.id + ',0)">Fit</button>' +
      '</div>' +
    '</div>';
  }

  const fullscreenBtn = (isImg || isPdf)
    ? '<button type="button" class="btn w" style="margin:0;padding:8px 12px;font-size:12px" onclick="openDoc(' + v.id + ')">Buka Layar Penuh</button>'
    : '';

  return '<div style="border:1.5px solid var(--b);border-radius:12px;overflow:hidden;background:#1f1f23;width:100%">' +
    viewerHtml +
    '<div style="display:flex;flex-wrap:wrap;gap:8px;padding:10px 12px;background:#141416;align-items:center;justify-content:space-between;border-top:1px solid rgba(255,255,255,0.08)">' +
      '<small style="color:#d4d4d8;font-size:11.5px">Folder: <b>' + v.d + '_' + dn(v.d) + '/' + sub + '</b></small>' +
      '<div style="display:flex;flex-wrap:wrap;gap:6px">' +
        fullscreenBtn +
        '<button type="button" class="btn" style="margin:0;padding:8px 14px;font-size:12px" onclick="dlToDosenFolder(' + v.id + ',\'' + sub + '\')">Unduh Berkas (' + sub + ')</button>' +
      '</div>' +
    '</div>' +
  '</div>';
};

// Tahap 4: Rekap Daftar Dosen yang Sudah Memasukkan Berkas per kategori
const renderDaftarPengumpul = (kat, semuaKategori) => {
  const dosenIds = [...new Set(semuaKategori.map(b => b.d))];
  if (!dosenIds.length) {
    return c(`Daftar Dosen yang Memasukkan Berkas ${kat}`, `<p class="note" style="margin:0">Belum ada dosen yang memasukkan berkas ${kat}.</p>`);
  }
  const rows = dosenIds.map(id => {
    const milik = semuaKategori.filter(b => String(b.d) === String(id));
    const vCnt = milik.filter(b => b.s === 'Terverifikasi').length;
    const wCnt = milik.filter(b => b.s === 'Menunggu').length;
    const pCnt = milik.filter(b => b.s === 'Perbaikan' || b.s === 'Ditolak').length;
    const d = D.dos.find(x => String(x.id) === String(id));
    return li(
      wCnt ? 'y' : pCnt ? 'r' : 'g',
      `${dn(id)}`,
      `${id}${d ? ' · ' + d.pr : ''} · Total ${milik.length} berkas (${vCnt} disetujui, ${wCnt} menunggu, ${pCnt} perbaikan)`,
      `<div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="btn w" style="min-height:32px;padding:0 10px;font-size:12px" onclick="dlAllKategoriDosen('${id}','${kat}')">Unduh Semua</button>
      </div>`
    );
  }).join('');
  return c(`Daftar Dosen yang Sudah Memasukkan Berkas ${kat} (${dosenIds.length} Dosen)`, rows);
};

// Halaman Verifikasi Terpisah + Tab Daftar Dosen Pengumpul (Tahap 4)
const renderVerifKategori = kat => {
  const k = S.vt || 'm';
  const semuaKategori = D.ber.filter(b => isBerkasKategori(b, kat));
  const jmlDosen = new Set(semuaKategori.map(b => b.d)).size;

  const tabsHtml = `<div class="tabs">${Object.entries(VT).map(([a, [l, stArr]]) =>
    `<button class="${k == a ? 'on' : ''}" onclick="S.vt='${a}';S.sel=0;draw()">${l} ${semuaKategori.filter(b => stArr.includes(b.s)).length}</button>`
  ).join('')}<button class="${k == 'list' ? 'on' : ''}" onclick="S.vt='list';S.sel=0;draw()">Daftar Dosen (${jmlDosen})</button></div>`;

  const judulHalaman = kat === 'JAD'
    ? 'Verifikasi Berkas Kenaikan JAD'
    : 'Verifikasi Berkas Sertifikasi Dosen (Serdos)';

  if (k === 'list') {
    return ['Verifikator BAAD · Pengurusan ' + kat, judulHalaman, tabsHtml + renderDaftarPengumpul(kat, semuaKategori)];
  }

  const statusList = VT[k][1];
  const Q = semuaKategori.filter(b => statusList.includes(b.s));
  const v = Q.find(b => b.id == S.sel) || Q[0];

  return ['Verifikator BAAD · Pengurusan ' + kat, judulHalaman, tabsHtml + `
    <div class="grid" style="grid-template-columns:minmax(220px,0.75fr) minmax(340px,1.45fr)">
      ${c('Antrean Berkas ' + kat, Q.map(x => `
        <div class="li" style="cursor:pointer;${v && x.id == v.id ? 'background:var(--ys);border-radius:10px;padding:11px 10px;' : ''}" onclick="S.sel=${x.id};draw(true)">
          <div>
            <b>${dn(x.d)}</b>
            <small>${x.t} · ${x.tg}</small>
          </div>
        </div>
      `).join('') || '<p class="note" style="margin:0">Tidak ada berkas ' + kat + ' pada tab ini.</p>')}

      ${c('Tinjau & Unduh Berkas ' + kat, v ? `
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:8px">
          <div>
            <b>${dn(v.d)}</b> ${bd(kat, kat === 'Serdos' ? 'g' : '')}
            <br><small class="note">${v.t} · ${v.f} · ${v.tg}</small>
          </div>
          <button type="button" class="btn w" style="margin:0;padding:6px 12px;font-size:12px" onclick="dlAllKategoriDosen('${v.d}','${kat}')">Unduh Semua Berkas ${kat} Dosen Ini</button>
        </div>

        <label>Pratinjau dokumen</label>
        ${renderPreview(v, kat)}

        ${v.s == 'Menunggu'
          ? `<label>Catatan (wajib diisi jika perlu perbaikan)</label>
             <textarea id="ct" rows="3" placeholder="Tulis catatan bagian berkas yang perlu diperbaiki…"></textarea>
             <div style="margin-top:12px;display:flex;flex-wrap:wrap;gap:8px">
               <button class="btn" onclick="act(${v.id},1,'${kat}')">Setujui</button>
               <button class="btn w d" onclick="act(${v.id},0,'${kat}')">Perbaikan</button>
             </div>`
          : `<p style="margin-top:10px">${bd(v.s === 'Ditolak' ? 'Perbaikan' : v.s, (v.s == 'Ditolak' || v.s == 'Perbaikan') ? 'r' : 'g')} <small class="note">${v.c}</small></p>`
        }` : '<p class="note" style="margin:0">Pilih berkas ' + kat + ' dari antrean di sebelah kiri.</p>', '" style="min-width:0;overflow:hidden')}
    </div>
  `];
};

const ex = () => {
  const tgl = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const rows = D.dos.map((d, i) => {
    const s = es(d.id, 's');
    const j = es(d.id, 'j');
    const p = pct(d.id);
    const totS = getSyaratDosen(d.id, 's').length;
    const totJ = getSyaratDosen(d.id, 'j').length;
    const bgS = kb(s) == 'g' ? '#D1FAE5;color:#065F46' : '#FEF3C7;color:#92400E';
    const bgJ = kb(j) == 'g' ? '#D1FAE5;color:#065F46' : '#FEF3C7;color:#92400E';
    return '<tr style="background:' + (i % 2 ? '#FFFDF5' : '#FFFFFF') + '">' +
      '<td style="text-align:center">' + (i + 1) + '</td>' +
      '<td>' + d.n + '</td>' +
      '<td style="text-align:center">\'' + d.id + '</td>' +
      '<td>' + (d.fk || '-') + '</td>' +
      '<td>' + d.pr + '</td>' +
      '<td>' + d.jab + '</td>' +
      '<td style="text-align:center">' + (d.gol || '-') + '</td>' +
      '<td style="text-align:center;font-weight:bold;background:' + bgS + '">' + s + ' (' + pr(d.id, 's') + '/' + totS + ')</td>' +
      '<td style="text-align:center;font-weight:bold;background:' + bgJ + '">' + j + ' (' + pr(d.id, 'j') + '/' + totJ + ')</td>' +
      '<td style="text-align:center;font-weight:bold">' + p + '%</td>' +
    '</tr>';
  }).join('');

  const html = '<html><head><meta charset="utf-8"><style>' +
    'table{border-collapse:collapse;font-family:Calibri,Arial,sans-serif;font-size:11pt}' +
    'th,td{border:1px solid #B8A358;padding:7px 10px}' +
    'th{background:#F5C400;color:#1F1A05;font-weight:bold;text-align:center}' +
    '</style></head><body><table>' +
    '<tr><td colspan="10" style="border:none;font-size:14pt;font-weight:bold;color:#1F1A05">REKAPITULASI PENGEMBANGAN KARIER DOSEN (SERDOS & JAD)</td></tr>' +
    '<tr><td colspan="10" style="border:none;font-size:11pt;color:#2F7D12;font-weight:bold">UNIVERSITAS KATOLIK DE LA SALLE MANADO · Biro Administrasi Akademik Dosen (BAAD)</td></tr>' +
    '<tr><td colspan="10" style="border:none;font-size:10pt;color:#5C4A00">Tanggal Ekspor: ' + tgl + ' · Batas Serdos: ' + fmt(D.dl.s) + ' · Batas JAD: ' + fmt(D.dl.j) + '</td></tr>' +
    '<tr><td colspan="10" style="border:none"></td></tr>' +
    '<tr><th>No</th><th>Nama Lengkap & Gelar</th><th>NIDN / NUPTK</th><th>Fakultas</th><th>Program Studi</th><th>Jabatan Akademik</th><th>Golongan</th><th>Status Serdos</th><th>Status Kenaikan JAD</th><th>Kelengkapan</th></tr>' +
    rows +
    '</table></body></html>';

  const blob = new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'Rekap_SIPKD_BAAD_' + new Date().toISOString().slice(0, 10) + '.xls';
  document.body.appendChild(a);
  a.click();
  a.remove();
  L('g', 'Admin mengekspor laporan Excel', 'Rekap_SIPKD_BAAD.xls');
  save();
  toast('File Excel (.xls) berhasil diunduh');
};

const prtLap = () => {
  if (!$('#sipkd-print-css')) {
    const st = document.createElement('style');
    st.id = 'sipkd-print-css';
    st.textContent = '@media print{*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}.no-print{display:none!important}.only-print{display:block!important}body,.app,.main{background:#FFFDF5!important;color:#1F1A05!important}.cd{background:#FFFFFF!important;border:1.5px solid #E3D18A!important;break-inside:avoid;margin-bottom:14px}#lap-tbl th{background:#F5C400!important;color:#1F1A05!important;border:1px solid #C9A200!important}#lap-tbl td{border:1px solid #E3D18A!important;color:#1F1A05!important}}';
    document.head.appendChild(st);
  }
  window.print();
};

const lapAdmin = () => {
  const tgl = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const elJ = D.dos.filter(d => isElig(d, 'j')).length;
  const elS = D.dos.filter(d => isElig(d, 's')).length;
  const prodiRows = PRODI.map(p => {
    const ds = D.dos.filter(d => d.pr == p);
    const avg = ds.length ? Math.round(ds.reduce((a, b) => a + pct(b.id), 0) / ds.length) : 0;
    return '<div style="margin-bottom:10px"><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px"><span><b>' + p + '</b> <small class="note">(' + ds.length + ' dosen)</small></span><b>' + avg + '%</b></div>' + bar(avg) + '</div>';
  }).join('');

  return ['Laporan', 'Pantau dan cetak', `
    <div class="only-print" style="display:none;background:#F5C400;border-bottom:4px solid #2F7D12;border-radius:12px;padding:16px 20px;margin-bottom:16px">
      <div style="font-size:11px;font-weight:700;color:#2F7D12;letter-spacing:1px">UNIVERSITAS KATOLIK DE LA SALLE MANADO</div>
      <div style="font-size:18px;font-weight:800;color:#1F1A05;margin:2px 0">LAPORAN REKAPITULASI PENGEMBANGAN KARIER DOSEN (SIPKD)</div>
      <div style="font-size:12px;color:#5C4A00">Biro Administrasi Akademik Dosen (BAAD) · Dicetak pada ${tgl}</div>
    </div>
    <div class="grid">
      ${c('Kelengkapan Persyaratan per Prodi', prodiRows)}
      ${c('Cetak dan Ekspor', `
        <p class="note" style="margin:0 0 12px">Ringkasan: <b>${D.dos.length}</b> Dosen · <b>${elJ}</b> Eligible JAD · <b>${elS}</b> Eligible Serdos</p>
        <div class="no-print" style="display:flex;flex-direction:column;gap:8px">
          <button class="btn" onclick="prtLap()">Cetak / Simpan PDF (Berwarna)</button>
          <button class="btn w" onclick="ex()">Unduh Laporan Excel (.xls)</button>
        </div>`)}
    </div>
    ${c('Rekapitulasi Status Dosen (' + D.dos.length + ' Dosen)', `
      <div style="overflow-x:auto">
        <table id="lap-tbl" style="width:100%;border-collapse:collapse">
          <tr><th>No</th><th>Nama Dosen</th><th>NIDN</th><th>Fakultas / Prodi</th><th>Jabatan / Gol.</th><th>Kenaikan JAD</th><th>Serdos</th><th>Progres</th></tr>
          ${D.dos.map((d, i) => `
            <tr>
              <td>${i + 1}</td>
              <td><b>${d.n}</b></td>
              <td>${d.id}</td>
              <td>${d.fk || '-'}<br><small class="note">${d.pr}</small></td>
              <td>${d.jab} (${d.gol || '-'})</td>
              <td>${bd(es(d.id, 'j') + ' (' + pr(d.id, 'j') + '/' + getSyaratDosen(d.id, 'j').length + ')', kb(es(d.id, 'j')))}</td>
              <td>${bd(es(d.id, 's') + ' (' + pr(d.id, 's') + '/' + getSyaratDosen(d.id, 's').length + ')', kb(es(d.id, 's')))}</td>
              <td><b>${pct(d.id)}%</b></td>
            </tr>`).join('')}
        </table>
      </div>`)}
  `];
};

P.admin = {
  beranda: () => {
    const W = D.ber.filter(b => b.s == 'Menunggu');
    const srdAktif = D.srd && D.srd.buka;
    return ['Admin BAAD · Verifikator', 'Halo, ' + D.cfg.admin.nama, stt() +
      c('Periode Serdos & Kuota ' + bd(srdAktif ? 'Dibuka · Kuota ' + D.srd.kuota : 'Ditutup', srdAktif ? 'g' : 'r'), `
        <p class="note" style="margin:0 0 10px">${srdAktif
          ? 'Periode Serdos sedang dibuka dengan kuota <b>' + D.srd.kuota + '</b> dosen (terisi ' + terisiSerdos() + '). Hanya dosen dengan berkas JAD terverifikasi yang dapat mengurus Serdos.'
          : 'Periode Serdos belum dibuka. Klik tombol di bawah untuk membuka periode dan mengumumkan kuota ke dosen eligible.'}</p>
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          <button class="btn" onclick="modalBukaSerdos()">${srdAktif ? 'Ubah Kuota / Umumkan Ulang' : 'Buka Periode Serdos'}</button>
          ${srdAktif ? '<button class="btn w d" onclick="tutupSerdos()">Tutup Periode Serdos</button>' : ''}
        </div>
      `) +
      c('Berkas Menunggu Verifikasi', W.map(b => {
        const jns = jenisBerkas(b);
        const targetPg = jns === 'Serdos' ? 'verif_serdos' : 'verif_jad';
        return li('y', dn(b.d), '[' + jns + '] ' + b.t + ' · ' + b.tg, `<button class="btn w" onclick="S.sel=${b.id};S.vt='m';S.pg='${targetPg}';draw()">Tinjau</button>`);
      }).join('') || '<p class="note" style="margin:0">Semua berkas sudah diverifikasi.</p>')];
  },

  dosen: () => {
    const tabDos = S.tab.dos || 'semua';
    const htmlSemua = c('', `
      <div style="display:flex;gap:10px;margin-bottom:10px">
        <input id="q" placeholder="Cari dosen: nama atau NIDN" oninput="filt()">
        <button class="btn" style="white-space:nowrap" onclick="add()">Tambah Dosen</button>
      </div>
      ${filterBarHtml()}
      <div style="overflow-x:auto">
        <table style="margin-top:6px">
          <tr><th>Nama &amp; Fakultas/Prodi</th><th>NIDN</th><th>Jabatan &amp; Gol.</th><th>JAD</th><th>Serdos</th></tr>
          <tbody id="tb">
            ${D.dos.map(d => `<tr class="cl" onclick="detail('${d.id}')"><td><b>${d.n}</b><br><small class="note">${d.fk || '-'} · ${d.pr}</small></td><td>${d.id}</td><td>${d.jab} (${d.gol || '-'})</td><td>${bd(es(d.id, 'j'), kb(es(d.id, 'j')))}</td><td>${bd(es(d.id, 's'), kb(es(d.id, 's')))}</td></tr>`).join('')}
          </tbody>
        </table>
      </div>
      <p class="note">Klik baris untuk melihat detail dosen atau menetapkan status Eligible.</p>
    `);

    return ['Kelola', 'Data Dosen & Daftar Eligibilitas',
      tabs([['semua', 'Semua Data Dosen'], ['elig', 'Daftar Eligibilitas Dosen']], 'dos') +
      (tabDos === 'elig' ? renderTabEligibilitas() : htmlSemua)
    ];
  },

  syarat: () => {
    const k = S.tab.as || 'j';
    return ['Kelola', 'Daftar Persyaratan Pengurusan (Tahap 2)',
      tabs([['j', '1. Pengurusan Kenaikan JAD'], ['s', '2. Pengurusan Serdos']], 'as') +
      c('', (D.sy[k].map((x, i) => li('', x.t, 'Berkas: ' + (x.j || 'Data dosen'), `<div style="display:flex;align-items:center;gap:8px">${bd('Aktif', 'g')}<button class="btn w d" style="min-height:32px;padding:0 10px;font-size:12px" onclick="delSy('${k}',${i})">Hapus</button></div>`)).join('') || '<p class="note" style="margin:0">Belum ada persyaratan.</p>') + `<button class="btn" style="margin-top:12px" onclick="addS()">Tambah Persyaratan</button>`)
    ];
  },

  // Tahap 3 & Tahap 5: Pengumuman Pembukaan + Pengumuman Hasil Pengurusan
  batas: () => {
    ensureTahap13();
    return ['Diatur oleh admin BAAD', 'Pengumuman', `
      ${c('Status Pembukaan Pengumuman (Filter Dosen Eligible)', `
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button type="button" class="btn ${D.cfg.buka.j ? '' : 'w'}" onclick="togBuka('j')">
            JAD: ${D.cfg.buka.j ? 'DIBUKA (Klik untuk Tutup)' : 'DITUTUP (Klik untuk Buka)'}
          </button>
          <button type="button" class="btn ${D.cfg.buka.s ? '' : 'w'}" onclick="togBuka('s')">
            Serdos: ${D.cfg.buka.s ? 'DIBUKA (Klik untuk Tutup)' : 'DITUTUP (Klik untuk Buka)'}
          </button>
        </div>
        <p class="note" style="margin:8px 0 0">Pengumuman pengurusan berkas hanya akan tampil di beranda dosen yang sudah masuk <b>Daftar Eligibilitas</b> pada kategori yang dibuka.</p>
      `)}

      <div class="grid">
        ${c('Tahap 5: Tetapkan & Umumkan Hasil Pengurusan', `
          <label>Pilih Dosen</label>
          <select id="hs-dos">
            ${D.dos.map(d => `<option value="${d.id}">${d.n} (${d.id})</option>`).join('')}
          </select>
          <label>Kategori</label>
          <select id="hs-jenis">
            <option value="JAD">Kenaikan JAD</option>
            <option value="Serdos">Sertifikasi Dosen (Serdos)</option>
          </select>
          ${fi('Hasil Pengurusan', 'hs-txt', 'Contoh: Naik Lektor / Lulus Serdos 2026')}
          ${fi('Keterangan / No. SK (Opsional)', 'hs-ket', 'Contoh: SK No. 123/LLDIKTI/2026')}
          <button type="button" class="btn" style="margin-top:12px" onclick="tambahHasil()">Umumkan Hasil ke Dosen</button>
        `)}

        ${c('Daftar Dosen Naik JAD / Lulus Serdos', `
          ${D.hasil.length
            ? D.hasil.map(h => li(
                'g',
                `${dn(h.d)} — ${h.hasil}`,
                `[${h.jenis}] ${h.tg}${h.ket ? ' · ' + h.ket : ''}`,
                `<button type="button" class="btn w d" style="min-height:30px;padding:0 10px;font-size:12px" onclick="hapusHasil(${h.id})">Hapus</button>`
              )).join('')
            : '<p class="note" style="margin:0">Belum ada hasil pengurusan yang diumumkan.</p>'}
        `)}
      </div>

      <div class="grid" style="margin-top:16px">
        ${c('Buat & Kirim Pengumuman', `
          <label>Tujuan Penerima</label>
          <select id="pg-tujuan">
            <option value="ALL">Semua Dosen (${D.dos.length} Dosen)</option>
            ${D.dos.map(d => `<option value="${d.id}">${d.n} (${d.id}) · JAD:${isElig(d,'j')?'Eligible':'Belum'} · Serdos:${isElig(d,'s')?'Eligible':'Belum'}</option>`).join('')}
          </select>

          <label>Kategori Pengumuman</label>
          <select id="pg-kat">
            <option value="Umum">Umum (Serdos &amp; JAD)</option>
            <option value="JAD">Kenaikan JAD</option>
            <option value="Serdos">Sertifikasi Dosen (Serdos)</option>
          </select>

          ${fi('Judul Pengumuman', 'pg-judul', 'Mis. Jadwal Sosialisasi atau Pengumuman Berkas')}
          <label>Isi Pengumuman</label>
          <textarea id="pg-isi" rows="3" placeholder="Tulis isi pesan pengumuman untuk dosen…"></textarea>

          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px">
            <button type="button" class="btn" onclick="kirimPengumuman()">Kirim Pengumuman</button>
          </div>

          <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--b)">
            <small class="note" style="display:block;margin:0 0 8px"><b>Tombol Pengumuman Cepat:</b></small>
            <div style="display:flex;flex-wrap:wrap;gap:8px">
              <button type="button" class="btn w" onclick="umumkanPeriodeMulai()">Umumkan Periode Mulai (Hanya Eligible)</button>
              <button type="button" class="btn w" onclick="umumkanDosenEligible()">Umumkan Sudah Eligible (Dosen Terpilih)</button>
            </div>
          </div>
        `)}

        ${c('Batas Pengumpulan Berkas', `
          <p style="margin:0 0 6px"><b>Kenaikan Jabatan Akademik</b> ${dlb('j')}</p>
          ${fi('Batas unggah dokumen JAD', 'dj', '', 'date', D.dl.j)}

          <p style="margin:14px 0 6px"><b>Sertifikasi Dosen (Serdos)</b> ${dlb('s')}</p>
          ${fi('Batas unggah dokumen Serdos', 'ds', '', 'date', D.dl.s)}

          <button type="button" class="btn" style="margin-top:14px" onclick="sd()">Simpan Batas Waktu</button>
          <p class="note">Setelah batas waktu, dosen tidak dapat mengunggah berkas. Perpanjangan hanya oleh admin.</p>
        `)}
      </div>
    `];
  },

  verif_jad:    () => renderVerifKategori('JAD'),
  verif_serdos: () => renderVerifKategori('Serdos'),
  reg: () => ['Dikelola admin BAAD', 'Registrasi dan Keluar', `
    <div class="grid">
      ${c('Registrasi Dosen',
        fi('NIDN / NUPTK', 'r1', 'Nomor unik pendidik') +
        fi('Nama lengkap', 'r2', 'Nama dan gelar') +
        sl('Fakultas', 'r0', Object.keys(FAK)) +
        sl('Program studi', 'r3', FAK[Object.keys(FAK)[0]]) +
        sl('Golongan', 'r5', GOL) +
        `<button class="btn" style="margin-top:14px" onclick="mk($('#r1').value,$('#r2').value,$('#r0').value,$('#r3').value,'Asisten Ahli',$('#r5').value,'','')">Daftarkan Dosen</button>`)}
      ${c('Pindah Tempat / Keluar',
        (D.rq.map(r => li('', dn(r.d), r.a.replace(/pindah tugas/gi, 'Pindah tempat') + ' · ' + r.tg, `<button class="btn w d" onclick="out('${r.d}')">Keluarkan</button>`)).join('') || '<p class="note" style="margin:0">Tidak ada pengajuan.</p>') +
        '<p class="note">Akun dinonaktifkan dan data dikeluarkan dari database. Tercatat di log admin.</p>')}
    </div>
  `],
  lap: lapAdmin,
  akun: () => {
    ensureCfg();
    const adm = D.cfg.admin;
    const wr  = D.cfg.wr;
    return ['Admin BAAD · Verifikator', 'Akun Saya', `
      <div class="grid">
        ${akunBox(adm.nama, 'Admin BAAD · Verifikator · 💬 ' + adm.wa, 'Aktif')}
        ${c('Keamanan dan Pengguna', [
          ['Reset sandi pengguna', 'Atur ulang sandi dosen dari Data Dosen'],
          ['Log aktivitas', 'Lihat di menu Laporan'],
          ['Akun WR 1 Aktif', wr.nama + ' (ID: ' + wr.id + ')']
        ].map(x => li('', x[0], x[1])).join(''))}
      </div>

      <div class="grid" style="margin-top:16px">
        ${c('Ganti Data & Nomor WA Admin BAAD', `
          <p class="note" style="margin:0 0 10px">Jika Admin BAAD berganti, perbarui data dan nomor WhatsApp di bawah ini agar kontak di sisi dosen langsung berubah.</p>
          ${fi('Nama Admin BAAD', 'adm-nama', 'Nama admin baru', 'text', adm.nama)}
          ${fi('Username / NIDN Login Admin', 'adm-id', 'Mis. admin.baad', 'text', adm.id)}
          ${fi('Kata Sandi Admin', 'adm-pw', 'Kata sandi baru', 'text', adm.pw)}
          ${fi('💬 Nomor WhatsApp Admin (WA)', 'adm-wa', 'Contoh: 0812xxxxxxxx', 'text', adm.wa)}
          ${fi('Jam Layanan', 'adm-jam', 'Senin-Jumat · 08.00-16.00', 'text', adm.jam)}
          <div style="margin-top:14px">
            <button type="button" class="btn" onclick="simpanAdminBaru()">Simpan Data Admin Baru</button>
          </div>
        `)}

        ${c('Ganti Akun Wakil Rektor 1 (WR 1)', `
          <p class="note" style="margin:0 0 10px">Jika pejabat Wakil Rektor 1 berganti, ubah nama, username/NIDN, dan kata sandi WR 1 di sini.</p>
          ${fi('Nama Wakil Rektor 1', 'wr-nama', 'Nama & gelar WR 1 baru', 'text', wr.nama)}
          ${fi('Username / NIDN Login WR 1', 'wr-id', 'Mis. wr1.unika', 'text', wr.id)}
          ${fi('Kata Sandi WR 1', 'wr-pw', 'Kata sandi WR 1 baru', 'text', wr.pw)}
          <div style="margin-top:14px">
            <button type="button" class="btn" onclick="simpanWrBaru()">Simpan Akun WR 1 Baru</button>
          </div>
        `)}
      </div>

      <div style="margin-top:12px">
        <button class="btn w" onclick="resetD()">Reset Data Demo</button>
      </div>
    `];
  }
};
