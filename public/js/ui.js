// Helper UI: escape, ikon, modal, toast, form field, util tanggal & unduh.

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  clip: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
  star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
  sheet: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
  settings: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  flag: '<path d="M4 22V4M4 4h13l-2 4 2 4H4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  check: '<path d="m5 12 5 5L20 7"/>',
  warn: '<path d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  cap: '<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/>',
};

export const icon = (name, cls = 'w-5 h-5') =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;

// ---- render ulang (diisi oleh app.js)
let refreshFn = () => {};
export const setRefresh = (fn) => (refreshFn = fn);
export const refresh = () => refreshFn();

// ---- PWA state
const ua = navigator.userAgent || '';
export const pwa = {
  deferred: null,
  standalone: window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true,
  ios: /iphone|ipad|ipod/i.test(ua),
};
export const canInstall = () => !pwa.standalone && (!!pwa.deferred || pwa.ios);

// ---- tanggal & file
export const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
export const fmtTgl = (iso, long = false) =>
  iso
    ? new Date(iso + 'T00:00:00').toLocaleDateString('id-ID', { day: '2-digit', month: long ? 'long' : 'short', year: 'numeric' })
    : '-';
export const safeFile = (s) => String(s).replace(/[^\p{L}\p{N} ._-]+/gu, '-').replace(/-+/g, '-').trim();

export function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

// ---- toast
export function toast(msg, type = 'ok') {
  const root = document.getElementById('toast-root');
  const err = type === 'err';
  const el = document.createElement('div');
  el.setAttribute('role', err ? 'alert' : 'status');
  el.className = 'ui-toast flex items-center gap-2.5 rounded-2xl bg-slate-900/95 py-2.5 pl-2.5 pr-4 text-sm font-medium text-white shadow-xl backdrop-blur';
  el.innerHTML = `<span class="grid h-7 w-7 shrink-0 place-items-center rounded-full ${err ? 'bg-rose-500' : 'bg-emerald-500'}">${icon(err ? 'x' : 'check')}</span><span></span>`;
  el.lastChild.textContent = msg;
  root.appendChild(el);
  setTimeout(() => {
    el.classList.add('ui-toast-out');
    setTimeout(() => el.remove(), 260);
  }, err ? 4200 : 2800);
}

// ---- modal
let current = null;

export function closeModal() {
  const c = current;
  current = null;
  document.getElementById('modal-root').innerHTML = '';
  document.body.classList.remove('overflow-hidden');
  c?.onClose?.();
}

export function modal({ title, body, submitText = 'Simpan', cancelText = 'Batal', danger = false, hideSubmit = false, wide = false, onSubmit, onClose }) {
  if (current) closeModal();
  current = { onClose };
  const root = document.getElementById('modal-root');
  root.innerHTML = `
    <div class="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4" data-bg>
      <form class="flex max-h-[92vh] w-full flex-col rounded-t-3xl bg-white shadow-xl sm:rounded-2xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}">
        <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 class="text-base font-bold">${esc(title)}</h2>
          <button type="button" class="btn-icon -mr-2" data-close aria-label="Tutup">${icon('x')}</button>
        </div>
        <div class="space-y-3 overflow-y-auto px-5 py-4">${body}</div>
        <div class="flex gap-2 border-t border-slate-100 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button type="button" class="btn-ghost flex-1" data-close>${esc(cancelText)}</button>
          ${hideSubmit ? '' : `<button type="submit" class="${danger ? 'btn-danger' : 'btn-primary'} flex-1">${esc(submitText)}</button>`}
        </div>
      </form>
    </div>`;
  document.body.classList.add('overflow-hidden');
  const form = root.querySelector('form');
  root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeModal));
  root.querySelector('[data-bg]').addEventListener('mousedown', (e) => {
    if (e.target.dataset.bg !== undefined) closeModal();
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!onSubmit) return closeModal();
    try {
      const res = await onSubmit(new FormData(form), form);
      if (res !== false) closeModal();
    } catch (err) {
      console.error(err);
      toast('Terjadi kesalahan: ' + (err.message || err), 'err');
    }
  });
  setTimeout(() => form.querySelector('input:not([type=hidden]),select,textarea')?.focus({ preventScroll: true }), 50);
}

