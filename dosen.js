/* dosen.js: layar Dosen (Aturan JAD Selesai Dulu Baru Serdos, Kuota Serdos, Header Fakultas/Prodi, Notifikasi Terpisah, & Status Perbaikan) */
const khususSerdos = (id, t) =>
  getSyaratDosen(id, 's').some(x => x.j === t) &&
  !getSyaratDosen(id, 'j').some(x => x.j === t);

const isStatusPerbaikan = st => st === 'Ditolak' || st === 'Perbaikan';
const labelStatusBerkas = st => isStatusPerbaikan(st) ? 'Perbaikan' : st;

const infoKuotaSerdos = () => {
  const s = D.srd;
  if (!s || !s.buka) return '';
  const ti = terisiSerdos();
  const sisa = Math.max(0, s.kuota - ti);
  return c(
    'Pengumuman Serdos ' + bd(sisa + ' kuota tersisa', sisa ? 'g' : 'r'),
    `<p class="note" style="margin:0">Serdos dibuka dengan kuota <b>${s.kuota}</b> dosen. Terisi ${ti}, sisa <b>${sisa}</b>. Batas ${fmt(D.dl.s)}.</p>`
  );
};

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
  if (isDosenEligible(m) && ['s', 'j'].filter(k => getSyaratDosen(m.id, k).some(x => x.j == t)).every(k => dl(k) < 0))
    return toast('Batas unggah periode berjalan sudah lewat. Hubungi admin.');
  if (!f) return toast('Pilih berkas terlebih dahulu');

  // Aturan JAD dulu baru Serdos & cek kuota Serdos
  if (khususSerdos(m.id, t) && !serdosTerbuka(m))
    return toast('Selesaikan & verifikasi berkas JAD terlebih dahulu sebelum mengurus Serdos');
  if (khususSerdos(m.id, t) && D.srd && (!D.srd.buka || terisiSerdos() >= D.srd.kuota) && !cekPelengkapanDosen(m.id).sVerifLengkap)
    return toast('Periode Serdos belum dibuka atau kuota sudah penuh');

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

