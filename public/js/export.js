// Ekspor: Excel (SheetJS) dan raport PDF (jsPDF + autoTable). Library dimuat saat dibutuhkan.
import * as S from './store.js';
import { fmtTgl, safeFile, download } from './ui.js';

const loaded = {};
function loadScript(src) {
  if (!loaded[src]) {
    loaded[src] = new Promise((res, rej) => {
      const el = document.createElement('script');
      el.src = src;
      el.onload = res;
      el.onerror = () => {
        delete loaded[src];
        rej(new Error('Gagal memuat ' + src));
      };
      document.head.appendChild(el);
    });
  }
  return loaded[src];
}

export async function lib(name) {
  if (name === 'xlsx') {
    await loadScript('/vendor/xlsx.full.min.js');
    return window.XLSX;
  }
  await loadScript('/vendor/jspdf.umd.min.js');
  await loadScript('/vendor/jspdf.plugin.autotable.min.js');
  return window.jspdf;
}

const taFile = (s) => s.tahunAjaran.replace(/\//g, '-');

// =============== EXCEL ===============
export async function exportExcel(eskulIds) {
  const XLSX = await lib('xlsx');
  const { settings: s, eskul } = S.get();
  const list = eskulIds.map((id) => eskul.find((e) => e.id === id)).filter(Boolean);
  const wb = XLSX.utils.book_new();
  const used = new Set();
  const sheetName = (n) => {
    let base = n.replace(/[\[\]:*?/\\]/g, '').slice(0, 28) || 'Sheet';
    let name = base, i = 2;
    while (used.has(name.toLowerCase())) name = `${base.slice(0, 26)} ${i++}`;
    used.add(name.toLowerCase());
    return name;
  };
  const subtitle = `${s.sekolah} - Tahun Ajaran ${s.tahunAjaran} Semester ${s.semester}`;

  // --- Sheet 1: Rekap Nilai
  const head = ['No', 'NIS', 'Nama', 'Kelas', 'JK', 'Ekstrakurikuler', 'Hadir', 'Izin', 'Sakit', 'Alpa', 'Kehadiran (%)', 'Keaktifan', 'Keterampilan', 'Sikap', 'Nilai Akhir', 'Predikat', 'Keterangan'];
  const rows = [];
  let no = 1;
  list.forEach((e) =>
    S.anggota(e.id).forEach((a) => {
      const r = S.hitung(e.id, a.id);
      rows.push([no++, a.nis, a.nama, a.kelas, a.jk, e.nama, r.H, r.I, r.S, r.A, r.persen ?? '', r.keaktifan ?? '', r.keterampilan ?? '', r.sikap ?? '', r.akhir ?? '', r.predikat === '-' ? '' : r.predikat, S.keterangan(r)]);
    })
  );
  const ws1 = XLSX.utils.aoa_to_sheet([['REKAP NILAI EKSTRAKURIKULER'], [subtitle], [], head, ...rows]);
  ws1['!cols'] = [5, 12, 26, 8, 5, 20, 7, 7, 7, 7, 13, 10, 13, 8, 11, 9, 52].map((wch) => ({ wch }));
  ws1['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: head.length - 1 } }, { s: { r: 1, c: 0 }, e: { r: 1, c: head.length - 1 } }];
  XLSX.utils.book_append_sheet(wb, ws1, sheetName('Rekap Nilai'));

  // --- Sheet per eskul: matriks absensi
  list.forEach((e) => {
    const ps = S.pertemuanOf(e.id);
    const h = ['No', 'NIS', 'Nama', 'Kelas', ...ps.map((p) => fmtTgl(p.tanggal)), 'H', 'I', 'S', 'A', 'Kehadiran (%)'];
    const body = S.anggota(e.id).map((a, i) => {
      const k = S.kehadiran(e.id, a.id);
      return [i + 1, a.nis, a.nama, a.kelas, ...ps.map((p) => p.absen[a.id] || ''), k.H, k.I, k.S, k.A, k.persen ?? ''];
    });
    const info = [`Pembina: ${e.pembina || '-'}`, `Jadwal: ${[e.hari, e.jam].filter(Boolean).join(', ') || '-'}`];
    const materi = ['', '', '', 'Materi', ...ps.map((p) => p.materi || ''), '', '', '', '', ''];
    const ws = XLSX.utils.aoa_to_sheet([[`REKAP ABSENSI ${e.nama.toUpperCase()}`], [subtitle], [info.join('   |   ')], [], h, materi, ...body]);
    ws['!cols'] = [{ wch: 5 }, { wch: 12 }, { wch: 26 }, { wch: 8 }, ...ps.map(() => ({ wch: 11 })), { wch: 5 }, { wch: 5 }, { wch: 5 }, { wch: 5 }, { wch: 14 }];
    ws['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: Math.max(h.length - 1, 4) } }];
    XLSX.utils.book_append_sheet(wb, ws, sheetName('Absensi ' + e.nama));
  });

  const name = list.length === 1 ? `Rekap Eskul ${list[0].nama} ${taFile(s)}` : `Rekap Eskul Semua ${taFile(s)} ${s.semester}`;
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  download(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), safeFile(name) + '.xlsx');
}

export async function templateSiswa() {
  const XLSX = await lib('xlsx');
  const ws = XLSX.utils.aoa_to_sheet([
    ['NIS', 'Nama', 'Kelas', 'JK'],
    ['2026001', 'Contoh Siswa Satu', '7A', 'L'],
    ['2026002', 'Contoh Siswa Dua', '7B', 'P'],
  ]);
  ws['!cols'] = [{ wch: 12 }, { wch: 28 }, { wch: 8 }, { wch: 5 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Siswa');
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  download(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'Template Impor Siswa.xlsx');
}

// =============== PDF RAPORT ===============
async function logoData() {
  try {
    const blob = await (await fetch('/icons/logo.png')).blob();
    return await new Promise((res) => {
      const fr = new FileReader();
      fr.onload = () => res(fr.result);
      fr.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function drawRaport(doc, siswa, logo) {
  const { settings: s } = S.get();
  const W = doc.internal.pageSize.getWidth();
  const M = 15;
  let y = 16;
  if (logo) doc.addImage(logo, 'PNG', M, 9, 24, 24);

  doc.setFont('helvetica', 'bold').setFontSize(14).text((s.sekolah || '').toUpperCase(), W / 2, y, { align: 'center' });
  y += 6;
  if (s.alamat) {
    doc.setFont('helvetica', 'normal').setFontSize(9).text(s.alamat, W / 2, y, { align: 'center' });
    y += 5;
  }
  y = Math.max(y, 36);
  doc.setLineWidth(0.7).line(M, y, W - M, y);
  doc.setLineWidth(0.2).line(M, y + 1, W - M, y + 1);
  y += 9;
  doc.setFont('helvetica', 'bold').setFontSize(12).text('LAPORAN PENILAIAN EKSTRAKURIKULER', W / 2, y, { align: 'center' });
  y += 9;

  const idRows = [
    ['Nama Siswa', siswa.nama, 'Tahun Ajaran', s.tahunAjaran],
    ['NIS', siswa.nis || '-', 'Semester', s.semester],
    ['Kelas', siswa.kelas || '-', 'Pembina', S.get().eskul[0]?.pembina || '-'],
  ];
  doc.setFontSize(10);
  idRows.forEach(([l1, v1, l2, v2]) => {
    doc.setFont('helvetica', 'normal');
    doc.text(l1, M, y).text(':', M + 28, y);
    doc.setFont('helvetica', 'bold').text(String(v1), M + 31, y);
    if (l2) {
      doc.setFont('helvetica', 'normal').text(l2, 115, y).text(':', 115 + 27, y);
      doc.setFont('helvetica', 'bold').text(String(v2), 115 + 30, y);
    }
    y += 6;
  });
  y += 3;

  const data = S.raportSiswa(siswa.id);
  const body = data.map((r, i) => [
    i + 1,
    r.eskul.nama,
    `H:${r.H}  I:${r.I}  S:${r.S}  A:${r.A}\nKehadiran ${r.persen ?? '-'}%`,
    r.keaktifan ?? '-',
    r.keterampilan ?? '-',
    r.sikap ?? '-',
    r.akhir ?? '-',
    r.predikat,
    S.keterangan(r),
  ]);
  if (!body.length) body.push(['', 'Tidak mengikuti ekstrakurikuler', '', '', '', '', '', '', '']);

  doc.autoTable({
    startY: y,
    head: [['No', 'Ekstrakurikuler', 'Kehadiran', 'Aktif', 'Terampil', 'Sikap', 'Nilai', 'Pred.', 'Keterangan']],
    body,
    theme: 'grid',
    margin: { left: M, right: M },
    styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 2.2, valign: 'middle', lineColor: [200, 205, 210] },
    headStyles: { fillColor: [22, 101, 52], textColor: 255, halign: 'center', fontSize: 8.5 },
    columnStyles: {
      0: { halign: 'center', cellWidth: 9 },
      1: { cellWidth: 29, fontStyle: 'bold' },
      2: { cellWidth: 32 },
      3: { halign: 'center', cellWidth: 12 },
      4: { halign: 'center', cellWidth: 19 },
      5: { halign: 'center', cellWidth: 12 },
      6: { halign: 'center', cellWidth: 13, fontStyle: 'bold' },
      7: { halign: 'center', cellWidth: 12, fontStyle: 'bold' },
      8: { cellWidth: 'auto' },
    },
  });
  y = doc.lastAutoTable.finalY + 6;

  const b = s.batas, bw = s.bobot;
  doc.setFont('helvetica', 'italic').setFontSize(8).setTextColor(90);
  doc.text(`Bobot: Kehadiran ${bw.kehadiran}%, Keaktifan ${bw.keaktifan}%, Keterampilan ${bw.keterampilan}%, Sikap ${bw.sikap}%.`, M, y);
  y += 4.5;
  doc.text(`Predikat: A (Sangat Baik) >= ${b.A};  B (Baik) >= ${b.B};  C (Cukup) >= ${b.C};  D (Perlu Bimbingan) < ${b.C}.`, M, y);
  doc.setTextColor(0);
  y += 14;

  if (y > 225) {
    doc.addPage();
    y = 25;
  }
  const tgl = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const xL = M + 35, xR = W - M - 40;
  doc.setFont('helvetica', 'normal').setFontSize(10);
  doc.text(`${s.kota ? s.kota + ', ' : ''}${tgl}`, xR, y, { align: 'center' });
  y += 5;
  doc.text('Orang Tua / Wali,', xL, y, { align: 'center' });
  doc.text('Kepala Sekolah,', xR, y, { align: 'center' });
  y += 24;
  doc.setFont('helvetica', 'bold');
  doc.text('(............................)', xL, y, { align: 'center' });
  const nm = s.kepsek || '(............................)';
  doc.text(nm, xR, y, { align: 'center' });
  if (s.kepsek) {
    const w = doc.getTextWidth(nm);
    doc.setLineWidth(0.3).line(xR - w / 2, y + 1, xR + w / 2, y + 1);
  }
  if (s.nipKepsek) doc.setFont('helvetica', 'normal').setFontSize(9).text('NIP. ' + s.nipKepsek, xR, y + 5, { align: 'center' });
}

export async function exportRaport(siswaList) {
  const { jsPDF } = await lib('pdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const logo = await logoData();
  siswaList.forEach((s, i) => {
    if (i > 0) doc.addPage();
    drawRaport(doc, s, logo);
  });
  const { settings: st } = S.get();
  const name = siswaList.length === 1 ? `Raport Eskul ${siswaList[0].nama}` : `Raport Eskul ${siswaList[0].kelas || 'Semua'} ${taFile(st)}`;
  doc.save(safeFile(name) + '.pdf');
}
