/* The account: email and password, codes by email, and saving progress to it in the background.
   Every page except the legal ones needs it. A signed-in device keeps working offline, and the
   Supabase code is only downloaded when it is needed. */
import { useSyncExternalStore } from 'react';
import { captchaAnswer } from './captcha.js';
import { count, problem } from './report.js';
import { downloadJson, hasProgress, onSaved, store } from './storage.js';
import { syncOnce } from './sync.js';
import { SYNCED_KEYS, local } from './syncLocal.js';

const URL_ = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const SESSION = 'mc:auth'; // written by Supabase
const CODE = 'mc:code';
export const accountsOn = Boolean(URL_ && KEY);

const SAVE_AFTER = 15_000; // several answers go in one save
const CHECK_AFTER = 60_000; // coming back to the app looks for changes at most this often

/* ---------- state for the page ---------- */
// status: out, in, leaving. save: saving, saved, error. notice: something to tell the learner.
// hello: { id, text }, a short greeting after signing in
let state = { status: 'out', email: '', name: '', save: 'saving', notice: '', hello: null };
const subs = new Set();
const set = (patch) => {
  state = { ...state, ...patch };
  subs.forEach((f) => f());
};
const get = () => state;
const subscribe = (f) => {
  subs.add(f);
  return () => subs.delete(f);
};
export const useAccount = () => useSyncExternalStore(subscribe, get, get);

/* f() runs after progress from the account was put on this device, so open pages can refresh */
const appliedSubs = new Set();
export const onProgressLoaded = (f) => {
  appliedSubs.add(f);
  return () => appliedSubs.delete(f);
};

/* ---------- Supabase ---------- */
let clientPromise = null;
function client() {
  clientPromise ||= import('@supabase/supabase-js').then(
    ({ createClient }) =>
      createClient(URL_, KEY, {
        auth: { flowType: 'implicit', detectSessionInUrl: false, storageKey: SESSION },
      }),
    (e) => {
      clientPromise = null; // offline: try again next time
      throw e;
    }
  );
  return clientPromise;
}

/* Supabase refuses these requests without a new answer from the “are you a person?” check */
const person = async (more) => ({ ...more, captchaToken: await captchaAnswer() });

const ok = ({ data, error }) => {
  if (error) throw error;
  return data;
};
const stampsOf = (rows) => Object.fromEntries(rows.map((r) => [r.kind, r.updated_at]));

const database = (sb, uid) => ({
  stamps: async () => stampsOf(ok(await sb.from('progress').select('kind,updated_at'))),
  read: async (kinds) =>
    ok(await sb.from('progress').select('kind,data,updated_at').in('kind', kinds)).map((r) => ({
      kind: r.kind,
      data: r.data,
      stamp: r.updated_at,
    })),
  write: async (rows) =>
    stampsOf(
      ok(await sb.from('progress').upsert(rows.map((r) => ({ ...r, user_id: uid }))).select('kind,updated_at'))
    ),
  async profile() {
    const p = ok(await sb.from('profiles').select('display_name,level,daily_goal,created_at,updated_at').maybeSingle());
    if (!p) return null;
    set({ name: p.display_name === 'Learner' ? '' : p.display_name });
    return { level: p.level, goal: p.daily_goal, touched: p.updated_at !== p.created_at };
  },
  saveProfile: async ({ level, goal }) =>
    ok(await sb.from('profiles').update({ level, daily_goal: goal }).eq('user_id', uid)),
});

/* ---------- saving ---------- */
let busy = false; // a round, test or lesson is open: do not change progress under it
let dirty = false;
let waiting = false;
let muted = false; // our own writes are not new progress
let timer = 0;
let running = null;
let lastCheck = 0;

const quiet = (f) => (...args) => {
  muted = true;
  try {
    return f(...args);
  } finally {
    muted = false;
  }
};
const quietLocal = { ...local, write: quiet(local.write), wipe: quiet(local.wipe) };

async function save() {
  const sb = await client();
  const { session } = ok(await sb.auth.getSession());
  if (!session) throw new Error('no session');
  dirty = false;
  lastCheck = Date.now();
  let wiped = false;
  const result = await syncOnce({
    db: database(sb, session.user.id),
    local: { ...quietLocal, wipe: () => ((wiped = true), quietLocal.wipe()) },
    uid: session.user.id,
    canApply: () => !busy,
  });
  waiting = result.waiting;
  if (result.applied || wiped) appliedSubs.forEach((f) => f());
}

/* Saves now. Resolves to true when everything is safely in the account. */
export function saveNow() {
  if (state.status !== 'in') return Promise.resolve(false);
  clearTimeout(timer);
  timer = 0;
  running ||= (async () => {
    set({ save: 'saving' });
    try {
      await save();
      set({ save: 'saved' });
      return !waiting;
    } catch (e) {
      dirty = true;
      // the server ended the session; progress stays on this device
      if (!hasSession()) set({ status: 'out', notice: 'You were logged out. Log in again to keep saving.' });
      else if (state.status === 'in') {
        set({ save: 'error' });
        if (navigator.onLine) problem('save failed', e);
      }
      return false;
    } finally {
      running = null;
      if (dirty && state.save !== 'error') saveSoon();
    }
  })();
  return running;
}

