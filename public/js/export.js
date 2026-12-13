// Ekspor: Excel rekap (ExcelJS), impor/template (SheetJS) dan raport PDF (jsPDF + autoTable). Library dimuat saat dibutuhkan.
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
  if (name === 'exceljs') {
    await loadScript('/vendor/exceljs.min.js');
    return window.ExcelJS;
  }
  await loadScript('/vendor/jspdf.umd.min.js');
  await loadScript('/vendor/jspdf.plugin.autotable.min.js');
  return window.jspdf;
}

const taFile = (s) => s.tahunAjaran.replace(/\//g, '-');

// =============== EXCEL (ExcelJS: tampilan rapi, berwarna, siap cetak) ===============
const XC = { dark: 'FF14532D', main: 'FF166534', mid: 'FF15803D', soft: 'FFF0FDF4', line: 'FFE2E8F0', zebra: 'FFF8FAFC', text: 'FF0F172A', mute: 'FF64748B', white: 'FFFFFFFF' };
const XPRED = { A: ['FFDCFCE7', 'FF166534'], B: ['FFE0F2FE', 'FF075985'], C: ['FFFEF3C7', 'FF92400E'], D: ['FFFEE2E2', 'FF991B1B'] };
const XSTAT = { H: ['FFDCFCE7', 'FF166534'], I: ['FFE0F2FE', 'FF075985'], S: ['FFFEF3C7', 'FF92400E'], A: ['FFFEE2E2', 'FF991B1B'] };
const FONT = 'Calibri';
const xfill = (argb) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });
const xline = (argb = XC.line, style = 'thin') => ({ style, color: { argb } });
const xbox = (argb = XC.line) => ({ top: xline(argb), left: xline(argb), bottom: xline(argb), right: xline(argb) });
const avg = (arr) => {
  const v = arr.filter((n) => typeof n === 'number' && Number.isFinite(n));
  return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null;
};
const colL = (n) => {
  let s = '';
  while (n > 0) {
    s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
};

// kop: logo + judul + garis hijau
function xBanner(ws, wb, logoId, lastCol, title, sub, info) {
  ws.getRow(1).height = 28;
  ws.getRow(2).height = 20;
  ws.getRow(3).height = 18;
  for (let c = 1; c <= lastCol; c++) ws.getCell(3, c).border = { bottom: xline(XC.main, 'medium') };
  const put = (r, text, size, color, bold) => {
    const cell = ws.getCell(r, 2);
    cell.value = text;
    cell.font = { name: FONT, size, bold, color: { argb: color } };
    cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 7 };
  };
  put(1, title, 18, XC.main, true);
  put(2, sub, 12, XC.text, true);
  put(3, info, 10, XC.mute, false);
  if (logoId !== null) ws.addImage(logoId, { tl: { col: 0.2, row: 0.1 }, ext: { width: 62, height: 62 } });
  ws.getRow(4).height = 8;
}

function xSheetSetup(ws, headerRow, lastRow, lastCol, freezeCols) {
  ws.properties.tabColor = { argb: XC.main };
  ws.views = [{ state: 'frozen', xSplit: freezeCols, ySplit: headerRow, showGridLines: false }];
  ws.autoFilter = { from: { row: headerRow, column: 1 }, to: { row: Math.max(lastRow, headerRow), column: lastCol } };
  ws.pageSetup = {
    paperSize: 9,
    orientation: 'landscape',
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    horizontalCentered: true,
    margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.6, header: 0.3, footer: 0.3 },
    printTitlesRow: `${headerRow}:${headerRow}`,
  };
  ws.headerFooter.oddFooter = '&L&8Absensi Pagar Nusa&R&8Halaman &P dari &N';
}

function xHeader(ws, row, labels, height = 32) {
  ws.getRow(row).height = height;
  labels.forEach((t, i) => {
    const c = ws.getCell(row, i + 1);
    c.value = t;
    c.font = { name: FONT, size: 10, bold: true, color: { argb: XC.white } };
    c.fill = xfill(XC.main);
    c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    c.border = xbox(XC.dark);
  });
}