const infoKategoriBerkas = (jenis, idDosen) => {
  const id = idDosen || (me() && me().id);
  const syS = getSyaratDosen(id, 's').find(x => x.j === jenis);
  const syJ = getSyaratDosen(id, 'j').find(x => x.j === jenis);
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
  const inf = infoKategoriBerkas(b.t, b.d);
  const stClass = b.s === 'Terverifikasi' ? 'g' : isStatusPerbaikan(b.s) ? 'r' : '';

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
      ${bd(labelStatusBerkas(b.s), stClass)}
    </div>

    <div style="background:rgba(128,128,128,0.08);border:1px solid var(--b);border-radius:12px;padding:12px 14px;margin-bottom:12px">
      <small style="color:var(--m);font-weight:700;display:block;margin-bottom:4px">JENIS BERKAS &amp; PERSYARATAN TERKAIT</small>
      <div style="font-weight:700;margin-bottom:6px">${b.t}</div>
      <ul style="padding-left:18px;margin:0;font-size:13px;line-height:1.5">
        ${daftarSyaratHtml}
      </ul>
    </div>

    ${isStatusPerbaikan(b.s) ? `
      <div style="background:var(--rs);border:1.5px solid var(--r);border-radius:12px;padding:12px 14px;margin-bottom:14px">
        <b style="color:var(--r);display:block;margin-bottom:4px">Catatan Perbaikan dari Admin BAAD:</b>
        <p style="margin:0;font-size:13.5px;line-height:1.5">${b.c || 'Berkas perlu diperbaiki. Silakan periksa kembali dan unggah ulang.'}</p>
      </div>
    ` : b.s === 'Terverifikasi' ? `
      <div style="background:var(--gs);border:1px solid var(--g);border-radius:12px;padding:11px 14px;margin-bottom:14px">
        <b style="color:var(--g);display:block;margin-bottom:2px">Berkas Telah Diverifikasi</b>
        <small>${b.c ? 'Catatan Admin: ' + b.c : 'Dokumen dinyatakan valid dan memenuhi ketentuan oleh Admin BAAD.'}</small>
      </div>
    ` : `
      <div style="background:var(--ys);border:1px solid var(--b);border-radius:12px;padding:11px 14px;margin-bottom:14px">
        <b>Menunggu Verifikasi Admin BAAD</b>
        <small style="display:block;margin-top:2px">Berkas sedang dalam antrean pemeriksaan verifikator.</small>
      </div>
    `}

    <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end">
      ${b.url ? `<a href="${b.url}" download="${b.f}" class="btn w" style="text-decoration:none;display:inline-flex;align-items:center">Unduh Berkas</a>` : ''}
      ${isStatusPerbaikan(b.s) ? `<button type="button" class="btn" onclick="cl();bukaUnggahSyarat('${b.t}')">Unggah Ulang Berkas</button>` : ''}
      <button type="button" class="btn w" onclick="cl()">Tutup</button>
    </div>
  `);
};

const renderStatusBerkasKategori = (kat, berkasList) => {
  const aktif = S.tab['bk_' + kat] || '';
  const cntVerif = berkasList.filter(b => b.s === 'Terverifikasi').length;
  const cntWait  = berkasList.filter(b => b.s === 'Menunggu').length;
  const cntPerb  = berkasList.filter(b => isStatusPerbaikan(b.s)).length;

  const filtered = aktif
    ? berkasList.filter(b => aktif === 'Perbaikan' ? isStatusPerbaikan(b.s) : b.s === aktif)
    : [];

  return `
    <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--b)">
      <small class="note" style="display:block;margin:0 0 8px">Status Berkas (klik untuk melihat rincian):</small>
      <div style="display:flex;flex-wrap:wrap;gap:6px">
        <button type="button" class="bd g" style="border:${aktif === 'Terverifikasi' ? '2px solid var(--g)' : '0'};cursor:pointer;font-family:inherit" onclick="togBerkasCard('${kat}','Terverifikasi')">${cntVerif} Terverifikasi</button>
        <button type="button" class="bd" style="border:${aktif === 'Menunggu' ? '2px solid #92400E' : '0'};cursor:pointer;font-family:inherit" onclick="togBerkasCard('${kat}','Menunggu')">${cntWait} Menunggu</button>
        <button type="button" class="bd r" style="border:${aktif === 'Perbaikan' ? '2px solid var(--r)' : '0'};cursor:pointer;font-family:inherit" onclick="togBerkasCard('${kat}','Perbaikan')">${cntPerb} Perbaikan</button>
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
                  <span class="dot ${b.s === 'Terverifikasi' ? 'g' : isStatusPerbaikan(b.s) ? 'r' : 'y'}">${DOT[b.s === 'Terverifikasi' ? 'g' : isStatusPerbaikan(b.s) ? 'r' : 'y']}</span>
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

