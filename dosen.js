/* dosen.js: layar Dosen (Pelengkapan Eligible Serdos & JAD sesuai SOP Unika De La Salle Manado) */
const isDosenEligible = m => {
  if (!m) return false;
  if (typeof m.elig === 'boolean') return m.elig;
  return m.jab !== 'Tenaga Pengajar';
};

// Cek pelengkapan eligible langsung dari berkas yang diunggah & diverifikasi
const cekPelengkapanEligible = id => {
  const B = D.ber.filter(b => b.d == id);
  const jenisSerdos = new Set(D.sy.s.map(x => x.j).filter(Boolean));
  const jenisJad    = new Set(D.sy.j.map(x => x.j).filter(Boolean));

  const berkasSerdos = B.filter(b => jenisSerdos.has(b.t));
  const berkasJad    = B.filter(b => jenisJad.has(b.t));

  const totalS = D.sy.s.length || 1;
  const totalJ = D.sy.j.length || 1;

  const verifS = berkasSerdos.filter(b => b.s === 'Terverifikasi').length;
  const waitS  = berkasSerdos.filter(b => b.s === 'Menunggu').length;
  const verifJ = berkasJad.filter(b => b.s === 'Terverifikasi').length;
  const waitJ  = berkasJad.filter(b => b.s === 'Menunggu').length;

  const terunggahS = Math.min(totalS, verifS + waitS);
  const terunggahJ = Math.min(totalJ, verifJ + waitJ);

  return {
    berkasSerdos,
    berkasJad,
    totalS,
    totalJ,
    verifS,
    waitS,
    remS: Math.max(0, totalS - verifS - waitS),
    verifJ,
    waitJ,
    remJ: Math.max(0, totalJ - verifJ - waitJ),
    terunggahS,
    terunggahJ,
    semuaVerif: verifS >= totalS && verifJ >= totalJ,
    semuaTerunggah: terunggahS >= totalS && terunggahJ >= totalJ,
    sVerifLengkap: verifS >= totalS,
    jVerifLengkap: verifJ >= totalJ
  };
};

// Arahkan dosen langsung ke halaman Berkas dengan jenis berkas yang dipilih
const bukaUnggahSyarat = jenisBerkas => {
  S.pg = 'berkas';
  draw();
  setTimeout(() => {
    const selJn = $('#jn');
    if (selJn && jenisBerkas) {
      selJn.value = jenisBerkas;
    }
    toast('Pilih file untuk: ' + jenisBerkas);
  }, 50);
};

const upl = () => {
  const m = me();
  const f = $('#fl').files[0], t = $('#jn').value;
  if (isDosenEligible(m) && ['s', 'j'].filter(k => D.sy[k].some(x => x.j == t)).every(k => dl(k) < 0))
    return toast('Batas unggah periode berjalan sudah lewat. Hubungi admin.');
  if (!f) return toast('Pilih berkas terlebih dahulu');
  if (f.size > 3145728) return toast('Ukuran berkas maksimal 3 MB agar tersinkron ke cloud');

  const r = new FileReader();
  toast('Mengunggah & menyinkronkan berkas…');

  r.onload = () => {
    D.ber.push({
      id: D.nid++,
      d: m.id,
      t,
      f: f.name,
      tg: fmt(Date.now()),
      s: 'Menunggu',
      c: '',
      url: r.result
    });
    L('y', m.n + ' mengunggah ' + t, f.name);
    save();
    draw(true);
    toast('Berkas terkirim untuk diverifikasi Admin BAAD');
  };
  r.onerror = () => toast('Gagal membaca file. Coba file lain.');
  r.readAsDataURL(f);
};

const pj = () => {
  const m = me();
  if (D.rq.some(r => r.d == m.id)) return toast('Pengajuan sudah dikirim');
  D.rq.push({ d: m.id, a: $('#pa').value, tg: fmt(Date.now()) });
  L('y', m.n + ' mengajukan pindah tempat', $('#pa').value);
  save(); draw();
  toast('Pengajuan dikirim ke admin');
};