// ---- dialog interaktif (pengganti alert / confirm / prompt bawaan browser)
const TONES = {
  danger: { ic: 'trash', ring: 'bg-rose-50 text-rose-600', btn: 'btn-danger' },
  warn: { ic: 'warn', ring: 'bg-amber-50 text-amber-600', btn: 'btn-primary' },
  info: { ic: 'info', ring: 'bg-sky-50 text-sky-600', btn: 'btn-primary' },
  success: { ic: 'check', ring: 'bg-emerald-50 text-emerald-600', btn: 'btn-primary' },
  logout: { ic: 'logout', ring: 'bg-brand-50 text-brand-700', btn: 'btn-primary' },
};

export function dialog({ tone = 'info', title, message = '', okText = 'OK', cancelText = 'Batal', showCancel = true, confirmWord = '', icon: ic } = {}) {
  return new Promise((resolve) => {
    const t = TONES[tone] || TONES.info;
    const host = document.createElement('div');
    const id = 'dlg' + Math.random().toString(36).slice(2, 7);
    host.className = 'ui-dlg-bg fixed inset-0 z-[80] grid place-items-center bg-slate-900/55 p-5 backdrop-blur-[2px]';
    host.innerHTML = `
      <div class="ui-dlg w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl" role="alertdialog" aria-modal="true" aria-labelledby="${id}t" aria-describedby="${id}m">
        <div class="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full ${t.ring}"><span class="ui-dlg-ic block h-8 w-8 [&>svg]:h-8 [&>svg]:w-8">${icon(ic || t.ic)}</span></div>
        <h2 id="${id}t" class="text-lg font-bold text-slate-900">${esc(title)}</h2>
        <p id="${id}m" class="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-500">${esc(message)}</p>
        ${confirmWord ? `<div class="mt-4 text-left"><label class="label" for="${id}i">Ketik <b class="font-mono text-rose-600">${esc(confirmWord)}</b> untuk melanjutkan</label><input id="${id}i" class="input text-center font-mono tracking-widest" autocomplete="off" autocapitalize="characters" spellcheck="false"></div>` : ''}
        <div class="mt-6 flex gap-2.5">
          ${showCancel ? `<button type="button" class="btn-ghost flex-1" data-no>${esc(cancelText)}</button>` : ''}
          <button type="button" class="${t.btn} flex-1" data-yes>${esc(okText)}</button>
        </div>
      </div>`;
    const prevFocus = document.activeElement;
    document.body.appendChild(host);
    const yes = host.querySelector('[data-yes]');
    const no = host.querySelector('[data-no]');
    const inp = host.querySelector('input');
    const sync = () => { if (inp) yes.disabled = inp.value.trim() !== confirmWord; };
    sync();
    let done = false;
    const finish = (v) => {
      if (done) return;
      done = true;
      document.removeEventListener('keydown', onKey, true);
      host.classList.add('ui-dlg-out');
      setTimeout(() => { host.remove(); try { prevFocus?.focus?.({ preventScroll: true }); } catch {} }, 160);
      resolve(v);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(false); }
      else if (e.key === 'Enter' && !yes.disabled && document.activeElement !== no) { e.preventDefault(); e.stopPropagation(); finish(true); }
    };
    document.addEventListener('keydown', onKey, true);
    yes.addEventListener('click', () => finish(true));
    no?.addEventListener('click', () => finish(false));
    host.addEventListener('mousedown', (e) => { if (e.target === host && showCancel) finish(false); });
    inp?.addEventListener('input', sync);
    setTimeout(() => (inp || (tone === 'danger' && no ? no : yes)).focus({ preventScroll: true }), 60);
  });
}

// Konfirmasi (Ya/Batal). Kompatibel dengan pemakaian lama.
export function confirmBox(message, { okText = 'Hapus', danger = true, title, tone, confirmWord = '', cancelText = 'Batal' } = {}) {
  const tn = tone || (danger ? 'danger' : 'info');
  return dialog({ tone: tn, title: title || (danger ? 'Hapus data?' : 'Konfirmasi'), message, okText, cancelText, confirmWord });
}

// Pemberitahuan satu tombol
export function alertBox(message, { title = 'Perhatian', tone = 'warn', okText = 'Mengerti' } = {}) {
  return dialog({ tone, title, message, okText, showCancel: false });
}

