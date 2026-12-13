import { views, actions, inputs, changes, submits } from './views.js';
import * as S from './store.js';
import { icon, setRefresh, pwa, canInstall, toast, esc, modal, confirmBox } from './ui.js';
import * as Auth from './auth.js';

const NAV = [
  { p: '/', label: 'Dashboard', ic: 'home' },
  { p: '/siswa', label: 'Data Siswa', ic: 'users' },
  { p: '/absensi', label: 'Absensi', ic: 'clip' },
  { p: '/nilai', label: 'Penilaian', ic: 'star' },
  { p: '/raport', label: 'Raport PDF', ic: 'file' },
  { p: '/rekap', label: 'Rekap Excel', ic: 'sheet' },
  { p: '/pengaturan', label: 'Pengaturan', ic: 'settings' },
];
const ROUTES = [
  { p: '/', v: 'beranda', t: 'Dashboard' },
  { p: '/siswa', v: 'siswa', t: 'Data Siswa' },
  { p: '/absensi', v: 'absensi', t: 'Absensi' },
  { p: '/absensi/:id', v: 'absensiDetail', t: 'Isi Absensi', nav: '/absensi', back: '#/absensi' },
  { p: '/nilai', v: 'nilai', t: 'Penilaian' },
  { p: '/raport', v: 'raport', t: 'Raport Eskul' },
  { p: '/rekap', v: 'rekap', t: 'Rekap & Excel' },
  { p: '/pengaturan', v: 'pengaturan', t: 'Pengaturan' },
];

function match(path) {
  const segs = path.split('/').filter(Boolean);
  for (const r of ROUTES) {
    const rs = r.p.split('/').filter(Boolean);
    if (rs.length !== segs.length) continue;
    const params = {};
    let ok = true;
    rs.forEach((x, i) => {
      if (x[0] === ':') params[x.slice(1)] = decodeURIComponent(segs[i]);
      else if (x !== segs[i]) ok = false;
    });
    if (ok) return { r, params };
  }
  return null;
}

