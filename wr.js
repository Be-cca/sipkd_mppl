/* wr.js: layar Wakil Rektor 1 (Mode Pantau: Monitoring Progres Eligible/JAD/Serdos & Laporan Semua Fakultas/Prodi) */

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
  const fe = $('#wr-fe') ? $('#wr-fe').value : '';
  const q  = ($('#wr-q') ? $('#wr-q').value : '').toLowerCase();

  document.querySelectorAll('#wr-lap-tb tr').forEach(r => {
    const id = r.getAttribute('data-id');
    const d = D.dos.find(x => String(x.id) === String(id));
    if (!d) return;
    const fk = d.fk || (typeof fakOf === 'function' ? fakOf(d.pr) : '') || '-';
    const isEl = isDosenEligible(d);

    const ok = (!ff || fk === ff)
      && (!fp || d.pr === fp)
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

  // 2. LAPORAN: Menampilkan semua Fakultas dan Prodi baik yang Eligible maupun Belum Eligible
  lap: () => {
    const tgl = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const fakKeys = Object.keys(FAK);
    const totalDosen = D.dos.length;
    const totalElig = D.dos.filter(d => isDosenEligible(d)).length;
    const totalNonElig = totalDosen - totalElig;

    const rekapProdiRows = fakKeys.map(fk => {
      return (FAK[fk] || []).map((p, idx) => {
        const ds = D.dos.filter(d => d.pr === p);
        const tot = ds.length;
        const nElig = ds.filter(d => isDosenEligible(d)).length;
        const nNonElig = tot - nElig;
        const avgJad = wrAvgPct(ds, 'j');
        const avgSerdos = wrAvgPct(ds, 's');
        const avgAll = tot ? Math.round(ds.reduce((a, b) => a + pct(b.id), 0) / tot) : 0;

        return `
          <tr>
            <td>${idx === 0 ? `<b>${fk}</b>` : `<span class="note">${fk}</span>`}</td>
            <td><b>${p}</b></td>
            <td style="text-align:center">${tot}</td>
            <td style="text-align:center">${bd(nElig + ' Dosen', nElig ? 'g' : '')}</td>
            <td style="text-align:center">${bd(nNonElig + ' Dosen', nNonElig ? 'r' : '')}</td>
            <td style="text-align:center"><b>${avgJad}%</b></td>
            <td style="text-align:center"><b>${avgSerdos}%</b></td>
            <td style="text-align:center"><b>${avgAll}%</b></td>
          </tr>
        `;
      }).join('');
    }).join('');

    return ['Laporan · Wakil Rektor 1', 'Laporan Semua Fakultas & Prodi', `
      <div class="only-print" style="display:none;background:#F5C400;border-bottom:4px solid #2F7D12;border-radius:12px;padding:16px 20px;margin-bottom:16px">
        <div style="font-size:11px;font-weight:700;color:#2F7D12;letter-spacing:1px">UNIVERSITAS KATOLIK DE LA SALLE MANADO</div>
        <div style="font-size:18px;font-weight:800;color:#1F1A05;margin:2px 0">LAPORAN REKAPITULASI DOSEN ELIGIBLE &amp; BELUM ELIGIBLE PER FAKULTAS / PRODI</div>
        <div style="font-size:12px;color:#5C4A00">Wakil Rektor 1 · Dicetak pada ${tgl}</div>
      </div>

      ${st([
        ['Total Fakultas / Prodi', fakKeys.length + ' Fak / ' + PRODI.length + ' Prodi'],
        ['Total Dosen', totalDosen],
        ['Dosen Eligible (Tahap 2)', totalElig],
        ['Belum Eligible (Tahap 1)', totalNonElig]
      ])}

      ${c('Rekapitulasi Semua Fakultas & Program Studi (Eligible & Belum Eligible)', `
        <div style="overflow-x:auto">
          <table style="width:100%;border-collapse:collapse">
            <tr>
              <th>Fakultas</th>
              <th>Program Studi</th>
              <th style="text-align:center">Total</th>
              <th style="text-align:center">Eligible</th>
              <th style="text-align:center">Belum Eligible</th>
              <th style="text-align:center">Progres JAD</th>
              <th style="text-align:center">Progres Serdos</th>
              <th style="text-align:center">Rata-rata</th>
            </tr>
            ${rekapProdiRows}
          </table>
        </div>
        <div class="no-print" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:14px">
          <button type="button" class="btn" onclick="typeof prtLap==='function'?prtLap():window.print()">Cetak / Simpan PDF</button>
          <button type="button" class="btn w" onclick="ex()">Unduh Laporan Excel (.xls)</button>
        </div>
      `)}

      ${c('Daftar Seluruh Dosen (Eligible & Belum Eligible)', `
        <div class="no-print" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px">
          <input id="wr-q" placeholder="Cari nama atau NIDN…" oninput="wrFiltLap()" style="min-width:180px">
          <select id="wr-ff" onchange="wrFiltLap()">
            <option value="">Semua Fakultas</option>
            ${fakKeys.map(f => `<option value="${f}">${f}</option>`).join('')}
          </select>
          <select id="wr-fp" onchange="wrFiltLap()">
            <option value="">Semua Program Studi</option>
            ${PRODI.map(p => `<option value="${p}">${p}</option>`).join('')}
          </select>
          <select id="wr-fe" onchange="wrFiltLap()">
            <option value="">Semua Status (Eligible &amp; Belum Eligible)</option>
            <option value="eligible">Hanya Eligible (Tahap 2)</option>
            <option value="belum">Hanya Belum Eligible (Tahap 1)</option>
          </select>
        </div>
        <div style="overflow-x:auto">
          <table style="width:100%;border-collapse:collapse">
            <tr>
              <th>No</th>
              <th>Nama Dosen</th>
              <th>NIDN</th>
              <th>Fakultas / Prodi</th>
              <th>Jabatan / Gol.</th>
              <th>Status Eligibilitas</th>
              <th>Kenaikan JAD</th>
              <th>Serdos</th>
              <th>Total</th>
            </tr>
            <tbody id="wr-lap-tb">
              ${D.dos.map((d, i) => {
                const fk = d.fk || (typeof fakOf === 'function' ? fakOf(d.pr) : '') || '-';
                const isEl = isDosenEligible(d);
                return `
                  <tr data-id="${d.id}">
                    <td>${i + 1}</td>
                    <td><b>${d.n}</b></td>
                    <td>${d.id}</td>
                    <td>${fk}<br><small class="note">${d.pr}</small></td>
                    <td>${d.jab} (${d.gol || '-'})</td>
                    <td>${bd(isEl ? 'Eligible' : 'Belum Eligible', isEl ? 'g' : 'r')}</td>
                    <td>${bd(es(d.id, 'j') + ' (' + pr(d.id, 'j') + '/' + getSyaratDosen(d.id, 'j').length + ')', kb(es(d.id, 'j')))}</td>
                    <td>${bd(es(d.id, 's') + ' (' + pr(d.id, 's') + '/' + getSyaratDosen(d.id, 's').length + ')', kb(es(d.id, 's')))}</td>
                    <td><b>${pct(d.id)}%</b></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `)}
    `];
  },

  akun: () => ['Wakil Rektor 1 · Mode Pantau', 'Akun Saya', `
    <div class="grid">
      ${akunBox('WR 1', 'Wakil Rektor 1 · Mode Pantau', 'Aktif')}
      ${c('Hak Akses Wakil Rektor 1', [
        ['Monitoring Fakultas & Prodi', 'Memantau persentase Eligible, Kenaikan JAD, dan Serdos'],
        ['Laporan Lengkap', 'Melihat serta mengekspor rekapitulasi dosen Eligible & Belum Eligible di seluruh fakultas dan prodi']
      ].map(x => li('g', x[0], x[1])).join(''))}
    </div>
  `]
};