const panduanSopHtml = (kat, eligible) => {
  if (!eligible) {
    return `
      <div style="background:rgba(194,87,12,0.08);border:1px solid var(--b);border-radius:12px;padding:12px 14px;margin-top:12px;font-size:12.5px;line-height:1.55">
        <b>Tahap 1 — Pemenuhan Syarat Eligible (Kelayakan Awal):</b>
        <p style="margin:4px 0 0">Karena akun Anda berstatus <b>Belum Eligible</b>, silakan lengkapi seluruh berkas syarat kelayakan awal di atas. Setelah diverifikasi lengkap oleh Admin BAAD, Anda dapat menunggu pembukaan periode berikutnya dan melanjutkan ke tahap pengurusan berkas Serdos &amp; Kenaikan JAD.</p>
      </div>
    `;
  }
  if (kat === 's') {
    return `
      <div style="background:rgba(47,125,18,0.08);border:1px solid var(--b);border-radius:12px;padding:12px 14px;margin-top:12px;font-size:12.5px;line-height:1.55">
        <b>Tahap 2 — Alur SOP Pengurusan Sertifikasi Dosen (Unika De La Salle Manado):</b>
        <p style="margin:4px 0 0">Dosen yang sudah <b>Eligible</b> dan <b>JAD-nya telah terverifikasi</b> menginput Karya Ilmiah pada <b>SISTER-Layanan Serdos</b> untuk diverifikasi Admin PSD-PTU / BAAD, menyusun dokumen <b>Portofolio &amp; PDD-UKTPT</b>, serta menjalani <b>Penilaian Persepsional</b> (Dekan, 3 Dosen Sejawat, 5 Mahasiswa) hingga Yudisium Nasional.</p>
      </div>
    `;
  }
  return `
    <div style="background:rgba(128,128,128,0.06);border:1px solid var(--b);border-radius:12px;padding:12px 14px;margin-top:12px;font-size:12.5px;line-height:1.55">
      <b>Tahap 2 — Alur SOP Pengurusan Kenaikan JAD (Unika De La Salle Manado):</b>
      <p style="margin:4px 0 0">Dosen yang sudah <b>Eligible</b> berkonsultasi ke BAAD untuk pengisian <b>Formulir DUPAK</b> &amp; ceklis berkas, meneruskannya ke Dekan untuk rekomendasi <b>Senat Fakultas</b> (serta <b>Senat Universitas</b> khusus Lektor Kepala &amp; Guru Besar), kemudian dinilai oleh <b>Tim Angka Kredit Universitas</b> dan <b>Komite Integritas Akademik (KIA)</b> sebelum pengajuan ke <b>LLDIKTI XVI</b>.</p>
    </div>
  `;
};

