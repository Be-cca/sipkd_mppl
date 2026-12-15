/* wr.js: layar Wakil Rektor 1 (Mode Pantau: Monitoring Progres & Laporan Data Dosen per Fakultas/Prodi, Jabatan, Golongan, & Eligibilitas) */

const wrAvgPct = (list, kat) => {
  if (!list.length) return 0;
  const sum = list.reduce((acc, d) => {
    const tot = getSyaratDosen(d.id, kat).length || 1;
    return acc + Math.round((pr(d.id, kat) / tot) * 100);
  }, 0);
  return Math.round(sum / list.length);
};

const wrFiltLap = () => {
  const ff = $('#wr-ff') ? $('#wr-ff').value : '';
  const fp = $('#wr-fp') ? $('#wr-fp').value : '';
  const fg = $('#wr-fg') ? $('#wr-fg').value : '';
  const fe = $('#wr-fe') ? $('#wr-fe').value : '';
  const q  = ($('#wr-q') ? $('#wr-q').value : '').toLowerCase();

  document.querySelectorAll('#wr-lap-tb tr').forEach(r => {
    const id = r.getAttribute('data-id');
    const d = D.dos.find(x => String(x.id) === String(id));
    if (!d) return;
    const fk = d.fk || (typeof fakOf === 'function' ? fakOf(d.pr) : '') || '';
    const isEl = isDosenEligible(d);

    const ok = (!ff || fk === ff)
      && (!fp || d.pr === fp)
      && (!fg || d.gol === fg)
      && (!fe || (fe === 'eligible' ? isEl : !isEl))
      && (!q || r.textContent.toLowerCase().includes(q));
    r.style.display = ok ? '' : 'none';
  });
};

