/* The “are you a person?” check: Cloudflare Turnstile. Supabase asks for its answer when someone logs
   in, signs up or wants an email. An answer works once, so every request gets a new one.
   Most people see nothing. If Cloudflare wants a click, a small box opens over the page. */
const KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY; // public by design; the secret key is only in Supabase
const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const TOO_LONG = 20_000; // ms without an answer or a question

const problem = (code) => Object.assign(new Error(code), { code });

let loading = null;
/* Pages with a form call this early, so the check is ready when it is needed */
export function loadCaptcha() {
  if (!KEY) return Promise.resolve();
  loading ||= new Promise((done, fail) => {
    const s = document.createElement('script');
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => (window.turnstile ? done() : s.onerror());
    s.onerror = () => {
      loading = null; // offline or blocked: try again next time
      s.remove();
      fail(problem('captcha_blocked'));
    };
    document.head.append(s);
  });
  return loading;
}

function makeBox() {
  const box = document.createElement('div');
  box.className = 'cap';
  const card = document.createElement('div');
  const title = document.createElement('b');
  title.textContent = 'Quick check';
  const text = document.createElement('p');
  text.textContent = 'Show Mochi that you’re a person, not a robot.';
  const spot = document.createElement('div');
  spot.className = 'cap-spot';
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'state-link';
  cancel.textContent = 'Cancel';
  card.append(title, text, spot, cancel);
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  card.setAttribute('aria-label', 'Quick check that you’re a person');
  box.append(card);
  // keys pressed here must not start a game on the page behind it
  box.addEventListener('keydown', (e) => e.stopPropagation());
  return { box, spot, cancel };
}

/* Resolves to a new answer, or to undefined while the check is switched off (no site key) */
export async function captchaAnswer() {
  if (!KEY) return undefined;
  await loadCaptcha();
  const { box, spot, cancel } = makeBox();
  const before = document.activeElement;
  const page = document.getElementById('root');
  document.body.append(box);
  let id;
  let timer;
  try {
    return await new Promise((done, fail) => {
      const stop = (code) => () => {
        fail(problem(code));
        return true;
      };
      timer = setTimeout(stop('captcha_blocked'), TOO_LONG);
      cancel.onclick = stop('captcha_cancelled');
      box.addEventListener('keydown', (e) => e.key === 'Escape' && stop('captcha_cancelled')());
      id = window.turnstile.render(spot, {
        sitekey: KEY,
        appearance: 'interaction-only',
        theme: document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
        retry: 'never',
        callback: done,
        'error-callback': stop('captcha_failed'),
        'unsupported-callback': stop('captcha_failed'),
        'timeout-callback': stop('captcha_failed'),
        'before-interactive-callback': () => {
          clearTimeout(timer); // now it is waiting for a person
          box.classList.add('on');
          if (page) page.inert = true; // Tab stays in the box
          cancel.focus();
        },
      });
    });
  } finally {
    clearTimeout(timer);
    if (id !== undefined) window.turnstile.remove(id);
    box.remove();
    if (page) page.inert = false;
    before?.focus?.({ preventScroll: true });
  }
}
