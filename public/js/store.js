// Penyimpanan data (localStorage) + perhitungan kehadiran & nilai.

export const STATUS = { H: 'Hadir', I: 'Izin', S: 'Sakit', A: 'Alpa' };
export const PRED_TEXT = { A: 'Sangat Baik', B: 'Baik', C: 'Cukup', D: 'Perlu Bimbingan' };
const KET = {
  A: 'Sangat baik, aktif, terampil, dan disiplin mengikuti kegiatan.',
  B: 'Baik dan cukup aktif mengikuti kegiatan.',
  C: 'Cukup, perlu meningkatkan keaktifan dan kehadiran.',
  D: 'Perlu bimbingan dan motivasi dalam mengikuti kegiatan.',
  '-': 'Penilaian belum lengkap.',
};

export const ESKUL_NAMA = 'Pencak Silat Pagar Nusa';
const ESKUL_ID = 'pagar-nusa';

// Aplikasi ini hanya untuk satu eskul: pastikan selalu ada tepat satu eskul dan semua siswa menjadi anggotanya.
function normalize(d) {
  const old = d.eskul && d.eskul[0];
  const id = (old && old.id) || ESKUL_ID;
  d.eskul = [{ id, nama: ESKUL_NAMA, pembina: (old && old.pembina) || '', hari: (old && old.hari) || '', jam: (old && old.jam) || '' }];
  (d.siswa || []).forEach((x) => (x.eskulIds = [id]));
  (d.pertemuan || []).forEach((p) => (p.eskulId = id));
  Object.keys(d.nilai || {}).forEach((k) => !k.startsWith(id + ':') && delete d.nilai[k]);
  return d;
}

const KEY = 'absensi-eksul:v1';

const defaults = () => normalize({
  v: 1,
  settings: {
    sekolah: 'Madrasah Ibtidaiyah Zahratul Ummah',
    alamat: '',
    kota: '',
    tahunAjaran: `${new Date().getFullYear()}/${new Date().getFullYear() + 1}`,
    semester: 'Ganjil',
    kepsek: '',
    nipKepsek: '',
    bobot: { kehadiran: 40, keaktifan: 20, keterampilan: 25, sikap: 15 },
    batas: { A: 90, B: 80, C: 70 },
  },
  eskul: [],
  siswa: [],
  pertemuan: [],
  nilai: {},
});

const merge = (base, d = {}) => normalize({
  ...base,
  ...d,
  settings: {
    ...base.settings,
    ...(d.settings || {}),
    bobot: { ...base.settings.bobot, ...(d.settings?.bobot || {}) },
    batas: { ...base.settings.batas, ...(d.settings?.batas || {}) },
  },
  eskul: d.eskul || [],
  siswa: d.siswa || [],
  pertemuan: d.pertemuan || [],
  nilai: d.nilai || {},
});

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return merge(defaults(), JSON.parse(raw));
  } catch (e) {
    console.error('Gagal memuat data', e);
  }
  return defaults();
}

let state = load();

