// Semua halaman + aksi (event delegation: data-act / data-in / data-ch / data-submit).
import * as S from './store.js';
import { esc, icon, toast, modal, confirmBox, field, selectField, refresh, fmtTgl, today, download, canInstall, pwa, paginate, pager, pages, setPageSize } from './ui.js';
import * as X from './export.js';

export const views = {};
export const actions = {};
export const inputs = {};
export const changes = {};
export const submits = {};

const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const ST_ON = { H: 'bg-emerald-600 text-white', I: 'bg-sky-600 text-white', S: 'bg-amber-500 text-white', A: 'bg-rose-600 text-white' };
const BADGE = { A: 'bg-emerald-100 text-emerald-700', B: 'bg-sky-100 text-sky-700', C: 'bg-amber-100 text-amber-700', D: 'bg-rose-100 text-rose-700', '-': 'bg-slate-100 text-slate-500' };
const predBadge = (p) => `<span class="inline-flex min-w-7 justify-center rounded-lg px-2 py-0.5 text-xs font-bold ${BADGE[p] || BADGE['-']}">${p}</span>`;

const currentEskul = () => S.get().eskul[0];

const empty = (ic, title, text, btns = '') => `
  <div class="card flex flex-col items-center px-6 py-12 text-center">
    <div class="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">${icon(ic, 'w-7 h-7')}</div>
    <h3 class="font-semibold">${esc(title)}</h3>
    <p class="mt-1 max-w-sm text-sm text-slate-500">${esc(text)}</p>
    <div class="mt-5 flex flex-wrap justify-center gap-2">${btns}</div>
  </div>`;

const installCard = () =>
  canInstall()
    ? `<div class="card mb-4 flex items-center gap-4 border-brand-200 bg-brand-50 p-4">
        <div class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-600 text-white">${icon('download')}</div>
        <div class="min-w-0 flex-1"><p class="font-semibold">Pasang di layar utama</p><p class="text-xs text-slate-600">Buka seperti aplikasi biasa, bisa dipakai offline.</p></div>
        <button type="button" class="btn-primary shrink-0" data-act="install">Pasang</button>
      </div>`
    : '';