P.wr = {
  // 1. MONITORING: Hanya menampilkan progres Eligible, JAD, dan Serdos per Fakultas dan Prodi
  beranda: () => {
    const fakKeys = Object.keys(FAK);
    const selFak = S.tab.wr_fk || '';
    const selProdi = S.tab.wr_pr || '';

    const daftarFak = selFak ? fakKeys.filter(f => f === selFak) : fakKeys;

    const kontenFakultas = daftarFak.map(fk => {
      const prodiList = (FAK[fk] || []).filter(p => !selProdi || p === selProdi);
      if (!prodiList.length) return '';

      const dosenFak = D.dos.filter(d => (d.fk || (typeof fakOf === 'function' ? fakOf(d.pr) : '')) === fk);
      const totFak = dosenFak.length;
      const eligFak = dosenFak.filter(d => isDosenEligible(d)).length;
      const pctEligFak = totFak ? Math.round((eligFak / totFak) * 100) : 0;
      const pctJadFak = wrAvgPct(dosenFak, 'j');
      const pctSerdosFak = wrAvgPct(dosenFak, 's');

      const prodiCards = prodiList.map(p => {
        const ds = D.dos.filter(d => d.pr === p);
        const tot = ds.length;
        const jmlElig = ds.filter(d => isDosenEligible(d)).length;
        const jmlNonElig = tot - jmlElig;

        const pElig = tot ? Math.round((jmlElig / tot) * 100) : 0;
        const pJad = wrAvgPct(ds, 'j');
        const pSerdos = wrAvgPct(ds, 's');

        return `
          <div style="border:1px solid var(--b);border-radius:12px;padding:12px 14px;background:rgba(128,128,128,0.04);margin-bottom:10px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
              <b>${p}</b>
              <small class="note">${tot} Dosen (${jmlElig} Eligible · ${jmlNonElig} Belum Eligible)</small>
            </div>

            <div style="margin-bottom:8px">
              <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:3px">
                <span>Progres Dosen Eligible</span>
                <b>${pElig}% (${jmlElig}/${tot})</b>
              </div>
              ${bar(pElig, '#1D4ED8')}
            </div>

            <div style="margin-bottom:8px">
              <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:3px">
                <span>Progres Kenaikan JAD</span>
                <b>${pJad}%</b>
              </div>
              ${bar(pJad, '#C2570C')}
            </div>

            <div>
              <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:3px">
                <span>Progres Sertifikasi Dosen (Serdos)</span>
                <b>${pSerdos}%</b>
              </div>
              ${bar(pSerdos, '#2F7D12')}
            </div>
          </div>
        `;
      }).join('');

      return c(
        `${fk} ${bd(totFak + ' Dosen', totFak ? 'g' : '')}`,
        `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;padding:10px 12px;border-radius:10px;background:rgba(128,128,128,0.06);border:1px solid var(--b);margin-bottom:12px">
          <div>
            <small class="note" style="display:block">Rata-rata Eligible Fakultas</small>
            <b style="font-size:16px">${pctEligFak}%</b> <small class="note">(${eligFak}/${totFak})</small>
          </div>
          <div>
            <small class="note" style="display:block">Rata-rata Progres JAD</small>
            <b style="font-size:16px;color:#C2570C">${pctJadFak}%</b>
          </div>
          <div>
            <small class="note" style="display:block">Rata-rata Progres Serdos</small>
            <b style="font-size:16px;color:var(--g)">${pctSerdosFak}%</b>
          </div>
        </div>
        ${prodiCards}
        `
      );
    }).join('');

    const opsiProdi = selFak ? (FAK[selFak] || []) : Object.values(FAK).flat();

    return ['Wakil Rektor 1 · Mode Pantau', 'Monitoring Progres Fakultas & Prodi', `
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px">
        <select onchange="S.tab.wr_fk=this.value;S.tab.wr_pr='';draw(true)">
          <option value="">Semua Fakultas (${fakKeys.length})</option>
          ${fakKeys.map(f => `<option value="${f}"${selFak === f ? ' selected' : ''}>${f}</option>`).join('')}
        </select>
        <select onchange="S.tab.wr_pr=this.value;draw(true)">
          <option value="">Semua Program Studi</option>
          ${opsiProdi.map(p => `<option value="${p}"${selProdi === p ? ' selected' : ''}>${p}</option>`).join('')}
        </select>
      </div>
      ${kontenFakultas || '<p class="note">Tidak ada data fakultas/prodi.</p>'}
      <p class="note">Akses hanya lihat. WR 1 memantau progres Eligibilitas, Kenaikan JAD, dan Serdos per Fakultas &amp; Program Studi.</p>
    `];
  },

  // 2. LAPORAN: Berisi data dosen (Fakultas, Prodi, Jabatan, Golongan, dan Status Eligibilitas)
  lap: () => {
    const tgl = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const fakKeys = Object.keys(FAK);

    // Ambil hanya dosen yang memiliki data Fakultas dan Program Studi, urutkan per Fakultas -> Prodi -> Nama
    const daftarDosen = D.dos
      .map(d => ({
        ...d,
        _fk: d.fk || (typeof fakOf === 'function' ? fakOf(d.pr) : '') || ''
      }))
      .filter(d => d._fk && d.pr)
      .sort((a, b) => a._fk.localeCompare(b._fk) || a.pr.localeCompare(b.pr) || a.n.localeCompare(b.n));

    const totalDosen = daftarDosen.length;
    const totalElig = daftarDosen.filter(d => isDosenEligible(d)).length;
    const totalNonElig = totalDosen - totalElig;

    return ['Laporan · Wakil Rektor 1', 'Laporan Data Dosen per Fakultas & Prodi', `
      <div class="only-print" style="display:none;background:#F5C400;border-bottom:4px solid #2F7D12;border-radius:12px;padding:16px 20px;margin-bottom:16px">
        <div style="font-size:11px;font-weight:700;color:#2F7D12;letter-spacing:1px">UNIVERSITAS KATOLIK DE LA SALLE MANADO</div>
        <div style="font-size:18px;font-weight:800;color:#1F1A05;margin:2px 0">LAPORAN DATA DOSEN (FAKULTAS, PRODI, JABATAN, GOLONGAN &amp; ELIGIBILITAS)</div>
        <div style="font-size:12px;color:#5C4A00">Wakil Rektor 1 · Dicetak pada ${tgl}</div>
      </div>

      ${st([
        ['Fakultas / Prodi', fakKeys.length + ' Fak / ' + PRODI.length + ' Prodi'],
        ['Total Dosen Terdata', totalDosen],
        ['Dosen Eligible', totalElig],
        ['Belum Eligible', totalNonElig]
      ])}

      ${c('Data Dosen (Fakultas, Program Studi, Jabatan, Golongan & Eligibilitas)', `
        <div class="no-print" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px">
          <input id="wr-q" placeholder="Cari nama atau NIDN…" oninput="wrFiltLap()" style="min-width:170px">
          <select id="wr-ff" onchange="wrFiltLap()">
            <option value="">Semua Fakultas</option>
            ${fakKeys.map(f => `<option value="${f}">${f}</option>`).join('')}
          </select>
          <select id="wr-fp" onchange="wrFiltLap()">
            <option value="">Semua Program Studi</option>
            ${PRODI.map(p => `<option value="${p}">${p}</option>`).join('')}
          </select>
          <select id="wr-fg" onchange="wrFiltLap()">
            <option value="">Semua Golongan</option>
            ${GOL.map(g => `<option value="${g}">${g}</option>`).join('')}
          </select>
          <select id="wr-fe" onchange="wrFiltLap()">
            <option value="">Semua Status Eligibilitas</option>
            <option value="eligible">Eligible</option>
            <option value="belum">Belum Eligible</option>
          </select>
        </div>

        <div style="overflow-x:auto">
          <table id="lap-tbl" style="width:100%;border-collapse:collapse">
            <tr>
              <th>No</th>
              <th>Nama Dosen</th>
              <th>NIDN / NUPTK</th>
              <th>Fakultas</th>
              <th>Program Studi</th>
              <th>Jabatan</th>
              <th>Golongan</th>
              <th>Status Eligibilitas</th>
            </tr>
            <tbody id="wr-lap-tb">
              ${daftarDosen.map((d, i) => {
                const isEl = isDosenEligible(d);
                return `
                  <tr data-id="${d.id}">
                    <td>${i + 1}</td>
                    <td><b>${d.n}</b></td>
                    <td>${d.id}</td>
                    <td>${d._fk}</td>
                    <td>${d.pr}</td>
                    <td>${d.jab || '-'}</td>
                    <td>${d.gol || '-'}</td>
                    <td>${bd(isEl ? 'Eligible' : 'Belum Eligible', isEl ? 'g' : 'r')}</td>
                  </tr>
                `;
              }).join('') || '<tr><td colspan="8">Belum ada data dosen dengan fakultas dan prodi.</td></tr>'}
            </tbody>
          </table>
        </div>

        <div class="no-print" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:14px">
          <button type="button" class="btn" onclick="typeof prtLap==='function'?prtLap():window.print()">Cetak / Simpan PDF</button>
          <button type="button" class="btn w" onclick="ex()">Unduh Laporan Excel (.xls)</button>
        </div>
      `)}
    `];
  },

  akun: () => ['Wakil Rektor 1 · Mode Pantau', 'Akun Saya', `
    <div class="grid">
      ${akunBox('WR 1', 'Wakil Rektor 1 · Mode Pantau', 'Aktif')}
      ${c('Hak Akses Wakil Rektor 1', [
        ['Monitoring Fakultas & Prodi', 'Memantau persentase Eligible, Kenaikan JAD, dan Serdos'],
        ['Laporan Data Dosen', 'Melihat data dosen berdasarkan Fakultas, Program Studi, Jabatan, Golongan, dan Status Eligibilitas']
      ].map(x => li('g', x[0], x[1])).join(''))}
    </div>
  `]
};
