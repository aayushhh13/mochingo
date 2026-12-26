/* Moves the app to the newest version. The browser downloads a new version in the background, but an
   app on the Home Screen can stay open for days and keep showing the old one, which may no longer be
   able to log in. So Mochingo looks for a new version when the learner comes back to it, and reloads
   the next time they come back, but never during a round or the tour, or over something they typed. */
import { isBusy } from './account.js';

const LOOK_AFTER = 10 * 60_000; // ms between two looks

export const canReload = ({ busy, touring, typed }) => !busy && !touring && !typed;

const typedSomething = () =>
  [...document.querySelectorAll('input, textarea')].some((i) => !/checkbox|radio|range|button/.test(i.type) && i.value);

export function startUpdates() {
  const sw = navigator.serviceWorker;
  if (!sw || !import.meta.env.PROD) return;
  let ready = false; // a newer version has taken over
  let hadOne = Boolean(sw.controller); // false on the first visit, which is always the newest
  let looked = Date.now();

  sw.addEventListener('controllerchange', () => {
    if (hadOne) ready = true;
    hadOne = true;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    const page = { busy: isBusy(), touring: document.body.classList.contains('touring'), typed: typedSomething() };
    if (ready) {
      if (canReload(page)) window.location.reload();
      return;
    }
    if (Date.now() - looked < LOOK_AFTER) return;
    looked = Date.now();
    sw.getRegistration()
      .then((r) => r?.update())
      .catch(() => {}); // offline: look again later
  });
}
