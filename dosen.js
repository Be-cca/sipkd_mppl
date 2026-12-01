/* dosen.js: layar Dosen (Syarat Eligible Serdos & JAD 2026, unggah berkas syarat, & status tunggu periode berikutnya) */
const isDosenEligible = m => {
  if (!m) return false;
  if (typeof m.elig === 'boolean') return m.elig;
  return m.jab !== 'Tenaga Pengajar';
};

// Cek apakah semua syarat Serdos & JAD sudah lengkap/terverifikasi (atau terunggah lengkap)
const cekKelengkapanSyarat2026 = id => {
  const syS = SYs(id, 's');
  const syJ = SYs(id, 'j');
  const verifS = syS.filter(x => x[0] === 'g').length;
  const verifJ = syJ.filter(x => x[0] === 'g').length;
  const terunggahS = syS.filter(x => x[0] === 'g' || x[0] === 'y').length;
  const terunggahJ = syJ.filter(x => x[0] === 'g' || x[0] === 'y').length;

  return {
    totalS: syS.length,
    totalJ: syJ.length,
    verifS,
    verifJ,
    terunggahS,
    terunggahJ,
    semuaVerif: verifS === syS.length && verifJ === syJ.length,
    semuaTerunggah: terunggahS === syS.length && terunggahJ === syJ.length,
    sVerifLengkap: verifS === syS.length,
    jVerifLengkap: verifJ === syJ.length,
    sUnggahLengkap: terunggahS === syS.length,
    jUnggahLengkap: terunggahJ === syJ.length
  };
};

// Arahkan dosen langsung ke halaman Berkas dengan jenis berkas syarat yang dipilih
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
  if (syS) badges.push('<span class="bd g" style="font-size:10.5px;padding:2px 8px">Serdos 2026</span>');
  if (syJ) badges.push('<span class="bd" style="font-size:10.5px;padding:2px 8px">Kenaikan JAD 2026</span>');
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
    inf.syS ? `<li><b>Sertifikasi Dosen (Serdos 2026):</b> ${inf.syS.t}</li>` : '',
    inf.syJ ? `<li><b>Kenaikan Jabatan Akademik (JAD 2026):</b> ${inf.syJ.t}</li>` : '',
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
      <small style="color:var(--m);font-weight:700;display:block;margin-bottom:4px">JENIS BERKAS &amp; PERSYARATAN TERKAIT</small>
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
        <small>${b.c ? 'Catatan Admin: ' + b.c : 'Dokumen dinyatakan valid dan memenuhi syarat oleh Admin BAAD.'}</small>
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

// Panduan Referensi Syarat 2026 (Juknis Serdos 2026 & Kepmendiktisaintek No. 39/M/KEP/2026)
const panduanSyarat2026Html = kat => {
  if (kat === 's') {
    return `
      <div style="background:rgba(47,125,18,0.08);border:1px solid var(--b);border-radius:12px;padding:12px 14px;margin-top:12px;font-size:12.5px;line-height:1.55">
        <b>Catatan Pembaruan Juknis Serdos 2026:</b>
        <p style="margin:4px 0 0">Tes Kemampuan Dasar Akademik (<b>TKDA</b>) dan Tes Kemampuan Berbahasa Inggris (<b>TKBI</b>) <b>tidak lagi menjadi syarat ambang batas kelayakan/eligibilitas awal</b> seperti aturan lama. Pastikan 7 berkas syarat utama di atas terunggah dan terlapor aktif di SISTER.</p>
      </div>
    `;
  }
  return `
    <div style="background:rgba(128,128,128,0.06);border:1px solid var(--b);border-radius:12px;padding:12px 14px;margin-top:12px;font-size:12.5px">
      <b>Syarat Khusus Tambahan per Jenjang Tujuan (Kepmendiktisaintek No. 39/M/KEP/2026):</b>
      <div style="overflow-x:auto;margin-top:8px">
        <table style="width:100%;border-collapse:collapse;font-size:12px">
          <tr>
            <th style="text-align:left;padding:6px">Jenjang Tujuan</th>
            <th style="text-align:left;padding:6px">Kualifikasi Minimal</th>
            <th style="text-align:left;padding:6px">Syarat Khusus Karya Ilmiah &amp; Tambahan</th>
          </tr>
          <tr>
            <td style="padding:6px"><b>Asisten Ahli</b><br><small>(Pengangkatan Pertama)</small></td>
            <td style="padding:6px">Magister (S2) / Magister Terapan / Profesi</td>
            <td style="padding:6px">Pengalaman mengajar min. 1 tahun &amp; memiliki publikasi ilmiah (min. jurnal nasional).</td>
          </tr>
          <tr>
            <td style="padding:6px"><b>Lektor</b></td>
            <td style="padding:6px">Magister (S2) / Magister Terapan</td>
            <td style="padding:6px">Min. 1 karya ilmiah di jurnal nasional terakreditasi (SINTA) atau internasional sebagai penulis pertama.</td>
          </tr>
          <tr>
            <td style="padding:6px"><b>Lektor Kepala</b></td>
            <td style="padding:6px">Doktor (S3) <small>(atau S2 dgn syarat khusus)</small></td>
            <td style="padding:6px">Min. 1 karya ilmiah di jurnal nasional terakreditasi SINTA 1/2 atau jurnal internasional bereputasi sebagai penulis pertama.</td>
          </tr>
          <tr>
            <td style="padding:6px"><b>Profesor / Guru Besar</b></td>
            <td style="padding:6px">Wajib Doktor (S3) / Doktor Terapan / Subspesialis</td>
            <td style="padding:6px">Masa kerja dosen tetap min. 10 tahun, memiliki Serdos, min. 1 artikel jurnal internasional bereputasi (Scopus/WoS ber-SJR/JIF) sebagai penulis pertama.</td>
          </tr>
        </table>
      </div>
    </div>
  `;
};