export const get = () => state;
export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Gagal menyimpan', e);
    alert('Penyimpanan penuh atau diblokir. Unduh backup lalu kosongkan data.');
  }
}
export function replace(d) {
  state = merge(defaults(), d);
  save();
}
export function reset() {
  state = defaults();
  save();
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const round1 = (n) => Math.round(n * 10) / 10;
export const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const byNama = (a, b) => a.nama.localeCompare(b.nama, 'id');

export function predikat(n) {
  const b = state.settings.batas;
  return n >= b.A ? 'A' : n >= b.B ? 'B' : n >= b.C ? 'C' : 'D';
}

// ---------- CRUD
export function saveSettings(s) {
  state.settings = { ...state.settings, ...s };
  save();
}

export function saveEskul(data) {
  const ex = data.id && state.eskul.find((e) => e.id === data.id);
  if (ex) Object.assign(ex, data);
  else state.eskul.push({ ...data, id: uid() });
  save();
}

export function deleteEskul(id) {
  state.eskul = state.eskul.filter((e) => e.id !== id);
  state.pertemuan = state.pertemuan.filter((p) => p.eskulId !== id);
  state.siswa.forEach((s) => (s.eskulIds = (s.eskulIds || []).filter((x) => x !== id)));
  Object.keys(state.nilai).forEach((k) => k.startsWith(id + ':') && delete state.nilai[k]);
  save();
}

export function saveSiswa(data) {
  const ex = data.id && state.siswa.find((s) => s.id === data.id);
  if (ex) Object.assign(ex, data);
  else state.siswa.push({ ...data, id: uid(), eskulIds: [state.eskul[0].id] });
  save();
}

export function deleteSiswa(id) {
  state.siswa = state.siswa.filter((s) => s.id !== id);
  state.pertemuan.forEach((p) => delete p.absen[id]);
  Object.keys(state.nilai).forEach((k) => k.endsWith(':' + id) && delete state.nilai[k]);
  save();
}

export function addPertemuan({ eskulId, tanggal, materi }) {
  const absen = {};
  anggota(eskulId).forEach((a) => (absen[a.id] = 'H'));
  const p = { id: uid(), eskulId, tanggal, materi: materi || '', absen };
  state.pertemuan.push(p);
  save();
  return p;
}
export function updatePertemuan(id, data) {
  Object.assign(state.pertemuan.find((p) => p.id === id), data);
  save();
}
export function deletePertemuan(id) {
  state.pertemuan = state.pertemuan.filter((p) => p.id !== id);
  save();
}
export function setAbsen(pid, sid, val) {
  state.pertemuan.find((p) => p.id === pid).absen[sid] = val;
  save();
}
export function setAbsenSemua(pid, val) {
  const p = state.pertemuan.find((x) => x.id === pid);
  anggota(p.eskulId).forEach((a) => (p.absen[a.id] = val));
  save();
}

export function setNilai(eid, sid, field, val) {
  const k = eid + ':' + sid;
  const n = state.nilai[k] || (state.nilai[k] = {});
  if (val === null || val === '') delete n[field];
  else n[field] = val;
  save();
}

// ---------- query
export const anggota = (eid) => state.siswa.filter((s) => (s.eskulIds || []).includes(eid)).sort(byNama);
export const pertemuanOf = (eid) =>
  state.pertemuan.filter((p) => p.eskulId === eid).sort((a, b) => a.tanggal.localeCompare(b.tanggal));

export function kehadiran(eid, sid) {
  const c = { H: 0, I: 0, S: 0, A: 0 };
  pertemuanOf(eid).forEach((p) => {
    const v = p.absen[sid];
    if (v && c[v] !== undefined) c[v]++;
  });
  const total = c.H + c.I + c.S + c.A;
  return { ...c, total, persen: total ? round1((c.H / total) * 100) : null };
}

export function hitung(eid, sid) {
  const k = kehadiran(eid, sid);
  const n = state.nilai[eid + ':' + sid] || {};
  const b = state.settings.bobot;
  const tot = b.kehadiran + b.keaktifan + b.keterampilan + b.sikap || 100;
  const lengkap = k.persen !== null && isNum(n.keaktifan) && isNum(n.keterampilan) && isNum(n.sikap);
  const akhir = lengkap
    ? round1((k.persen * b.kehadiran + n.keaktifan * b.keaktifan + n.keterampilan * b.keterampilan + n.sikap * b.sikap) / tot)
    : null;
  return {
    ...k,
    keaktifan: n.keaktifan,
    keterampilan: n.keterampilan,
    sikap: n.sikap,
    catatan: n.catatan || '',
    akhir,
    predikat: akhir === null ? '-' : predikat(akhir),
  };
}

export const keterangan = (r) => r.catatan || KET[r.predikat] || KET['-'];

export function raportSiswa(sid) {
  const s = state.siswa.find((x) => x.id === sid);
  return (s?.eskulIds || [])
    .map((id) => state.eskul.find((e) => e.id === id))
    .filter(Boolean)
    .map((eskul) => ({ eskul, ...hitung(eskul.id, sid) }));
}

export function statEskul(id) {
  const ang = anggota(id);
  const ps = pertemuanOf(id);
  let h = 0, t = 0;
  ps.forEach((p) =>
    ang.forEach((a) => {
      const v = p.absen[a.id];
      if (v) {
        t++;
        if (v === 'H') h++;
      }
    })
  );
  const lengkap = ang.filter((a) => hitung(id, a.id).akhir !== null).length;
  return { anggota: ang.length, pertemuan: ps.length, persen: t ? round1((h / t) * 100) : null, lengkap, h, t };
}

export function statGlobal() {
  let h = 0, t = 0;
  state.eskul.forEach((e) => {
    const x = statEskul(e.id);
    h += x.h;
    t += x.t;
  });
  return { eskul: state.eskul.length, siswa: state.siswa.length, pertemuan: state.pertemuan.length, persen: t ? round1((h / t) * 100) : null };
}

// ---------- impor siswa dari Excel (kolom: NIS, Nama, Kelas, JK, Eskul)
export function importSiswa(rows) {
  const norm = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [String(k).toLowerCase().replace(/[^a-z]/g, ''), v]));
  let baru = 0, update = 0;
  rows.map(norm).forEach((r) => {
    const nama = String(r.nama ?? '').trim();
    if (!nama) return;
    const nis = String(r.nis ?? '').trim();
    const kelas = String(r.kelas ?? '').trim();
    const jkRaw = String(r.jk ?? r.jeniskelamin ?? '').trim().toUpperCase();
    const jk = jkRaw.startsWith('P') ? 'P' : jkRaw.startsWith('L') ? 'L' : '';
    const eskulIds = [state.eskul[0].id];
    const ex = state.siswa.find((s) => (nis && s.nis === nis) || (!nis && s.nama.toLowerCase() === nama.toLowerCase() && s.kelas === kelas));
    if (ex) {
      Object.assign(ex, { nama, kelas, jk: jk || ex.jk });
      if (nis) ex.nis = nis;
      if (eskulIds.length) ex.eskulIds = [...new Set([...(ex.eskulIds || []), ...eskulIds])];
      update++;
    } else {
      state.siswa.push({ id: uid(), nis, nama, kelas, jk, eskulIds });
      baru++;
    }
  });
  save();
  return { baru, update };
}