function renderNav(active) {
  const school = esc(S.get().settings.sekolah);
  document.getElementById('sidebar').innerHTML = `
    <div class="flex items-center gap-3 px-5 py-5">
      <img src="/icons/logo.png" alt="" class="h-11 w-11 shrink-0 object-contain">
      <div class="min-w-0"><p class="font-bold leading-tight">Absensi Pagar Nusa</p><p class="truncate text-xs text-slate-500">${school}</p></div>
    </div>
    <nav class="flex-1 space-y-1 px-3">${NAV.map((n) => `<a href="#${n.p}" class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${n.p === active ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50'}">${icon(n.ic, 'w-5 h-5')}${n.label}</a>`).join('')}</nav>
    ${canInstall() ? `<div class="p-3"><button type="button" class="btn-primary w-full" data-act="install">${icon('download', 'w-4 h-4')} Pasang Aplikasi</button></div>` : ''}`;

}

let lastPath = null;
function render() {
  const path = location.hash.slice(1) || '/';
  const m = match(path) || match('/');
  const { r, params } = m;
  const keepScroll = path === lastPath ? window.scrollY : 0;
  document.getElementById('view').innerHTML = views[r.v](params);
  document.getElementById('page-title').textContent = r.t;
  document.title = `${r.t} · Pagar Nusa`;
  const back = document.getElementById('back');
  const backTo = r.back || (r.p !== '/' ? '#/' : null);
  back.classList.toggle('hidden', !backTo);
  if (backTo) {
    back.href = backTo;
    back.innerHTML = icon('back');
  }
  const lo = document.getElementById('logout');
  lo.innerHTML = icon('logout');
  lo.classList.remove('hidden');
  renderNav(r.nav || r.p);
  window.scrollTo(0, keepScroll);
  lastPath = path;
}

setRefresh(render);
window.addEventListener('hashchange', render);

// ---- event delegation
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (el && actions[el.dataset.act]) actions[el.dataset.act](el, e);
});
document.addEventListener('input', (e) => {
  const el = e.target.closest('[data-in]');
  if (el && inputs[el.dataset.in]) inputs[el.dataset.in](el, e);
});
document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-ch]');
  if (el && changes[el.dataset.ch]) changes[el.dataset.ch](el, e);
});
document.addEventListener('submit', (e) => {
  const f = e.target.closest('[data-submit]');
  if (f) {
    e.preventDefault();
    submits[f.dataset.submit]?.(new FormData(f), f);
  }
});

// ---- PWA
const DISMISS_KEY = 'install-dismissed';
const recentlyDismissed = () => {
  try { return Date.now() - Number(localStorage.getItem(DISMISS_KEY) || 0) < 3 * 86400000; } catch { return false; }
};
const markDismissed = () => {
  try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch {}
};

// Pop-up ajakan pasang aplikasi saat web dibuka (Android: tombol langsung memasang; iPhone: panduan).
function showInstallPopup() {
  if (window.__authPending) return;
  if (pwa.standalone || recentlyDismissed()) return;
  const head = `<div class="flex items-center gap-4">
      <img src="/icons/icon-192.png" alt="" class="h-16 w-16 shrink-0 rounded-2xl shadow">
      <div><p class="text-lg font-bold leading-tight">Absensi Pagar Nusa</p><p class="text-sm text-slate-500">Madrasah Ibtidaiyah Zahratul Ummah</p></div></div>`;
  if (pwa.deferred) {
    modal({
      title: 'Pasang Aplikasi di HP',
      body: `${head}
        <ul class="space-y-2 text-sm text-slate-600">
          <li class="flex gap-2">${icon('check', 'mt-0.5 h-4 w-4 shrink-0 text-brand-600')}Buka langsung dari layar utama, seperti aplikasi biasa</li>
          <li class="flex gap-2">${icon('check', 'mt-0.5 h-4 w-4 shrink-0 text-brand-600')}Tetap bisa dipakai tanpa internet</li>
          <li class="flex gap-2">${icon('check', 'mt-0.5 h-4 w-4 shrink-0 text-brand-600')}Gratis, tanpa Play Store</li></ul>`,
      submitText: 'Pasang Sekarang',
      cancelText: 'Nanti',
      onClose: markDismissed,
      onSubmit: () => {
        const ev = pwa.deferred;
        if (!ev) return true;
        ev.prompt();
        ev.userChoice.finally(() => {
          pwa.deferred = null;
          render();
        });
        return true;
      },
    });
  } else if (pwa.ios) {
    modal({
      title: 'Pasang di iPhone / iPad',
      body: `${head}<ol class="list-decimal space-y-2 pl-5 text-sm text-slate-600"><li>Buka halaman ini di <b>Safari</b>.</li><li>Ketuk tombol <b>Bagikan</b> (kotak dengan panah ke atas).</li><li>Pilih <b>Tambah ke Layar Utama</b>, lalu ketuk <b>Tambah</b>.</li></ol>`,
      hideSubmit: true,
      cancelText: 'Mengerti',
      onClose: markDismissed,
    });
  }
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  pwa.deferred = e;
  if (!window.__authPending) render();
  setTimeout(showInstallPopup, 700);
});
if (pwa.ios) setTimeout(showInstallPopup, 1500);
window.addEventListener('appinstalled', () => {
  pwa.deferred = null;
  pwa.standalone = true;
  toast('Aplikasi berhasil dipasang');
  if (!window.__authPending) render();
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          nw?.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) toast('Versi baru tersedia. Tutup & buka ulang aplikasi untuk memperbarui.');
          });
        });
      })
      .catch((err) => console.warn('SW gagal didaftarkan', err));
  });
}

// ---- login / keluar
actions.logout = async () => {
  if (!(await confirmBox('Kamu harus masuk lagi untuk membuka data.', { title: 'Keluar dari aplikasi?', okText: 'Keluar', danger: false, tone: 'logout' }))) return;
  Auth.logout();
  document.getElementById('view').innerHTML = '';
  document.getElementById('page-title').textContent = '';
  document.getElementById('logout').classList.add('hidden');
  Auth.showLogin(start);
};

function start() {
  location.hash = location.hash || '#/';
  render();
  setTimeout(showInstallPopup, 800);
}

if (Auth.isLoggedIn()) start();
else Auth.showLogin(start);
