import { useId, useState } from 'react';
import { accountsOn, openLink, saveNow, sendLink, signOut, startOver, useAccount } from '../utils/account.js';

/* The name line at the top of Profile */
export function AccountName() {
  const { status, name, email } = useAccount();
  const signedIn = status === 'in';
  return (
    <div>
      <h2 className="jp">{signedIn ? name || email.split('@')[0] : 'Guest learner'}</h2>
      <p>{signedIn ? 'Your progress is saved to your account.' : 'Your progress is saved on this device.'}</p>
    </div>
  );
}

const SAVE_TEXT = {
  saving: 'Saving your progress…',
  saved: 'All progress saved',
  error: 'Not saved yet. We’ll try again when you’re online.',
};

function SignIn({ account }) {
  const id = useId();
  const [email, setEmail] = useState(account.email);
  const { status } = account;

  if (status === 'working') return <p role="status">Signing you in…</p>;
  if (status === 'sent') {
    return (
      <div className="ac-box" role="status">
        <b>Check your email</b>
        <p>
          We sent a sign-in link to <b className="ac-mail">{account.email}</b>. It works once, for one hour.
        </p>
        <button className="state-link" onClick={startOver}>
          Use another email
        </button>
      </div>
    );
  }
  if (status === 'confirm') {
    return (
      <div className="ac-box">
        <b>
          Sign in as <span className="ac-mail">{account.email}</span>?
        </b>
        <p>This link wasn’t requested on this device. Only continue if this is your email address.</p>
        <div className="ac-acts">
          <button className="b-btn primary" onClick={openLink}>
            Yes, sign in
          </button>
          <button className="b-btn" onClick={startOver}>
            No
          </button>
        </div>
      </div>
    );
  }
  const sending = status === 'sending';
  return (
    <form
      className="ac-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!sending) sendLink(email);
      }}
    >
      <p>Sign in to keep your progress safe and use it on any device. There’s no password: we email you a link.</p>
      <label htmlFor={id}>Email address</label>
      <div className="ac-line">
        <input
          id={id}
          type="email"
          name="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => e.stopPropagation()}
        />
        <button className="b-btn primary" type="submit" disabled={sending}>
          {sending ? 'Sending…' : 'Email me a link'}
        </button>
      </div>
    </form>
  );
}

export function AccountCard() {
  const account = useAccount();
  const [leaving, setLeaving] = useState(false);
  const signedIn = account.status === 'in';

  const leave = async () => {
    setLeaving(true);
    await signOut();
    setLeaving(false);
  };

  return (
    <section className="panel ab-card" aria-label="Account" onClick={(e) => e.stopPropagation()}>
      <h3>Account</h3>
      {!accountsOn && (
        <div className="ab-row">
          <span>Sign in or create an account</span>
          <span className="d-pill">Soon</span>
        </div>
      )}
      {accountsOn && !signedIn && <SignIn account={account} />}
      {signedIn && (
        <>
          <div className="ab-row">
            <span className="ac-mail">{account.email}</span>
            <button className="b-btn" onClick={leave} disabled={leaving}>
              {leaving ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
          <div className="ab-row">
            <span role="status">{SAVE_TEXT[account.save]}</span>
            {account.save === 'error' && (
              <button className="b-btn" onClick={saveNow}>
                Try again
              </button>
            )}
          </div>
          <p>Signing out saves your progress to your account and removes it from this device.</p>
        </>
      )}
      {account.error && (
        <p className="ac-error" role="alert">
          {account.error}
        </p>
      )}
      <div className="ab-row">
        <span>Premium and subscription</span>
        <span className="d-pill">Soon</span>
      </div>
    </section>
  );
}