P.dosen = {
  beranda: () => {
    const m = me(), i = m.id, eligible = isDosenEligible(m);
    const kel = cekPelengkapanDosen(i);
    const fkNama = m.fk || (typeof fakOf === 'function' ? fakOf(m.pr) : '') || '-';

    const totalGabungan = kel.totalS + kel.totalJ;
    const verifGabungan = kel.verifS + kel.verifJ;
    const waitGabungan  = kel.waitS + kel.waitJ;
    const remGabungan   = kel.remS + kel.remJ;

    const pAll = Math.min(100, Math.round((verifGabungan / totalGabungan) * 100));
    const qAll = Math.min(100, Math.round(((verifGabungan + waitGabungan) / totalGabungan) * 100));

    const pS = Math.min(100, Math.round((kel.verifS / kel.totalS) * 100));
    const pJ = Math.min(100, Math.round((kel.verifJ / kel.totalJ) * 100));

    const bannerStatus = !eligible ? (
      kel.semuaVerif ? `
        ${c('Status Tahap 1 (Syarat Eligible) ' + bd('Syarat Eligible Lengkap · Menunggu Periode Berikutnya', 'g'), `
          <div style="background:var(--gs);border:1.5px solid var(--g);border-radius:10px;padding:12px 14px;margin-bottom:10px">
            <b style="color:var(--g);display:block;margin-bottom:4px">Seluruh Berkas Syarat Eligible Telah Terverifikasi!</b>
            <p style="margin:0;font-size:13px;line-height:1.5">
              Anda telah memenuhi seluruh syarat kelayakan awal <b>Serdos</b> (${kel.verifS}/${kel.totalS}) dan <b>Kenaikan JAD</b> (${kel.verifJ}/${kel.totalJ}). Silakan <b>menunggu pembukaan periode Serdos dan JAD berikutnya</b> agar akun Anda diaktifkan ke tahap pengurusan berkas.
            </p>
          </div>
          <button type="button" class="btn w" onclick="S.pg='syarat';draw()">Lihat Rincian Syarat Eligible</button>`)}
      ` : kel.semuaTerunggah ? `
        ${c('Status Tahap 1 (Syarat Eligible) ' + bd('Menunggu Verifikasi Admin BAAD', ''), `
          <div style="background:var(--ys);border:1.5px solid var(--b);border-radius:10px;padding:12px 14px;margin-bottom:10px">
            <b style="display:block;margin-bottom:4px">Seluruh Berkas Syarat Eligible Sudah Diunggah</b>
            <p style="margin:0;font-size:13px;line-height:1.5">
              Anda telah mengunggah seluruh dokumen syarat kelayakan awal Serdos (${kel.terunggahS}/${kel.totalS}) dan JAD (${kel.terunggahJ}/${kel.totalJ}). Setelah diverifikasi Admin BAAD, Anda siap masuk daftar tunggu <b>periode Serdos dan JAD berikutnya</b>.
            </p>
          </div>
          <button type="button" class="btn w" onclick="S.pg='berkas';draw()">Pantau Status Berkas</button>`)}
      ` : `
        ${c('Status Eligibilitas ' + bd('Belum Eligible · Lengkapi Syarat Tahap 1', 'r'), `
          <div style="background:var(--rs);border:1px solid var(--r);border-radius:10px;padding:12px 14px;margin-bottom:10px">
            <b style="color:var(--r);display:block;margin-bottom:4px">Tahap 1: Penuhi Syarat Eligible Terlebih Dahulu</b>
            <p style="margin:0;font-size:13px;line-height:1.5">
              Akun Anda berstatus <b>Belum Eligible</b>. Silakan unggah berkas <b>Syarat Eligible</b> terlebih dahulu agar dapat lanjut ke tahap pengurusan <b>Serdos dan Kenaikan JAD</b> pada periode berikutnya.
            </p>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            <button type="button" class="btn" onclick="S.pg='syarat';draw()">Lengkapi Syarat Eligible</button>
            <button type="button" class="btn w" onclick="S.pg='berkas';draw()">Unggah Berkas</button>
          </div>`)}
      `
    ) : `
      ${c('Batas Pengumpulan ' + dlb('s'), `
        <p class="note" style="margin:0">Status: <b>Sudah Eligible (Tahap Pengurusan Serdos &amp; JAD)</b> · Batas Serdos ${fmt(D.dl.s)} · JAD ${fmt(D.dl.j)}</p>`)}
    `;

    const badgeSerdos = eligible && !jadSelesai(m)
      ? bd('Terkunci · Selesaikan JAD dulu', 'r')
      : eligible
        ? (kel.sVerifLengkap ? bd('Pengurusan Lengkap', 'g') : bd('Eligible · Lengkapi Pengurusan (' + kel.verifS + '/' + kel.totalS + ')', 'g'))
        : (kel.sVerifLengkap ? bd('Syarat Eligible Lengkap · Tunggu Periode', 'g') : bd('Belum Eligible (' + kel.verifS + '/' + kel.totalS + ')', 'r'));

    const badgeJad = eligible
      ? (kel.jVerifLengkap ? bd('Pengurusan Lengkap', 'g') : bd('Eligible · Lengkapi Pengurusan (' + kel.verifJ + '/' + kel.totalJ + ')', 'g'))
      : (kel.jVerifLengkap ? bd('Syarat Eligible Lengkap · Tunggu Periode', 'g') : bd('Belum Eligible (' + kel.verifJ + '/' + kel.totalJ + ')', 'r'));

    const ketProgress = eligible ? 'berkas pengurusan terpenuhi' : 'syarat eligible terpenuhi';

    const isiKartuSerdos = eligible && !jadSelesai(m)
      ? `<p class="note" style="margin:0;color:var(--r)">Selesaikan dan verifikasi berkas <b>Kenaikan JAD</b> terlebih dahulu (${kel.verifJ}/${kel.totalJ}). Setelah JAD terverifikasi lengkap, pengurusan Serdos terbuka otomatis.</p>`
      : `<p class="note" style="margin:0">${kel.verifS} dari ${kel.totalS} ${ketProgress}</p>
         ${bar(pS)}
         ${renderStatusBerkasKategori('s', kel.berkasSerdos)}`;

    return ['Selamat datang · ' + fkNama + ' · ' + (m.pr || '-'), m.n, `
      <div class="grid">
        ${bannerStatus}
        ${infoKuotaSerdos()}
        ${c('Kelengkapan Persyaratan Serdos dan JAD', `
          <div style="display:flex;gap:22px;align-items:center">
            <div class="donut" style="background:conic-gradient(var(--g) 0 ${pAll}%,var(--y) 0 ${qAll}%,var(--b) 0)">
              <b>${pAll}%<br><small>lengkap</small></b>
            </div>
            <div>
              <p><i class="k" style="background:var(--g)"></i>${verifGabungan} Terverifikasi</p>
              <p><i class="k" style="background:var(--y)"></i>${waitGabungan} Menunggu verifikasi</p>
              <p><i class="k" style="background:var(--b)"></i>${remGabungan} Belum/perbaikan</p>
            </div>
          </div>`)}
        ${c('Sertifikasi Dosen (Serdos 2026) ' + badgeSerdos, isiKartuSerdos)}
        ${c('Kenaikan Jabatan Akademik (JAD 2026) ' + badgeJad, `
          <p class="note" style="margin:0">${m.jab} (Gol. ${m.gol || '-'}) · ${kel.verifJ} dari ${kel.totalJ} ${ketProgress}</p>
          ${bar(pJ, '#C2570C')}
          ${renderStatusBerkasKategori('j', kel.berkasJad)}`)}
        ${contact}
      </div>`];
  },

  syarat: () => {
    const m = me(), k = S.tab.sy || 's', i = m.id, eligible = isDosenEligible(m);
    const kel = cekPelengkapanDosen(i);
    const listSyarat = k === 's' ? kel.sySList : kel.syJList;
    const jmlTerpenuhi = k === 's' ? kel.verifS : kel.verifJ;
    const totalItem = listSyarat.length;
    const serdosLocked = eligible && k === 's' && !jadSelesai(m);

    const daftarSyarat = listSyarat.map(x => {
      const b = x.j ? fb(i, x.j) : null;
      let st = 'r', ket = 'Berkas wajib diunggah: ' + (x.j || '-');
      let aksi = x.j && !serdosLocked
        ? `<button type="button" class="btn w" style="min-height:32px;padding:0 12px;font-size:12px;white-space:nowrap" onclick="bukaUnggahSyarat('${x.j}')">Unggah Berkas</button>`
        : (serdosLocked ? bd('Terkunci', 'r') : '');

      if (b && b.s === 'Terverifikasi') {
        st = 'g'; ket = 'Terverifikasi · ' + b.f;
        aksi = `<button type="button" class="btn w" style="min-height:32px;padding:0 10px;font-size:11.5px" onclick="detailBerkas(${b.id})">Lihat</button>`;
      } else if (b && b.s === 'Menunggu') {
        st = 'y'; ket = 'Menunggu verifikasi Admin · ' + b.f;
        aksi = `<button type="button" class="btn w" style="min-height:32px;padding:0 10px;font-size:11.5px" onclick="detailBerkas(${b.id})">Detail</button>`;
      } else if (b && isStatusPerbaikan(b.s)) {
        st = 'r'; ket = 'Perbaikan: ' + (b.c || 'unggah ulang berkas');
        aksi = !serdosLocked ? `<button type="button" class="btn" style="min-height:32px;padding:0 12px;font-size:12px;white-space:nowrap" onclick="bukaUnggahSyarat('${x.j}')">Unggah Ulang</button>` : '';
      }
      return li(st, x.t, ket, aksi);
    }).join('');

    const infoHeader = serdosLocked ? `
      <div style="background:var(--rs);border:1.5px solid var(--r);border-radius:12px;padding:12px 14px;margin-bottom:12px">
        <b style="color:var(--r);display:block;margin-bottom:3px">Pengurusan Serdos Masih Terkunci</b>
        <small style="display:block;line-height:1.5">Anda wajib menyelesaikan dan memverifikasi seluruh berkas <b>Kenaikan JAD</b> (${kel.verifJ}/${kel.totalJ}) terlebih dahulu sebelum mengunggah persyaratan Serdos.</small>
      </div>
    ` : !eligible ? (
      kel.semuaVerif ? `
        <div style="background:var(--gs);border:1.5px solid var(--g);border-radius:12px;padding:12px 14px;margin-bottom:12px">
          <b style="color:var(--g);display:block;margin-bottom:3px">Syarat Eligible Sudah Lengkap! Menunggu Periode Serdos &amp; JAD Berikutnya</b>
          <small style="display:block;line-height:1.5">Seluruh berkas Syarat Eligible Serdos (${kel.verifS}/${kel.totalS}) dan Kenaikan JAD (${kel.verifJ}/${kel.totalJ}) telah terverifikasi. Anda siap lanjut ke tahap pengurusan pada periode berikutnya.</small>
        </div>
      ` : `
        <div style="background:rgba(194,87,12,0.08);border:1px solid var(--b);border-radius:12px;padding:12px 14px;margin-bottom:12px">
          <b style="display:block;margin-bottom:3px">Tahap 1: Lengkapi Syarat Eligible Awal</b>
          <small style="display:block;line-height:1.5">Unggah berkas <b>Syarat Eligible</b> di bawah ini. Jika sudah lengkap &amp; terverifikasi, Anda dapat menunggu periode berikutnya untuk lanjut ke pengurusan Serdos dan Kenaikan JAD.</small>
        </div>
      `
    ) : `
      <div style="background:rgba(47,125,18,0.08);border:1px solid var(--b);border-radius:12px;padding:12px 14px;margin-bottom:12px">
        <b style="color:var(--g);display:block;margin-bottom:3px">Tahap 2: Akun Sudah Eligible — Lengkapi Berkas Pengurusan Serdos &amp; JAD</b>
        <small style="display:block;line-height:1.5">Lengkapi berkas <b>Kenaikan JAD</b> terlebih dahulu, kemudian lanjutkan ke berkas <b>Serdos</b>.</small>
      </div>
    `;

    const labelTabS = eligible ? 'Pengurusan Serdos' : 'Syarat Eligible Serdos';
    const labelTabJ = eligible ? 'Pengurusan Kenaikan JAD' : 'Syarat Eligible JAD';

    return [
      eligible ? 'Tahap 2 · Pengurusan Karier' : 'Tahap 1 · Kelayakan Awal',
      eligible ? 'Syarat Pengurusan Serdos & JAD' : 'Syarat Eligible Serdos & JAD',
      infoHeader +
      tabs([
        ['j', labelTabJ + ' (' + kel.verifJ + '/' + kel.totalJ + ')'],
        ['s', labelTabS + ' (' + kel.verifS + '/' + kel.totalS + ')']
      ], 'sy') +
      c(
        (k == 's' ? labelTabS + ' ' : labelTabJ + ' ') +
        bd(jmlTerpenuhi + '/' + totalItem + ' Terverifikasi', jmlTerpenuhi === totalItem ? 'g' : ''),
        daftarSyarat + panduanSopHtml(k, eligible)
      ) +
      '<p class="note">Status diperbarui otomatis setelah Admin BAAD memverifikasi berkas yang Anda unggah.</p>'
    ];
  },

  berkas: () => {
    const m = me(), i = m.id, eligible = isDosenEligible(m);
    const kel = cekPelengkapanDosen(i);
    const katFilter = S.tab.bkat || 'semua';
    const allB = D.ber.filter(b => b.d == i).reverse();

    const cntSerdos = allB.filter(b => infoKategoriBerkas(b.t, i).isSerdos).length;
    const cntJad    = allB.filter(b => infoKategoriBerkas(b.t, i).isJad).length;

    const B = allB.filter(b => {
      const info = infoKategoriBerkas(b.t, i);
      if (katFilter === 'serdos') return info.isSerdos;
      if (katFilter === 'jad') return info.isJad;
      return true;
    });

    const J = [...new Set([...kel.syJList, ...kel.sySList].map(x => x.j).filter(Boolean))];
    const optJenis = J.map(j => {
      const inf = infoKategoriBerkas(j, i);
      const tag = [inf.isJad ? 'JAD' : '', inf.isSerdos ? 'Serdos' : ''].filter(Boolean).join(' & ');
      return `<option value="${j}">${j}${tag ? ' (' + tag + ')' : ''}</option>`;
    }).join('');

    const catatanUnggah = !eligible
      ? (kel.semuaVerif
          ? `<div style="background:var(--gs);border:1px solid var(--g);border-radius:10px;padding:10px 12px;margin-bottom:10px;font-size:12.5px"><b style="color:var(--g)">Syarat Eligible Lengkap!</b> Semua berkas tahap 1 sudah terverifikasi. Silakan <b>menunggu periode Serdos dan JAD berikutnya</b>.</div>`
          : `<p class="note">Unggah berkas <b>Syarat Eligible</b> (Tahap 1). Setelah lengkap, Anda dapat <b>menunggu periode Serdos dan JAD berikutnya</b>.</p>`)
      : `<p class="note">Batas unggah pengurusan: JAD ${dlb('j')} · Serdos ${dlb('s')}${!jadSelesai(m) ? ' (Selesaikan JAD dulu sebelum unggah Serdos)' : ''}</p>`;

    return ['Pengelolaan', 'Berkas Saya',
      tabs([
        ['semua', 'Semua Berkas (' + allB.length + ')'],
        ['jad', 'Berkas JAD (' + cntJad + ')'],
        ['serdos', 'Berkas Serdos (' + cntSerdos + ')']
      ], 'bkat') +
      `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(340px,1fr))">
        ${c('Daftar Berkas', `
          <div style="overflow-x:auto">
            <table style="width:100%">
              <tr>
                <th>Berkas &amp; Persyaratan</th>
                <th style="white-space:nowrap">Tanggal</th>
                <th style="text-align:right;white-space:nowrap">Status</th>
              </tr>
              ${B.map(b => {
                const inf = infoKategoriBerkas(b.t, i);
                return `
                <tr class="cl" onclick="detailBerkas(${b.id})" title="Klik untuk melihat detail &amp; catatan">
                  <td style="word-break:break-word">
                    <div style="margin-bottom:4px;display:flex;flex-wrap:wrap;gap:4px">
                      ${inf.badgeHtml}
                    </div>
                    <b style="text-decoration:underline">${b.f}</b>
                    <small class="note" style="display:block;margin-top:3px">
                      Syarat: <b>${inf.namaSyarat || b.t}</b>${b.c ? ' · <span style="color:var(--r)">' + b.c + '</span>' : ''}
                    </small>
                  </td>
                  <td style="font-size:12px;white-space:nowrap">${b.tg}</td>
                  <td style="text-align:right;white-space:nowrap">
                    ${bd(labelStatusBerkas(b.s), b.s == 'Terverifikasi' ? 'g' : isStatusPerbaikan(b.s) ? 'r' : '')}
                  </td>
                </tr>`;
              }).join('') || '<tr><td colspan="3">Belum ada berkas pada kategori ini.</td></tr>'}
            </table>
          </div>
          <p class="note">Klik pada berkas untuk melihat rincian persyaratan dan catatan perbaikan.</p>`)}
        ${c(eligible ? 'Unggah Berkas Pengurusan (JAD & Serdos)' : 'Unggah Berkas Syarat Eligible (Tahap 1)',
          `<label>Jenis berkas</label><select id="jn">${optJenis}</select>` +
          `<label>Berkas (PDF / JPG / PNG, maks. 3 MB)</label>
           <div class="drop" style="cursor:pointer" onclick="$('#fl').click()">
             <span id="fn">Klik untuk memilih berkas</span>
           </div>
           <input type="file" id="fl" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/*" hidden onchange="$('#fn').textContent=this.files[0]?this.files[0].name+' · '+(this.files[0].size/1048576).toFixed(2)+' MB':'Klik untuk memilih berkas'">
           ${catatanUnggah}
           <button class="btn" onclick="upl()">Kirim untuk Diverifikasi</button>`)}
      </div>`];
  },

  notif: () => {
    const m = me(), kel = cekPelengkapanDosen(m.id);
    const tabNt = S.tab.nt || 'semua';
    const rawList = D.nt[m.id] || [];

    const deteksiJenis = x => {
      if (x[3] && x[3] !== 'Umum') return x[3].toLowerCase();
      const txt = (x[1] + ' ' + x[2]).toLowerCase();
      if (txt.includes('serdos')) return 'serdos';
      if (txt.includes('jad')) return 'jad';
      return 'umum';
    };

    const infoAtas = isDosenEligible(m)
      ? [
          ['y', '[JAD] Pengingat batas unggah JAD', dl('j') + ' hari lagi · ' + fmt(D.dl.j), 'JAD'],
          ['y', '[Serdos] Pengingat batas unggah Serdos', dl('s') + ' hari lagi · ' + fmt(D.dl.s), 'Serdos']
        ]
      : (kel.semuaVerif
          ? [['g', 'Syarat Eligible Lengkap', 'Menunggu pembukaan periode Serdos dan JAD berikutnya', 'Umum']]
          : [['y', 'Tahap 1: Syarat Eligible', 'Lengkapi berkas syarat eligible agar dapat lanjut ke periode Serdos & JAD berikutnya', 'Umum']]);

    const gabungan = [...infoAtas, ...rawList];
    const filtered = gabungan.filter(x => {
      if (tabNt === 'semua') return true;
      return deteksiJenis(x) === tabNt;
    });

    return [
      'Pemberitahuan', 'Notifikasi (JAD & Serdos Terpisah)',
      tabs([
        ['semua', 'Semua (' + gabungan.length + ')'],
        ['jad', 'Notifikasi JAD (' + gabungan.filter(x => deteksiJenis(x) === 'jad').length + ')'],
        ['serdos', 'Notifikasi Serdos (' + gabungan.filter(x => deteksiJenis(x) === 'serdos').length + ')']
      ], 'nt') +
      c('', filtered.map(x => li(x[0], x[1], x[2])).join('') || '<p class="note">Belum ada notifikasi pada kategori ini.</p>')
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
    const m = me(), eligible = isDosenEligible(m), kel = cekPelengkapanDosen(m.id);
    const fkNama = m.fk || (typeof fakOf === 'function' ? fakOf(m.pr) : '') || '-';
    const statusProfil = eligible
      ? (jadSelesai(m) ? 'Eligible (JAD Selesai · Serdos Terbuka)' : 'Eligible (Tahap 2 · Selesaikan JAD dulu)')
      : (kel.semuaVerif ? 'Syarat Eligible Lengkap · Menunggu Periode Berikutnya' : 'Belum Eligible (Tahap 1 · Melengkapi Syarat Eligible)');

    return ['Profil', 'Data Saya', `
      <div class="grid">
        ${c('Dikelola Admin', [
          ['Nama', m.n],
          ['NIDN / NUPTK', m.id],
          ['Fakultas', fkNama],
          ['Program studi', m.pr],
          ['Jabatan akademik', m.jab],
          ['Golongan', m.gol || '-'],
          ['TMT (Terhitung Mulai Tanggal)', m.tmt ? fmt(m.tmt) : '-'],
          ['Status Kelayakan', statusProfil]
        ].map(([a, b]) => `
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