P.dosen = {
  beranda: () => {
    const m = me(), i = m.id, eligible = isDosenEligible(m);
    const s = SYs(i, 's'), t = s.length;
    const cn = k => s.filter(x => x[0] == k).length;
    const p = Math.round(cn('g') / t * 100);
    const q = Math.round((cn('g') + cn('y')) / t * 100);
    const B = D.ber.filter(b => b.d == i);
    const j = pr(i, 'j'), jt = D.sy.j.length;
    const pJad = Math.round(j / jt * 100);

    const jenisSerdos = new Set(D.sy.s.map(x => x.j).filter(Boolean));
    const jenisJad    = new Set(D.sy.j.map(x => x.j).filter(Boolean));
    const berkasSerdos = B.filter(b => jenisSerdos.has(b.t));
    const berkasJad    = B.filter(b => jenisJad.has(b.t));
    const kel = cekKelengkapanSyarat2026(i);

    // Banner khusus untuk akun BELUM ELIGIBLE (persiapan & tunggu periode berikutnya)
    const bannerBelumEligible = !eligible ? (
      kel.semuaVerif ? `
        ${c('Status Persiapan Periode Berikutnya ' + bd('Syarat Lengkap · Menunggu Periode Berikutnya', 'g'), `
          <div style="background:var(--gs);border:1.5px solid var(--g);border-radius:10px;padding:12px 14px;margin-bottom:10px">
            <b style="color:var(--g);display:block;margin-bottom:4px">Seluruh Berkas Persyaratan Telah Lengkap &amp; Terverifikasi!</b>
            <p style="margin:0;font-size:13px;line-height:1.5">
              Berkas pemenuhan syarat kelayakan <b>Serdos 2026</b> (${kel.verifS}/${kel.totalS}) dan <b>Kenaikan JAD 2026</b> (${kel.verifJ}/${kel.totalJ}) Anda sudah lengkap. Silakan <b>menunggu pembukaan periode Serdos dan pengusulan JAD berikutnya</b> untuk penetapan status Eligible di SISTER/SIPKD.
            </p>
          </div>
          <button type="button" class="btn w" onclick="S.pg='syarat';draw()">Lihat Rincian Persyaratan</button>`)}
      ` : kel.semuaTerunggah ? `
        ${c('Status Persiapan Periode Berikutnya ' + bd('Menunggu Verifikasi Admin BAAD', ''), `
          <div style="background:var(--ys);border:1.5px solid var(--b);border-radius:10px;padding:12px 14px;margin-bottom:10px">
            <b style="display:block;margin-bottom:4px">Seluruh Berkas Syarat Telah Diunggah</b>
            <p style="margin:0;font-size:13px;line-height:1.5">
              Anda telah mengunggah seluruh dokumen persyaratan Serdos (${kel.terunggahS}/${kel.totalS}) dan JAD (${kel.terunggahJ}/${kel.totalJ}). Setelah diverifikasi Admin BAAD, akun Anda siap masuk daftar tunggu <b>periode Serdos dan JAD berikutnya</b>.
            </p>
          </div>
          <button type="button" class="btn w" onclick="S.pg='berkas';draw()">Pantau Status Berkas</button>`)}
      ` : `
        ${c('Status Eligibilitas ' + bd('Belum Eligible · Lengkapi Syarat 2026', 'r'), `
          <div style="background:var(--rs);border:1px solid var(--r);border-radius:10px;padding:12px 14px;margin-bottom:10px">
            <b style="color:var(--r);display:block;margin-bottom:4px">Belum Memenuhi Kriteria Eligible Periode Ini</b>
            <p style="margin:0;font-size:13px;line-height:1.5">
              Silakan lengkapi berkas persyaratan sesuai <b>Juknis Serdos 2026</b> dan <b>Kepmendiktisaintek No. 39/M/KEP/2026 (JAD)</b> di menu <b>Persyaratan</b> atau <b>Berkas</b>. Jika sudah lengkap, Anda dapat <b>menunggu periode Serdos dan JAD berikutnya</b>.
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
      ? (el(i, 's') ? bd('Eligible', 'g') : bd('Dalam Proses'))
      : (kel.sVerifLengkap ? bd('Lengkap · Tunggu Periode Berikutnya', 'g') : bd('Belum Eligible (' + pr(i, 's') + '/' + t + ')', 'r'));

    const badgeJad = eligible
      ? (el(i, 'j') ? bd('Eligible', 'g') : bd('Dalam Proses'))
      : (kel.jVerifLengkap ? bd('Lengkap · Tunggu Periode Berikutnya', 'g') : bd('Belum Eligible (' + j + '/' + jt + ')', 'r'));

    return ['Selamat datang', m.n, `
      <div class="grid">
        ${bannerBelumEligible}
        ${c('Kelengkapan Persyaratan Serdos 2026', `
          <div style="display:flex;gap:22px;align-items:center">
            <div class="donut" style="background:conic-gradient(var(--g) 0 ${p}%,var(--y) 0 ${q}%,var(--b) 0)">
              <b>${p}%<br><small>lengkap</small></b>
            </div>
            <div>
              <p><i class="k" style="background:var(--g)"></i>${cn('g')} Terverifikasi</p>
              <p><i class="k" style="background:var(--y)"></i>${cn('y')} Menunggu verifikasi</p>
              <p><i class="k" style="background:var(--b)"></i>${cn('r')} Belum/ditolak</p>
            </div>
          </div>`)}
        ${c('Sertifikasi Dosen (Serdos 2026) ' + badgeSerdos, `
          <p class="note" style="margin:0">${cn('g')} dari ${t} persyaratan terpenuhi</p>
          ${bar(p)}
          ${renderStatusBerkasKategori('s', berkasSerdos)}`)}
        ${c('Kenaikan Jabatan Akademik (JAD 2026) ' + badgeJad, `
          <p class="note" style="margin:0">${m.jab} · ${j} dari ${jt} syarat terpenuhi</p>
          ${bar(pJad, '#C2570C')}
          ${renderStatusBerkasKategori('j', berkasJad)}`)}
        ${contact}
      </div>`];
  },

  syarat: () => {
    const m = me(), k = S.tab.sy || 's', i = m.id, eligible = isDosenEligible(m);
    const kel = cekKelengkapanSyarat2026(i);
    const daftarSyarat = D.sy[k].map(x => {
      const b = x.j ? fb(i, x.j) : null;
      let st = 'r', ket = 'Berkas wajib diunggah: ' + (x.j || '-');
      let aksi = x.j ? `<button type="button" class="btn w" style="min-height:32px;padding:0 12px;font-size:12px;white-space:nowrap" onclick="bukaUnggahSyarat('${x.j}')">Unggah Berkas</button>` : '';

      if (!x.j) {
        st = 'g'; ket = 'Terverifikasi'; aksi = '';
      } else if (b && b.s === 'Terverifikasi') {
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
          <b style="color:var(--g);display:block;margin-bottom:3px">Persyaratan Sudah Lengkap! Menunggu Periode Serdos &amp; JAD Berikutnya</b>
          <small style="display:block;line-height:1.5">Seluruh persyaratan Serdos (${kel.verifS}/${kel.totalS}) dan Kenaikan JAD (${kel.verifJ}/${kel.totalJ}) telah terverifikasi. Data Anda siap diajukan pada periode berikutnya.</small>
        </div>
      ` : kel.semuaTerunggah ? `
        <div style="background:var(--ys);border:1.5px solid var(--b);border-radius:12px;padding:12px 14px;margin-bottom:12px">
          <b style="display:block;margin-bottom:3px">Semua Berkas Syarat Sudah Diunggah</b>
          <small style="display:block;line-height:1.5">Menunggu proses verifikasi Admin BAAD. Setelah terverifikasi lengkap, status Anda siap untuk <b>periode Serdos dan JAD berikutnya</b>.</small>
        </div>
      ` : `
        <div style="background:rgba(194,87,12,0.08);border:1px solid var(--b);border-radius:12px;padding:12px 14px;margin-bottom:12px">
          <b style="display:block;margin-bottom:3px">Lengkapi Persyaratan untuk Periode Berikutnya</b>
          <small style="display:block;line-height:1.5">Klik tombol <b>Unggah Berkas</b> pada setiap poin syarat yang belum terpenuhi di bawah ini. Jika sudah lengkap, Anda tinggal menunggu pembukaan periode Serdos dan JAD berikutnya.</small>
        </div>
      `
    ) : '';

    return ['Pemantauan & Pemenuhan Syarat 2026', 'Persyaratan Karier',
      infoStatusTunggu +
      tabs([
        ['s', 'Syarat Serdos 2026 (' + pr(i, 's') + '/' + D.sy.s.length + ')'],
        ['j', 'Syarat Kenaikan JAD 2026 (' + pr(i, 'j') + '/' + D.sy.j.length + ')']
      ], 'sy') +
      c(
        (k == 's' ? 'Kriteria Eligible Serdos 2026 ' : 'Kriteria Eligible Kenaikan JAD 2026 ') +
        bd(pr(i, k) + '/' + D.sy[k].length + ' Terverifikasi', pr(i, k) === D.sy[k].length ? 'g' : ''),
        daftarSyarat + panduanSyarat2026Html(k)
      ) +
      '<p class="note">Status persyaratan diperbarui otomatis setelah Admin BAAD memverifikasi berkas yang Anda unggah.</p>'
    ];
  },

  berkas: () => {
    const m = me(), i = m.id, eligible = isDosenEligible(m);
    const kel = cekKelengkapanSyarat2026(i);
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
      const tag = [inf.isSerdos ? 'Serdos 2026' : '', inf.isJad ? 'JAD 2026' : ''].filter(Boolean).join(' & ');
      return `<option value="${j}">${j}${tag ? ' (' + tag + ')' : ''}</option>`;
    }).join('');

    const catatanUnggah = !eligible
      ? (kel.semuaVerif
          ? `<div style="background:var(--gs);border:1px solid var(--g);border-radius:10px;padding:10px 12px;margin-bottom:10px;font-size:12.5px"><b style="color:var(--g)">Persyaratan Lengkap!</b> Semua berkas syarat sudah terverifikasi. Silakan <b>menunggu periode Serdos dan JAD berikutnya</b>.</div>`
          : `<p class="note">Unggah seluruh berkas syarat Serdos 2026 &amp; JAD 2026. Jika sudah lengkap, Anda dapat <b>menunggu periode Serdos dan JAD berikutnya</b>.</p>`)
      : `<p class="note">Batas unggah Serdos ${dlb('s')} · JAD ${dlb('j')}</p>`;

    return ['Pengelolaan', 'Berkas Saya',
      tabs([
        ['semua', 'Semua Berkas (' + allB.length + ')'],
        ['serdos', 'Persyaratan Serdos (' + cntSerdos + ')'],
        ['jad', 'Kenaikan JAD (' + cntJad + ')']
      ], 'bkat') +
      `<div class="grid">
        ${c('Daftar Berkas', `
          <div style="overflow-x:auto">
            <table style="width:100%;table-layout:fixed">
              <tr>
                <th style="width:52%">Berkas &amp; Persyaratan</th>
                <th style="width:22%">Tanggal</th>
                <th style="width:26%;text-align:right">Status</th>
              </tr>
              ${B.map(b => {
                const inf = infoKategoriBerkas(b.t);
                return `
                <tr class="cl" onclick="detailBerkas(${b.id})" title="Klik untuk melihat detail syarat &amp; catatan">
                  <td style="word-break:break-word">
                    <div style="margin-bottom:4px;display:flex;flex-wrap:wrap;gap:4px">
                      ${inf.badgeHtml}
                    </div>
                    <b style="text-decoration:underline">${b.f}</b>
                    <small class="note" style="display:block;margin-top:3px">
                      Syarat: <b>${inf.namaSyarat || b.t}</b>${b.c ? ' · <span style="color:var(--r)">' + b.c + '</span>' : ''}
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
          <p class="note">Klik pada berkas untuk melihat rincian syarat dan catatan penolakan.</p>`)}
        ${c('Unggah Berkas Persyaratan (Serdos & JAD 2026)',
          `<label>Jenis berkas persyaratan</label><select id="jn">${optJenis}</select>` +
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
    const m = me(), kel = cekKelengkapanSyarat2026(m.id);
    const infoAtas = isDosenEligible(m)
      ? ['y', 'Pengingat batas unggah', dl('s') + ' hari lagi · ' + fmt(D.dl.s)]
      : (kel.semuaVerif
          ? ['g', 'Persyaratan Kelayakan Lengkap', 'Menunggu pembukaan periode Serdos dan JAD berikutnya']
          : ['y', 'Pemenuhan Syarat 2026', 'Lengkapi berkas syarat Serdos & JAD untuk mengikuti periode berikutnya']);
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
    const m = me(), eligible = isDosenEligible(m), kel = cekKelengkapanSyarat2026(m.id);
    const statusProfil = eligible
      ? 'Eligible (Aktif Periode Berjalan)'
      : (kel.semuaVerif ? 'Syarat Lengkap · Menunggu Periode Berikutnya' : 'Belum Eligible (Sedang Melengkapi Syarat 2026)');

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