const sp = () => {
  me().hp = $('#hp').value;
  save();
  toast('Perubahan disimpan');
};

const togBerkasCard = (kat, status) => {
  const key = 'bk_' + kat;
  S.tab[key] = (S.tab[key] === status) ? '' : status;
  draw(true);
};

const infoKategoriBerkas = jenis => {
  const syS = D.sy.s.find(x => x.j === jenis);
  const syJ = D.sy.j.find(x => x.j === jenis);
  const badges = [];
  if (syS) badges.push('<span class="bd g" style="font-size:10.5px;padding:2px 8px">Serdos</span>');
  if (syJ) badges.push('<span class="bd" style="font-size:10.5px;padding:2px 8px">Kenaikan JAD</span>');
  const namaSyarat = [syS && syS.t, syJ && syJ.t]
    .filter((v, idx, arr) => v && arr.indexOf(v) === idx)
    .join(' / ');
  return {
    isSerdos: !!syS,
    isJad: !!syJ,
    syS,
    syJ,
    badgeHtml: badges.join(' '),
    namaSyarat
  };
};

// --- Modal Detail Berkas ---
const detailBerkas = id => {
  const b = D.ber.find(x => x.id == id);
  if (!b) return;
  const inf = infoKategoriBerkas(b.t);
  const stClass = b.s === 'Terverifikasi' ? 'g' : b.s === 'Ditolak' ? 'r' : '';

  const daftarSyaratHtml = [
    inf.syS ? `<li><b>Sertifikasi Dosen (Serdos):</b> ${inf.syS.t}</li>` : '',
    inf.syJ ? `<li><b>Kenaikan Jabatan Akademik (JAD):</b> ${inf.syJ.t}</li>` : '',
    (!inf.syS && !inf.syJ) ? `<li>${b.t}</li>` : ''
  ].filter(Boolean).join('');

  modal(`
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:10px">
      <div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:6px">${inf.badgeHtml}</div>
        <h3 style="margin:0;font-size:17px;word-break:break-word">${b.f}</h3>
        <small class="note" style="display:block;margin-top:3px">Diunggah pada ${b.tg}</small>
      </div>
      ${bd(b.s, stClass)}
    </div>

    <div style="background:rgba(128,128,128,0.08);border:1px solid var(--b);border-radius:12px;padding:12px 14px;margin-bottom:12px">
      <small style="color:var(--m);font-weight:700;display:block;margin-bottom:4px">JENIS BERKAS &amp; PELENGKAPAN ELIGIBLE TERKAIT</small>
      <div style="font-weight:700;margin-bottom:6px">${b.t}</div>
      <ul style="padding-left:18px;margin:0;font-size:13px;line-height:1.5">
        ${daftarSyaratHtml}
      </ul>
    </div>

    ${b.s === 'Ditolak' ? `
      <div style="background:var(--rs);border:1.5px solid var(--r);border-radius:12px;padding:12px 14px;margin-bottom:14px">
        <b style="color:var(--r);display:block;margin-bottom:4px">Alasan Penolakan dari Admin BAAD:</b>
        <p style="margin:0;font-size:13.5px;line-height:1.5">${b.c || 'Berkas tidak memenuhi ketentuan. Silakan periksa kembali dan unggah ulang.'}</p>
      </div>
    ` : b.s === 'Terverifikasi' ? `
      <div style="background:var(--gs);border:1px solid var(--g);border-radius:12px;padding:11px 14px;margin-bottom:14px">
        <b style="color:var(--g);display:block;margin-bottom:2px">Berkas Telah Diverifikasi</b>
        <small>${b.c ? 'Catatan Admin: ' + b.c : 'Dokumen dinyatakan valid dan memenuhi pelengkapan eligible oleh Admin BAAD.'}</small>
      </div>
    ` : `
      <div style="background:var(--ys);border:1px solid var(--b);border-radius:12px;padding:11px 14px;margin-bottom:14px">
        <b>Menunggu Verifikasi Admin BAAD</b>
        <small style="display:block;margin-top:2px">Berkas sedang dalam antrean pemeriksaan verifikator.</small>
      </div>
    `}

    <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end">
      ${b.url ? `<a href="${b.url}" download="${b.f}" class="btn w" style="text-decoration:none;display:inline-flex;align-items:center">Unduh Berkas</a>` : ''}
      ${b.s === 'Ditolak' ? `<button type="button" class="btn" onclick="cl();bukaUnggahSyarat('${b.t}')">Unggah Ulang Berkas</button>` : ''}
      <button type="button" class="btn w" onclick="cl()">Tutup</button>
    </div>
  `);
};

