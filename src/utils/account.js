/* The optional account: sign-in by email link, and saving progress to it in the background.
   The app works fully without one, and the Supabase code is only downloaded when it is needed. */
import { useSyncExternalStore } from 'react';
import { onSaved, store } from './storage.js';
import { syncOnce } from './sync.js';
import { SYNCED_KEYS, local } from './syncLocal.js';

const URL_ = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const SESSION = 'mc:auth'; // written by Supabase
const ASKED = 'mc:signin'; // the email address that asked for a link on this device
export const accountsOn = Boolean(URL_ && KEY);

const SAVE_AFTER = 15_000; // several answers go in one save
const CHECK_AFTER = 60_000; // coming back to the app looks for changes at most this often

/* ---------- state for the page ---------- */
// status: out, sending, sent, confirm (a link this device did not ask for), working, in
// save: saving, saved, error
let state = { status: 'out', email: '', name: '', save: 'saving', error: '' };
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
        // implicit: the link also works when the email is opened on another device
        auth: { flowType: 'implicit', detectSessionInUrl: false, storageKey: SESSION },
      }),
    (e) => {
      clientPromise = null; // offline: try again next time
      throw e;
    }
  );
  return clientPromise;
}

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
    } catch {
      dirty = true;
      // the server ended the session; progress stays on this device
      if (!hasSession()) set({ status: 'out', error: 'You were signed out. Sign in again to keep saving.' });
      else if (state.status === 'in') set({ save: 'error' });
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

/* ---------- signing in and out ---------- */
const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

/* The email address inside a sign-in link. Only used to show it; the server checks the link itself. */
function emailIn(token) {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(part), (c) => c.charCodeAt(0)))).email || '';
  } catch {
    return '';
  }
}

export function sayError(e) {
  if (e?.code === 'email_address_not_authorized') return 'Sign-in emails are not open to everyone yet.';
  if (e?.code === 'email_address_invalid' || e?.code === 'validation_failed') return 'Check the email address and try again.';
  if (e?.code === 'over_email_send_rate_limit' || e?.status === 429) return 'Too many emails were sent. Wait a while and try again.';
  if (e?.name === 'AuthRetryableFetchError' || e instanceof TypeError) return 'No connection. Check your internet and try again.';
  return 'That didn’t work. Please try again.';
}

export async function sendLink(email) {
  const to = email.trim();
  set({ status: 'sending', email: to, error: '' });
  try {
    const sb = await client();
    ok(
      await sb.auth.signInWithOtp({
        email: to,
        options: { emailRedirectTo: window.location.origin + import.meta.env.BASE_URL },
      })
    );
    store.set(ASKED, to);
    set({ status: 'sent' });
  } catch (e) {
    set({ status: 'out', error: sayError(e) });
  }
}

export const startOver = () => {
  link = null;
  set({ status: 'out', error: '' });
  if (hasSession()) resume(); // the link was refused, but someone is signed in here
};

function signedIn(user) {
  set({ status: 'in', email: user.email || '', error: '' });
  return saveNow();
}

let link = null;
export async function openLink() {
  const tokens = link;
  if (!tokens) return;
  link = null;
  set({ status: 'working', error: '' });
  try {
    const sb = await client();
    const { user } = ok(await sb.auth.setSession(tokens));
    store.set(ASKED, '');
    await signedIn(user);
  } catch (e) {
    set({ status: 'out', error: e?.status === 403 || e?.status === 401 ? 'That link has expired. Ask for a new one.' : sayError(e) });
  }
}

/* Saves, then takes this learner's progress off the device. Stops if it could not be saved. */
export async function signOut() {
  set({ error: '' });
  if (running) await running;
  if (!(await saveNow())) {
    if (state.status === 'in')
      set({ error: 'Your latest progress isn’t saved yet, so you’re still signed in. Check your internet and try again.' });
    return;
  }
  const sb = await client();
  set({ status: 'out', email: '', name: '' });
  await sb.auth.signOut({ scope: 'local' }).catch(() => {});
  quietLocal.wipe();
  appliedSubs.forEach((f) => f());
}

const hasSession = () => Boolean(store.get(SESSION, null)?.user);

async function resume() {
  const { user } = store.get(SESSION, null);
  await signedIn(user);
}

/* ---------- start ---------- */
/* Runs before the first page is drawn: a sign-in link arrives as #access_token=..., which must
   leave the address bar at once and must not be taken for a page name. */
export function startAccount() {
  if (!accountsOn) return;
  const q = new URLSearchParams(window.location.hash.slice(1));
  const failed = q.has('error_code') || q.has('error_description');
  if (q.has('access_token') || failed) {
    window.history.replaceState(null, '', `${window.location.pathname}#about`);
    if (failed) {
      state = { ...state, error: 'That link has expired or was already used. Ask for a new one.' };
    } else {
      link = { access_token: q.get('access_token'), refresh_token: q.get('refresh_token') || '' };
      const email = emailIn(link.access_token);
      const asked = store.get(ASKED, '');
      // A link nobody asked for here could belong to someone else, so check before joining progress
      const known = asked && same(asked, email);
      state = { ...state, status: known ? 'working' : 'confirm', email };
      if (known) openLink();
    }
  }
  if (hasSession() && !link && state.status !== 'working') {
    state = { ...state, status: 'in', email: store.get(SESSION, null).user.email || '' };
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
