import React, { useEffect, useId, useRef, useState } from 'react';
import {
  askReset,
  confirmCode,
  forgetCode,
  guestProgress,
  logIn,
  saveNewPassword,
  sayError,
  sendCodeAgain,
  signUp,
  useAccount,
  waitingCode,
} from '../utils/account.js';
import { loadCaptcha } from '../utils/captcha.js';
import { ageGroup } from '../utils/age.js';
import { BackButton, Busy } from './Buttons.jsx';
import { MochiFace } from './Icons.jsx';
import { StartScene } from './StartScene.jsx';

export const PASSWORD_MIN = 8;
const RESEND_AFTER = 60; // seconds; Supabase refuses a new email before that
const UNDER = 'mc:under';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Remembered until the tab closes, so the age can't simply be changed after a "no"
const wasUnder = () => {
  try {
    return sessionStorage.getItem(UNDER) === '1';
  } catch {
    return false;
  }
};

export function Field({ label, note, ...rest }) {
  const id = useId();
  return (
    <div className="au-field">
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-describedby={note ? `${id}n` : undefined} {...rest} />
      {note && <small id={`${id}n`}>{note}</small>}
    </div>
  );
}

export function PasswordField({ label = 'Password', isNew, ...rest }) {
  const id = useId();
  const [show, setShow] = useState(false);
  return (
    <div className="au-field">
      <label htmlFor={id}>{label}</label>
      <div className="au-pass">
        <input
          id={id}
          type={show ? 'text' : 'password'}
          autoComplete={isNew ? 'new-password' : 'current-password'}
          autoCapitalize="none"
          spellCheck={false}
          minLength={isNew ? PASSWORD_MIN : undefined}
          maxLength={72}
          aria-describedby={isNew ? `${id}n` : undefined}
          required
          {...rest}
        />
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
          {show ? 'Hide' : 'Show'}
        </button>
      </div>
      {isNew && <small id={`${id}n`}>At least {PASSWORD_MIN} characters</small>}
    </div>
  );
}

const page = (hash, text) => (
  <a href={hash} target="_blank" rel="noopener">
    {text}
  </a>
);
const TERMS = page('#terms', 'Terms of use');
const PRIVACY = page('#privacy', 'Privacy policy');

const ART = {
  login: ['おかえり！', 'Welcome back!'],
  signup: ['はじめまして！', 'Nice to meet you!'],
  forgot: ['だいじょうぶ！', 'No problem!'],
  code: ['メールを見てね', 'Check your email'],
  password: ['もうすこし！', 'Almost there!'],
  parent: ['おうちの人と', 'Together with a parent'],
  under: ['またね！', 'See you later!'],
};

/* Sign up, log in and reset a password. view: login, signup or forgot.
   onView switches between them, onDone runs after signing in, onClose leaves. */