// ---------- data contoh
export function loadDemo() {
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const d = defaults();
  Object.assign(d.settings, {
    sekolah: 'Madrasah Ibtidaiyah Zahratul Ummah',
    alamat: '',
    kota: '',
    tahunAjaran: '2026/2027',
    semester: 'Ganjil',
    kepsek: '',
    nipKepsek: '',
  });
  const id = d.eskul[0].id;
  Object.assign(d.eskul[0], { pembina: 'Ustadz Ahmad Fauzi, S.Pd.', hari: 'Jumat', jam: '15.30 - 17.30' });
  const lk = ['Ahmad', 'Muhammad', 'Abdullah', 'Ridwan', 'Fauzan', 'Hasan', 'Husein', 'Ilham', 'Khoirul', 'Lutfi', 'Naufal', 'Rafi', 'Salman', 'Taufik', 'Umar', 'Yusuf', 'Zaki', 'Alif', 'Bagas', 'Dimas', 'Fikri', 'Gilang', 'Haikal', 'Irfan', 'Jamal', 'Kamil', 'Luqman', 'Mahfud', 'Nizar', 'Rizal'];
  const pr = ['Aisyah', 'Fatimah', 'Khadijah', 'Zahra', 'Nabila', 'Salsabila', 'Aulia', 'Dewi', 'Hafidzah', 'Imroatus', 'Jazilah', 'Kamila', 'Laila', 'Maulida', 'Nadhifa', 'Putri', 'Qonita', 'Rahma', 'Syifa', 'Talita', 'Ulfa', 'Vina', 'Wardah', 'Yasmin', 'Zulfa', 'Alya', 'Bilqis', 'Camelia', 'Dina', 'Eva'];
  const sLk = ['Pratama', 'Hidayat', 'Ramadhan', 'Saputra', 'Wijaya', 'Nugroho', 'Firmansyah', 'Maulana', 'Setiawan', 'Kurniawan', 'Hakim', 'Rahman', 'Syahputra', 'Anwar', 'Fadillah', 'Santoso', 'Wibowo', 'Mubarok', 'Alfarizi', 'Prasetyo'];
  const sPr = ['Lestari', 'Rahmawati', 'Anggraini', 'Safitri', 'Nurhaliza', 'Azzahra', 'Permata', 'Kusuma', 'Utami', 'Handayani', 'Sari', 'Fitriani', 'Maharani', 'Zahrani', 'Zahrotul', 'Amalia', 'Ramadhani', 'Puspita', 'Rosyidah', 'Nuraini'];
  const nama = [];
  for (let i = 0; i < 30; i++) {
    nama.push(`${lk[i]} ${sLk[(i * 7 + 3) % 20]}`);
    nama.push(`${pr[i]} ${sPr[(i * 7 + 5) % 20]}`);
  }
  const kelas = ['3A', '3B', '4A', '4B', '5A', '5B', '6A', '6B'];
  d.siswa = nama.map((n, i) => ({ id: 's' + (i + 1), nis: String(2026001 + i), nama: n, kelas: kelas[Math.floor(i / 2) % 8], jk: i % 2 ? 'P' : 'L', eskulIds: [id] }));
  const materi = ['Pengenalan & etika Pagar Nusa', 'Kuda-kuda & sikap pasang', 'Pukulan & tangkisan', 'Tendangan dasar', 'Jurus tunggal dasar', 'Langkah & pola serang', 'Sambung (latih tanding)', 'Evaluasi & ujian jurus'];
  const start = new Date('2026-08-07T00:00:00');
  materi.forEach((m, w) => {
    const dt = new Date(start.getTime() + w * 7 * 86400000);
    const absen = {};
    d.siswa.forEach((a) => {
      const r = rnd();
      absen[a.id] = r < 0.8 ? 'H' : r < 0.9 ? 'I' : r < 0.95 ? 'S' : 'A';
    });
    d.pertemuan.push({ id: 'p' + w, eskulId: id, tanggal: dt.toISOString().slice(0, 10), materi: m, absen });
  });
  d.siswa.forEach((a, i) => {
    if (i % 5 === 4) return; // sisakan beberapa belum dinilai
    d.nilai[`${id}:${a.id}`] = { keaktifan: Math.round(72 + rnd() * 26), keterampilan: Math.round(70 + rnd() * 28), sikap: Math.round(78 + rnd() * 20) };
  });
  state = d;
  save();
}
-07T00:00:00');
  materi.forEach((m, w) => {
    const dt = new Date(start.getTime() + w * 7 * 86400000);
    const absen = {};
    d.siswa.forEach((a) => {
      const r = rnd();
      absen[a.id] = r < 0.8 ? 'H' : r < 0.9 ? 'I' : r < 0.95 ? 'S' : 'A';
    });
    d.pertemuan.push({ id: 'p' + w, eskulId: id, tanggal: dt.toISOString().slice(0, 10), materi: m, absen });
  });
  d.siswa.forEach((a, i) => {
    if (i % 5 === 4) return; // sisakan beberapa belum dinilai
    d.nilai[`${id}:${a.id}`] = { keaktifan: Math.round(72 + rnd() * 26), keterampilan: Math.round(70 + rnd() * 28), sikap: Math.round(78 + rnd() * 20) };
  });
  state = d;
  save();
}