const renderStatusBerkasKategori = (kat, berkasList) => {
  const aktif = S.tab['bk_' + kat] || '';
  const cnt = st => berkasList.filter(b => b.s === st).length;
  const filtered = aktif ? berkasList.filter(b => b.s === aktif) : [];

  return `
    <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--b)">
      <small class="note" style="display:block;margin:0 0 8px">Status Berkas (klik untuk melihat rincian):</small>
      <div style="display:flex;flex-wrap:wrap;gap:6px">
        <button type="button" class="bd g" style="border:${aktif === 'Terverifikasi' ? '2px solid var(--g)' : '0'};cursor:pointer;font-family:inherit" onclick="togBerkasCard('${kat}','Terverifikasi')">${cnt('Terverifikasi')} Terverifikasi</button>
        <button type="button" class="bd" style="border:${aktif === 'Menunggu' ? '2px solid #92400E' : '0'};cursor:pointer;font-family:inherit" onclick="togBerkasCard('${kat}','Menunggu')">${cnt('Menunggu')} Menunggu</button>
        <button type="button" class="bd r" style="border:${aktif === 'Ditolak' ? '2px solid var(--r)' : '0'};cursor:pointer;font-family:inherit" onclick="togBerkasCard('${kat}','Ditolak')">${cnt('Ditolak')} Ditolak</button>
      </div>
      ${aktif ? `
        <div style="margin-top:10px;background:rgba(0,0,0,0.04);border:1px solid var(--b);border-radius:10px;padding:8px 12px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
            <small style="font-weight:700">Berkas ${aktif} (${filtered.length})</small>
            <button type="button" style="border:0;background:none;color:var(--m);font-size:11px;cursor:pointer;text-decoration:underline" onclick="togBerkasCard('${kat}','${aktif}')">Tutup</button>
          </div>
          ${filtered.length
            ? filtered.map(b => `
                <div class="li" style="cursor:pointer" onclick="detailBerkas(${b.id})">
                  <span class="dot ${b.s === 'Terverifikasi' ? 'g' : b.s === 'Ditolak' ? 'r' : 'y'}">${DOT[b.s === 'Terverifikasi' ? 'g' : b.s === 'Ditolak' ? 'r' : 'y']}</span>
                  <div>
                    <b>${b.t}</b>
                    <small>${b.f} · ${b.tg}${b.c ? ' · ' + b.c : ''}</small>
                  </div>
                  <small style="color:var(--g);font-weight:700">Detail ›</small>
                </div>`).join('')
            : `<p class="note" style="margin:6px 0">Tidak ada berkas dengan status ${aktif.toLowerCase()}.</p>`
          }
        </div>
      ` : ''}
    </div>
  `;
};

