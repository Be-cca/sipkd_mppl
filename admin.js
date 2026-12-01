/* admin.js: layar Admin BAAD */
const act = (id, ok) => {
  const b = D.ber.find(x => x.id == id);
  const ct = $('#ct').value.trim();
  if (!ok && !ct) return toast('Catatan wajib diisi jika menolak');
  b.s = ok ? 'Terverifikasi' : 'Ditolak';
  b.c = ct;
  N(b.d, ok ? 'g' : 'r', ok ? 'Berkas disetujui' : 'Berkas ditolak', b.t + (ct ? ' · ' + ct : '') + ' · oleh Admin BAAD');
  L(ok ? 'g' : 'r', 'Admin ' + (ok ? 'menyetujui ' : 'menolak ') + b.t, dn(b.d));
  save();
  S.sel = 0;
  draw(true);
  toast(ok ? 'Berkas disetujui' : 'Berkas ditolak');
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

const mk = (id, n, p, j, hp) => {
  id = id.trim();
  n = n.trim();
  if (!id || !n) return toast('NIDN dan nama wajib diisi');
  if (D.dos.some(d => d.id == id)) return toast('NIDN sudah terdaftar');
  D.dos.push({ id, n, pr: p, jab: j, hp: hp || '' });
  N(id, 'g', 'Akun dibuat', 'Selamat datang di SIPKD');
  L('g', 'Admin mendaftarkan ' + n, 'Registrasi ' + id);
  save();
  cl();
  draw(true);
  toast('Dosen tersimpan');
};

const add = () => modal(`
  <h3>Tambah Dosen</h3>
  ${fi('NIDN / NUPTK', 'a1', 'Nomor unik pendidik')}
  ${fi('Nama lengkap', 'a2', 'Nama dan gelar')}${sl('Program studi', 'a3', PRODI)}
  ${sl('Jabatan', 'a4', ['Asisten Ahli', 'Lektor', 'Lektor Kepala'])}${fi('No. HP', 'a6', '08xxxxxxxxxx')}
  <p class="note">Kata sandi awal sama dengan NIDN/NUPTK.</p>
  <button class="btn" onclick="mk($('#a1').value,$('#a2').value,$('#a3').value,$('#a4').value,$('#a6').value)">Simpan Dosen</button>
  <button class="btn w" onclick="cl()">Batal</button>
`);

const addS = () => modal(`
  <h3>Tambah Persyaratan</h3>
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
  D.dos.forEach(d => N(d.id, 'y', 'Persyaratan diperbarui', 'Admin menambah syarat: ' + t));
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
  D.dos.forEach(d => N(d.id, 'y', 'Batas unggah diperbarui', 'Serdos ' + fmt(a) + ' · JAD ' + fmt(b)));
  L('y', 'Admin mengatur batas unggah', 'Serdos ' + fmt(a) + ' · JAD ' + fmt(b));
  save();
  draw(true);
  toast('Batas waktu disimpan');
};

const filt = () => {
  const q = $('#q').value.toLowerCase();
  document.querySelectorAll('#tb tr').forEach(r => {
    r.style.display = r.textContent.toLowerCase().includes(q) ? '' : 'none';
  });
};

const detail = id => {
  const d = D.dos.find(x => x.id == id);
  const B = D.ber.filter(b => b.d == id);

  const jenisSerdos = new Set(D.sy.s.map(x => x.j).filter(Boolean));
  const jenisJad    = new Set(D.sy.j.map(x => x.j).filter(Boolean));

  const berSerdos = B.filter(b => jenisSerdos.has(b.t));
  const berJad    = B.filter(b => jenisJad.has(b.t));

  const renderItemBerkas = b => {
    const ic = b.s == 'Terverifikasi' ? 'g' : b.s == 'Ditolak' ? 'r' : 'y';
    return li(ic, b.t, b.f + ' · ' + b.s + (b.c ? ' (' + b.c + ')' : ''));
  };

  modal(`
    <h3 style="margin-bottom:4px">${d.n}</h3>
    <p class="note" style="margin:0 0 12px">NIDN ${d.id} ·${d.jab} · ${d.pr}${d.hp ? ' · ' + d.hp : ''}</p>

    <div style="border:1px solid var(--b);border-radius:12
