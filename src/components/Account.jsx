import { useEffect, useState } from 'react';
import {
  accountsOn,
  changePassword,
  deleteAccount,
  downloadMyData,
  helloSeen,
  rename,
  saveNow,
  sayError,
  signOut,
  useAccount,
} from '../utils/account.js';
import { Field, PasswordField } from './AuthPage.jsx';
import { Busy } from './Buttons.jsx';
import { MochiFace } from './Icons.jsx';

/* The name line at the top of Profile */
export function AccountName() {
  const { status, name, email } = useAccount();
  const signedIn = status !== 'out';
  return (
    <div>
      <h2 className="jp">{signedIn ? name || email.split('@')[0] : 'Guest learner'}</h2>
      <p>{signedIn ? 'Your progress is saved to your account.' : 'Your progress is saved on this device.'}</p>
    </div>
  );
}

/* A short greeting after signing in */
export function HelloToast() {
  const { hello } = useAccount();
  useEffect(() => {
    if (!hello) return;
    const t = setTimeout(helloSeen, 3600);
    return () => clearTimeout(t);
  }, [hello]);
  return (
    <div className="st-toast-wrap" role="status" aria-live="polite">
      {hello && (
        <div className="st-toast ac-hello" key={hello.id}>
          <MochiFace />
          <b>{hello.text}</b>
        </div>
      )}
    </div>
  );
}

const SAVE_TEXT = {
  saving: 'Saving your progress…',
  saved: 'All progress saved',
  error: 'Not saved yet. We’ll try again when you’re online.',
};

/* A small form that opens inside a card. onSave may throw; the message is shown here. */
function CardForm({ title, note, action, danger, onSave, onClose, children }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <form
      className="ac-box"
      onKeyDown={(e) => e.stopPropagation()}
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        setBusy(true);
        setError('');
        try {
          await onSave();
        } catch (err) {
          setError(sayError(err));
          setBusy(false);
        }
      }}
    >
      <b>{title}</b>
      {note && <p>{note}</p>}
      {children}
      {error && (
        <p className="ac-error" role="alert">
          {error}
        </p>
      )}
      <div className="ac-acts">
        <button className={`b-btn ${danger ? 'ac-danger' : 'primary'}`} type="submit" disabled={busy}>
          {busy ? <Busy /> : action}
        </button>
        <button className="b-btn" type="button" onClick={onClose} disabled={busy}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export function AccountCard() {
  const account = useAccount();
  const [form, setForm] = useState('');
  const [leaving, setLeaving] = useState(false);
  const [done, setDone] = useState('');
  const [name, setName] = useState('');
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const signedIn = account.status !== 'out';

  const show = (which) => {
    setName(account.name);
    setCurrent('');
    setNext('');
    setDone('');
    setForm(which);
  };

  return (
    <section className="panel ab-card" aria-label="Account" onClick={(e) => e.stopPropagation()}>
      <h3>Account</h3>
      {!accountsOn && (
        <div className="ab-row">
          <span>Sign up or log in</span>
          <span className="d-pill">Soon</span>
        </div>
      )}
      {accountsOn && !signedIn && <p>Create a free account to keep your progress and use it on any device.</p>}
      {account.notice && (
        <p className="au-notice" role="status">
          {account.notice}
        </p>
      )}
      {signedIn && (
        <>
          <div className="ab-row">
            <span role="status">{SAVE_TEXT[account.save]}</span>
            {account.save === 'error' && (
              <button className="b-btn" onClick={saveNow}>
                Try again
              </button>
            )}
          </div>
          {form === 'name' ? (
            <CardForm
              title="Change your name"
              action="Save"
              onClose={() => show('')}
              onSave={async () => {
                await rename(name);
                show('');
              }}
            >
              <Field label="Your name" autoComplete="nickname" maxLength={40} pattern=".*\S.*" required value={name} onChange={(e) => setName(e.target.value)} />
            </CardForm>
          ) : (
            <div className="ab-row">
              <span className="ac-mail">{account.name || 'No name yet'}</span>
              <button className="b-btn" onClick={() => show('name')}>
                Change name
              </button>
            </div>
          )}
          {form === 'password' ? (
            <CardForm
              title="Change your password"
              note="Your other devices will be logged out."
              action="Save"
              onClose={() => show('')}
              onSave={async () => {
                await changePassword(current, next);
                show('');
                setDone('Your new password is saved.');
              }}
            >
              <PasswordField label="Current password" value={current} onChange={(e) => setCurrent(e.target.value)} />
              <PasswordField isNew label="New password" value={next} onChange={(e) => setNext(e.target.value)} />
            </CardForm>
          ) : (
            <div className="ab-row">
              <span>Password</span>
              <button className="b-btn" onClick={() => show('password')}>
                Change password
              </button>
            </div>
          )}
          {done && <p role="status">{done}</p>}
          <div className="ab-row">
            <span className="ac-mail">{account.email}</span>
            <button
              className="b-btn"
              disabled={leaving}
              onClick={async () => {
                setLeaving(true);
                await signOut();
                setLeaving(false);
              }}
            >
              {leaving ? <Busy>Logging out</Busy> : 'Log out'}
            </button>
          </div>
          <p>Logging out saves your progress to your account and removes it from this device.</p>
        </>
      )}
      <div className="ab-row">
        <span>Premium and subscription</span>
        <span className="d-pill">Soon</span>
      </div>
    </section>
  );
}

export function PrivacyCard() {
  const { status } = useAccount();
  const [asking, setAsking] = useState(false);
  const [password, setPassword] = useState('');
  return (
    <section className="panel ab-card" aria-label="Your data" onClick={(e) => e.stopPropagation()}>
      <h3>Your data</h3>
      <div className="ab-row">
        <span>Download my data</span>
        <button className="b-btn" onClick={downloadMyData}>
          Download
        </button>
      </div>
      {status !== 'out' &&
        (asking ? (
          <CardForm
            title="Delete your account?"
            note="This deletes your login, your streak and all your progress, in your account and on this device. It can’t be undone, so download your data first if you want a copy."
            action="Delete for good"
            danger
            onClose={() => setAsking(false)}
            onSave={async () => {
              await deleteAccount(password);
              setAsking(false);
            }}
          >
            <PasswordField label="Your password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </CardForm>
        ) : (
          <div className="ab-row">
            <span>Delete my account and data</span>
            <button
              className="b-btn"
              onClick={() => {
                setPassword('');
                setAsking(true);
              }}
            >
              Delete account
            </button>
          </div>
        ))}
    </section>
  );
}