// Panduan Alur SOP Unika De La Salle Manado
const panduanSopUnikaHtml = kat => {
  if (kat === 's') {
    return `
      <div style="background:rgba(47,125,18,0.08);border:1px solid var(--b);border-radius:12px;padding:12px 14px;margin-top:12px;font-size:12.5px;line-height:1.55">
        <b>Alur SOP Sertifikasi Dosen (Unika De La Salle Manado):</b>
        <p style="margin:4px 0 0">Setelah berkas pelengkapan eligible di atas terverifikasi, Dosen menginput Karya Ilmiah pada <b>SISTER-Layanan Serdos</b> untuk diverifikasi Admin PSD-PTU / BAAD sebelum penarikan data eligibel oleh LLDIKTI XVI, penyusunan Portofolio &amp; PDD-UKTPT, serta penilaian persepsional (Dekan, 3 Dosen Sejawat, 5 Mahasiswa).</p>
      </div>
    `;
  }
  return `
    <div style="background:rgba(128,128,128,0.06);border:1px solid var(--b);border-radius:12px;padding:12px 14px;margin-top:12px;font-size:12.5px;line-height:1.55">
      <b>Alur SOP Pengurusan Kenaikan JAD (Unika De La Salle Manado):</b>
      <p style="margin:4px 0 0">Dosen berkonsultasi ke BAAD untuk pengisian <b>Formulir DUPAK</b> &amp; ceklis berkas, meneruskannya ke Dekan untuk rekomendasi <b>Senat Fakultas</b> (serta <b>Senat Universitas</b> khusus Lektor Kepala &amp; Guru Besar), kemudian dinilai oleh <b>Tim Angka Kredit Universitas</b> dan <b>Komite Integritas Akademik (KIA)</b> sebelum pengajuan surat pengantar Rektor ke <b>LLDIKTI XVI</b>.</p>
    </div>
  `;
};