function saveSoon(ms = SAVE_AFTER) {
  if (state.status === 'in' && !timer) timer = setTimeout(saveNow, ms);
}

export const isBusy = () => busy;

/* The app says when a round is open. Changes from other devices wait until it is over. */
export function setBusy(now) {
  if (busy === now) return;
  busy = now;
  if (!busy && (dirty || waiting)) {
    clearTimeout(timer);
    timer = 0;
    saveSoon(800);
  }
}

/* ---------- signing up and in ---------- */
export function sayError(e) {
  const known = {
    wrong_password: 'That is not your current password.',
    invalid_credentials: 'Wrong email or password. Try again, or use “Forgot password?”.',
    user_already_exists: 'There is already an account with this email. Log in instead.',
    email_exists: 'There is already an account with this email. Log in instead.',
    otp_expired: 'That code is wrong or has expired. Check it, or ask for a new one.',
    weak_password: 'That password is too easy to guess. Make it longer, or mix in numbers and symbols.',
    same_password: 'That is already your password. Choose a different one.',
    email_address_not_authorized: 'We can’t send email to this address yet.',
    email_address_invalid: 'Check the email address and try again.',
    validation_failed: 'Check what you typed and try again.',
    captcha_failed: 'We couldn’t check that you’re a person. Please try again.',
    captcha_cancelled: 'Finish the quick check to go on.',
    captcha_blocked: 'The security check didn’t load. Check your internet, or turn off your ad blocker for Mochingo, and try again.',
    signup_disabled: 'New accounts are closed right now. Please try again later.',
    over_email_send_rate_limit: 'Too many emails were sent. Wait a few minutes, then try again.',
    over_request_rate_limit: 'Too many tries. Wait a few minutes, then try again.',
  };
  if (known[e?.code]) return known[e.code];
  if (e?.status === 429) return known.over_request_rate_limit;
  if (e?.name === 'AuthRetryableFetchError' || e instanceof TypeError) return 'No connection. Check your internet and try again.';
  problem('account problem', e);
  return 'That didn’t work. Please try again.';
}

/* The code we are waiting for: { kind: 'signup' or 'recovery', email, at }. It is kept on the device
   because a phone may close the app while the learner is reading the email. */
const CODE_LIFE = 3_600_000;
export function waitingCode() {
  const c = store.get(CODE, null);
  return c?.email && Date.now() - c.at < CODE_LIFE ? c : null;
}
export const helloSeen = () => set({ hello: null });

const awaitCode = (kind, email) => store.set(CODE, { kind, email, at: Date.now() });
export const forgetCode = () => store.set(CODE, null);

function signedIn(user, hello) {
  const name = user.user_metadata?.full_name || '';
  set({ status: 'in', email: user.email || '', name, notice: '', ...(hello ? { hello: { id: Date.now(), text: hello } } : {}) });
  return saveNow();
}

let chosen = ''; // the password typed at sign-up, until the code is confirmed

/* Progress made before accounts were needed, which the next sign-in takes over */
export const guestProgress = () => hasProgress() && !local.meta().uid;

export async function signUp({ name, email, password, group }) {
  const sb = await client();
  const to = email.trim();
  // the database notes the time of each of these; the birth date is never sent
  const data = { full_name: name.trim(), terms: true, [group === 'teen' ? 'guardian' : 'adult']: true };
  const { user, session } = ok(
    await sb.auth.signUp({ email: to, password, options: await person({ data }) })
  );
  // for an address that already has an account, Supabase answers with a user without identities
  if (user && !user.identities?.length) throw { code: 'user_already_exists' };
  if (session) return void signedIn(user, 'Your account is ready.');
  chosen = password;
  awaitCode('signup', to);
}

/* Resolves to 'in', or to 'password' when a new password must be chosen next */
export async function confirmCode(token) {
  const { kind, email } = waitingCode() || {};
  if (!email) throw { code: 'otp_expired' };
  const sb = await client();
  const { user } = ok(await sb.auth.verifyOtp({ email, token, type: kind === 'signup' ? 'email' : 'recovery' }));
  forgetCode();
  if (kind === 'recovery') return 'password';
  count('account made');
  if (chosen) {
    // Signing up twice before confirming keeps the first password, so set the one typed last.
    // An error here means that it is already the same.
    await sb.auth.updateUser({ password: chosen });
    chosen = '';
  }
  signedIn(user, 'Your account is ready.');
  return 'in';
}

export async function sendCodeAgain() {
  const { kind, email } = waitingCode() || {};
  if (!email) throw { code: 'otp_expired' };
  const sb = await client();
  const options = await person();
  ok(
    kind === 'signup'
      ? await sb.auth.resend({ type: 'signup', email, options })
      : await sb.auth.resetPasswordForEmail(email, options)
  );
  awaitCode(kind, email);
}

