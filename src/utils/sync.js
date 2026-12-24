/* One save between this device and the account. `db` talks to the account and `local` to this
   device, so this can be tested without either. The rules for joining data are in syncMerge.js.

   Only kinds of data that changed are sent or fetched. The device keeps a small note (meta) of
   what the account had last time: stamps and fingerprints for each kind, and the known-card lists. */
import { canonical, fingerprint, isEmpty, mergeAll } from './syncMerge.js';

const LISTS = ['known_vocab', 'known_kanji'];
const nothing = (kind, v) => (kind === 'streak' ? !v?.st?.best && !v?.rs : isEmpty(v));

export async function syncOnce({ db, local, uid, canApply = () => true }) {
  let meta = local.meta();
  if (meta.uid !== uid) {
    if (!canApply()) return { waiting: true, applied: false };
    // progress that belongs to a different account must not be mixed into this one
    if (meta.uid) local.wipe();
    meta = { uid, stamps: {}, prints: {} };
  }

  const [stamps, profile] = await Promise.all([db.stamps(), db.profile()]);
  const changed = Object.keys(stamps).filter((k) => stamps[k] !== meta.stamps[k]);
  let rows = changed.length && canApply() ? await db.read(changed) : [];
  if (!canApply()) rows = []; // a round was started meanwhile: leave its data alone until it ends
  const waiting = changed.length > 0 && !rows.length;

  // No waiting from here to the end of the write, so no answer can slip in between
  const here = local.read();
  const there = Object.fromEntries(rows.map((r) => [r.kind, r.data]));
  const data = rows.length ? mergeAll(here.data, there, meta) : here.data;

  const settings = {};
  for (const key of ['level', 'goal']) {
    const mine = here[key];
    const before = meta[key];
    const theirs = profile?.[key];
    const useMine = !profile || (before === undefined ? !profile.touched : mine !== before);
    settings[key] = useMine || !canApply() ? mine : theirs;
  }

  const applied =
    canonical(data) !== canonical(here.data) || settings.level !== here.level || settings.goal !== here.goal;
  if (applied) local.write(data, settings);

  const note = (kind, value, stamp) => {
    meta.stamps[kind] = stamp;
    meta.prints[kind] = fingerprint(value);
    if (LISTS.includes(kind)) meta[kind] = value;
    if (kind === 'streak') meta.rs = value?.rs || 0;
  };
  for (const r of rows) note(r.kind, r.data, r.stamp);
  local.setMeta(meta);

  const send = Object.keys(data).filter((kind) => {
    if (changed.includes(kind) && !(kind in there)) return false; // newer in the account: join it first
    if (!(kind in meta.prints) && nothing(kind, data[kind])) return false;
    return fingerprint(data[kind]) !== meta.prints[kind];
  });
  if (send.length) {
    const copy = JSON.parse(JSON.stringify(send.map((kind) => ({ kind, data: data[kind] }))));
    const saved = await db.write(copy);
    for (const r of copy) note(r.kind, r.data, saved[r.kind]);
  }
  if (profile && !waiting) {
    if (settings.level !== profile.level || settings.goal !== profile.goal) await db.saveProfile(settings);
    meta.level = settings.level;
    meta.goal = settings.goal;
  }
  local.setMeta(meta);
  return { waiting, applied };
}