P.dosen = {
  beranda: () => {
    const m = me(), i = m.id, eligible = isDosenEligible(m);
    const kel = cekPelengkapanEligible(i);

    // Hitung gabungan Serdos + JAD untuk kartu "Kelengkapan Persyaratan Serdos dan JAD"
    const totalGabungan = kel.totalS + kel.totalJ;
    const verifGabungan = kel.verifS + kel.verifJ;
    const waitGabungan  = kel.waitS + kel.waitJ;
    const remGabungan   = kel.remS + kel.remJ;

    const pAll = Math.min(100, Math.round((verifGabungan / totalGabungan) * 100));
    const qAll = Math.min(100, Math.round(((verifGabungan + waitGabungan) / totalGabungan) * 100));

    const pS = Math.min(100, Math.round((kel.verifS / kel.totalS) * 100));
    const pJ = Math.min(100, Math.round((kel.verifJ / kel.totalJ) * 100));

    // Banner khusus untuk akun BELUM ELIGIBLE (pelengkapan & tunggu periode berikutnya)
    const bannerBelumEligible = !eligible ? (
      kel.semuaVerif ? `
        ${c('Status Persiapan Periode Berikutnya ' + bd('Pelengkapan Lengkap · Menunggu Periode Berikutnya', 'g'), `
          <div style="background:var(--gs);border:1.5px solid var(--g);border-radius:10px;padding:12px 14px;margin-bottom:10px">
            <b style="color:var(--g);display:block;margin-bottom:4px">Seluruh Berkas Pelengkapan Eligible Telah Terverifikasi!</b>
            <p style="margin:0;font-size:13px;line-height:1.5">
              Berkas pelengkapan eligible <b>Serdos</b> (${kel.verifS}/${kel.totalS}) dan <b>Kenaikan JAD</b> (${kel.verifJ}/${kel.totalJ}) Anda sudah lengkap. Silakan <b>menunggu pembukaan periode Serdos dan pengusulan JAD berikutnya</b> untuk penetapan status Eligible oleh BAAD di SISTER.
            </p>
          </div>
          <button type="button" class="btn w" onclick="S.pg='syarat';draw()">Lihat Rincian Pelengkapan Eligible</button>`)}
      ` : kel.semuaTerunggah ? `
        ${c('Status Persiapan Periode Berikutnya ' + bd('Menunggu Verifikasi Admin BAAD', ''), `
          <div style="background:var(--ys);border:1.5px solid var(--b);border-radius:10px;padding:12px 14px;margin-bottom:10px">
            <b style="display:block;margin-bottom:4px">Seluruh Berkas Pelengkapan Eligible Sudah Diunggah</b>
            <p style="margin:0;font-size:13px;line-height:1.5">
              Anda telah mengunggah seluruh dokumen pelengkapan eligible Serdos (${kel.terunggahS}/${kel.totalS}) dan JAD (${kel.terunggahJ}/${kel.totalJ}). Setelah diverifikasi Admin BAAD, akun Anda siap masuk daftar tunggu <b>periode Serdos dan JAD berikutnya</b>.
            </p>
          </div>
          <button type="button" class="btn w" onclick="S.pg='berkas';draw()">Pantau Status Berkas</button>`)}
      ` : `
        ${c('Status Eligibilitas ' + bd('Belum Eligible · Lengkapi Berkas', 'r'), `
          <div style="background:var(--rs);border:1px solid var(--r);border-radius:10px;padding:12px 14px;margin-bottom:10px">
            <b style="color:var(--r);display:block;margin-bottom:4px">Belum Memenuhi Kriteria Eligible Periode Ini</b>
            <p style="margin:0;font-size:13px;line-height:1.5">
              Silakan lengkapi berkas <b>pelengkapan eligible</b> sesuai SOP Unika De La Salle Manado di menu <b>Persyaratan</b> atau <b>Berkas</b>. Jika sudah lengkap, Anda dapat <b>menunggu periode Serdos dan JAD berikutnya</b>.
            </p>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            <button type="button" class="btn" onclick="S.pg='syarat';draw()">Lengkapi Persyaratan Sekarang</button>
            <button type="button" class="btn w" onclick="S.pg='berkas';draw()">Unggah Berkas</button>
          </div>`)}
      `
    ) : `
      ${c('Batas Pengumpulan ' + dlb('s'), `
        <p class="note" style="margin:0">Serdos ${fmt(D.dl.s)} · JAD ${fmt(D.dl.j)} · diatur oleh admin</p>`)}
    `;

    const badgeSerdos = eligible
      ? (kel.sVerifLengkap ? bd('Eligible', 'g') : bd('Dalam Proses (' + kel.verifS + '/' + kel.totalS + ')'))
      : (kel.sVerifLengkap ? bd('Lengkap · Tunggu Periode Berikutnya', 'g') : bd('Belum Eligible (' + kel.verifS + '/' + kel.totalS + ')', 'r'));

    const badgeJad = eligible
      ? (kel.jVerifLengkap ? bd('Eligible', 'g') : bd('Dalam Proses (' + kel.verifJ + '/' + kel.totalJ + ')'))
      : (kel.jVerifLengkap ? bd('Lengkap · Tunggu Periode Berikutnya', 'g') : bd('Belum Eligible (' + kel.verifJ + '/' + kel.totalJ + ')', 'r'));

    return ['Selamat datang', m.n, `
      <div class="grid">
        ${bannerBelumEligible}
        ${c('Kelengkapan Persyaratan Serdos dan JAD', `
          <div style="display:flex;gap:22px;align-items:center">
            <div class="donut" style="background:conic-gradient(var(--g) 0 ${pAll}%,var(--y) 0 ${qAll}%,var(--b) 0)">
              <b>${pAll}%<br><small>lengkap</small></b>
            </div>
            <div>
              <p><i class="k" style="background:var(--g)"></i>${verifGabungan} Terverifikasi</p>
              <p><i class="k" style="background:var(--y)"></i>${waitGabungan} Menunggu verifikasi</p>
              <p><i class="k" style="background:var(--b)"></i>${remGabungan} Belum/ditolak</p>
            </div>
          </div>`)}
        ${c('Sertifikasi Dosen (Serdos 2026) ' + badgeSerdos, `
          <p class="note" style="margin:0">${kel.verifS} dari ${kel.totalS} pelengkapan eligible terpenuhi</p>
          ${bar(pS)}
          ${renderStatusBerkasKategori('s', kel.berkasSerdos)}`)}
        ${c('Kenaikan Jabatan Akademik (JAD 2026) ' + badgeJad, `
          <p class="note" style="margin:0">${m.jab} · ${kel.verifJ} dari ${kel.totalJ} pelengkapan eligible terpenuhi</p>
          ${bar(pJ, '#C2570C')}
          ${renderStatusBerkasKategori('j', kel.berkasJad)}`)}
        ${contact}
      </div>`];
  },

  syarat: () => {
    const m = me(), k = S.tab.sy || 's', i = m.id, eligible = isDosenEligible(m);
    const kel = cekPelengkapanEligible(i);
    const jmlTerpenuhi = k === 's' ? kel.verifS : kel.verifJ;
    const totalItem = D.sy[k].length;

    const daftarSyarat = D.sy[k].map(x => {
      const b = x.j ? fb(i, x.j) : null;
      let st = 'r', ket = 'Berkas wajib diunggah: ' + (x.j || '-');
      let aksi = x.j ? `<button type="button" class="btn w" style="min-height:32px;padding:0 12px;font-size:12px;white-space:nowrap" onclick="bukaUnggahSyarat('${x.j}')">Unggah Berkas</button>` : '';

      if (b && b.s === 'Terverifikasi') {
        st = 'g'; ket = 'Terverifikasi · ' + b.f;
        aksi = `<button type="button" class="btn w" style="min-height:32px;padding:0 10px;font-size:11.5px" onclick="detailBerkas(${b.id})">Lihat</button>`;
      } else if (b && b.s === 'Menunggu') {
        st = 'y'; ket = 'Menunggu verifikasi Admin · ' + b.f;
        aksi = `<button type="button" class="btn w" style="min-height:32px;padding:0 10px;font-size:11.5px" onclick="detailBerkas(${b.id})">Detail</button>`;
      } else if (b && b.s === 'Ditolak') {
        st = 'r'; ket = 'Ditolak: ' + (b.c || 'unggah ulang berkas');
        aksi = `<button type="button" class="btn" style="min-height:32px;padding:0 12px;font-size:12px;white-space:nowrap" onclick="bukaUnggahSyarat('${x.j}')">Unggah Ulang</button>`;
      }
      return li(st, x.t, ket, aksi);
    }).join('');

    const infoStatusTunggu = !eligible ? (
      kel.semuaVerif ? `
        <div style="background:var(--gs);border:1.5px solid var(--g);border-radius:12px;padding:12px 14px;margin-bottom:12px">
          <b style="color:var(--g);display:block;margin-bottom:3px">Pelengkapan Eligible Sudah Lengkap! Menunggu Periode Serdos &amp; JAD Berikutnya</b>
          <small style="display:block;line-height:1.5">Seluruh pelengkapan eligible Serdos (${kel.verifS}/${kel.totalS}) dan Kenaikan JAD (${kel.verifJ}/${kel.totalJ}) telah terverifikasi. Data Anda siap diajukan pada periode berikutnya.</small>
        </div>
      ` : kel.semuaTerunggah ? `
        <div style="background:var(--ys);border:1.5px solid var(--b);border-radius:12px;padding:12px 14px;margin-bottom:12px">
          <b style="display:block;margin-bottom:3px">Semua Berkas Pelengkapan Eligible Sudah Diunggah</b>
          <small style="display:block;line-height:1.5">Menunggu proses verifikasi Admin BAAD. Setelah terverifikasi lengkap, status Anda siap untuk <b>periode Serdos dan JAD berikutnya</b>.</small>
        </div>
      ` : `
        <div style="background:rgba(194,87,12,0.08);border:1px solid var(--b);border-radius:12px;padding:12px 14px;margin-bottom:12px">
          <b style="display:block;margin-bottom:3px">Lengkapi Pelengkapan Eligible untuk Periode Berikutnya</b>
          <small style="display:block;line-height:1.5">Klik tombol <b>Unggah Berkas</b> pada setiap poin pelengkapan eligible yang belum terpenuhi di bawah ini. Jika sudah lengkap, Anda tinggal menunggu pembukaan periode Serdos dan JAD berikutnya.</small>
        </div>
      `
    ) : '';

    return ['Pemantauan & Pemenuhan', 'Pelengkapan Eligible',
      infoStatusTunggu +
      tabs([
        ['s', 'Pelengkapan Serdos (' + kel.verifS + '/' + D.sy.s.length + ')'],
        ['j', 'Pelengkapan Kenaikan JAD (' + kel.verifJ + '/' + D.sy.j.length + ')']
      ], 'sy') +
      c(
        (k == 's' ? 'Pelengkapan Eligible Serdos ' : 'Pelengkapan Eligible Kenaikan JAD ') +
        bd(jmlTerpenuhi + '/' + totalItem + ' Terverifikasi', jmlTerpenuhi === totalItem ? 'g' : ''),
        daftarSyarat + panduanSopUnikaHtml(k)
      ) +
      '<p class="note">Status pelengkapan eligible diperbarui otomatis setelah Admin BAAD memverifikasi berkas yang Anda unggah.</p>'
    ];
  },

  berkas: () => {
    const m = me(), i = m.id, eligible = isDosenEligible(m);
    const kel = cekPelengkapanEligible(i);
    const katFilter = S.tab.bkat || 'semua';
    const allB = D.ber.filter(b => b.d == i).reverse();

    const cntSerdos = allB.filter(b => infoKategoriBerkas(b.t).isSerdos).length;
    const cntJad    = allB.filter(b => infoKategoriBerkas(b.t).isJad).length;

    const B = allB.filter(b => {
      const info = infoKategoriBerkas(b.t);
      if (katFilter === 'serdos') return info.isSerdos;
      if (katFilter === 'jad') return info.isJad;
      return true;
    });

    const J = [...new Set([...D.sy.s, ...D.sy.j].map(x => x.j).filter(Boolean))];
    const optJenis = J.map(j => {
      const inf = infoKategoriBerkas(j);
      const tag = [inf.isSerdos ? 'Serdos' : '', inf.isJad ? 'JAD' : ''].filter(Boolean).join(' & ');
      return `<option value="${j}">${j}${tag ? ' (' + tag + ')' : ''}</option>`;
    }).join('');

    const catatanUnggah = !eligible
      ? (kel.semuaVerif
          ? `<div style="background:var(--gs);border:1px solid var(--g);border-radius:10px;padding:10px 12px;margin-bottom:10px;font-size:12.5px"><b style="color:var(--g)">Pelengkapan Eligible Lengkap!</b> Semua berkas sudah terverifikasi. Silakan <b>menunggu periode Serdos dan JAD berikutnya</b>.</div>`
          : `<p class="note">Unggah seluruh berkas pelengkapan eligible Serdos &amp; JAD. Jika sudah lengkap, Anda dapat <b>menunggu periode Serdos dan JAD berikutnya</b>.</p>`)
      : `<p class="note">Batas unggah Serdos ${dlb('s')} · JAD ${dlb('j')}</p>`;

    return ['Pengelolaan', 'Berkas Saya',
      tabs([
        ['semua', 'Semua Berkas (' + allB.length + ')'],
        ['serdos', 'Pelengkapan Serdos (' + cntSerdos + ')'],
        ['jad', 'Pelengkapan JAD (' + cntJad + ')']
      ], 'bkat') +
      `<div class="grid">
        ${c('Daftar Berkas', `
          <div style="overflow-x:auto">
            <table style="width:100%;table-layout:fixed">
              <tr>
                <th style="width:52%">Berkas &amp; Pelengkapan Eligible</th>
                <th style="width:22%">Tanggal</th>
                <th style="width:26%;text-align:right">Status</th>
              </tr>
              ${B.map(b => {
                const inf = infoKategoriBerkas(b.t);
                return `
                <tr class="cl" onclick="detailBerkas(${b.id})" title="Klik untuk melihat detail &amp; catatan">
                  <td style="word-break:break-word">
                    <div style="margin-bottom:4px;display:flex;flex-wrap:wrap;gap:4px">
                      ${inf.badgeHtml}
                    </div>
                    <b style="text-decoration:underline">${b.f}</b>
                    <small class="note" style="display:block;margin-top:3px">
                      Pelengkapan: <b>${inf.namaSyarat || b.t}</b>${b.c ? ' · <span style="color:var(--r)">' + b.c + '</span>' : ''}
                    </small>
                  </td>
                  <td style="font-size:12px">${b.tg}</td>
                  <td style="text-align:right;white-space:nowrap">
                    ${bd(b.s, b.s == 'Terverifikasi' ? 'g' : b.s == 'Ditolak' ? 'r' : '')}
                  </td>
                </tr>`;
              }).join('') || '<tr><td colspan="3">Belum ada berkas pada kategori ini.</td></tr>'}
            </table>
          </div>
          <p class="note">Klik pada berkas untuk melihat rincian pelengkapan eligible dan catatan penolakan.</p>`)}
        ${c('Unggah Berkas Pelengkapan Eligible (Serdos & JAD)',
          `<label>Jenis berkas pelengkapan eligible</label><select id="jn">${optJenis}</select>` +
          `<label>Berkas (PDF / JPG / PNG, maks. 3 MB)</label>
           <div class="drop" style="cursor:pointer" onclick="$('#fl').click()">
             <span id="fn">Klik untuk memilih berkas</span>
           </div>
           <input type="file" id="fl" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/*" hidden onchange="$('#fn').textContent=this.files[0]?this.files[0].name+' · '+(this.files[0].size/1048576).toFixed(2)+' MB':'Klik untuk memilih berkas'">
           ${catatanUnggah}
           <button class="btn" onclick="upl()">Kirim untuk Diverifikasi</button>`)}
        ${contact}
      </div>`];
  },

  notif: () => {
    const m = me(), kel = cekPelengkapanEligible(m.id);
    const infoAtas = isDosenEligible(m)
      ? ['y', 'Pengingat batas unggah', dl('s') + ' hari lagi · ' + fmt(D.dl.s)]
      : (kel.semuaVerif
          ? ['g', 'Pelengkapan Eligible Lengkap', 'Menunggu pembukaan periode Serdos dan JAD berikutnya']
          : ['y', 'Pelengkapan Eligible 2026', 'Lengkapi berkas pelengkapan eligible Serdos & JAD untuk mengikuti periode berikutnya']);
    return [
      'Pemberitahuan', 'Notifikasi',
      c('', [infoAtas, ...(D.nt[m.id] || [])].map(x => li(...x)).join(''))
    ];
  },

  pindah: () => {
    const has = D.rq.find(r => r.d == me().id);
    return ['Dosen pindah atau keluar', 'Pindah Tempat',
      c('', has
        ? `<p>${bd('Menunggu admin')} Pengajuan "${has.a}" dikirim ${has.tg}.</p><p class="note">Admin BAAD akan memverifikasi, menonaktifkan akun, dan mengeluarkan data dari database.</p>`
        : `<p class="note" style="margin:0">Ajukan jika Anda pindah tempat. Admin BAAD akan memverifikasi permintaan ini.</p>${sl('Alasan', 'pa', ['Pindah tempat ke instansi lain', 'Mengundurkan diri', 'Pensiun'])}${fi('Instansi tujuan', 'pi', 'Nama instansi')}${fi('Tanggal efektif', 'pt', '', 'date')}<button class="btn" style="margin-top:14px" onclick="pj()">Ajukan ke Admin</button>`,
        '" style="max-width:560px')
    ];
  },

  profil: () => {
    const m = me(), eligible = isDosenEligible(m), kel = cekPelengkapanEligible(m.id);
    const statusProfil = eligible
      ? 'Eligible (Aktif Periode Berjalan)'
      : (kel.semuaVerif ? 'Pelengkapan Lengkap · Menunggu Periode Berikutnya' : 'Belum Eligible (Sedang Melengkapi Berkas)');

    return ['Profil', 'Data Saya', `
      <div class="grid">
        ${c('Dikelola Admin', [['Nama', m.n], ['NIDN / NUPTK', m.id], ['Jabatan akademik', m.jab], ['Program studi', m.pr], ['Status Kelayakan', statusProfil]].map(([a, b]) => `
          <div class="li">
            <div><small>${a}</small><b>${b}</b></div>
            <small>Terkunci</small>
          </div>`).join(''))}
        ${c('Dapat Anda Perbarui',
          fi('Nomor HP', 'hp', '08xxxxxxxxxx', 'text', m.hp) +
          `<button class="btn" style="margin-top:14px" onclick="sp()">Simpan Perubahan</button>`)}
      </div>`];
  }
};