/* Resolves to 'in', or to 'code' when the email address was never confirmed */
export async function logIn({ email, password }) {
  const sb = await client();
  const to = email.trim();
  const { data, error } = await sb.auth.signInWithPassword({ email: to, password, options: await person() });
  if (error?.code === 'email_not_confirmed') {
    awaitCode('signup', to);
    await person()
      .then((options) => sb.auth.resend({ type: 'signup', email: to, options }))
      .catch(() => {}); // a code sent a moment ago still works
    return 'code';
  }
  if (error) throw error;
  signedIn(data.user, 'Welcome back!');
  return 'in';
}

export async function askReset(email) {
  const sb = await client();
  const to = email.trim();
  ok(await sb.auth.resetPasswordForEmail(to, await person()));
  awaitCode('recovery', to);
}

export async function saveNewPassword(password) {
  const sb = await client();
  const { user } = ok(await sb.auth.updateUser({ password }));
  await sb.auth.signOut({ scope: 'others' }).catch(() => {}); // someone else may know the old password
  signedIn(user, 'Your new password is saved.');
}

/* ---------- changing the account ---------- */
async function checkPassword(sb, password) {
  const { error } = await sb.auth.signInWithPassword({ email: state.email, password, options: await person() });
  if (error) throw error.code === 'invalid_credentials' ? { code: 'wrong_password' } : error;
}

export async function changePassword(current, next) {
  const sb = await client();
  await checkPassword(sb, current);
  ok(await sb.auth.updateUser({ password: next }));
  await sb.auth.signOut({ scope: 'others' }).catch(() => {});
}

export async function rename(name) {
  const sb = await client();
  const { session } = ok(await sb.auth.getSession());
  ok(await sb.from('profiles').update({ display_name: name.trim() }).eq('user_id', session.user.id));
  set({ name: name.trim() });
}

/* Deletes the login and everything saved for it, then clears this device. There is no way back. */
export async function deleteAccount(password) {
  const sb = await client();
  await checkPassword(sb, password);
  if (running) await running;
  clearTimeout(timer);
  timer = 0;
  const before = state;
  set({ status: 'leaving' }); // stops background saving
  const { error } = await sb.rpc('delete_my_account');
  if (error) {
    set({ status: before.status });
    throw error;
  }
  await leave(sb, 'Your account and its data are deleted.');
}

async function leave(sb, notice = '') {
  set({ status: 'out', email: '', name: '', notice, hello: null });
  await sb.auth.signOut({ scope: 'local' }).catch(() => {});
  try {
    localStorage.removeItem(SESSION); // also when the server no longer knows this login
  } catch {
    // storage is blocked, so nothing was kept
  }
  quietLocal.wipe();
  appliedSubs.forEach((f) => f());
}

/* Everything Mochingo has saved for this learner, as a file */
export function downloadMyData() {
  const { data, level, goal } = local.read();
  const account = state.status === 'in' ? { email: state.email, name: state.name } : null;
  const file = { app: 'Mochingo', saved: new Date().toISOString(), account, level, daily_goal: goal, progress: data };
  downloadJson('mochingo-my-data.json', JSON.stringify(file, null, 2));
}

/* Saves, then takes this learner's progress off the device. Stops if it could not be saved. */
export async function signOut() {
  set({ notice: '' });
  if (running) await running;
  if (!(await saveNow())) {
    if (state.status === 'in')
      set({ notice: 'Your latest progress isn’t saved yet, so you’re still logged in. Check your internet and try again.' });
    return;
  }
  await leave(await client());
}

const hasSession = () => Boolean(store.get(SESSION, null)?.user);

async function resume() {
  const { user } = store.get(SESSION, null);
  await signedIn(user);
}

/* ---------- start ---------- */
/* Runs before the first page is drawn. Our emails have a code, not a link. If a link from an older
   email is opened anyway, its tokens leave the address bar unused, so nobody can be signed in to
   someone else's account by a link. */
export function startAccount() {
  if (!accountsOn) return;
  const q = new URLSearchParams(window.location.hash.slice(1));
  if (q.has('access_token') || q.has('error_code') || q.has('error_description')) {
    window.history.replaceState(null, '', `${window.location.pathname}#login`);
    const notice =
      q.get('type') === 'signup'
        ? 'Your email is confirmed. Log in with your password.'
        : 'That link can’t be used here. Log in, or use “Forgot password?” to get a code.';
    state = { ...state, notice };
  }
  if (hasSession()) {
    const { user } = store.get(SESSION, null);
    state = { ...state, status: 'in', email: user.email || '', name: user.user_metadata?.full_name || '' };
    setTimeout(resume, 1200); // let the first page load first
  }

  onSaved((key) => {
    if (muted || !SYNCED_KEYS.has(key)) return;
    dirty = true;
    saveSoon();
  });
  window.addEventListener('online', () => saveNow());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden ? dirty : Date.now() - lastCheck > CHECK_AFTER) saveNow();
  });
}