function xSignature(ws, startRow, leftCols, rightCols, s, pembina) {
  const tgl = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const block = (cols, r, text, o = {}) => {
    ws.mergeCells(r, cols[0], r, cols[1]);
    const c = ws.getCell(r, cols[0]);
    c.value = text;
    c.font = { name: FONT, size: 11, bold: !!o.bold, underline: !!o.underline, color: { argb: o.mute ? XC.mute : XC.text } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
  };
  block(rightCols, startRow, `${s.kota ? s.kota + ', ' : ''}${tgl}`);
  block(leftCols, startRow + 1, 'Pembina,');
  block(rightCols, startRow + 1, 'Kepala Madrasah,');
  ws.getRow(startRow + 2).height = 46;
  block(leftCols, startRow + 3, pembina || '( ........................ )', { bold: true, underline: !!pembina });
  block(rightCols, startRow + 3, s.kepsek || '( ........................ )', { bold: true, underline: !!s.kepsek });
  if (s.nipKepsek) block(rightCols, startRow + 4, 'NIP. ' + s.nipKepsek, { mute: true });
}

export async function exportExcel(eskulIds) {
  const ExcelJS = await lib('exceljs');
  const { settings: s, eskul } = S.get();
  const list = eskulIds.map((id) => eskul.find((e) => e.id === id)).filter(Boolean);
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Absensi Pagar Nusa';
  wb.created = new Date();
  const logo = await logoData();
  const logoId = logo ? wb.addImage({ base64: logo, extension: 'png' }) : null;
  const used = new Set();
  const sheetName = (n) => {
    const base = n.replace(/[\[\]:*?/\\]/g, '').slice(0, 28) || 'Sheet';
    let name = base, i = 2;
    while (used.has(name.toLowerCase())) name = `${base.slice(0, 26)} ${i++}`;
    used.add(name.toLowerCase());
    return name;
  };
  const info = `${s.sekolah}  ·  Tahun Ajaran ${s.tahunAjaran}  ·  Semester ${s.semester}`;
  const b = s.bobot, bt = s.batas;
  const multi = list.length > 1;

  list.forEach((e) => {
    const ang = S.anggota(e.id);
    const ps = S.pertemuanOf(e.id);
    const rows = ang.map((a) => ({ a, r: S.hitung(e.id, a.id) }));

    // ================= SHEET 1: REKAP NILAI =================
    const ws = wb.addWorksheet(sheetName(multi ? 'Rekap ' + e.nama : 'Rekap Nilai'));
    const heads = ['No', 'Nama Santri', 'NIS', 'Kelas', 'JK', 'Hadir', 'Izin', 'Sakit', 'Alpa', 'Kehadiran (%)', 'Keaktifan', 'Keterampilan', 'Sikap', 'Nilai Akhir', 'Predikat', 'Keterangan'];
    const widths = [5, 30, 12, 8, 5, 7, 7, 7, 7, 13, 11, 13, 9, 12, 10, 52];
    const LC = heads.length;
    widths.forEach((w, i) => (ws.getColumn(i + 1).width = w));
    xBanner(ws, wb, logoId, LC, 'REKAP NILAI EKSTRAKURIKULER', e.nama.toUpperCase(), info);

    // kartu ringkasan
    const kehadiranAvg = avg(rows.map((x) => x.r.persen));
    const akhirAvg = avg(rows.map((x) => x.r.akhir));
    const dinilai = rows.filter((x) => x.r.akhir !== null).length;
    const cards = [
      [1, 2, 'JUMLAH SANTRI', rows.length],
      [3, 9, 'PERTEMUAN', ps.length],
      [10, 12, 'RATA-RATA KEHADIRAN', kehadiranAvg === null ? '-' : kehadiranAvg + '%'],
      [13, 15, 'RATA-RATA NILAI', akhirAvg === null ? '-' : akhirAvg],
      [16, 16, 'SUDAH DINILAI', `${dinilai} dari ${rows.length} santri`],
    ];
    ws.getRow(5).height = 17;
    ws.getRow(6).height = 32;
    cards.forEach(([c1, c2, label, val]) => {
      if (c2 > c1) {
        ws.mergeCells(5, c1, 5, c2);
        ws.mergeCells(6, c1, 6, c2);
      }
      for (let c = c1; c <= c2; c++) {
        ws.getCell(5, c).fill = xfill(XC.soft);
        ws.getCell(6, c).fill = xfill(XC.soft);
        ws.getCell(5, c).border = { top: xline(XC.mid, 'medium'), left: c === c1 ? xline(XC.white, 'thick') : undefined, right: c === c2 ? xline(XC.white, 'thick') : undefined };
        ws.getCell(6, c).border = { left: c === c1 ? xline(XC.white, 'thick') : undefined, right: c === c2 ? xline(XC.white, 'thick') : undefined };
      }
      const l = ws.getCell(5, c1);
      l.value = label;
      l.font = { name: FONT, size: 9, bold: true, color: { argb: XC.mid } };
      l.alignment = { horizontal: 'center', vertical: 'bottom' };
      const v = ws.getCell(6, c1);
      v.value = val;
      v.font = { name: FONT, size: 18, bold: true, color: { argb: XC.main } };
      v.alignment = { horizontal: 'center', vertical: 'middle' };
    });
    ws.getRow(7).height = 10;

    const HR = 8;
    xHeader(ws, HR, heads);
    let r0 = HR + 1;
    rows.forEach(({ a, r }, i) => {
      const row = ws.getRow(r0 + i);
      row.height = 21;
      const vals = [i + 1, a.nama, a.nis || '', a.kelas || '', a.jk || '', r.H, r.I, r.S, r.A, r.persen ?? '-', r.keaktifan ?? '-', r.keterampilan ?? '-', r.sikap ?? '-', r.akhir ?? '-', r.predikat === '-' ? '-' : r.predikat, S.keterangan(r)];
      vals.forEach((v, ci) => {
        const c = row.getCell(ci + 1);
        c.value = v;
        c.font = { name: FONT, size: 10.5, color: { argb: XC.text } };
        c.alignment = { vertical: 'middle', horizontal: ci === 1 || ci === 15 ? 'left' : 'center', indent: ci === 1 || ci === 15 ? 1 : 0, wrapText: ci === 15 };
        c.border = { bottom: xline(XC.line), left: xline(XC.line), right: xline(XC.line) };
        if (i % 2 === 1) c.fill = xfill(XC.zebra);
        if (v === '-') c.font = { name: FONT, size: 10.5, color: { argb: 'FF94A3B8' } };
      });
      // warna kehadiran per status
      [[6, 'H', r.H], [7, 'I', r.I], [8, 'S', r.S], [9, 'A', r.A]].forEach(([col, k, n]) => {
        const c = row.getCell(col);
        c.font = n ? { name: FONT, size: 10.5, bold: true, color: { argb: XSTAT[k][1] } } : { name: FONT, size: 10.5, color: { argb: 'FFCBD5E1' } };
      });
      const pc = row.getCell(10);
      if (r.persen !== null) {
        pc.numFmt = '0.0"%"';
        pc.font = { name: FONT, size: 10.5, bold: true, color: { argb: r.persen >= 90 ? XC.mid : r.persen < 70 ? 'FFB91C1C' : XC.text } };
      }
      row.getCell(14).numFmt = '0.0';
      if (r.predikat !== '-') {
        const [bg, fg] = XPRED[r.predikat];
        [14, 15].forEach((col) => {
          const c = row.getCell(col);
          c.fill = xfill(bg);
          c.font = { name: FONT, size: 11, bold: true, color: { argb: fg } };
        });
      }
      row.getCell(16).font = { name: FONT, size: 9.5, color: { argb: XC.mute } };
    });

    let last = r0 + rows.length - 1;
    if (rows.length) {
      // baris jumlah / rata-rata (formula hidup)
      const fr = last + 1;
      const f = ws.getRow(fr);
      f.height = 24;
      for (let c = 1; c <= LC; c++) {
        const cell = f.getCell(c);
        cell.fill = xfill('FFDCFCE7');
        cell.font = { name: FONT, size: 10.5, bold: true, color: { argb: XC.main } };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.border = { top: xline(XC.main, 'medium'), bottom: xline(XC.main, 'medium') };
      }
      f.getCell(2).value = 'JUMLAH / RATA-RATA';
      f.getCell(2).alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
      const rng = (c) => `${colL(c)}${r0}:${colL(c)}${last}`;
      [[6, 'H'], [7, 'I'], [8, 'S'], [9, 'A']].forEach(([c, k]) => {
        f.getCell(c).value = { formula: `SUM(${rng(c)})`, result: rows.reduce((t, x) => t + x.r[k], 0) };
      });
      const mk = (c, arr, fmt) => {
        const a = avg(arr);
        f.getCell(c).value = a === null ? '-' : { formula: `IFERROR(AVERAGE(${rng(c)}),"-")`, result: a };
        if (fmt) f.getCell(c).numFmt = fmt;
      };
      mk(10, rows.map((x) => x.r.persen), '0.0"%"');
      mk(11, rows.map((x) => x.r.keaktifan), '0.0');
      mk(12, rows.map((x) => x.r.keterampilan), '0.0');
      mk(13, rows.map((x) => x.r.sikap), '0.0');
      mk(14, rows.map((x) => x.r.akhir), '0.0');
      last = fr;
    }
    xSheetSetup(ws, HR, last, LC, 2);

    // catatan & tanda tangan
    let nr = last + 2;
    const note = (text) => {
      const c = ws.getCell(nr++, 2);
      c.value = text;
      c.font = { name: FONT, size: 9.5, italic: true, color: { argb: XC.mute } };
    };
    note(`Bobot nilai: Kehadiran ${b.kehadiran}%  ·  Keaktifan ${b.keaktifan}%  ·  Keterampilan ${b.keterampilan}%  ·  Sikap ${b.sikap}%`);
    note(`Predikat: A (Sangat Baik) ≥ ${bt.A}  ·  B (Baik) ≥ ${bt.B}  ·  C (Cukup) ≥ ${bt.C}  ·  D (Perlu Bimbingan) < ${bt.C}`);
    xSignature(ws, nr + 1, [2, 3], [13, 16], s, e.pembina);

    // ================= SHEET 2: ABSENSI =================
    const wa = wb.addWorksheet(sheetName(multi ? 'Absensi ' + e.nama : 'Absensi'));
    const n = ps.length;
    const A_HEAD = ['No', 'Nama Santri', 'NIS', 'Kelas'];
    const tailStart = 4 + n + 1;
    const ALC = 4 + n + 5;
    [5, 30, 12, 8].forEach((w, i) => (wa.getColumn(i + 1).width = w));
    for (let i = 0; i < n; i++) wa.getColumn(5 + i).width = 8.5;
    [6, 6, 6, 6, 13].forEach((w, i) => (wa.getColumn(tailStart + i).width = w));
    xBanner(wa, wb, logoId, ALC, 'REKAP ABSENSI EKSTRAKURIKULER', e.nama.toUpperCase(), info);
    wa.getRow(5).height = 17;
    wa.getRow(6).height = 8;
    const dateLabel = (iso) => {
      const d = new Date(iso + 'T00:00:00');
      return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }) + '\n' + d.getFullYear();
    };
    const AH = 7;
    xHeader(wa, AH, [...A_HEAD, ...ps.map((p) => dateLabel(p.tanggal)), 'H', 'I', 'S', 'A', 'Kehadiran (%)'], 36);
    // baris materi
    const MR = AH + 1;
    wa.getRow(MR).height = Math.max(30, ps.some((p) => (p.materi || '').length > 14) ? 58 : 30);
    for (let c = 1; c <= ALC; c++) {
      const cell = wa.getCell(MR, c);
      cell.fill = xfill(XC.soft);
      cell.border = xbox(XC.line);
      cell.font = { name: FONT, size: 8.5, italic: true, color: { argb: XC.mute } };
      cell.alignment = { vertical: 'top', horizontal: 'center', wrapText: true };
    }
    wa.getCell(MR, 2).value = 'Materi / kegiatan';
    wa.getCell(MR, 2).alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    ps.forEach((p, i) => (wa.getCell(MR, 5 + i).value = p.materi || ''));

    const D0 = MR + 1;
    rows.forEach(({ a, r }, i) => {
      const row = wa.getRow(D0 + i);
      row.height = 21;
      const base = (c, ci) => {
        c.font = { name: FONT, size: 10.5, color: { argb: XC.text } };
        c.border = { bottom: xline(XC.line), left: xline(XC.line), right: xline(XC.line) };
        if (i % 2 === 1) c.fill = xfill(XC.zebra);
        c.alignment = { vertical: 'middle', horizontal: ci === 2 ? 'left' : 'center', indent: ci === 2 ? 1 : 0 };
      };
      [i + 1, a.nama, a.nis || '', a.kelas || ''].forEach((v, ci) => {
        const c = row.getCell(ci + 1);
        c.value = v;
        base(c, ci + 1);
      });
      ps.forEach((p, pi) => {
        const c = row.getCell(5 + pi);
        const st = p.absen[a.id];
        base(c, 0);
        if (st && XSTAT[st]) {
          c.value = st;
          c.fill = xfill(XSTAT[st][0]);
          c.font = { name: FONT, size: 10.5, bold: true, color: { argb: XSTAT[st][1] } };
        }
      });
      [r.H, r.I, r.S, r.A].forEach((v, k) => {
        const c = row.getCell(tailStart + k);
        c.value = v;
        base(c, 0);
        const key = 'HISA'[k];
        c.font = v ? { name: FONT, size: 10.5, bold: true, color: { argb: XSTAT[key][1] } } : { name: FONT, size: 10.5, color: { argb: 'FFCBD5E1' } };
      });
      const pc = row.getCell(tailStart + 4);
      pc.value = r.persen ?? '-';
      base(pc, 0);
      if (r.persen !== null) {
        pc.numFmt = '0.0"%"';
        pc.font = { name: FONT, size: 10.5, bold: true, color: { argb: r.persen >= 90 ? XC.mid : r.persen < 70 ? 'FFB91C1C' : XC.text } };
      }
    });
    let aLast = D0 + rows.length - 1;
    if (rows.length) {
      const fr = aLast + 1;
      const f = wa.getRow(fr);
      f.height = 24;
      for (let c = 1; c <= ALC; c++) {
        const cell = f.getCell(c);
        cell.fill = xfill('FFDCFCE7');
        cell.font = { name: FONT, size: 10.5, bold: true, color: { argb: XC.main } };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.border = { top: xline(XC.main, 'medium'), bottom: xline(XC.main, 'medium') };
      }
      f.getCell(2).value = 'HADIR PER PERTEMUAN';
      f.getCell(2).alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
      ps.forEach((p, pi) => {
        const L = colL(5 + pi);
        f.getCell(5 + pi).value = { formula: `COUNTIF(${L}${D0}:${L}${aLast},"H")`, result: rows.filter((x) => p.absen[x.a.id] === 'H').length };
      });
      ['H', 'I', 'S', 'A'].forEach((k, ki) => {
        const L = colL(tailStart + ki);
        f.getCell(tailStart + ki).value = { formula: `SUM(${L}${D0}:${L}${aLast})`, result: rows.reduce((t, x) => t + x.r[k], 0) };
      });
      const pa = avg(rows.map((x) => x.r.persen));
      const pcell = f.getCell(tailStart + 4);
      pcell.value = pa === null ? '-' : { formula: `IFERROR(AVERAGE(${colL(tailStart + 4)}${D0}:${colL(tailStart + 4)}${aLast}),"-")`, result: pa };
      pcell.numFmt = '0.0"%"';
      aLast = fr;
    }
    xSheetSetup(wa, MR, aLast, ALC, 2);
    wa.autoFilter = { from: { row: AH, column: 1 }, to: { row: Math.max(aLast, AH), column: ALC } };
    wa.pageSetup.printTitlesRow = `${AH}:${MR}`;
    const lg = wa.getCell(aLast + 2, 2);
    lg.value = 'Keterangan:  H = Hadir   ·   I = Izin   ·   S = Sakit   ·   A = Alpa';
    lg.font = { name: FONT, size: 9.5, italic: true, color: { argb: XC.mute } };
  });

  const s1 = list.length === 1 ? `Rekap Eskul ${list[0].nama} ${taFile(s)}` : `Rekap Eskul Semua ${taFile(s)} ${s.semester}`;
  const buf = await wb.xlsx.writeBuffer();
  download(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), safeFile(s1) + '.xlsx');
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
