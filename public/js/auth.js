// Login sederhana (di perangkat): satu akun pembina, kata sandi di-hash (PBKDF2), sesi dengan masa berlaku.
// Catatan: ini pengunci layar aplikasi, bukan enkripsi data. Data tetap tersimpan di browser perangkat ini.
import { esc, icon, confirmBox } from './ui.js';
import * as S from './store.js';

const AUTH_KEY = 'absensi-eksul:auth';
const SES_KEY = 'absensi-eksul:session';
const ITER = 100000;
const REMEMBER_DAYS = 7;
const SHORT_HOURS = 12;

const enc = new TextEncoder();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function hash(pass, salt, iter = ITER) {
  if (!window.crypto?.subtle) throw new Error('Browser ini tidak mendukung penyimpanan kata sandi aman (butuh HTTPS).');
  const key = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits']);
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, key, 256));
}

export function getAccount() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_KEY));
  } catch {
    return null;
  }
}

async function createAccount(user, pass) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  localStorage.setItem(AUTH_KEY, JSON.stringify({ u: user, s: b64(salt), h: await hash(pass, salt), it: ITER }));
}

async function verify(user, pass) {
  const a = getAccount();
  if (!a || a.u.toLowerCase() !== user.trim().toLowerCase()) return false;
  return (await hash(pass, unb64(a.s), a.it)) === a.h;
}

export async function changeAccount({ oldPass, user, newPass }) {
  const a = getAccount();
  if (!a || !(await verify(a.u, oldPass || ''))) throw new Error('Kata sandi saat ini salah.');
  const u = (user || '').trim();
  if (u.length < 3) throw new Error('Username minimal 3 karakter.');
  if (newPass) await createAccount(u, newPass);
  else localStorage.setItem(AUTH_KEY, JSON.stringify({ ...a, u }));
}

// ---- sesi
function setSession(remember) {
  const exp = Date.now() + (remember ? REMEMBER_DAYS * 24 : SHORT_HOURS) * 3600 * 1000;
  try {
    (remember ? localStorage : sessionStorage).setItem(SES_KEY, String(exp));
  } catch {}
}

export function isLoggedIn() {
  if (!getAccount()) return false;
  for (const st of [sessionStorage, localStorage]) {
    try {
      if (Number(st.getItem(SES_KEY)) > Date.now()) return true;
    } catch {}
  }
  return false;
}

export function logout() {
  try {
    sessionStorage.removeItem(SES_KEY);
    localStorage.removeItem(SES_KEY);
  } catch {}
}

// ---- layar login / buat akun
export function showLogin(onDone) {
  window.__authPending = true;
  const setup = !getAccount();
  let root = document.getElementById('auth-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'auth-root';
    document.body.appendChild(root);
  }
  root.className = 'fixed inset-0 z-[70] overflow-y-auto bg-slate-50';
  const inp = (label, name, type = 'text', extra = '') =>
    `<label class="block"><span class="label">${label}</span><input class="input" name="${name}" type="${type}" ${extra} required></label>`;
  root.innerHTML = `
    <div class="mx-auto flex min-h-full max-w-sm flex-col justify-center px-5 py-10">
      <div class="text-center">
        <img src="/icons/logo.png" alt="Logo Pagar Nusa" class="mx-auto h-24 w-24 object-contain">
        <h1 class="mt-3 text-xl font-bold">Absensi Pagar Nusa</h1>
        <p class="text-sm text-slate-500">${esc(S.get().settings.sekolah)}</p>
      </div>
      <form id="auth-form" class="card mt-6 space-y-3 p-5" autocomplete="on">
        <h2 class="flex items-center gap-2 font-bold">${icon('lock', 'h-5 w-5 text-brand-600')} ${setup ? 'Buat akun pembina' : 'Masuk'}</h2>
        ${setup ? '<p class="text-xs text-slate-500">Akun ini dipakai membuka aplikasi di HP ini. Catat kata sandinya. Data yang sudah ada tidak terhapus.</p>' : ''}
        ${inp('Username', 'username', 'text', 'autocomplete="username" autocapitalize="none" minlength="3"')}
        ${inp('Kata sandi', 'password', 'password', `autocomplete="${setup ? 'new-password' : 'current-password'}" minlength="${setup ? 6 : 1}"`)}
        ${setup ? inp('Ulangi kata sandi', 'password2', 'password', 'autocomplete="new-password" minlength="6"') : ''}
        <label class="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" id="auth-show" class="h-4 w-4 accent-green-700"> Tampilkan kata sandi</label>
        <label class="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" name="remember" checked class="h-4 w-4 accent-green-700"> Ingat saya di HP ini (${REMEMBER_DAYS} hari)</label>
        <p id="auth-err" class="min-h-5 text-sm font-medium text-rose-600" role="alert"></p>
        <button id="auth-btn" type="submit" class="btn-primary w-full">${setup ? 'Buat akun & masuk' : 'Masuk'}</button>
        ${setup ? '' : '<button type="button" id="auth-forgot" class="w-full text-center text-xs font-medium text-slate-500 underline">Lupa kata sandi?</button>'}
      </form>
      ${setup ? '<p class="mt-3 text-center text-xs text-slate-400">Minimal 6 karakter untuk kata sandi.</p>' : ''}
    </div>`;

  const form = root.querySelector('#auth-form');
  const err = root.querySelector('#auth-err');
  const btn = root.querySelector('#auth-btn');
  let fails = 0;

  root.querySelector('#auth-show').addEventListener('change', (e) => {
    form.querySelectorAll('input[type=password],input[data-pw]').forEach((i) => {
      i.type = e.target.checked ? 'text' : 'password';
      i.dataset.pw = '1';
    });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const user = String(fd.get('username') || '').trim();
    const pass = String(fd.get('password') || '');
    err.textContent = '';
    btn.disabled = true;
    try {
      if (setup) {
        if (user.length < 3) throw new Error('Username minimal 3 karakter.');
        if (pass.length < 6) throw new Error('Kata sandi minimal 6 karakter.');
        if (pass !== fd.get('password2')) throw new Error('Ulangi kata sandi tidak sama.');
        await createAccount(user, pass);
      } else if (!(await verify(user, pass))) {
        fails++;
        await sleep(Math.min(fails, 5) * 600);
        throw new Error('Username atau kata sandi salah.');
      }
      setSession(!!fd.get('remember'));
      root.remove();
      window.__authPending = false;
      onDone();
    } catch (ex) {
      err.textContent = ex.message;
      btn.disabled = false;
    }
  });

  root.querySelector('#auth-forgot')?.addEventListener('click', async () => {
    const ok = await confirmBox('Akun dan SEMUA data (siswa, absensi, nilai) di HP ini akan dihapus. Jika punya file backup, data bisa dipulihkan sesudahnya.', {
      title: 'Lupa kata sandi?',
      okText: 'Hapus & Reset',
      confirmWord: 'HAPUS',
    });
    if (!ok) return;
    logout();
    localStorage.removeItem(AUTH_KEY);
    S.reset();
    showLogin(onDone);
  });

  setTimeout(() => form.querySelector('input')?.focus({ preventScroll: true }), 50);
}