const filterSiswa = ({ kelas = '', q = '', eskul = '' }) =>
  S.get()
    .siswa.filter((s) => (!kelas || s.kelas === kelas) && (!eskul || (s.eskulIds || []).includes(eskul)) && (!q || (s.nama + ' ' + (s.nis || '')).toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => a.nama.localeCompare(b.nama, 'id'));

const kelasList = () => [...new Set(S.get().siswa.map((s) => s.kelas).filter(Boolean))].sort();
const initials = (n) => n.split(/\s+/).slice(0, 2).map((x) => x[0]).join('').toUpperCase();

// ---------- pagination (aksi umum)
actions.page = (el) => {
  const k = el.dataset.k;
  pages[k] = Number(el.dataset.p);
  refresh();
  document.getElementById('top-' + k)?.scrollIntoView({ block: 'start' });
};
changes.pageSize = (el) => {
  setPageSize(Number(el.value));
  refresh();
};
const anchor = (k) => `<span id="top-${k}" class="block scroll-mt-20"></span>`;

// ====================================================== BERANDA
views.beranda = () => {
  const st = S.get(), s = st.settings, e = currentEskul();
  const g = S.statGlobal();
  const x = S.statEskul(e.id);
  const menu = [
    { to: '/siswa', ic: 'users', t: 'Data Siswa', d: `${g.siswa} anggota`, c: 'bg-sky-100 text-sky-600' },
    { to: '/absensi', ic: 'clip', t: 'Absensi', d: `${g.pertemuan} pertemuan`, c: 'bg-emerald-100 text-emerald-600' },
    { to: '/nilai', ic: 'star', t: 'Penilaian', d: `${x.lengkap}/${x.anggota} sudah dinilai`, c: 'bg-amber-100 text-amber-600' },
    { to: '/raport', ic: 'file', t: 'Raport PDF', d: 'Unduh per siswa / kelas', c: 'bg-rose-100 text-rose-600' },
    { to: '/rekap', ic: 'sheet', t: 'Rekap Excel', d: 'Absensi & nilai (.xlsx)', c: 'bg-lime-100 text-lime-700' },
    { to: '/pengaturan', ic: 'settings', t: 'Pengaturan', d: 'Sekolah, bobot, backup', c: 'bg-violet-100 text-violet-600' },
  ];
  const jadwal = [e.hari, e.jam].filter(Boolean).join(' · ');
  const recent = st.pertemuan.slice().sort((a, b) => b.tanggal.localeCompare(a.tanggal)).slice(0, 5);
  return `
    <div class="mb-5 rounded-3xl bg-gradient-to-br from-brand-600 to-brand-800 p-5 text-center text-white shadow-sm">
      <img src="/icons/logo.png" alt="Logo Pagar Nusa" class="mx-auto mb-3 h-24 w-24 rounded-2xl bg-white object-contain p-2 shadow-md">
      <p class="text-xs font-medium text-brand-100">${esc(s.sekolah)} · TA ${esc(s.tahunAjaran)} ${esc(s.semester)}</p>
      <h2 class="mt-1 text-2xl font-bold">${esc(e.nama)}</h2>
      <p class="mt-1 text-sm text-brand-100">${e.pembina ? 'Pembina: ' + esc(e.pembina) : 'Absensi, penilaian, dan raport'}${jadwal ? ' · ' + esc(jadwal) : ''}</p>
    </div>
    ${installCard()}
    <div class="mx-auto grid max-w-3xl grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
      ${menu.map((m) => `<a href="#${m.to}" class="card flex flex-col items-center gap-3 px-3 py-6 text-center transition hover:shadow-md active:scale-[.97]">
        <div class="grid h-16 w-16 place-items-center rounded-2xl ${m.c}">${icon(m.ic, 'w-8 h-8')}</div>
        <div><p class="font-bold">${m.t}</p><p class="mt-0.5 text-xs text-slate-500">${m.d}</p></div></a>`).join('')}
    </div>
    ${!g.siswa ? `<div class="mx-auto mt-4 max-w-3xl rounded-2xl border border-dashed border-brand-300 bg-brand-50 p-4 text-center text-sm text-brand-800">Mulai dengan menambah <a class="font-semibold underline" href="#/siswa">Data Siswa</a>, atau <button type="button" class="font-semibold underline" data-act="demo">isi data contoh</button> untuk mencoba.</div>` : ''}
    <div class="mx-auto mt-5 grid max-w-3xl grid-cols-3 gap-3">
      <div class="card p-3 text-center"><p class="text-xl font-bold">${g.siswa}</p><p class="text-xs text-slate-500">Anggota</p></div>
      <div class="card p-3 text-center"><p class="text-xl font-bold">${g.pertemuan}</p><p class="text-xs text-slate-500">Pertemuan</p></div>
      <div class="card p-3 text-center"><p class="text-xl font-bold">${g.persen === null ? '-' : g.persen + '%'}</p><p class="text-xs text-slate-500">Rata-rata hadir</p></div>
    </div>
    ${recent.length ? `<div class="mx-auto mt-6 max-w-3xl"><h3 class="mb-2 text-sm font-bold text-slate-700">Pertemuan terbaru</h3>
      <div class="card divide-y divide-slate-100">${recent.map((p) => `<a href="#/absensi/${p.id}" class="flex items-center gap-3 p-4 hover:bg-slate-50"><div class="grid h-10 w-10 place-items-center rounded-xl bg-emerald-100 text-emerald-600">${icon('clip')}</div><div class="min-w-0 flex-1"><p class="truncate font-semibold">${fmtTgl(p.tanggal, true)}</p><p class="truncate text-xs text-slate-500">${esc(p.materi || 'Tanpa keterangan materi')}</p></div></a>`).join('')}</div></div>` : ''}`;
};

// ====================================================== SISWA
const sw = { q: '', kelas: '' };

function siswaList() {
  const all = filterSiswa(sw);
  if (!all.length) return `<p class="card p-6 text-center text-sm text-slate-500">Tidak ada siswa${S.get().siswa.length ? ' yang cocok' : '. Tambahkan manual atau impor dari Excel'}.</p>`;
  const pg = paginate('siswa', all);
  return `${anchor('siswa')}<p class="mb-2 text-xs text-slate-500">${all.length} siswa</p><div class="card divide-y divide-slate-100">${pg.items.map((s) => `
    <div class="flex items-center gap-3 p-3">
      <div class="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-50 text-sm font-bold text-brand-700">${esc(initials(s.nama))}</div>
      <div class="min-w-0 flex-1">
        <p class="truncate font-semibold">${esc(s.nama)}</p>
        <p class="truncate text-xs text-slate-500">${esc(s.kelas || '-')} · NIS ${esc(s.nis || '-')}${s.jk ? ' · ' + s.jk : ''}</p>
      </div>
      <button type="button" class="btn-icon" data-act="editSiswa" data-id="${s.id}" aria-label="Ubah">${icon('edit', 'w-4 h-4')}</button>
      <button type="button" class="btn-icon hover:!text-rose-600" data-act="delSiswa" data-id="${s.id}" aria-label="Hapus">${icon('trash', 'w-4 h-4')}</button>
    </div>`).join('')}</div>${pager(pg)}`;
}

views.siswa = () => `
  <div class="mb-3 flex flex-wrap gap-2">
    <button type="button" class="btn-primary" data-act="addSiswa">${icon('plus', 'w-4 h-4')} Tambah</button>
    <button type="button" class="btn-ghost" data-act="imporSiswa">${icon('upload', 'w-4 h-4')} Impor Excel</button>
    <button type="button" class="btn-ghost" data-act="templateSiswa">${icon('download', 'w-4 h-4')} Template</button>
    <input type="file" id="imp-file" class="hidden" accept=".xlsx,.xls,.csv" data-ch="impFile">
  </div>
  <div class="mb-4 grid grid-cols-3 gap-2">
    <div class="relative col-span-2"><span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">${icon('search', 'w-4 h-4')}</span><input class="input pl-9" placeholder="Cari nama / NIS" value="${esc(sw.q)}" data-in="siswaQ"></div>
    <select class="input" data-ch="siswaKelas"><option value="">Semua kelas</option>${kelasList().map((k) => `<option ${k === sw.kelas ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select>
  </div>
  <div id="siswa-list">${siswaList()}</div>`;

inputs.siswaQ = (el) => {
  sw.q = el.value;
  pages.siswa = 1;
  document.getElementById('siswa-list').innerHTML = siswaList();
};
changes.siswaKelas = (el) => {
  sw.kelas = el.value;
  pages.siswa = 1;
  document.getElementById('siswa-list').innerHTML = siswaList();
};

function siswaForm(id) {
  const st = S.get();
  const s = id ? st.siswa.find((x) => x.id === id) : { eskulIds: [] };
  modal({
    title: id ? 'Ubah Siswa' : 'Tambah Siswa',
    body:
      field('Nama lengkap', 'nama', s.nama, { required: true }) +
      `<div class="grid grid-cols-3 gap-3">${field('NIS', 'nis', s.nis, { attrs: 'inputmode="numeric"' })}${field('Kelas', 'kelas', s.kelas, { placeholder: '7A' })}${selectField('JK', 'jk', [{ v: '', t: '-' }, { v: 'L', t: 'L' }, { v: 'P', t: 'P' }], s.jk || '')}</div>`,
    onSubmit: (fd) => {
      const nama = fd.get('nama').trim();
      if (!nama) return toast('Nama wajib diisi', 'err'), false;
      S.saveSiswa({ id, nama, nis: fd.get('nis').trim(), kelas: fd.get('kelas').trim(), jk: fd.get('jk') });
      toast('Siswa tersimpan');
      refresh();
    },
  });
}
actions.addSiswa = () => siswaForm();
actions.editSiswa = (el) => siswaForm(el.dataset.id);
actions.delSiswa = async (el) => {
  const s = S.get().siswa.find((x) => x.id === el.dataset.id);
  if (await confirmBox(`Hapus siswa "${s.nama}"? Absensi dan nilainya ikut terhapus.`)) {
    S.deleteSiswa(s.id);
    toast('Siswa dihapus');
    refresh();
  }
};
actions.imporSiswa = () => document.getElementById('imp-file').click();
actions.templateSiswa = () => X.templateSiswa().catch(() => toast('Gagal membuat template', 'err'));
changes.impFile = async (el) => {
  const f = el.files[0];
  if (!f) return;
  try {
    const XLSX = await X.lib('xlsx');
    const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' });
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
    const r = S.importSiswa(rows);
    toast(`Impor selesai: ${r.baru} baru, ${r.update} diperbarui`);
  } catch (e) {
    console.error(e);
    toast('Gagal membaca file Excel', 'err');
  }
  el.value = '';
  refresh();
};

// ====================================================== ABSENSI
function pertemuanForm(eskulId, id) {
  const p = id ? S.get().pertemuan.find((x) => x.id === id) : { tanggal: today(), materi: '' };
  modal({
    title: id ? 'Ubah Pertemuan' : 'Pertemuan Baru',
    body: field('Tanggal', 'tanggal', p.tanggal, { type: 'date', required: true }) + field('Materi / kegiatan', 'materi', p.materi, { placeholder: 'mis. Latihan baris-berbaris' }),
    submitText: id ? 'Simpan' : 'Buat & Isi Absen',
    onSubmit: (fd) => {
      const tanggal = fd.get('tanggal');
      if (!tanggal) return toast('Tanggal wajib diisi', 'err'), false;
      if (id) {
        S.updatePertemuan(id, { tanggal, materi: fd.get('materi').trim() });
        refresh();
      } else {
        const np = S.addPertemuan({ eskulId, tanggal, materi: fd.get('materi').trim() });
        location.hash = '#/absensi/' + np.id;
      }
    },
  });
}

const countAbsen = (p, ang) => {
  const c = { H: 0, I: 0, S: 0, A: 0, belum: 0 };
  ang.forEach((a) => (p.absen[a.id] ? c[p.absen[a.id]]++ : c.belum++));
  return c;
};

views.absensi = () => {
  const e = currentEskul();
  const ang = S.anggota(e.id);
  const ps = S.pertemuanOf(e.id).slice().reverse();
  const pg = paginate('absensi', ps);
  return `
    <button type="button" class="btn-primary mb-4 w-full" data-act="newPertemuan" data-id="${e.id}">${icon('plus', 'w-4 h-4')} Pertemuan Baru</button>
    ${!ang.length ? `<div class="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Eskul ini belum punya anggota. Daftarkan siswa lewat menu <a class="font-semibold underline" href="#/siswa">Siswa</a>.</div>` : ''}
    ${ps.length
      ? `${anchor('absensi')}<div class="space-y-3">${pg.items.map((p, i) => {
          const c = countAbsen(p, ang);
          return `<a href="#/absensi/${p.id}" class="card block p-4 hover:bg-slate-50">
            <div class="flex items-center justify-between gap-2"><div class="min-w-0"><p class="font-semibold">Pertemuan ${ps.length - (pg.from - 1) - i} · ${fmtTgl(p.tanggal)}</p><p class="truncate text-xs text-slate-500">${esc(p.materi || 'Tanpa keterangan materi')}</p></div><span class="text-slate-400">${icon('back', 'w-4 h-4 rotate-180')}</span></div>
            <div class="mt-3 flex flex-wrap gap-1.5 text-xs font-semibold"><span class="rounded-md bg-emerald-100 px-2 py-0.5 text-emerald-700">H ${c.H}</span><span class="rounded-md bg-sky-100 px-2 py-0.5 text-sky-700">I ${c.I}</span><span class="rounded-md bg-amber-100 px-2 py-0.5 text-amber-700">S ${c.S}</span><span class="rounded-md bg-rose-100 px-2 py-0.5 text-rose-700">A ${c.A}</span>${c.belum ? `<span class="rounded-md bg-slate-100 px-2 py-0.5 text-slate-500">Belum ${c.belum}</span>` : ''}</div>
          </a>`;
        }).join('')}</div>${pager(pg)}`
      : empty('calendar', 'Belum ada pertemuan', 'Buat pertemuan baru untuk mulai mencatat kehadiran anggota.', `<button type="button" class="btn-primary" data-act="newPertemuan" data-id="${e.id}">${icon('plus', 'w-4 h-4')} Pertemuan Baru</button>`)}`;
};
actions.newPertemuan = (el) => pertemuanForm(el.dataset.id);

let lastAbsenId = null;
views.absensiDetail = ({ id }) => {
  const p = S.get().pertemuan.find((x) => x.id === id);
  if (!p) return empty('calendar', 'Pertemuan tidak ditemukan', 'Mungkin sudah dihapus.', `<a class="btn-primary" href="#/absensi">Kembali</a>`);
  const e = S.get().eskul.find((x) => x.id === p.eskulId);
  const ang = S.anggota(e.id);
  const c = countAbsen(p, ang);
  const no = S.pertemuanOf(e.id).findIndex((x) => x.id === id) + 1;
  if (lastAbsenId !== id) {
    pages.absen = 1;
    lastAbsenId = id;
  }
  const pg = paginate('absen', ang);
  return `
    <div class="card mb-4 p-4">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0"><p class="text-xs font-semibold text-brand-700">${esc(e.nama)} · Pertemuan ${no}</p><p class="text-lg font-bold">${fmtTgl(p.tanggal, true)}</p><p class="text-sm text-slate-500">${esc(p.materi || 'Tanpa keterangan materi')}</p></div>
        <div class="flex shrink-0"><button type="button" class="btn-icon" data-act="editPertemuan" data-id="${p.id}" aria-label="Ubah">${icon('edit', 'w-4 h-4')}</button><button type="button" class="btn-icon hover:!text-rose-600" data-act="delPertemuan" data-id="${p.id}" aria-label="Hapus">${icon('trash', 'w-4 h-4')}</button></div>
      </div>
      <div class="mt-3 flex flex-wrap items-center gap-1.5 text-xs font-semibold"><span class="rounded-md bg-emerald-100 px-2 py-0.5 text-emerald-700">Hadir ${c.H}</span><span class="rounded-md bg-sky-100 px-2 py-0.5 text-sky-700">Izin ${c.I}</span><span class="rounded-md bg-amber-100 px-2 py-0.5 text-amber-700">Sakit ${c.S}</span><span class="rounded-md bg-rose-100 px-2 py-0.5 text-rose-700">Alpa ${c.A}</span>${c.belum ? `<span class="rounded-md bg-slate-100 px-2 py-0.5 text-slate-500">Belum ${c.belum}</span>` : ''}
        <button type="button" class="btn-soft ml-auto !px-3 !py-1.5 text-xs" data-act="semuaHadir" data-id="${p.id}">${icon('check', 'w-4 h-4')} Semua hadir</button></div>
    </div>
    ${ang.length ? `${anchor('absen')}<div class="card divide-y divide-slate-100">${pg.items.map((a) => {
      const cur = p.absen[a.id];
      return `<div class="p-3"><div class="mb-2 flex items-center justify-between gap-2"><p class="truncate font-semibold">${esc(a.nama)}</p><span class="shrink-0 text-xs text-slate-500">${esc(a.kelas || '')}</span></div>
        <div class="grid grid-cols-4 gap-2">${['H', 'I', 'S', 'A'].map((k) => `<button type="button" data-act="setAbsen" data-p="${p.id}" data-s="${a.id}" data-v="${k}" aria-pressed="${cur === k}" aria-label="${S.STATUS[k]}" class="h-11 rounded-xl text-sm font-bold transition active:scale-95 ${cur === k ? ST_ON[k] : 'bg-slate-100 text-slate-500'}">${k}</button>`).join('')}</div></div>`;
    }).join('')}</div>${pager(pg)}
    <p class="mt-3 text-center text-xs text-slate-400">H = Hadir · I = Izin · S = Sakit · A = Alpa. Tersimpan otomatis.</p>` : `<p class="card p-6 text-center text-sm text-slate-500">Belum ada anggota di eskul ini.</p>`}`;
};
actions.setAbsen = (el) => {
  S.setAbsen(el.dataset.p, el.dataset.s, el.dataset.v);
  refresh();
};
actions.semuaHadir = (el) => {
  S.setAbsenSemua(el.dataset.id, 'H');
  toast('Semua anggota ditandai hadir');
  refresh();
};
actions.editPertemuan = (el) => pertemuanForm(null, el.dataset.id);
actions.delPertemuan = async (el) => {
  if (await confirmBox('Hapus pertemuan ini beserta data absensinya?')) {
    S.deletePertemuan(el.dataset.id);
    toast('Pertemuan dihapus');
    location.hash = '#/absensi';
  }
};

// ====================================================== NILAI
const NILAI_LABEL = { keaktifan: 'Keaktifan', keterampilan: 'Keterampilan', sikap: 'Sikap' };
const resHtml = (r) => `<p class="text-2xl font-bold leading-none">${r.akhir ?? '-'}</p><div class="mt-1">${predBadge(r.predikat)}</div>`;
const hadirText = (r) => (r.total ? `Hadir ${r.H} dari ${r.total} pertemuan (${r.persen}%)` : 'Belum ada data absensi');

views.nilai = () => {
  const e = currentEskul();
  const ang = S.anggota(e.id);
  const b = S.get().settings.bobot;
  const pg = paginate('nilai', ang);
  return `
    
    <div class="mb-4 rounded-xl bg-brand-50 p-3 text-xs text-brand-800">Nilai akhir = Kehadiran ${b.kehadiran}% (otomatis dari absensi) + Keaktifan ${b.keaktifan}% + Keterampilan ${b.keterampilan}% + Sikap ${b.sikap}%. Isi nilai 0–100, tersimpan otomatis.</div>
    ${ang.length ? `${anchor('nilai')}<div class="grid gap-3 md:grid-cols-2">${pg.items.map((a) => {
      const r = S.hitung(e.id, a.id);
      return `<div class="card p-4">
        <div class="flex items-start justify-between gap-3"><div class="min-w-0"><p class="truncate font-semibold">${esc(a.nama)}</p><p class="text-xs text-slate-500">${esc(a.kelas || '-')} · NIS ${esc(a.nis || '-')}</p></div><div id="res-${a.id}" class="shrink-0 text-right">${resHtml(r)}</div></div>
        <p class="mt-2 text-xs text-slate-500" id="hadir-${a.id}">${hadirText(r)}</p>
        <div class="mt-3 grid grid-cols-3 gap-2">${Object.keys(NILAI_LABEL).map((f) => `<label class="block"><span class="label">${NILAI_LABEL[f]}</span><input type="number" inputmode="numeric" min="0" max="100" class="input text-center" data-in="nilai" data-e="${e.id}" data-s="${a.id}" data-f="${f}" value="${r[f] ?? ''}"></label>`).join('')}</div>
        <input class="input mt-2" placeholder="Catatan untuk raport (opsional)" data-in="catatan" data-e="${e.id}" data-s="${a.id}" value="${esc(r.catatan)}">
      </div>`;
    }).join('')}</div>${pager(pg)}` : `<p class="card p-6 text-center text-sm text-slate-500">Belum ada anggota. Daftarkan siswa lewat menu <a class="font-semibold text-brand-700 underline" href="#/siswa">Siswa</a>.</p>`}`;   refresh();
  }
};
actions.imporSiswa = () => document.getElementById('imp-file').click();
actions.templateSiswa = () => X.templateSiswa().catch(() => toast('Gagal membuat template', 'err'));
changes.impFile = async (el) => {
  const f = el.files[0];
  if (!f) return;
  try {
    const XLSX = await X.lib('xlsx');
    const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' });
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
    const r = S.importSiswa(rows);
    toast(`Impor selesai: ${r.baru} baru, ${r.update} diperbarui`);
  } catch (e) {
    console.error(e);
    toast('Gagal membaca file Excel', 'err');
  }
  el.value = '';
  refresh();
};

// ====================================================== ABSENSI
function pertemuanForm(eskulId, id) {
  const p = id ? S.get().pertemuan.find((x) => x.id === id) : { tanggal: today(), materi: '' };
  modal({
    title: id ? 'Ubah Pertemuan' : 'Pertemuan Baru',
    body: field('Tanggal', 'tanggal', p.tanggal, { type: 'date', required: true }) + field('Materi / kegiatan', 'materi', p.materi, { placeholder: 'mis. Latihan baris-berbaris' }),
    submitText: id ? 'Simpan' : 'Buat & Isi Absen',
    onSubmit: (fd) => {
      const tanggal = fd.get('tanggal');
      if (!tanggal) return toast('Tanggal wajib diisi', 'err'), false;
      if (id) {
        S.updatePertemuan(id, { tanggal, materi: fd.get('materi').trim() });
        refresh();
      } else {
        const np = S.addPertemuan({ eskulId, tanggal, materi: fd.get('materi').trim() });
        location.hash = '#/absensi/' + np.id;
      }
    },
  });
}

const countAbsen = (p, ang) => {
  const c = { H: 0, I: 0, S: 0, A: 0, belum: 0 };
  ang.forEach((a) => (p.absen[a.id] ? c[p.absen[a.id]]++ : c.belum++));
  return c;
};

views.absensi = () => {
  const e = currentEskul();
  const ang = S.anggota(e.id);
  const ps = S.pertemuanOf(e.id).slice().reverse();
  return `
    <button type="button" class="btn-primary mb-4 w-full" data-act="newPertemuan" data-id="${e.id}">${icon('plus', 'w-4 h-4')} Pertemuan Baru</button>
    ${!ang.length ? `<div class="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Eskul ini belum punya anggota. Daftarkan siswa lewat menu <a class="font-semibold underline" href="#/siswa">Siswa</a>.</div>` : ''}
    ${ps.length
      ? `<div class="space-y-3">${ps.map((p, i) => {
          const c = countAbsen(p, ang);
          return `<a href="#/absensi/${p.id}" class="card block p-4 hover:bg-slate-50">
            <div class="flex items-center justify-between gap-2"><div class="min-w-0"><p class="font-semibold">Pertemuan ${ps.length - i} · ${fmtTgl(p.tanggal)}</p><p class="truncate text-xs text-slate-500">${esc(p.materi || 'Tanpa keterangan materi')}</p></div><span class="text-slate-400">${icon('back', 'w-4 h-4 rotate-180')}</span></div>
            <div class="mt-3 flex flex-wrap gap-1.5 text-xs font-semibold"><span class="rounded-md bg-emerald-100 px-2 py-0.5 text-emerald-700">H ${c.H}</span><span class="rounded-md bg-sky-100 px-2 py-0.5 text-sky-700">I ${c.I}</span><span class="rounded-md bg-amber-100 px-2 py-0.5 text-amber-700">S ${c.S}</span><span class="rounded-md bg-rose-100 px-2 py-0.5 text-rose-700">A ${c.A}</span>${c.belum ? `<span class="rounded-md bg-slate-100 px-2 py-0.5 text-slate-500">Belum ${c.belum}</span>` : ''}</div>
          </a>`;
        }).join('')}</div>`
      : empty('calendar', 'Belum ada pertemuan', 'Buat pertemuan baru untuk mulai mencatat kehadiran anggota.', `<button type="button" class="btn-primary" data-act="newPertemuan" data-id="${e.id}">${icon('plus', 'w-4 h-4')} Pertemuan Baru</button>`)}`;
};
actions.newPertemuan = (el) => pertemuanForm(el.dataset.id);

views.absensiDetail = ({ id }) => {
  const p = S.get().pertemuan.find((x) => x.id === id);
  if (!p) return empty('calendar', 'Pertemuan tidak ditemukan', 'Mungkin sudah dihapus.', `<a class="btn-primary" href="#/absensi">Kembali</a>`);
  const e = S.get().eskul.find((x) => x.id === p.eskulId);
  const ang = S.anggota(e.id);
  const c = countAbsen(p, ang);
  const no = S.pertemuanOf(e.id).findIndex((x) => x.id === id) + 1;
  return `
    <div class="card mb-4 p-4">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0"><p class="text-xs font-semibold text-brand-700">${esc(e.nama)} · Pertemuan ${no}</p><p class="text-lg font-bold">${fmtTgl(p.tanggal, true)}</p><p class="text-sm text-slate-500">${esc(p.materi || 'Tanpa keterangan materi')}</p></div>
        <div class="flex shrink-0"><button type="button" class="btn-icon" data-act="editPertemuan" data-id="${p.id}" aria-label="Ubah">${icon('edit', 'w-4 h-4')}</button><button type="button" class="btn-icon hover:!text-rose-600" data-act="delPertemuan" data-id="${p.id}" aria-label="Hapus">${icon('trash', 'w-4 h-4')}</button></div>
      </div>
      <div class="mt-3 flex flex-wrap items-center gap-1.5 text-xs font-semibold"><span class="rounded-md bg-emerald-100 px-2 py-0.5 text-emerald-700">Hadir ${c.H}</span><span class="rounded-md bg-sky-100 px-2 py-0.5 text-sky-700">Izin ${c.I}</span><span class="rounded-md bg-amber-100 px-2 py-0.5 text-amber-700">Sakit ${c.S}</span><span class="rounded-md bg-rose-100 px-2 py-0.5 text-rose-700">Alpa ${c.A}</span>${c.belum ? `<span class="rounded-md bg-slate-100 px-2 py-0.5 text-slate-500">Belum ${c.belum}</span>` : ''}
        <button type="button" class="btn-soft ml-auto !px-3 !py-1.5 text-xs" data-act="semuaHadir" data-id="${p.id}">${icon('check', 'w-4 h-4')} Semua hadir</button></div>
    </div>
    ${ang.length ? `<div class="card divide-y divide-slate-100">${ang.map((a) => {
      const cur = p.absen[a.id];
      return `<div class="p-3"><div class="mb-2 flex items-center justify-between gap-2"><p class="truncate font-semibold">${esc(a.nama)}</p><span class="shrink-0 text-xs text-slate-500">${esc(a.kelas || '')}</span></div>
        <div class="grid grid-cols-4 gap-2">${['H', 'I', 'S', 'A'].map((k) => `<button type="button" data-act="setAbsen" data-p="${p.id}" data-s="${a.id}" data-v="${k}" aria-pressed="${cur === k}" aria-label="${S.STATUS[k]}" class="h-11 rounded-xl text-sm font-bold transition active:scale-95 ${cur === k ? ST_ON[k] : 'bg-slate-100 text-slate-500'}">${k}</button>`).join('')}</div></div>`;
    }).join('')}</div>
    <p class="mt-3 text-center text-xs text-slate-400">H = Hadir · I = Izin · S = Sakit · A = Alpa. Tersimpan otomatis.</p>` : `<p class="card p-6 text-center text-sm text-slate-500">Belum ada anggota di eskul ini.</p>`}`;
};
actions.setAbsen = (el) => {
  S.setAbsen(el.dataset.p, el.dataset.s, el.dataset.v);
  refresh();
};
actions.semuaHadir = (el) => {
  S.setAbsenSemua(el.dataset.id, 'H');
  toast('Semua anggota ditandai hadir');
  refresh();
};
actions.editPertemuan = (el) => pertemuanForm(null, el.dataset.id);
actions.delPertemuan = async (el) => {
  if (await confirmBox('Hapus pertemuan ini beserta data absensinya?')) {
    S.deletePertemuan(el.dataset.id);
    toast('Pertemuan dihapus');
    location.hash = '#/absensi';
  }
};

// ====================================================== NILAI
const NILAI_LABEL = { keaktifan: 'Keaktifan', keterampilan: 'Keterampilan', sikap: 'Sikap' };
const resHtml = (r) => `<p class="text-2xl font-bold leading-none">${r.akhir ?? '-'}</p><div class="mt-1">${predBadge(r.predikat)}</div>`;
const hadirText = (r) => (r.total ? `Hadir ${r.H} dari ${r.total} pertemuan (${r.persen}%)` : 'Belum ada data absensi');

views.nilai = () => {
  const e = currentEskul();
  const ang = S.anggota(e.id);
  const b = S.get().settings.bobot;
  return `
    
    <div class="mb-4 rounded-xl bg-brand-50 p-3 text-xs text-brand-800">Nilai akhir = Kehadiran ${b.kehadiran}% (otomatis dari absensi) + Keaktifan ${b.keaktifan}% + Keterampilan ${b.keterampilan}% + Sikap ${b.sikap}%. Isi nilai 0–100, tersimpan otomatis.</div>
    ${ang.length ? `<div class="grid gap-3 md:grid-cols-2">${ang.map((a) => {
      const r = S.hitung(e.id, a.id);
      return `<div class="card p-4">
        <div class="flex items-start justify-between gap-3"><div class="min-w-0"><p class="truncate font-semibold">${esc(a.nama)}</p><p class="text-xs text-slate-500">${esc(a.kelas || '-')} · NIS ${esc(a.nis || '-')}</p></div><div id="res-${a.id}" class="shrink-0 text-right">${resHtml(r)}</div></div>
        <p class="mt-2 text-xs text-slate-500" id="hadir-${a.id}">${hadirText(r)}</p>
        <div class="mt-3 grid grid-cols-3 gap-2">${Object.keys(NILAI_LABEL).map((f) => `<label class="block"><span class="label">${NILAI_LABEL[f]}</span><input type="number" inputmode="numeric" min="0" max="100" class="input text-center" data-in="nilai" data-e="${e.id}" data-s="${a.id}" data-f="${f}" value="${r[f] ?? ''}"></label>`).join('')}</div>
        <input class="input mt-2" placeholder="Catatan untuk raport (opsional)" data-in="catatan" data-e="${e.id}" data-s="${a.id}" value="${esc(r.catatan)}">
      </div>`;
    }).join('')}</div>` : `<p class="card p-6 text-center text-sm text-slate-500">Belum ada anggota. Daftarkan siswa lewat menu <a class="font-semibold text-brand-700 underline" href="#/siswa">Siswa</a>.</p>`}`;
};
const updateRow = (e, s) => {
  const r = S.hitung(e, s);
  document.getElementById('res-' + s).innerHTML = resHtml(r);
  document.getElementById('hadir-' + s).textContent = hadirText(r);
};
inputs.nilai = (el) => {
  const { e, s, f } = el.dataset;
  let v = null;
  if (el.value !== '') {
    v = Math.max(0, Math.min(100, Number(el.value)));
    if (String(v) !== el.value && Number(el.value) !== v) el.value = v;
  }
  S.setNilai(e, s, f, v);
  updateRow(e, s);
};
inputs.catatan = (el) => {
  S.setNilai(el.dataset.e, el.dataset.s, 'catatan', el.value.trim() || null);
};

// ====================================================== RAPORT
const rap = { q: '', kelas: '' };

function raportList() {
  const list = filterSiswa(rap).filter((s) => (s.eskulIds || []).length);
  if (!list.length) return `<p class="card p-6 text-center text-sm text-slate-500">Tidak ada siswa yang mengikuti eskul${S.get().siswa.length ? ' pada filter ini' : ''}.</p>`;
  return `<p class="mb-2 text-xs text-slate-500">${list.length} siswa</p><div class="card divide-y divide-slate-100">${list.map((s) => {
    const rs = S.raportSiswa(s.id);
    const lengkap = rs.filter((r) => r.akhir !== null).length;
    return `<div class="flex items-center gap-3 p-3">
      <div class="min-w-0 flex-1"><p class="truncate font-semibold">${esc(s.nama)}</p><p class="truncate text-xs text-slate-500">${esc(s.kelas || '-')} · ${rs.map((r) => esc(r.eskul.nama)).join(', ')}</p>
      <span class="mt-1 inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ${lengkap === rs.length ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}">Nilai ${lengkap}/${rs.length} lengkap</span></div>
      <button type="button" class="btn-icon" data-act="raportView" data-s="${s.id}" aria-label="Pratinjau">${icon('eye', 'w-4 h-4')}</button>
      <button type="button" class="btn-soft !px-3" data-act="raportPdf" data-s="${s.id}">${icon('download', 'w-4 h-4')} PDF</button>
    </div>`;
  }).join('')}</div>`;
}

views.raport = () => {
  if (!S.get().siswa.length) return empty('file', 'Belum ada data siswa', 'Tambahkan siswa dan nilai eskul untuk membuat raport.', `<a class="btn-primary" href="#/siswa">Data Siswa</a>`);
  return `
    <div class="mb-4 grid grid-cols-3 gap-2">
      <div class="relative col-span-2"><span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">${icon('search', 'w-4 h-4')}</span><input class="input pl-9" placeholder="Cari nama / NIS" value="${esc(rap.q)}" data-in="raportQ"></div>
      <select class="input" data-ch="raportKelas"><option value="">Semua kelas</option>${kelasList().map((k) => `<option ${k === rap.kelas ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select>
    </div>
    <button type="button" class="btn-primary mb-4 w-full" data-act="raportAll">${icon('download', 'w-4 h-4')} Unduh semua raport (satu PDF)</button>
    <div id="raport-list">${raportList()}</div>`;
};
inputs.raportQ = (el) => {
  rap.q = el.value;
  document.getElementById('raport-list').innerHTML = raportList();
};
changes.raportKelas = (el) => {
  rap.kelas = el.value;
  document.getElementById('raport-list').innerHTML = raportList();
};

function raportHtml(siswa) {
  const s = S.get().settings;
  const rows = S.raportSiswa(siswa.id);
  return `<div class="grid grid-cols-2 gap-x-4 gap-y-1 text-sm"><p><span class="text-slate-500">Nama:</span> <b>${esc(siswa.nama)}</b></p><p><span class="text-slate-500">TA:</span> <b>${esc(s.tahunAjaran)}</b></p><p><span class="text-slate-500">NIS:</span> <b>${esc(siswa.nis || '-')}</b></p><p><span class="text-slate-500">Semester:</span> <b>${esc(s.semester)}</b></p><p><span class="text-slate-500">Kelas:</span> <b>${esc(siswa.kelas || '-')}</b></p></div>
    <div class="overflow-x-auto"><table class="w-full min-w-[520px] text-left text-xs"><thead><tr class="border-b border-slate-200 text-slate-500"><th class="py-2 pr-2">Eskul</th><th class="px-2">Hadir</th><th class="px-2">Aktif</th><th class="px-2">Terampil</th><th class="px-2">Sikap</th><th class="px-2">Nilai</th><th class="px-2">Pred.</th></tr></thead><tbody>
    ${rows.map((r) => `<tr class="border-b border-slate-100 align-top"><td class="py-2 pr-2 font-semibold">${esc(r.eskul.nama)}<p class="font-normal text-slate-500">${esc(S.keterangan(r))}</p></td><td class="px-2 py-2">${r.persen ?? '-'}%<p class="text-slate-400">${r.H}/${r.I}/${r.S}/${r.A}</p></td><td class="px-2 py-2">${r.keaktifan ?? '-'}</td><td class="px-2 py-2">${r.keterampilan ?? '-'}</td><td class="px-2 py-2">${r.sikap ?? '-'}</td><td class="px-2 py-2 font-bold">${r.akhir ?? '-'}</td><td class="px-2 py-2">${predBadge(r.predikat)}</td></tr>`).join('')}
    </tbody></table></div>`;
}

async function buatPdf(list) {
  toast('Menyiapkan PDF…');
  try {
    await X.exportRaport(list);
  } catch (e) {
    console.error(e);
    toast('Gagal membuat PDF: ' + e.message, 'err');
  }
}
actions.raportView = (el) => {
  const s = S.get().siswa.find((x) => x.id === el.dataset.s);
  modal({ title: 'Raport ' + s.nama, body: raportHtml(s), submitText: 'Unduh PDF', cancelText: 'Tutup', wide: true, onSubmit: () => buatPdf([s]) });
};
actions.raportPdf = (el) => buatPdf([S.get().siswa.find((x) => x.id === el.dataset.s)]);
actions.raportAll = () => {
  const list = filterSiswa(rap).filter((s) => (s.eskulIds || []).length);
  if (!list.length) return toast('Tidak ada raport untuk diunduh', 'err');
  buatPdf(list);
};

// ====================================================== REKAP
views.rekap = () => {
  const e = currentEskul();
  const ang = S.anggota(e.id);
  return `<button type="button" class="btn-primary mb-4 w-full" data-act="xls">${icon('sheet', 'w-4 h-4')} Unduh Rekap Excel (.xlsx)</button>
    <p class="mb-3 text-xs text-slate-500">File Excel berisi sheet <b>Rekap Nilai</b> dan <b>Absensi</b> (matriks per tanggal pertemuan).</p>
    <div class="card overflow-x-auto"><table class="w-full min-w-[640px] text-left text-sm"><thead><tr class="border-b border-slate-200 text-xs text-slate-500"><th class="p-3">Nama</th><th class="p-2 text-center">H</th><th class="p-2 text-center">I</th><th class="p-2 text-center">S</th><th class="p-2 text-center">A</th><th class="p-2 text-center">Hadir%</th><th class="p-2 text-center">Aktif</th><th class="p-2 text-center">Terampil</th><th class="p-2 text-center">Sikap</th><th class="p-2 text-center">Akhir</th><th class="p-2 text-center">Pred</th></tr></thead><tbody>
    ${ang.length ? ang.map((a) => {
      const r = S.hitung(e.id, a.id);
      return `<tr class="border-b border-slate-100"><td class="p-3 font-medium">${esc(a.nama)}</td><td class="p-2 text-center">${r.H}</td><td class="p-2 text-center">${r.I}</td><td class="p-2 text-center">${r.S}</td><td class="p-2 text-center">${r.A}</td><td class="p-2 text-center">${r.persen ?? '-'}</td><td class="p-2 text-center">${r.keaktifan ?? '-'}</td><td class="p-2 text-center">${r.keterampilan ?? '-'}</td><td class="p-2 text-center">${r.sikap ?? '-'}</td><td class="p-2 text-center font-bold">${r.akhir ?? '-'}</td><td class="p-2 text-center">${predBadge(r.predikat)}</td></tr>`;
    }).join('') : `<tr><td colspan="11" class="p-6 text-center text-slate-500">Belum ada anggota.</td></tr>`}
    </tbody></table></div>`;
};
actions.xls = async () => {
  toast('Menyiapkan Excel…');
  try {
    await X.exportExcel([currentEskul().id]);
  } catch (e) {
    console.error(e);
    toast('Gagal membuat Excel: ' + e.message, 'err');
  }
};

// ====================================================== PENGATURAN
views.pengaturan = () => {
  const s = S.get().settings;
  const e = currentEskul();
  const num = (name, v, label) => `<label class="block"><span class="label">${label}</span><input class="input text-center" type="number" min="0" max="100" name="${name}" value="${v}" required></label>`;
  return `
    <form data-submit="settings" class="space-y-4">
      <div class="card space-y-3 p-4"><h3 class="font-bold">Identitas Sekolah</h3>
        ${field('Nama sekolah', 'sekolah', s.sekolah, { required: true })}
        ${field('Alamat', 'alamat', s.alamat)}
        <div class="grid grid-cols-2 gap-3">${field('Kota (untuk tanda tangan)', 'kota', s.kota)}${field('Tahun ajaran', 'tahunAjaran', s.tahunAjaran, { required: true })}</div>
        ${selectField('Semester', 'semester', ['Ganjil', 'Genap'], s.semester)}
        <div class="grid grid-cols-2 gap-3">${field('Kepala sekolah', 'kepsek', s.kepsek)}${field('NIP', 'nipKepsek', s.nipKepsek)}</div>
      </div>
      <div class="card space-y-3 p-4"><h3 class="font-bold">${esc(e.nama)}</h3>
        ${field('Pembina', 'pembina', e.pembina, { placeholder: 'Nama pembina' })}
        <div class="grid grid-cols-2 gap-3">${selectField('Hari latihan', 'hari', ['', ...HARI], e.hari || '')}${field('Jam', 'jam', e.jam, { placeholder: '15.30 - 17.30' })}</div>
      </div>
      <div class="card p-4"><h3 class="font-bold">Bobot Nilai Akhir (total 100)</h3>
        <div class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">${num('b_kehadiran', s.bobot.kehadiran, 'Kehadiran')}${num('b_keaktifan', s.bobot.keaktifan, 'Keaktifan')}${num('b_keterampilan', s.bobot.keterampilan, 'Keterampilan')}${num('b_sikap', s.bobot.sikap, 'Sikap')}</div>
        <h3 class="mt-5 font-bold">Batas Predikat (nilai minimum)</h3>
        <div class="mt-3 grid grid-cols-3 gap-3">${num('p_A', s.batas.A, 'A ≥')}${num('p_B', s.batas.B, 'B ≥')}${num('p_C', s.batas.C, 'C ≥')}</div>
        <p class="mt-2 text-xs text-slate-500">Di bawah batas C otomatis predikat D.</p>
      </div>
      <button class="btn-primary w-full" type="submit">${icon('check', 'w-4 h-4')} Simpan Pengaturan</button>
    </form>
    <div class="card mt-4 space-y-3 p-4"><h3 class="font-bold">Data & Cadangan</h3>
      <p class="text-xs text-slate-500">Data tersimpan di perangkat ini (offline). Unduh backup secara berkala atau sebelum ganti HP.</p>
      <div class="grid gap-2 sm:grid-cols-2">
        <button type="button" class="btn-ghost" data-act="backup">${icon('download', 'w-4 h-4')} Unduh backup (JSON)</button>
        <button type="button" class="btn-ghost" data-act="restorePick">${icon('upload', 'w-4 h-4')} Pulihkan dari backup</button>
        <button type="button" class="btn-ghost" data-act="demo">Isi data contoh</button>
        <button type="button" class="btn-ghost !text-rose-600" data-act="resetAll">${icon('trash', 'w-4 h-4')} Hapus semua data</button>
      </div>
      <input type="file" id="restore-file" class="hidden" accept=".json,application/json" data-ch="restore">
    </div>
    ${installCard() ? `<div class="mt-4">${installCard()}</div>` : ''}`;
};
submits.settings = (fd) => {
  const n = (k) => Number(fd.get(k));
  const bobot = { kehadiran: n('b_kehadiran'), keaktifan: n('b_keaktifan'), keterampilan: n('b_keterampilan'), sikap: n('b_sikap') };
  if (Object.values(bobot).some((v) => !(v >= 0)) || Object.values(bobot).reduce((a, b) => a + b, 0) !== 100) return toast('Total bobot harus tepat 100', 'err');
  const batas = { A: n('p_A'), B: n('p_B'), C: n('p_C') };
  if (!(batas.A > batas.B && batas.B > batas.C && batas.C > 0)) return toast('Batas predikat harus A > B > C', 'err');
  const t = (k) => fd.get(k).trim();
  S.saveSettings({ sekolah: t('sekolah'), alamat: t('alamat'), kota: t('kota'), tahunAjaran: t('tahunAjaran'), semester: fd.get('semester'), kepsek: t('kepsek'), nipKepsek: t('nipKepsek'), bobot, batas });
  S.saveEskul({ id: S.get().eskul[0].id, nama: S.ESKUL_NAMA, pembina: t('pembina'), hari: fd.get('hari'), jam: t('jam') });
  toast('Pengaturan disimpan');
  refresh();
};
actions.backup = () => {
  download(new Blob([JSON.stringify(S.get(), null, 2)], { type: 'application/json' }), `backup-absensi-eksul-${today()}.json`);
  toast('Backup diunduh');
};
actions.restorePick = () => document.getElementById('restore-file').click();
changes.restore = async (el) => {
  const f = el.files[0];
  if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (!Array.isArray(d.eskul) || !Array.isArray(d.siswa)) throw new Error('format');
    if (await confirmBox('Data saat ini akan diganti dengan isi backup. Lanjutkan?', { okText: 'Pulihkan', danger: false })) {
      S.replace(d);
      toast('Data berhasil dipulihkan');
      refresh();
    }
  } catch {
    toast('File backup tidak valid', 'err');
  }
  el.value = '';
};
actions.demo = async () => {
  const st = S.get();
  if ((st.siswa.length || st.pertemuan.length) && !(await confirmBox('Data saat ini akan diganti dengan data contoh. Lanjutkan?', { okText: 'Ganti', danger: false }))) return;
  S.loadDemo();
  toast('Data contoh dimuat');
  location.hash = '#/';
  refresh();
};
actions.resetAll = async () => {
  if (await confirmBox('Hapus SEMUA data (eskul, siswa, absensi, nilai)? Tidak bisa dibatalkan.', { okText: 'Hapus semua' })) {
    S.reset();
    toast('Semua data dihapus');
    refresh();
  }
};

// ====================================================== PASANG APLIKASI
actions.install = async () => {
  if (pwa.deferred) {
    pwa.deferred.prompt();
    await pwa.deferred.userChoice;
    pwa.deferred = null;
    refresh();
  } else if (pwa.ios) {
    modal({
      title: 'Pasang di iPhone / iPad',
      body: `<ol class="list-decimal space-y-2 pl-5 text-sm text-slate-600"><li>Buka halaman ini di <b>Safari</b>.</li><li>Ketuk tombol <b>Bagikan</b> (kotak dengan panah ke atas).</li><li>Pilih <b>Tambah ke Layar Utama</b>, lalu ketuk <b>Tambah</b>.</li></ol>`,
      hideSubmit: true,
      cancelText: 'Mengerti',
    });
  }
};