// Ketika kode lain (mis. store.js) tidak boleh mengimpor ui.js
window.addEventListener('app:alert', (e) => alertBox(e.detail?.message || '', e.detail || {}));

// ---- field form
const opt = (o) => (typeof o === 'string' ? { v: o, t: o } : o);

export const field = (label, name, value = '', o = {}) => `
  <label class="block"><span class="label">${esc(label)}</span>
    <input class="input" name="${name}" type="${o.type || 'text'}" value="${esc(value)}"
      ${o.required ? 'required' : ''} ${o.placeholder ? `placeholder="${esc(o.placeholder)}"` : ''} ${o.attrs || ''}>
  </label>`;

export const selectField = (label, name, options, value = '', o = {}) => `
  <label class="block"><span class="label">${esc(label)}</span>
    <select class="input" name="${name}" ${o.required ? 'required' : ''}>
      ${options.map(opt).map((x) => `<option value="${esc(x.v)}" ${x.v === value ? 'selected' : ''}>${esc(x.t)}</option>`).join('')}
    </select>
  </label>`;

export const textareaField = (label, name, value = '', o = {}) => `
  <label class="block"><span class="label">${esc(label)}</span>
    <textarea class="input" rows="${o.rows || 3}" name="${name}" ${o.placeholder ? `placeholder="${esc(o.placeholder)}"` : ''}>${esc(value)}</textarea>
  </label>`;

// ---- pagination
export const PAGE_SIZES = [10, 20, 50];
export const pages = {};
export const pageSize = () => {
  try {
    const n = Number(localStorage.getItem('page-size'));
    return PAGE_SIZES.includes(n) ? n : 10;
  } catch {
    return 10;
  }
};
export function setPageSize(n) {
  try { localStorage.setItem('page-size', String(n)); } catch {}
  Object.keys(pages).forEach((k) => (pages[k] = 1));
}

export function paginate(key, items) {
  const size = pageSize();
  const total = items.length;
  const last = Math.max(1, Math.ceil(total / size));
  const page = Math.min(Math.max(1, pages[key] || 1), last);
  pages[key] = page;
  const start = (page - 1) * size;
  return { key, items: items.slice(start, start + size), page, last, total, from: total ? start + 1 : 0, to: Math.min(total, start + size) };
}

export function pager(p) {
  if (p.total <= PAGE_SIZES[0]) return '';
  const btn = (label, page, { on = false, off = false, aria = '' } = {}) =>
    `<button type="button" ${off ? 'disabled' : ''} data-act="page" data-k="${p.key}" data-p="${page}" ${aria ? `aria-label="${aria}"` : ''} ${on ? 'aria-current="page"' : ''} class="grid h-9 min-w-9 place-items-center rounded-lg border px-2 text-sm font-semibold transition ${on ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'} ${off ? 'pointer-events-none opacity-40' : ''}">${label}</button>`;
  const nums =
    p.last <= 7
      ? Array.from({ length: p.last }, (_, i) => i + 1)
      : [...new Set([1, p.page - 1, p.page, p.page + 1, p.last])].filter((n) => n >= 1 && n <= p.last).sort((a, b) => a - b);
  let prev = 0;
  const mid = nums
    .map((n) => {
      const gap = prev && n - prev > 1 ? '<span class="px-1 text-slate-400">…</span>' : '';
      prev = n;
      return gap + btn(n, n, { on: n === p.page });
    })
    .join('');
  const sizes = PAGE_SIZES.map((n) => `<option value="${n}" ${n === pageSize() ? 'selected' : ''}>${n} / hal</option>`).join('');
  return `<div class="mt-4 flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
    <p class="text-xs text-slate-500">Menampilkan ${p.from}–${p.to} dari ${p.total}</p>
    <div class="flex items-center gap-1">${btn(icon('back', 'h-4 w-4'), p.page - 1, { off: p.page <= 1, aria: 'Halaman sebelumnya' })}${mid}${btn(icon('back', 'h-4 w-4 rotate-180'), p.page + 1, { off: p.page >= p.last, aria: 'Halaman berikutnya' })}</div>
    <select class="input !w-auto !py-1.5" data-ch="pageSize" aria-label="Jumlah per halaman">${sizes}</select></div>`;
}