export function AuthPage({ view, onView, onDone, onClose }) {
  const { notice } = useAccount();
  const [step, setStep] = useState(() => {
    if (view === 'signup' && wasUnder()) return 'under';
    const kind = waitingCode()?.kind;
    return (view === 'signup' && kind === 'signup') || (view === 'forgot' && kind === 'recovery') ? 'code' : view;
  });
  const [f, setF] = useState({ name: '', email: '', password: '', month: '', year: '', agree: false, parent: false, code: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [wait, setWait] = useState(() => {
    const at = waitingCode()?.at;
    return at ? Math.max(0, RESEND_AFTER - Math.floor((Date.now() - at) / 1000)) : 0;
  });
  const [sent, setSent] = useState(false);
  const title = useRef(null);
  const put = (key) => (e) => setF({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  useEffect(() => {
    loadCaptcha().catch(() => {}); // the form says so if it is still missing later
  }, []);

  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [step]);

  useEffect(() => {
    if (!wait) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const go = (next) => {
    setError('');
    setSent(false);
    setStep(next);
    if (next === 'login' || next === 'signup' || next === 'forgot') onView(next);
  };
  const toCode = () => {
    setF((x) => ({ ...x, code: '', password: '' }));
    setWait(RESEND_AFTER);
    go('code');
  };

  const run = async (task) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await task();
    } catch (e) {
      setError(sayError(e));
    }
    setBusy(false);
  };

  const create = (group) =>
    run(async () => {
      await signUp({ ...f, group });
      if (waitingCode()) toCode();
      else onDone('signup');
    });

  const submit = (e) => {
    e.preventDefault();
    if (step === 'login') {
      run(async () => {
        if ((await logIn(f)) === 'in') onDone('login');
        else {
          onView('signup');
          toCode();
        }
      });
    } else if (step === 'signup') {
      if (!f.name.trim()) return setError('Type the name you want to use.');
      const group = ageGroup(Number(f.year), Number(f.month));
      if (group === 'child') {
        try {
          sessionStorage.setItem(UNDER, '1');
        } catch {
          // storage is blocked
        }
        return go('under');
      }
      if (group === 'teen') return go('parent');
      create(group);
    } else if (step === 'parent') {
      create('teen');
    } else if (step === 'forgot') {
      run(async () => {
        await askReset(f.email);
        toCode();
      });
    } else if (step === 'code') {
      const code = f.code.replace(/\D/g, '');
      if (code.length < 6) return setError('Type the whole code from the email.');
      run(async () => {
        if ((await confirmCode(code)) === 'in') onDone('signup');
        else go('password');
      });
    } else if (step === 'password') {
      run(async () => {
        await saveNewPassword(f.password);
        onDone('login');
      });
    }
  };

  const heading = (text) => (
    <h1 ref={title} tabIndex={-1}>
      {text}
    </h1>
  );
  const link = (text, to) => (
    <button type="button" className="state-link" onClick={() => go(to)}>
      {text}
    </button>
  );
  const [word, read] = ART[step];
  const thisYear = new Date().getFullYear();
  const action = { login: 'Log in', signup: 'Create account', parent: 'Allow and create account', forgot: 'Send me a code', code: 'Confirm', password: 'Save password' }[step];

  return (
    <main className="wl au">
      <div className="wl-hero">
        <div className="wl-art">
          <div className="wl-say" key={step}>
            <b className="jp" lang="ja">
              {word}
            </b>
            <small>{read}</small>
          </div>
          <StartScene />
        </div>
      </div>
      <form className="wl-main" onSubmit={submit} onKeyDown={(e) => e.stopPropagation()}>
        <div className="wl-top">
          <span className="au-logo">
            <MochiFace />
            Mochingo
          </span>
          <BackButton onClick={onClose} />
        </div>
        <div className="wl-body" key={step}>
          {step === 'login' && (
            <>
              {heading('Log in')}
              <p>Pick up your progress and streak where you left them.</p>
              {notice && (
                <p className="au-notice" role="status">
                  {notice}
                </p>
              )}
              <div className="au-fields">
                <Field label="Email address" type="email" name="email" autoComplete="username" required value={f.email} onChange={put('email')} />
                <PasswordField name="password" value={f.password} onChange={put('password')} />
              </div>
              <p className="au-side">{link('Forgot password?', 'forgot')}</p>
            </>
          )}
          {step === 'signup' && (
            <>
              {heading('Create your account')}
              <p>{guestProgress() ? 'Your progress on this device moves into it.' : 'It’s free, and saves your progress on every device.'}</p>
              <div className="au-fields">
                <div className="au-two">
                  <Field label="Your name" name="name" autoComplete="nickname" maxLength={40} required value={f.name} onChange={put('name')} />
                  <Field label="Email address" type="email" name="email" autoComplete="username" required value={f.email} onChange={put('email')} />
                </div>
                <PasswordField isNew name="password" value={f.password} onChange={put('password')} />
                <fieldset className="au-field">
                  <legend>When were you born?</legend>
                  <div className="au-born">
                    <select aria-label="Month" required value={f.month} onChange={put('month')}>
                      <option value="">Month</option>
                      {MONTHS.map((m, i) => (
                        <option key={m} value={i + 1}>
                          {m}
                        </option>
                      ))}
                    </select>
                    <select aria-label="Year" required value={f.year} onChange={put('year')}>
                      <option value="">Year</option>
                      {Array.from({ length: 100 }, (_, i) => (
                        <option key={i} value={thisYear - i}>
                          {thisYear - i}
                        </option>
                      ))}
                    </select>
                  </div>
                  <small>Only used to check your age. We don’t save it.</small>
                </fieldset>
                <label className="au-check">
                  <input type="checkbox" required checked={f.agree} onChange={put('agree')} />
                  <span>
                    I agree to the {TERMS}, and that Mochingo saves my account and progress as described in the{' '}
                    {PRIVACY}.
                  </span>
                </label>
                <p className="au-rule">
                  You must be at least 13 years old to create an account. If you are under 18, a parent or legal guardian
                  has to review and agree to these terms in the next step.
                </p>
              </div>
            </>
          )}
          {step === 'parent' && (
            <>
              {heading('Ask a parent or guardian')}
              <p>You’re under 18, so a parent or legal guardian has to finish this step. Please hand them this device.</p>
              <div className="au-fields au-parent">
                <b>For the parent or guardian</b>
                <ul>
                  <li>Mochingo teaches Japanese. It has no ads, no chat and no payments.</li>
                  <li>We save your child’s name, email address and learning progress.</li>
                  <li>You can ask us to show or delete it at any time.</li>
                </ul>
                <label className="au-check">
                  <input type="checkbox" required checked={f.parent} onChange={put('parent')} />
                  <span>
                    I am this learner’s parent or legal guardian. I have reviewed and agree to the {TERMS} and the {PRIVACY},
                    and I allow them to use Mochingo under my supervision. Any subscription payment needs my authorization.
                  </span>
                </label>
              </div>
            </>
          )}
          {step === 'forgot' && (
            <>
              {heading('Reset your password')}
              <p>We’ll email you a code. Then you can choose a new password.</p>
              <div className="au-fields">
                <Field label="Email address" type="email" name="email" autoComplete="username" required value={f.email} onChange={put('email')} />
              </div>
            </>
          )}
          {step === 'code' && (
            <>
              {heading('Enter your code')}
              <p>
                {waitingCode()?.kind === 'recovery' ? 'If there is an account for ' : 'We sent a code to '}
                <b className="ac-mail">{waitingCode()?.email}</b>
                {waitingCode()?.kind === 'recovery' ? ', a code is on its way.' : '.'} Not there? Look in your spam folder.
              </p>
              <div className="au-fields">
                <Field
                  label="Code from the email"
                  className="au-code"
                  name="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={12}
                  required
                  value={f.code}
                  onChange={put('code')}
                />
              </div>
              <p className="au-side">
                <button
                  type="button"
                  className="state-link"
                  disabled={busy || wait > 0}
                  onClick={() =>
                    run(async () => {
                      await sendCodeAgain();
                      setSent(true);
                      setWait(RESEND_AFTER);
                    })
                  }
                >
                  {wait > 0 ? `New code in ${wait}s` : 'Send a new code'}
                </button>
                <button
                  type="button"
                  className="state-link"
                  onClick={() => {
                    const back = waitingCode()?.kind === 'recovery' ? 'forgot' : 'signup';
                    forgetCode();
                    go(back);
                  }}
                >
                  Use another email
                </button>
              </p>
              {sent && <p role="status">A new code is on its way. Only the newest one works.</p>}
            </>
          )}
          {step === 'password' && (
            <>
              {heading('Choose a new password')}
              <p>Your other devices will be logged out.</p>
              <div className="au-fields">
                <PasswordField isNew label="New password" name="password" value={f.password} onChange={put('password')} />
              </div>
            </>
          )}
          {step === 'under' && (
            <>
              {heading('Mochingo is for ages 13 and over')}
              <p>You can’t create an account yet, and we haven’t saved anything you typed. Come back when you’re 13!</p>
            </>
          )}
          {error && (
            <p className="ac-error" role="alert">
              {error}
            </p>
          )}
        </div>
        <div className="wl-foot">
          {step === 'under' ? (
            <button type="button" className="d-btn" onClick={onClose}>
              Back to start
            </button>
          ) : (
            <button className="d-btn" type="submit" disabled={busy}>
              {busy ? <Busy /> : action}
            </button>
          )}
          {step === 'login' && <span className="au-swap">New here? {link('Sign up', wasUnder() ? 'under' : 'signup')}</span>}
          {step === 'signup' && <span className="au-swap">Have an account? {link('Log in', 'login')}</span>}
          {step === 'parent' && <BackButton onClick={() => go('signup')} />}
          {step === 'forgot' && <BackButton onClick={() => go('login')}>Back to log in</BackButton>}
        </div>
      </form>
    </main>
  );
}
